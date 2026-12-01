import { Injectable } from '@nestjs/common';
import type { FormatoReuniao } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';

const SELECT_REUNIAO = {
  id: true,
  pauta: true,
  inicio: true,
  duracaoMin: true,
  formato: true,
  local: true,
  ata: true,
  ataEm: true,
  canceladaEm: true,
  criadaEm: true,
  tccId: true,
  autor: { select: { id: true, nome: true } },
  ataAutor: { select: { id: true, nome: true } },
} as const;

// Aluno e todos os orientadores que ja passaram pelo TCC (o atual tem ativo = true)
const SELECT_PARTICIPANTES = {
  id: true,
  titulo: true,
  alunoId: true,
  aluno: { select: { pessoa: { select: { id: true, nome: true } } } },
  vinculos: { select: { orientadorId: true, ativo: true } },
} as const;

// Chave do lock de agenda por orientador (pg_advisory_xact_lock)
const LOCK_AGENDA_ORIENTADOR = 6001;
// Margem para achar reunioes que comecaram antes e ainda estao rolando
const JANELA_MAX_MS = 24 * 60 * 60 * 1000;

export interface DadosNovaReuniao {
  tccId: number;
  autorId: number;
  pauta: string;
  inicio: Date;
  duracaoMin: number;
  formato: FormatoReuniao;
  local: string | null;
  ata: string | null;
}
export type ResultadoMarcacao =
  { conflito: true } | { conflito: false; reuniao: Reuniao };

@Injectable()
export class ReunioesRepository {
  constructor(private readonly prisma: PrismaService) {}

  buscarTcc(tccId: number) {
    return this.prisma.tcc.findUnique({
      where: { id: tccId },
      select: SELECT_PARTICIPANTES,
    });
  }

  buscarTccDoAluno(alunoId: number) {
    return this.prisma.tcc.findUnique({
      where: { alunoId },
      select: SELECT_PARTICIPANTES,
    });
  }

  buscarNome(pessoaId: number) {
    return this.prisma.pessoa.findUnique({
      where: { id: pessoaId },
      select: { nome: true },
    });
  }

  listarDoTcc(tccId: number) {
    return this.prisma.reuniao.findMany({
      where: { tccId },
      orderBy: { inicio: 'desc' },
      select: SELECT_REUNIAO,
    });
  }

  buscar(id: number) {
    return this.prisma.reuniao.findUnique({
      where: { id },
      select: { ...SELECT_REUNIAO, tcc: { select: SELECT_PARTICIPANTES } },
    });
  }

  criar(d: DadosNovaReuniao) {
    return this.prisma.reuniao.create({
      data: {
        tccId: d.tccId,
        autorId: d.autorId,
        pauta: d.pauta,
        inicio: d.inicio,
        duracaoMin: d.duracaoMin,
        formato: d.formato,
        local: d.local,
        ata: d.ata,
        ataEm: d.ata ? new Date() : null,
        ataAutorId: d.ata ? d.autorId : null,
      },
      select: SELECT_REUNIAO,
    });
  }
  // Marca a reuniao so se o orientador estiver livre. Tudo na mesma transacao:
  // o lock serializa as marcacoes do orientador, entao dois alunos ao mesmo
  // tempo nao passam os dois pela checagem.
  criarSeHorarioLivre(
    d: DadosNovaReuniao,
    orientadorId: number | null,
  ): Promise<ResultadoMarcacao> {
    return this.prisma.$transaction(async (tx) => {
      if (orientadorId !== null) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${LOCK_AGENDA_ORIENTADOR}::int, ${orientadorId}::int)`;

        const fim = new Date(d.inicio.getTime() + d.duracaoMin * 60_000);
        const candidatas = await tx.reuniao.findMany({
          where: {
            canceladaEm: null,
            inicio: {
              gt: new Date(d.inicio.getTime() - JANELA_MAX_MS),
              lt: fim,
            },
            tcc: { vinculos: { some: { orientadorId, ativo: true } } },
          },
          select: { inicio: true, duracaoMin: true },
        });

        // inicio existente < novo fim (filtrado acima) e fim existente > novo inicio
        const conflito = candidatas.some(
          (r) =>
            r.inicio.getTime() + r.duracaoMin * 60_000 > d.inicio.getTime(),
        );
        if (conflito) return { conflito: true as const };
      }

      const reuniao = await tx.reuniao.create({
        data: {
          tccId: d.tccId,
          autorId: d.autorId,
          pauta: d.pauta,
          inicio: d.inicio,
          duracaoMin: d.duracaoMin,
          formato: d.formato,
          local: d.local,
          ata: d.ata,
          ataEm: d.ata ? new Date() : null,
          ataAutorId: d.ata ? d.autorId : null,
        },
        select: SELECT_REUNIAO,
      });
      return { conflito: false as const, reuniao };
    });
  }

  registrarAta(id: number, autorId: number, ata: string) {
    return this.prisma.reuniao.update({
      where: { id },
      data: { ata, ataEm: new Date(), ataAutorId: autorId },
      select: SELECT_REUNIAO,
    });
  }

  // So cancela se ainda nao foi cancelada (dois cliques ao mesmo tempo)
  async cancelar(id: number) {
    const { count } = await this.prisma.reuniao.updateMany({
      where: { id, canceladaEm: null },
      data: { canceladaEm: new Date() },
    });
    return count > 0;
  }
}

export type TccParticipantes = NonNullable<
  Awaited<ReturnType<ReunioesRepository['buscarTcc']>>
>;
export type Reuniao = Awaited<ReturnType<ReunioesRepository['criar']>>;
