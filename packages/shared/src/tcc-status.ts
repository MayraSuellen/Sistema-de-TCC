/**
 * Status possíveis de um TCC no FlowTCC.
 * Precisa bater com o enum StatusTcc do schema do Prisma (apps/api/prisma/schema.prisma),
 * que é o valor que a API devolve.
 */
export const TCC_STATUS = [
  "EM_DESENVOLVIMENTO",
  "PRONTO_PARA_REVISAO",
  "SOLICITADA_CORRECAO",
  "ENTREGA_CONCLUIDA",
] as const;

export type TccStatus = (typeof TCC_STATUS)[number];
