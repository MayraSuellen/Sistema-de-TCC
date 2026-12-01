export type SituacaoReuniao =
  | "MARCADA"
  | "AGUARDANDO_ATA"
  | "REALIZADA"
  | "CANCELADA";

export type FormatoReuniao = "ONLINE" | "PRESENCIAL";

export interface Reuniao {
  id: number;
  pauta: string;
  inicio: string;
  duracaoMin: number;
  formato: FormatoReuniao;
  local: string | null;
  ata: string | null;
  ataEm: string | null;
  canceladaEm: string | null;
  criadaEm: string;
  situacao: SituacaoReuniao;
  autor: { id: number; nome: string };
  ataAutor: { id: number; nome: string } | null;
}

export interface ReunioesDoTcc {
  tcc: { id: number; titulo: string; aluno: { id: number; nome: string } };
  reunioes: Reuniao[];
}

export interface NovaReuniao {
  tccId?: number;
  pauta: string;
  inicio: string;
  duracaoMin: number;
  formato: FormatoReuniao;
  local?: string;
  ata?: string;
}

type Tom = "sucesso" | "alerta" | "perigo" | "neutro";

export const SITUACAO_REUNIAO: Record<SituacaoReuniao, { rotulo: string; tom: Tom }> = {
  MARCADA: { rotulo: "Marcada", tom: "sucesso" },
  AGUARDANDO_ATA: { rotulo: "Sem ata", tom: "alerta" },
  REALIZADA: { rotulo: "Realizada", tom: "neutro" },
  CANCELADA: { rotulo: "Cancelada", tom: "perigo" },
};

export const NOME_FORMATO: Record<FormatoReuniao, string> = {
  ONLINE: "Online",
  PRESENCIAL: "Presencial",
};

export const DURACOES = [30, 45, 60, 90] as const;
