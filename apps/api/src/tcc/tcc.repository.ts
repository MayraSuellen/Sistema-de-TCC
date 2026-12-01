import { ETAPAS_PADRAO } from '../versoes/versoes.regras';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const INCLUDE_TCC = {
  vinculos: {
    where: { ativo: true },
    include: {
      orientador: {
        include: { pessoa: { select: { id: true, nome: true, email: true } } },
      },
    },
  },
} as const;

export interface DadosNovoTcc {
  alunoId: number;
  titulo: string;
  resumo: string;
  areaPesquisa: string;
  orientadorId: number;
}

export interface DadosAtualizacaoTcc {
  titulo?: string;
  resumo?: string;
  areaPesquisa?: string;
}

@Injectable()
export class TccRepository {
  constructor(private readonly prisma: PrismaService) {}

  buscarPorAluno(alunoId: number) {
    return this.prisma.tcc.findUnique({
      where: { alunoId },
      include: INCLUDE_TCC,
    });
  }

  // Aluno e orientador atual: base das permissoes de prazos e entregas
  buscarParticipantes(tccId: number) {
    return this.prisma.tcc.findUnique({
      where: { id: tccId },
      select: {
        id: true,
        alunoId: true,
        vinculos: { where: { ativo: true }, select: { orientadorId: true } },
      },
    });
  }

  async idDoTccDoAluno(alunoId: number) {
    const tcc = await this.prisma.tcc.findUnique({
      where: { alunoId },
      select: { id: true },
    });
    return tcc?.id ?? null;
  }

  async idsDosTccsOrientados(orientadorId: number) {
    const vinculos = await this.prisma.vinculoOrientacao.findMany({
      where: { orientadorId, ativo: true },
      select: { tccId: true },
    });
    return vinculos.map((v) => v.tccId);
  }

  listarOrientandos(orientadorId: number) {
    return this.prisma.tcc.findMany({
      where: { vinculos: { some: { orientadorId, ativo: true } } },
      orderBy: { aluno: { pessoa: { nome: 'asc' } } },
      select: {
        id: true,
        titulo: true,
        status: true,
        aluno: {
          select: {
            periodo: true,
            matricula: true,
            pessoa: {
              select: { id: true, nome: true, email: true, telefone: true },
            },
          },
        },
        // Proximo marco individual ainda nao cumprido (pode estar atrasado)
        prazos: {
          where: { concluidoEm: null },
          orderBy: { dataLimite: 'asc' },
          take: 1,
          select: { tipo: true, dataLimite: true, concluidoEm: true },
        },
        versoes: {
         orderBy: { enviadaEm: 'desc' },
          take: 1,
          select: { id: true, numero: true, etapa: { select: { id: true, nome: true } }, situacao: true },
        },
                // Etapas esperando o orientador (pode haver mais de uma)
        etapas: {
          where: { status: 'EM_AVALIACAO' },
          orderBy: { ordem: 'asc' },
          select: { id: true, nome: true },
        },
      },
    });
  }

  // Visao da coordenacao: todos os TCCs com o orientador atual
  listarTodos() {
    return this.prisma.tcc.findMany({
      orderBy: { aluno: { pessoa: { nome: 'asc' } } },
      select: {
        id: true,
        titulo: true,
        status: true,
        aluno: {
          select: {
            matricula: true,
            pessoa: { select: { id: true, nome: true } },
          },
        },
        vinculos: {
          where: { ativo: true },
          select: {
            orientador: {
              select: { pessoa: { select: { id: true, nome: true } } },
            },
          },
        },
      },
    });
  }

  // Historico de orientadores, o atual primeiro
  listarOrientacoes(tccId: number) {
    return this.prisma.vinculoOrientacao.findMany({
      where: { tccId },
      orderBy: [{ ativo: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        ativo: true,
        dataInicio: true,
        dataFim: true,
        motivoEncerramento: true,
        orientador: {
          select: { pessoa: { select: { id: true, nome: true } } },
        },
      },
    });
  }

  // Encerra o vinculo atual e cria o novo na mesma transacao. O TCC e o novo
  // orientador ficam travados: duas transferencias simultaneas do mesmo TCC
  // nao deixam dois orientadores ativos, nem estouram as vagas do novo.
  // Retorna o resultado e quem era o orientador antes da troca.
  transferir(
    tccId: number,
    novoOrientadorId: number,
    limiteOrientandos: number,
    motivo: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM "Tcc" WHERE "id" = ${tccId} FOR UPDATE`;
      await tx.$queryRaw`SELECT 1 FROM "Orientador" WHERE "pessoaId" = ${novoOrientadorId} FOR UPDATE`;

      // Lido depois da trava: e o orientador que de fato esta sendo substituido
      const atual = await tx.vinculoOrientacao.findFirst({
        where: { tccId, ativo: true },
        select: { orientadorId: true },
      });
      const anteriorId = atual?.orientadorId ?? null;
      if (anteriorId === novoOrientadorId) {
        return { resultado: 'MESMO_ORIENTADOR' as const, anteriorId };
      }

      const ocupadas = await tx.vinculoOrientacao.count({
        where: { orientadorId: novoOrientadorId, ativo: true },
      });
      if (ocupadas >= limiteOrientandos) {
        return { resultado: 'SEM_VAGA' as const, anteriorId };
      }

      await tx.vinculoOrientacao.updateMany({
        where: { tccId, ativo: true },
        data: { ativo: false, dataFim: new Date(), motivoEncerramento: motivo },
      });
      await tx.vinculoOrientacao.create({
        data: { tccId, orientadorId: novoOrientadorId },
      });
      return { resultado: 'OK' as const, anteriorId };
    });
  }

  buscarNome(pessoaId: number) {
    return this.prisma.pessoa.findUnique({
      where: { id: pessoaId },
      select: { nome: true },
    });
  }

  buscarOrientador(pessoaId: number) {
    return this.prisma.orientador.findUnique({
      where: { pessoaId },
      select: { limiteOrientandos: true, pessoa: { select: { ativo: true } } },
    });
  }

  // O TCC e o vinculo com o orientador sao criados na mesma transacao.
  // A linha do orientador fica travada ate o fim, para dois alunos nao
  // ocuparem a ultima vaga ao mesmo tempo. Retorna null se nao houver vaga.
  criarSeHouverVaga(d: DadosNovoTcc, limiteOrientandos: number) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM "Orientador" WHERE "pessoaId" = ${d.orientadorId} FOR UPDATE`;

      const ocupadas = await tx.vinculoOrientacao.count({
        where: { orientadorId: d.orientadorId, ativo: true },
      });
      if (ocupadas >= limiteOrientandos) return null;

      return tx.tcc.create({
        data: {
          titulo: d.titulo,
          resumo: d.resumo,
          areaPesquisa: d.areaPesquisa,
          alunoId: d.alunoId,
          vinculos: { create: { orientadorId: d.orientadorId } },
          etapas: { create: ETAPAS_PADRAO.map((e) => ({ ...e })) },
        
        },
        include: INCLUDE_TCC,
      });
    });
  }

  atualizar(id: number, dados: DadosAtualizacaoTcc) {
    return this.prisma.tcc.update({
      where: { id },
      data: dados,
      include: INCLUDE_TCC,
    });
  }

  listarOrientadores() {
    return this.prisma.pessoa.findMany({
      where: { papel: 'ORIENTADOR', ativo: true },
      orderBy: { nome: 'asc' },
      select: {
        id: true,
        nome: true,
        email: true,
        orientador: {
          select: {
            areaAtuacao: true,
            limiteOrientandos: true,
            _count: { select: { vinculos: { where: { ativo: true } } } },
          },
        },
      },
    });
  }
}

export type TccDetalhado = NonNullable<
  Awaited<ReturnType<TccRepository['buscarPorAluno']>>
>;
