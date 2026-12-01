import { Injectable } from '@nestjs/common';
import type { TipoMarco } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';

const SELECT_PRAZO = {
  id: true,
  tipo: true,
  dataLimite: true,
  descricao: true,
  concluidoEm: true,
  tccId: true,
  tcc: {
    select: {
      titulo: true,
      aluno: { select: { pessoa: { select: { id: true, nome: true } } } },
    },
  },
} as const;

export interface DadosPrazo {
  tipo?: TipoMarco;
  dataLimite?: Date;
  descricao?: string | null;
  concluidoEm?: Date | null;
}

// Filtro de visibilidade: prazos gerais e/ou os de alguns TCCs
export interface FiltroPrazos {
  todos?: boolean;
  incluirGerais: boolean;
  tccIds: number[];
}

@Injectable()
export class PrazosRepository {
  constructor(private readonly prisma: PrismaService) {}

  listar(filtro: FiltroPrazos) {
    const ou = [
      ...(filtro.incluirGerais ? [{ tccId: null }] : []),
      ...(filtro.tccIds.length ? [{ tccId: { in: filtro.tccIds } }] : []),
    ];
    if (!filtro.todos && ou.length === 0) return Promise.resolve([]);

    return this.prisma.prazo.findMany({
      where: filtro.todos ? {} : { OR: ou },
      orderBy: [{ dataLimite: 'asc' }, { id: 'asc' }],
      select: SELECT_PRAZO,
    });
  }

  buscarPorId(id: number) {
    return this.prisma.prazo.findUnique({
      where: { id },
      select: SELECT_PRAZO,
    });
  }

  existeMarcoExclusivo(tccId: number, tipo: TipoMarco, excetoId?: number) {
    return this.prisma.prazo.findFirst({
      where: {
        tccId,
        tipo,
        ...(excetoId !== undefined && { id: { not: excetoId } }),
      },
      select: { id: true },
    });
  }

  criar(
    dados: DadosPrazo & { tipo: TipoMarco; dataLimite: Date },
    tccId: number | null,
    criadoPorId: number,
  ) {
    return this.prisma.prazo.create({
      data: { ...dados, tccId, criadoPorId },
      select: SELECT_PRAZO,
    });
  }

  atualizar(id: number, dados: DadosPrazo) {
    return this.prisma.prazo.update({
      where: { id },
      data: dados,
      select: SELECT_PRAZO,
    });
  }

  remover(id: number) {
    return this.prisma.prazo.delete({ where: { id } });
  }
}

export type PrazoDetalhado = NonNullable<
  Awaited<ReturnType<PrazosRepository['buscarPorId']>>
>;
