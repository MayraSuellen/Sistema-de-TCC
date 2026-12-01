import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { AvisosService } from '../avisos/avisos.service';
import { DisponibilidadeService } from '../disponibilidade/disponibilidade.service';
import { MarcarReuniaoDto } from './dto/marcar-reuniao.dto';
import { RegistrarAtaDto } from './dto/registrar-ata.dto';
import {
  problemaNaData,
  quandoPorExtenso,
  situacaoDaReuniao,
} from './reunioes.regras';
import {
  Reuniao,
  ReunioesRepository,
  TccParticipantes,
} from './reunioes.repository';

// RF06: reunioes de orientacao e atas, ligadas ao TCC
@Injectable()
export class ReunioesService {
  constructor(
    private readonly repo: ReunioesRepository,
    private readonly avisos: AvisosService,
    private readonly disponibilidade: DisponibilidadeService,
  ) {}

  async listarMinhas(alunoId: number) {
    const tcc = await this.repo.buscarTccDoAluno(alunoId);
    if (!tcc) throw new NotFoundException('Você ainda não cadastrou o TCC.');
    return this.comReunioes(tcc);
  }

  async listarDoTcc(user: UsuarioAutenticado, tccId: number) {
    const tcc = await this.repo.buscarTcc(tccId);
    if (!tcc) throw new NotFoundException('TCC não encontrado.');
    if (!podeVer(user, tcc)) {
      throw new ForbiddenException('Sem acesso às reuniões deste TCC.');
    }
    return this.comReunioes(tcc);
  }

  async marcar(user: UsuarioAutenticado, dto: MarcarReuniaoDto) {
    const tcc = await this.tccParaMarcar(user, dto.tccId);

    const inicio = new Date(dto.inicio);
    const problema = problemaNaData(inicio);
    if (problema) throw new BadRequestException(problema);

    // Reuniao so pode ser marcada para o futuro
    if (inicio <= new Date()) {
      throw new BadRequestException(
        'Não é possível marcar uma reunião em data ou horário que já passou.',
      );
    }

    // A ata so existe depois que a reuniao acontece (PATCH /reunioes/:id/ata)
    if (dto.ata?.trim()) {
      throw new BadRequestException(
        'A ata só pode ser registrada depois da reunião.',
      );
    }

    // RF08: o aluno so marca dentro dos horarios do orientador e fora dos bloqueios
    const orientadorId = orientadorAtual(tcc);
    if (user.papel === 'ALUNO' && orientadorId) {
      await this.disponibilidade.verificarReuniao(
        orientadorId,
        inicio,
        dto.duracaoMin,
      );
    }

    const resultado = await this.repo.criarSeHorarioLivre(
      {
        tccId: tcc.id,
        autorId: user.id,
        pauta: dto.pauta.trim(),
        inicio,
        duracaoMin: dto.duracaoMin,
        formato: dto.formato,
        local: dto.local?.trim() || null,
        ata: null,
      },
      orientadorAtual(tcc),
    );
    if (resultado.conflito) {
      throw new ConflictException(
        'O orientador já tem uma reunião neste horário. Escolha outro horário.',
      );
    }
    const reuniao = resultado.reuniao;

    await this.avisarOutraParte(user, tcc, {
      titulo: `{autor} marcou uma reunião para ${quandoPorExtenso(inicio)}: ${reuniao.pauta}`,
      mensagem: reuniao.local ?? undefined,
    });
    return paraResposta(reuniao);
  }

  async registrarAta(
    user: UsuarioAutenticado,
    id: number,
    dto: RegistrarAtaDto,
  ) {
    const reuniao = await this.buscarParaAlterar(user, id);
    const situacao = situacaoDaReuniao(reuniao);
    if (situacao === 'CANCELADA') {
      throw new ConflictException('Esta reunião foi cancelada.');
    }
    if (situacao === 'MARCADA') {
      throw new BadRequestException(
        'A ata só pode ser registrada depois da reunião.',
      );
    }

    const atualizada = await this.repo.registrarAta(
      id,
      user.id,
      dto.ata.trim(),
    );
    await this.avisarOutraParte(user, reuniao.tcc, {
      titulo: `{autor} registrou a ata da reunião "${reuniao.pauta}"`,
    });
    return paraResposta(atualizada);
  }

  async cancelar(user: UsuarioAutenticado, id: number) {
    const reuniao = await this.buscarParaAlterar(user, id);
    if (situacaoDaReuniao(reuniao) !== 'MARCADA') {
      throw new ConflictException(
        'Só é possível cancelar uma reunião que ainda não aconteceu.',
      );
    }
    if (!(await this.repo.cancelar(id))) {
      throw new ConflictException('Esta reunião já foi cancelada.');
    }

    await this.avisarOutraParte(user, reuniao.tcc, {
      titulo: `{autor} cancelou a reunião de ${quandoPorExtenso(reuniao.inicio)}: ${reuniao.pauta}`,
    });
  }

  // Aluno marca no proprio TCC; orientador so no TCC que orienta hoje
  private async tccParaMarcar(user: UsuarioAutenticado, tccId?: number) {
    if (user.papel === 'ALUNO') {
      const tcc = await this.repo.buscarTccDoAluno(user.id);
      if (!tcc) throw new NotFoundException('Você ainda não cadastrou o TCC.');
      return tcc;
    }
    if (!tccId) throw new BadRequestException('Informe o TCC.');
    const tcc = await this.repo.buscarTcc(tccId);
    if (!tcc) throw new NotFoundException('TCC não encontrado.');
    if (!podeAlterar(user, tcc)) {
      throw new ForbiddenException('Você não é o orientador atual deste TCC.');
    }
    return tcc;
  }

  private async buscarParaAlterar(user: UsuarioAutenticado, id: number) {
    const reuniao = await this.repo.buscar(id);
    if (!reuniao) throw new NotFoundException('Reunião não encontrada.');
    if (!podeAlterar(user, reuniao.tcc)) {
      throw new ForbiddenException(
        'Só o aluno e o orientador atual podem alterar as reuniões.',
      );
    }
    return reuniao;
  }

  // Quem marcou ja sabe: o aviso vai para o outro lado (aluno <-> orientador atual)
  private async avisarOutraParte(
    user: UsuarioAutenticado,
    tcc: TccParticipantes,
    aviso: { titulo: string; mensagem?: string },
  ) {
    const autor = (await this.repo.buscarNome(user.id))?.nome ?? 'Alguém';
    const titulo = aviso.titulo.replace('{autor}', autor);

    if (user.papel === 'ALUNO') {
      const orientadorId = orientadorAtual(tcc);
      if (!orientadorId) return;
      await this.avisos.notificar([orientadorId], {
        tipo: 'REUNIAO',
        titulo,
        mensagem: aviso.mensagem,
        link: `/orientador/agenda?tcc=${tcc.id}`,
      });
    } else {
      await this.avisos.notificar([tcc.alunoId], {
        tipo: 'REUNIAO',
        titulo,
        mensagem: aviso.mensagem,
        link: '/aluno/agenda',
      });
    }
  }

  private async comReunioes(tcc: TccParticipantes) {
    const reunioes = await this.repo.listarDoTcc(tcc.id);
    return {
      tcc: { id: tcc.id, titulo: tcc.titulo, aluno: tcc.aluno.pessoa },
      reunioes: reunioes.map((r) => paraResposta(r)),
    };
  }
}

function orientadorAtual(tcc: TccParticipantes) {
  return tcc.vinculos.find((v) => v.ativo)?.orientadorId ?? null;
}

// Coordenacao, o aluno e qualquer orientador que ja orientou o TCC (RF08)
export function podeVer(user: UsuarioAutenticado, tcc: TccParticipantes) {
  return (
    user.papel === 'COORDENADOR' ||
    (user.papel === 'ALUNO' && tcc.alunoId === user.id) ||
    (user.papel === 'ORIENTADOR' &&
      tcc.vinculos.some((v) => v.orientadorId === user.id))
  );
}

// Marcar, cancelar e escrever ata: so o aluno e o orientador atual
export function podeAlterar(user: UsuarioAutenticado, tcc: TccParticipantes) {
  return (
    (user.papel === 'ALUNO' && tcc.alunoId === user.id) ||
    (user.papel === 'ORIENTADOR' && orientadorAtual(tcc) === user.id)
  );
}

function paraResposta(r: Reuniao) {
  return { ...r, situacao: situacaoDaReuniao(r) };
}
