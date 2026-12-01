export type TipoMarco = "QUALIFICACAO" | "ENTREGA_PARCIAL" | "DEFESA";
export type SituacaoPrazo = "CUMPRIDO" | "ATRASADO" | "PROXIMO" | "EM_DIA";

export interface Prazo {
  id: number;
  tipo: TipoMarco;
  dataLimite: string;
  descricao: string | null;
  geral: boolean;
  tcc: {
    id: number;
    titulo: string;
    aluno: { id: number; nome: string };
  } | null;
  situacao: SituacaoPrazo;
  diasRestantes: number;
}

export const NOME_MARCO: Record<TipoMarco, string> = {
  QUALIFICACAO: "Qualificação",
  ENTREGA_PARCIAL: "Entrega parcial",
  DEFESA: "Defesa",
};

export const SITUACAO_PRAZO: Record<
  SituacaoPrazo,
  { rotulo: string; tom: "sucesso" | "alerta" | "perigo" | "neutro" }
> = {
  CUMPRIDO: { rotulo: "Cumprido", tom: "sucesso" },
  ATRASADO: { rotulo: "Atrasado", tom: "perigo" },
  PROXIMO: { rotulo: "Próximo", tom: "alerta" },
  EM_DIA: { rotulo: "Em dia", tom: "neutro" },
};

export const CHAVE_PRAZOS = ["prazos"] as const;
