import { BadRequestException } from '@nestjs/common';
import type { StatusEtapa } from '../generated/prisma/enums';

// Regras do envio do TCC a banca avaliadora, sem dependencia de banco
// (para poderem ser testadas isoladas).

export const MAX_AVALIADORES = 3;

// Uma banca por TCC, entao o protocolo e fixo: BANCA-2026-0007
export function protocoloDaBanca(ano: number, tccId: number) {
  return `BANCA-${ano}-${String(tccId).padStart(4, '0')}`;
}

// Tira repetidos e confere a quantidade (de 1 a 3 avaliadores)
export function escolherAvaliadores(ids: number[] | undefined): number[] {
  const unicos = [...new Set(ids ?? [])];
  if (unicos.length === 0) {
    throw new BadRequestException('Escolha pelo menos um avaliador');
  }
  if (unicos.length > MAX_AVALIADORES) {
    throw new BadRequestException(
      `A banca pode ter no máximo ${MAX_AVALIADORES} avaliadores.`,
    );
  }
  return unicos;
}

// Motivo pelo qual o TCC ainda nao pode ir para a banca, ou null se pode.
// O orientador precisa ter aprovado a etapa "TCC completo".
export function motivoDeBloqueioDoEnvio(
  etapaCompleto: { status: StatusEtapa } | null,
): string | null {
  if (!etapaCompleto) return 'Este TCC não tem a etapa "TCC completo".';
  if (etapaCompleto.status !== 'APROVADA') {
    return 'O orientador ainda precisa aprovar o TCC completo';
  }
  return null;
}

// "15/11/2026 às 14:03", no horario de Brasilia
export function formatarDataHora(data: Date) {
  return data
    .toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    .replace(', ', ' às ');
}
