import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { AvisosService } from '../avisos/avisos.service';
import {
  escolherAvaliadores,
  formatarDataHora,
  motivoDeBloqueioDoEnvio,
} from './banca.regras';
import { BancaRepository } from './banca.repository';
import type { BancaDetalhada, TccDaBanca } from './banca.repository';
import { EnviarBancaDto } from './dto/enviar-banca.dto';
import { AvaliarBancaDto } from './dto/avaliar-banca.dto';

type Autor = { id: number; papel: 'ALUNO' | 'COORDENADOR' };

@Injectable()
export class BancaService {
  constructor(
    private readonly repo: BancaRepository,
    private readonly avisos: AvisosService,
  ) {}

  async avaliar(avaliadorId: number, bancaId: number, dto: AvaliarBancaDto) {
    const r = await this.repo.avaliar(
      bancaId,
      avaliadorId,
      dto.nota,
      dto.comentario,
    );

    if (r.resultado === 'NAO_ENCONTRADA') {
      throw new NotFoundException('Banca não encontrada.');
    }

    if (r.resultado === 'NAO_E_AVALIADOR') {
      throw new ForbiddenException(
        'Você não faz parte desta banca avaliadora.',
      );
    }

    if (r.resultado === 'ENCERRADA') {
      throw new ConflictException('Esta banca já foi encerrada.');
    }

    if (r.resultado === 'AGUARDANDO') {
      return {
        status: 'AGUARDANDO',
        mensagem: 'Avaliação registrada. Aguardando os demais avaliadores.',
      };
    }

    if (r.resultado === 'CONCLUIDA') {
      return {
        status: 'ENCERRADA',
        mediaFinal: r.mediaFinal,
        resultado: r.resultadoFinal,
        mensagem: 'Todas as avaliações foram registradas. Banca encerrada.',
      };
    }
  }

  async doMeuTcc(alunoId: number) {
    const tcc = await this.repo.buscarTccDoAluno(alunoId);
    if (!tcc) throw new NotFoundException('Você ainda não cadastrou o TCC.');
    return this.estado(tcc);
  }

  async doTcc(user: UsuarioAutenticado, tccId: number) {
    const tcc = await this.repo.buscarTcc(tccId);
    if (!tcc) throw new NotFoundException('TCC não encontrado.');
    this.garantirPodeVer(user, tcc);
    return this.estado(tcc);
  }

  async resultadoDetalhadoOrientador(user: UsuarioAutenticado, tccId: number) {
    if (user.papel !== 'ORIENTADOR') {
      throw new ForbiddenException(
        'Somente o orientador pode consultar as avaliações detalhadas.',
      );
    }

    const tcc = await this.repo.buscarTcc(tccId);
    if (!tcc) throw new NotFoundException('TCC não encontrado.');

    this.garantirPodeVer(user, tcc);

    const banca = await this.repo.buscarResultadoDetalhado(tccId);

    if (!banca) {
      throw new NotFoundException('Banca não encontrada.');
    }

    return {
      protocolo: banca.protocolo,
      enviadaEm: banca.enviadaEm,
      encerradaEm: banca.encerradaEm,
      mediaFinal: banca.mediaFinal,
      resultado: banca.resultado,
      aluno: banca.tcc.aluno.pessoa.nome,
      tituloTcc: banca.tcc.titulo,
      avaliadores: banca.membros.map((m) => ({
        id: m.avaliador.id,
        nome: m.avaliador.nome,
        nota: m.nota,
        comentario: m.comentario,
        avaliadoEm: m.avaliadoEm,
        instituicao: m.avaliador.avaliador?.instituicao ?? null,
        areaAtuacao: m.avaliador.avaliador?.areaAtuacao ?? null,
      })),
    };
  }

  async listarAvaliadores() {
    const pessoas = await this.repo.listarAvaliadores();

    return pessoas.map((p) => ({
      id: p.id,
      nome: p.nome,
      areaAtuacao: p.avaliador?.areaAtuacao ?? null,
      instituicao: p.avaliador?.instituicao ?? null,
    }));
  }

  async doAvaliador(avaliadorId: number) {
    const bancas = await this.repo.listarDoAvaliador(avaliadorId);

    return bancas.map((b) => ({
      id: b.id,
      protocolo: b.protocolo,
      enviadaEm: b.enviadaEm,
      encerradaEm: b.encerradaEm,
      resultado: b.resultado,

      membros: b.membros.map((m) => ({
        nota: m.nota,
        comentario: m.comentario,
        avaliadoEm: m.avaliadoEm,
      })),

      tcc: {
        id: b.tcc.id,
        titulo: b.tcc.titulo,
        resumo: b.tcc.resumo,
        areaPesquisa: b.tcc.areaPesquisa,
        aluno: b.tcc.aluno.pessoa.nome,
      },

      versao: b.versao,
    }));
  }

  async enviarDoAluno(alunoId: number, dto: EnviarBancaDto) {
    const tcc = await this.repo.buscarTccDoAluno(alunoId);
    if (!tcc) throw new NotFoundException('Você ainda não cadastrou o TCC.');

    return this.enviar({ id: alunoId, papel: 'ALUNO' }, tcc, dto);
  }

  async enviarDaCoordenacao(
    coordenadorId: number,
    tccId: number,
    dto: EnviarBancaDto,
  ) {
    const tcc = await this.repo.buscarTcc(tccId);
    if (!tcc) throw new NotFoundException('TCC não encontrado.');

    return this.enviar({ id: coordenadorId, papel: 'COORDENADOR' }, tcc, dto);
  }

  private async enviar(autor: Autor, tcc: TccDaBanca, dto: EnviarBancaDto) {
    const avaliadorIds = escolherAvaliadores(dto.avaliadorIds);

    if (!dto.versaoId || !Number.isInteger(dto.versaoId)) {
      throw new BadRequestException(
        'Informe uma versão válida do TCC completo aprovado.',
      );
    }

    let r: Awaited<ReturnType<BancaRepository['enviar']>>;

    try {
      r = await this.repo.enviar({
        tccId: tcc.id,
        remetenteId: autor.id,
        versaoId: dto.versaoId,
        avaliadorIds,
        ano: new Date().getFullYear(),
      });
    } catch (erro) {
      if ((erro as { code?: string }).code === 'P2002') {
        throw new ConflictException(
          'A banca já foi acionada por outra pessoa. Atualize a página.',
        );
      }
      throw erro;
    }

    if (r.resultado === 'JA_ENVIADA') {
      throw new ConflictException(
        `A banca já foi acionada por ${r.banca.remetente.nome} em ${formatarDataHora(r.banca.enviadaEm)}.`,
      );
    }

    if (r.resultado === 'BLOQUEADO') {
      throw new BadRequestException(r.motivo);
    }

    if (r.resultado === 'AVALIADOR_INVALIDO') {
      throw new BadRequestException(
        'Escolha apenas avaliadores cadastrados e ativos.',
      );
    }

    await this.avisar(autor, tcc, r.banca, avaliadorIds);

    return this.paraResposta(r.banca);
  }

  private async avisar(
    autor: Autor,
    tcc: TccDaBanca,
    banca: BancaDetalhada,
    avaliadorIds: number[],
  ) {
    const nomeAluno = tcc.aluno.pessoa.nome;

    const quem =
      autor.papel === 'ALUNO'
        ? nomeAluno
        : `${banca.remetente.nome} (coordenação)`;

    const mensagem = `Enviado por ${quem} em ${formatarDataHora(banca.enviadaEm)}.`;

    if (autor.papel === 'ALUNO') {
      const coordenadores = (await this.repo.idsDosCoordenadores()).filter(
        (id) => id !== autor.id,
      );

      if (coordenadores.length > 0) {
        await this.avisos.notificar(coordenadores, {
          tipo: 'BANCA_ENVIADA',
          titulo: `${nomeAluno} enviou o TCC à banca avaliadora (${banca.protocolo}).`,
          mensagem,
          link: `/coordenador/banca?tcc=${tcc.id}`,
        });
      }
    } else {
      await this.avisos.notificar([tcc.alunoId], {
        tipo: 'BANCA_ENVIADA',
        titulo: `A coordenação enviou o seu TCC à banca avaliadora (${banca.protocolo}).`,
        mensagem,
        link: '/aluno/entregas',
      });
    }

    const orientadorId = tcc.vinculos[0]?.orientadorId;

    if (orientadorId) {
      await this.avisos.notificar([orientadorId], {
        tipo: 'BANCA_ENVIADA',
        titulo: `${nomeAluno}: TCC enviado à banca avaliadora (${banca.protocolo}).`,
        mensagem,
        link: `/orientador/avaliar?tcc=${tcc.id}`,
      });
    }

    await this.avisos.notificar(avaliadorIds, {
      tipo: 'BANCA_ENVIADA',
      titulo: `Você recebeu um TCC para avaliar: ${tcc.titulo} (${banca.protocolo}).`,
      mensagem,
      link: '/avaliador',
    });
  }

  private async estado(tcc: TccDaBanca) {
    const [banca, etapa] = await Promise.all([
      this.repo.buscarBanca(tcc.id),
      this.repo.etapaCompleto(tcc.id),
    ]);

    const motivoBloqueio = banca ? null : motivoDeBloqueioDoEnvio(etapa);

    return {
      tccId: tcc.id,
      banca: banca ? this.paraResposta(banca) : null,
      podeEnviar: !banca && motivoBloqueio === null,
      motivoBloqueio,
    };
  }

  private paraResposta(b: BancaDetalhada) {
    return {
      id: b.id,
      protocolo: b.protocolo,
      enviadaEm: b.enviadaEm,
      encerradaEm: b.encerradaEm,
      resultado: b.resultado,
      enviadaPor: b.remetente,
      versao: b.versao,
      avaliadores: b.membros.map((m) => ({
        id: m.avaliador.id,
        nome: m.avaliador.nome,
        instituicao: m.avaliador.avaliador?.instituicao ?? null,
        areaAtuacao: m.avaliador.avaliador?.areaAtuacao ?? null,
      })),
    };
  }

  private garantirPodeVer(user: UsuarioAutenticado, tcc: TccDaBanca) {
    const permitido =
      user.papel === 'COORDENADOR' ||
      (user.papel === 'ALUNO' && tcc.alunoId === user.id) ||
      (user.papel === 'ORIENTADOR' &&
        tcc.vinculos[0]?.orientadorId === user.id);

    if (!permitido) {
      throw new ForbiddenException('Sem acesso à banca deste TCC.');
    }
  }
}
