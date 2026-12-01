import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { AvisosService } from '../avisos/avisos.service';
import { TccRepository } from '../tcc/tcc.repository';
import { AtualizarPrazoDto } from './dto/atualizar-prazo.dto';
import { CriarPrazoDto } from './dto/criar-prazo.dto';
import type { TipoMarco } from './dto/criar-prazo.dto';
import {
  DadosPrazo,
  FiltroPrazos,
  PrazoDetalhado,
  PrazosRepository,
} from './prazos.repository';
import {
  hojeNaUniversidade,
  NOME_DO_MARCO,
  paraDataBr,
  paraDataIso,
  situacaoDoPrazo,
} from './prazos.regras';

const MARCOS_UNICOS: TipoMarco[] = ['QUALIFICACAO', 'DEFESA'];

@Injectable()
export class PrazosService {
  constructor(
    private readonly repo: PrazosRepository,
    private readonly tccs: TccRepository,
    private readonly avisos: AvisosService,
  ) {}

  // Cada papel ve os prazos gerais e os dos TCCs que acompanha
  async listar(user: UsuarioAutenticado) {
    let filtro: FiltroPrazos;
    switch (user.papel) {
      case 'COORDENADOR':
        filtro = { todos: true, incluirGerais: true, tccIds: [] };
        break;
      case 'ORIENTADOR':
        filtro = {
          incluirGerais: true,
          tccIds: await this.tccs.idsDosTccsOrientados(user.id),
        };
        break;
      case 'ALUNO': {
        const tccId = await this.tccs.idDoTccDoAluno(user.id);
        filtro = { incluirGerais: true, tccIds: tccId ? [tccId] : [] };
        break;
      }
      default:
        filtro = { incluirGerais: true, tccIds: [] };
    }

    const hoje = hojeNaUniversidade();
    const prazos = await this.repo.listar(filtro);
    return prazos.map((p) => this.paraResposta(p, hoje));
  }

  async criar(user: UsuarioAutenticado, dto: CriarPrazoDto) {
    const tccId = dto.tccId ?? null;
    const alunoId = await this.garantirPodeGerenciar(user, tccId);
    const dataLimite = this.dataFutura(dto.dataLimite);

    await this.garantirMarcoUnico(tccId, dto.tipo);
    const prazo = await this.salvarMarco(dto.tipo, () =>
      this.repo.criar(
        {
          tipo: dto.tipo,
          dataLimite,
          descricao: dto.descricao?.trim() || null,
        },
        tccId,
        user.id,
      ),
    );
    await this.notificar(prazo, alunoId, 'definido');
    return this.paraResposta(prazo, hojeNaUniversidade());
  }

  async atualizar(
    user: UsuarioAutenticado,
    id: number,
    dto: AtualizarPrazoDto,
  ) {
    const atual = await this.buscarOuFalhar(id);
    const alunoId = await this.garantirPodeGerenciar(user, atual.tccId);

    if (dto.concluido !== undefined && atual.tccId === null) {
      throw new BadRequestException(
        'Prazos gerais não são marcados como cumpridos.',
      );
    }

    const dados: DadosPrazo = {
      tipo: dto.tipo,
      descricao:
        dto.descricao === undefined ? undefined : dto.descricao.trim() || null,
    };
    const mudouData =
      dto.dataLimite !== undefined &&
      dto.dataLimite !== paraDataIso(atual.dataLimite);
    if (mudouData) dados.dataLimite = this.dataFutura(dto.dataLimite!);
    if (dto.concluido !== undefined) {
      dados.concluidoEm = dto.concluido
        ? (atual.concluidoEm ?? new Date())
        : null;
    }

    // Trocar o tipo para qualificacao ou defesa tambem respeita o marco unico.
    const tipoFinal = dto.tipo ?? atual.tipo;
    if (dto.tipo && dto.tipo !== atual.tipo) {
      await this.garantirMarcoUnico(atual.tccId, dto.tipo, id);
    }
    const prazo = await this.salvarMarco(tipoFinal, () =>
      this.repo.atualizar(id, dados),
    );
    if (mudouData || (dto.tipo && dto.tipo !== atual.tipo)) {
      await this.notificar(prazo, alunoId, 'atualizado');
    }
    return this.paraResposta(prazo, hojeNaUniversidade());
  }

  async remover(user: UsuarioAutenticado, id: number) {
    const atual = await this.buscarOuFalhar(id);
    await this.garantirPodeGerenciar(user, atual.tccId);
    await this.repo.remover(id);
  }

  // Qualificacao e defesa sao unicas por TCC; prazos gerais e entregas parciais
  // podem se repetir. `excetoId` ignora o proprio prazo numa edicao.
  private async garantirMarcoUnico(
    tccId: number | null,
    tipo: TipoMarco,
    excetoId?: number,
  ) {
    if (tccId === null || !MARCOS_UNICOS.includes(tipo)) return;
    if (await this.repo.existeMarcoExclusivo(tccId, tipo, excetoId)) {
      throw new ConflictException(
        `O TCC já possui um prazo de ${NOME_DO_MARCO[tipo]}.`,
      );
    }
  }

  // Mantem a regra mesmo quando duas gravacoes concorrentes passam na consulta:
  // o indice unico do banco recusa e vira 409 em vez de 500.
  private async salvarMarco(
    tipo: TipoMarco,
    gravar: () => Promise<PrazoDetalhado>,
  ) {
    try {
      return await gravar();
    } catch (erro) {
      if ((erro as { code?: string }).code === 'P2002') {
        throw new ConflictException(
          `O TCC já possui um prazo de ${NOME_DO_MARCO[tipo]}.`,
        );
      }
      throw erro;
    }
  }

  // Coordenacao gerencia tudo; orientador so os marcos dos seus orientandos.
  // Retorna o aluno do TCC (null em prazo geral) para os avisos.
  private async garantirPodeGerenciar(
    user: UsuarioAutenticado,
    tccId: number | null,
  ): Promise<number | null> {
    if (tccId === null) {
      if (user.papel !== 'COORDENADOR') {
        throw new ForbiddenException(
          'Prazos gerais são definidos pela coordenação; informe o TCC.',
        );
      }
      return null;
    }

    const tcc = await this.tccs.buscarParticipantes(tccId);
    if (!tcc) throw new NotFoundException('TCC não encontrado.');

    const orientadorAtual = tcc.vinculos[0]?.orientadorId;
    if (user.papel !== 'COORDENADOR' && orientadorAtual !== user.id) {
      throw new ForbiddenException('Você não é o orientador atual deste TCC.');
    }
    return tcc.alunoId;
  }

  private dataFutura(dataIso: string) {
    const data = new Date(`${dataIso}T00:00:00.000Z`);
    if (Number.isNaN(data.getTime()) || paraDataIso(data) !== dataIso) {
      throw new BadRequestException('Data inválida.');
    }
    if (dataIso < hojeNaUniversidade()) {
      throw new BadRequestException('A data do prazo já passou.');
    }
    return data;
  }

  private async notificar(
    prazo: PrazoDetalhado,
    alunoId: number | null,
    acao: 'definido' | 'atualizado',
  ) {
    const aviso = {
      tipo: 'PRAZO' as const,
      titulo: `Prazo de ${NOME_DO_MARCO[prazo.tipo]} ${acao} para ${paraDataBr(paraDataIso(prazo.dataLimite))}`,
      mensagem: prazo.descricao ?? undefined,
      link: '/aluno',
    };
    if (alunoId !== null) {
      await this.avisos.notificar([alunoId], aviso);
    } else {
      await this.avisos.notificarPapeis(['ALUNO', 'ORIENTADOR'], {
        ...aviso,
        link: undefined,
      });
    }
  }

  private async buscarOuFalhar(id: number) {
    const prazo = await this.repo.buscarPorId(id);
    if (!prazo) throw new NotFoundException('Prazo não encontrado.');
    return prazo;
  }

  private paraResposta(p: PrazoDetalhado, hoje: string) {
    return {
      id: p.id,
      tipo: p.tipo,
      dataLimite: paraDataIso(p.dataLimite),
      descricao: p.descricao,
      geral: p.tccId === null,
      tcc: p.tcc
        ? {
            id: p.tccId,
            titulo: p.tcc.titulo,
            aluno: p.tcc.aluno.pessoa,
          }
        : null,
      ...situacaoDoPrazo(p, hoje),
    };
  }
}
