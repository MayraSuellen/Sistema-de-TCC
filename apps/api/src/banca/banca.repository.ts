import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { motivoDeBloqueioDoEnvio } from './banca.regras';

const SELECT_TCC = {
  id: true,
  titulo: true,
  alunoId: true,
  aluno: {
    select: {
      pessoa: {
        select: { id: true, nome: true },
      },
    },
  },
  vinculos: {
    where: { ativo: true },
    select: { orientadorId: true },
  },
} as const;

const SELECT_BANCA = {
  id: true,
  protocolo: true,
  enviadaEm: true,
  mediaFinal: true,
  resultado: true,
  encerradaEm: true,
  tcc: {
    select: {
      id: true,
      titulo: true,
      aluno: {
        select: {
          pessoa: { select: { nome: true } },
        },
      },
    },
  },
  remetente: {
    select: { id: true, nome: true, papel: true },
  },
  versao: {
    select: {
      id: true,
      numero: true,
      arquivoNome: true,
      arquivoTamanho: true,
    },
  },
  membros: {
    select: {
      nota: true,
      comentario: true,
      avaliadoEm: true,
      avaliador: {
        select: {
          id: true,
          nome: true,
          avaliador: {
            select: {
              instituicao: true,
              areaAtuacao: true,
            },
          },
        },
      },
    },
  },
} as const;

export interface DadosEnvioBanca {
  tccId: number;
  remetenteId: number;
  versaoId: number;
  avaliadorIds: number[];
  ano: number;
}

@Injectable()
export class BancaRepository {
  constructor(private readonly prisma: PrismaService) {}

  buscarTcc(tccId: number) {
    return this.prisma.tcc.findUnique({
      where: { id: tccId },
      select: SELECT_TCC,
    });
  }

  buscarTccDoAluno(alunoId: number) {
    return this.prisma.tcc.findUnique({
      where: { alunoId },
      select: SELECT_TCC,
    });
  }

  buscarBanca(tccId: number) {
    return this.prisma.banca.findUnique({
      where: { tccId },
      select: SELECT_BANCA,
    });
  }

  etapaCompleto(tccId: number) {
    return this.prisma.etapa.findFirst({
      where: { tccId, tipo: 'TCC_COMPLETO' },
      select: { id: true, status: true },
    });
  }

  listarDoAvaliador(avaliadorId: number) {
    return this.prisma.banca.findMany({
      where: {
        membros: {
          some: { avaliadorId },
        },
      },
      orderBy: { enviadaEm: 'desc' },
      select: {
        id: true,
        protocolo: true,
        enviadaEm: true,
        encerradaEm: true,
        resultado: true,
        membros: {
          where: { avaliadorId },
          select: {
            nota: true,
            comentario: true,
            avaliadoEm: true,
          },
        },
        tcc: {
          select: {
            id: true,
            titulo: true,
            resumo: true,
            areaPesquisa: true,
            aluno: {
              select: {
                pessoa: {
                  select: { nome: true },
                },
              },
            },
          },
        },
        versao: {
          select: {
            id: true,
            numero: true,
            arquivoNome: true,
            arquivoTamanho: true,
          },
        },
      },
    });
  }

  async idsDosCoordenadores() {
    const pessoas = await this.prisma.pessoa.findMany({
      where: { papel: 'COORDENADOR', ativo: true },
      select: { id: true },
    });

    return pessoas.map((p) => p.id);
  }
  listarAvaliadores() {
    return this.prisma.pessoa.findMany({
      where: {
        papel: 'AVALIADOR',
        ativo: true,
      },
      select: {
        id: true,
        nome: true,
        avaliador: {
          select: {
            areaAtuacao: true,
            instituicao: true,
          },
        },
      },
      orderBy: {
        nome: 'asc',
      },
    });
  }

  enviar(d: DadosEnvioBanca) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT 1 FROM "Tcc" WHERE "id" = ${d.tccId} FOR UPDATE
      `;

      const existente = await tx.banca.findUnique({
        where: { tccId: d.tccId },
        select: SELECT_BANCA,
      });

      if (existente) {
        return {
          resultado: 'JA_ENVIADA' as const,
          banca: existente,
        };
      }

      const etapa = await tx.etapa.findFirst({
        where: { tccId: d.tccId, tipo: 'TCC_COMPLETO' },
        select: { id: true, status: true },
      });

      const motivo = motivoDeBloqueioDoEnvio(etapa);

      if (!etapa || motivo) {
        return {
          resultado: 'BLOQUEADO' as const,
          motivo: motivo ?? 'Este TCC não tem a etapa "TCC completo".',
        };
      }

      // Confere se a versão escolhida pertence ao TCC e à etapa correta.
      const versao = await tx.versaoTcc.findFirst({
        where: {
          id: d.versaoId,
          tccId: d.tccId,
          etapaId: etapa.id,
          situacao: 'APROVADA',
        },
        select: { id: true },
      });

      if (!versao) {
        return {
          resultado: 'BLOQUEADO' as const,
          motivo: 'A versão selecionada não pertence ao TCC completo aprovado.',
        };
      }

      const validos = await tx.pessoa.count({
        where: {
          id: { in: d.avaliadorIds },
          papel: 'AVALIADOR',
          ativo: true,
        },
      });

      if (validos !== d.avaliadorIds.length) {
        return { resultado: 'AVALIADOR_INVALIDO' as const };
      }

      const banca = await tx.banca.create({
        data: {
          protocolo: `BANCA-${d.ano}-${String(d.tccId).padStart(4, '0')}`,
          tccId: d.tccId,
          versaoId: versao.id,
          remetenteId: d.remetenteId,
          membros: {
            create: d.avaliadorIds.map((avaliadorId) => ({
              avaliadorId,
            })),
          },
        },
        select: SELECT_BANCA,
      });

      return {
        resultado: 'OK' as const,
        banca,
      };
    });
  }

  async avaliar(
    bancaId: number,
    avaliadorId: number,
    nota: number,
    comentario?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      // Serializa as avaliações para evitar fechamento simultâneo.
      await tx.$queryRaw`
        SELECT 1 FROM "Banca" WHERE "id" = ${bancaId} FOR UPDATE
      `;

      const banca = await tx.banca.findUnique({
        where: { id: bancaId },
        select: {
          id: true,
          encerradaEm: true,
        },
      });

      if (!banca) {
        return { resultado: 'NAO_ENCONTRADA' as const };
      }

      if (banca.encerradaEm) {
        return { resultado: 'ENCERRADA' as const };
      }

      const membro = await tx.bancaMembro.findUnique({
        where: {
          bancaId_avaliadorId: {
            bancaId,
            avaliadorId,
          },
        },
        select: { id: true },
      });

      if (!membro) {
        return { resultado: 'NAO_E_AVALIADOR' as const };
      }

      await tx.bancaMembro.update({
        where: { id: membro.id },
        data: {
          nota,
          comentario: comentario ?? null,
          avaliadoEm: new Date(),
        },
      });

      const membros = await tx.bancaMembro.findMany({
        where: { bancaId },
        select: { nota: true },
      });

      const todasAvaliadas = membros.every((m) => m.nota !== null);

      if (!todasAvaliadas) {
        return { resultado: 'AGUARDANDO' as const };
      }

      const soma = membros.reduce((total, m) => total + (m.nota ?? 0), 0);

      // Trunca a média em duas casas decimais.
      const mediaFinal = Math.floor((soma / membros.length) * 100) / 100;

      const resultadoFinal = mediaFinal >= 7 ? 'APROVADA' : 'REPROVADA';

      await tx.banca.update({
        where: { id: bancaId },
        data: {
          mediaFinal,
          resultado: resultadoFinal,
          encerradaEm: new Date(),
        },
      });

      return {
        resultado: 'CONCLUIDA' as const,
        mediaFinal,
        resultadoFinal,
      };
    });
  }

  buscarResultadoDetalhado(tccId: number) {
    return this.prisma.banca.findUnique({
      where: { tccId },
      select: SELECT_BANCA,
    });
  }

  async avaliadorPodeAbrir(versaoId: number, avaliadorId: number) {
    const total = await this.prisma.bancaMembro.count({
      where: {
        avaliadorId,
        banca: { versaoId },
      },
    });

    return total > 0;
  }
}

export type TccDaBanca = NonNullable<
  Awaited<ReturnType<BancaRepository['buscarTcc']>>
>;

export type BancaDetalhada = NonNullable<
  Awaited<ReturnType<BancaRepository['buscarBanca']>>
>;
