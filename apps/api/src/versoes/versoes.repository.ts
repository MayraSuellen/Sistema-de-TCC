import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Decisao } from './dto/avaliar-versao.dto';
import type { TipoMaterial } from './versoes.regras';
import { motivoDeRecusaDoEnvio, statusDoTcc } from './versoes.regras';

const SELECT_ETAPA = {
  id: true,
  nome: true,
  tipo: true,
  ordem: true,
  status: true,
} as const;

const SELECT_VERSAO = {
  id: true,
  numero: true,
  etapa: { select: SELECT_ETAPA },
  observacoes: true,
  arquivoNome: true,
  arquivoTipo: true,
  arquivoTamanho: true,
  situacao: true,
  parecer: true,
  enviadaEm: true,
  avaliadaEm: true,
  avaliador: { select: { id: true, nome: true } },
} as const;

// Dono e orientador atual do TCC, para checar quem pode ver/avaliar
const SELECT_PARTICIPANTES = {
  id: true,
  titulo: true,
  status: true,
  alunoId: true,
  aluno: { select: { pessoa: { select: { id: true, nome: true } } } },
  vinculos: { where: { ativo: true }, select: { orientadorId: true } },
} as const;

// Etapa existente (pelo id) ou "outro material" (pelo nome, criada se nao existir)
export type DestinoDaVersao = { etapaId: number } | { nomeOutro: string };

export interface DadosNovaVersao {
  tccId: number;
  tipoMaterial: TipoMaterial;
  destino: DestinoDaVersao;
  observacoes: string | null;
  arquivoNome: string;
  arquivoTipo: string;
  arquivoTamanho: number;
  arquivoCaminho: string;
}

@Injectable()
export class VersoesRepository {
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

  // Todas as versoes do TCC, da mais recente para a mais antiga. O numero
  // conta dentro de cada etapa, entao a ordem vem da data de envio.
  listarDoTcc(tccId: number) {
    return this.prisma.versaoTcc.findMany({
      where: { tccId },
      orderBy: [{ enviadaEm: 'desc' }, { id: 'desc' }],
      select: SELECT_VERSAO,
    });
  }

  // Etapas com a versao mais recente de cada uma (a mais recente nunca e
  // "substituida": so as anteriores sao)
  listarEtapas(tccId: number) {
    return this.prisma.etapa.findMany({
      where: { tccId },
      orderBy: { ordem: 'asc' },
      select: {
        ...SELECT_ETAPA,
        _count: { select: { versoes: true } },
        versoes: {
          orderBy: { numero: 'desc' },
          take: 1,
          select: { id: true, numero: true, situacao: true, enviadaEm: true },
        },
      },
    });
  }

  buscarComTcc(id: number) {
    return this.prisma.versaoTcc.findUnique({
      where: { id },
      select: {
        ...SELECT_VERSAO,
        arquivoCaminho: true,
        tcc: { select: SELECT_PARTICIPANTES },
      },
    });
  }

  // Etapa pendente -> em andamento. Retorna false se a etapa nao e do TCC
  // ou nao estava pendente.
  async iniciarEtapa(tccId: number, etapaId: number) {
    const { count } = await this.prisma.etapa.updateMany({
      where: { id: etapaId, tccId, status: 'PENDENTE' },
      data: { status: 'EM_ANDAMENTO' },
    });
    return count > 0;
  }

  // Escolhe/cria a etapa, confere se ela aceita o envio, substitui a versao
  // pendente DAQUELA etapa, numera a nova e atualiza os status da etapa e do
  // TCC, tudo na mesma transacao. O TCC fica travado para dois envios (ou um
  // envio e uma avaliacao) do mesmo TCC nao se misturarem.
  criar(d: DadosNovaVersao) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM "Tcc" WHERE "id" = ${d.tccId} FOR UPDATE`;

      const destino = d.destino;
      let etapa =
        'nomeOutro' in destino
          ? await tx.etapa.findUnique({
              where: {
                tccId_nome: { tccId: d.tccId, nome: destino.nomeOutro },
              },
            })
          : await tx.etapa.findFirst({
              where: { id: destino.etapaId, tccId: d.tccId },
            });

      if (!etapa && 'nomeOutro' in destino) {
        const { _max } = await tx.etapa.aggregate({
          where: { tccId: d.tccId },
          _max: { ordem: true },
        });
        etapa = await tx.etapa.create({
          data: {
            tccId: d.tccId,
            nome: destino.nomeOutro,
            tipo: 'OUTRO',
            ordem: (_max.ordem ?? 0) + 1,
          },
        });
      }
      if (!etapa) return { resultado: 'ETAPA_NAO_ENCONTRADA' as const };

      const motivo = motivoDeRecusaDoEnvio(d.tipoMaterial, etapa);
      if (motivo) return { resultado: 'RECUSADA' as const, motivo };

      // So a versao pendente DESTA etapa vira substituida
      await tx.versaoTcc.updateMany({
        where: { etapaId: etapa.id, situacao: 'AGUARDANDO_REVISAO' },
        data: { situacao: 'SUBSTITUIDA' },
      });

      const ultima = await tx.versaoTcc.findFirst({
        where: { etapaId: etapa.id },
        orderBy: { numero: 'desc' },
        select: { numero: true },
      });

      // Enviar, ou reenviar apos uma correcao, sempre deixa a etapa em avaliacao
      await tx.etapa.update({
        where: { id: etapa.id },
        data: { status: 'EM_AVALIACAO' },
      });

      const versao = await tx.versaoTcc.create({
        data: {
          tccId: d.tccId,
          etapaId: etapa.id,
          numero: (ultima?.numero ?? 0) + 1,
          observacoes: d.observacoes,
          arquivoNome: d.arquivoNome,
          arquivoTipo: d.arquivoTipo,
          arquivoTamanho: d.arquivoTamanho,
          arquivoCaminho: d.arquivoCaminho,
        },
        select: SELECT_VERSAO,
      });

      const etapas = await tx.etapa.findMany({
        where: { tccId: d.tccId },
        select: { tipo: true, status: true },
      });
      await tx.tcc.update({
        where: { id: d.tccId },
        data: { status: statusDoTcc(etapas) },
      });

      return { resultado: 'OK' as const, versao };
    });
  }

  // Retorna null se a versao ja nao estava aguardando revisao
  avaliar(
    id: number,
    tccId: number,
    avaliadorId: number,
    decisao: Decisao,
    parecer: string | null,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM "Tcc" WHERE "id" = ${tccId} FOR UPDATE`;

      const { count } = await tx.versaoTcc.updateMany({
        where: { id, situacao: 'AGUARDANDO_REVISAO' },
        data: {
          situacao: decisao,
          parecer,
          avaliadorId,
          avaliadaEm: new Date(),
        },
      });
      if (count === 0) return null;

      // A decisao (APROVADA ou CORRECAO_SOLICITADA) vira o status da etapa
      const { etapaId } = await tx.versaoTcc.findUniqueOrThrow({
        where: { id },
        select: { etapaId: true },
      });
      await tx.etapa.update({
        where: { id: etapaId },
        data: { status: decisao },
      });

      const etapas = await tx.etapa.findMany({
        where: { tccId },
        select: { tipo: true, status: true },
      });
      await tx.tcc.update({
        where: { id: tccId },
        data: { status: statusDoTcc(etapas) },
      });

      return tx.versaoTcc.findUniqueOrThrow({
        where: { id },
        select: SELECT_VERSAO,
      });
    });
  }
}

export type TccParticipantes = NonNullable<
  Awaited<ReturnType<VersoesRepository['buscarTcc']>>
>;
export type Versao = Awaited<
  ReturnType<VersoesRepository['listarDoTcc']>
>[number];