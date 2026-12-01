import { Injectable } from '@nestjs/common';
import type { Papel, TipoAviso } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';

export interface NovoAviso {
  tipo: TipoAviso;
  titulo: string;
  mensagem?: string;
  link?: string;
}

const LIMITE_LISTAGEM = 50;

@Injectable()
export class AvisosRepository {
  constructor(private readonly prisma: PrismaService) {}

  criarParaVarios(destinatarioIds: number[], aviso: NovoAviso) {
    return this.prisma.aviso.createMany({
      data: destinatarioIds.map((destinatarioId) => ({
        ...aviso,
        destinatarioId,
      })),
    });
  }

  async idsAtivosPorPapel(papeis: Papel[]) {
    const pessoas = await this.prisma.pessoa.findMany({
      where: { ativo: true, papel: { in: papeis } },
      select: { id: true },
    });
    return pessoas.map((p) => p.id);
  }

  async emailsAtivos(ids: number[]) {
    const pessoas = await this.prisma.pessoa.findMany({
      where: { id: { in: ids }, ativo: true },
      select: { email: true },
    });
    return pessoas.map((p) => p.email);
  }

  listar(destinatarioId: number) {
    return this.prisma.aviso.findMany({
      where: { destinatarioId },
      orderBy: { criadoEm: 'desc' },
      take: LIMITE_LISTAGEM,
      select: {
        id: true,
        tipo: true,
        titulo: true,
        mensagem: true,
        link: true,
        lidoEm: true,
        criadoEm: true,
      },
    });
  }

  contarNaoLidos(destinatarioId: number) {
    return this.prisma.aviso.count({
      where: { destinatarioId, lidoEm: null },
    });
  }

  // updateMany com o destinatario no filtro: ninguem marca aviso de outra pessoa
  marcarLido(destinatarioId: number, id: number) {
    return this.prisma.aviso.updateMany({
      where: { id, destinatarioId, lidoEm: null },
      data: { lidoEm: new Date() },
    });
  }

  marcarTodosLidos(destinatarioId: number) {
    return this.prisma.aviso.updateMany({
      where: { destinatarioId, lidoEm: null },
      data: { lidoEm: new Date() },
    });
  }
}
