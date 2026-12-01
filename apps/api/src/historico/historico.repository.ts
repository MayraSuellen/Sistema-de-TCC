import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class HistoricoRepository {
  constructor(private readonly prisma: PrismaService) {}

  idDoTccDoAluno(alunoId: number) {
    return this.prisma.tcc.findUnique({
      where: { alunoId },
      select: { id: true },
    });
  }

  // Tudo o que pertence ao TCC; nada depende do orientador atual
  buscarCompleto(tccId: number) {
    return this.prisma.tcc.findUnique({
      where: { id: tccId },
      select: {
        id: true,
        titulo: true,
        resumo: true,
        areaPesquisa: true,
        status: true,
        dataInicio: true,
        alunoId: true,
        aluno: {
          select: {
            matricula: true,
            curso: true,
            periodo: true,
            pessoa: {
              select: { id: true, nome: true, email: true, telefone: true },
            },
          },
        },
        vinculos: {
          orderBy: { id: 'asc' },
          select: {
            id: true,
            ativo: true,
            dataInicio: true,
            dataFim: true,
            motivoEncerramento: true,
            orientadorId: true,
            orientador: { select: { pessoa: { select: { nome: true } } } },
          },
        },
        versoes: {
          select: {
            numero: true,
            etapa: { select: { nome: true } },
            observacoes: true,
            situacao: true,
            parecer: true,
            enviadaEm: true,
            avaliadaEm: true,
            avaliador: { select: { nome: true } },
          },
        },
        prazos: {
          select: { tipo: true, descricao: true, concluidoEm: true },
        },
        reunioes: {
          select: { pauta: true, inicio: true, ata: true, canceladaEm: true },
        },
      },
    });
  }

  // TCCs que o orientador ja orientou e hoje estao com outro professor
  listarOrientacoesAnteriores(orientadorId: number) {
    return this.prisma.tcc.findMany({
      where: {
        vinculos: {
          some: { orientadorId, ativo: false },
          none: { orientadorId, ativo: true },
        },
      },
      orderBy: { aluno: { pessoa: { nome: 'asc' } } },
      select: {
        id: true,
        titulo: true,
        status: true,
        aluno: { select: { pessoa: { select: { id: true, nome: true } } } },
        vinculos: {
          where: { OR: [{ ativo: true }, { orientadorId }] },
          orderBy: { id: 'desc' },
          select: {
            ativo: true,
            dataFim: true,
            orientadorId: true,
            orientador: { select: { pessoa: { select: { nome: true } } } },
          },
        },
      },
    });
  }
}

export type TccCompleto = NonNullable<
  Awaited<ReturnType<HistoricoRepository['buscarCompleto']>>
>;
