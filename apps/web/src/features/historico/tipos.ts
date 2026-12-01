import type { TccStatus } from "@flowtcc/shared";
import type { Orientacao } from "@/features/tcc/tipos";

export type TipoEvento =
  | "TCC_CADASTRADO"
  | "ORIENTACAO_INICIADA"
  | "ORIENTACAO_ENCERRADA"
  | "VERSAO_ENVIADA"
  | "VERSAO_AVALIADA"
  | "PRAZO_CUMPRIDO"
  | "REUNIAO";

export interface Evento {
  tipo: TipoEvento;
  data: string;
  titulo: string;
  detalhe: string | null;
  orientador: string | null;
}

export interface HistoricoTcc {
  tcc: {
    id: number;
    titulo: string;
    resumo: string;
    areaPesquisa: string;
    status: TccStatus;
    dataInicio: string;
    aluno: {
      id: number;
      nome: string;
      email: string;
      matricula: string;
      curso: string;
      periodo: number;
      telefone: string | null;
    };
  };
  orientacoes: Orientacao[];
  somenteLeitura: boolean;
  eventos: Evento[];
}

export interface OrientacaoAnterior {
  id: number;
  titulo: string;
  status: TccStatus;
  aluno: { id: number; nome: string };
  orienteiAte: string | null;
  orientadorAtual: string | null;
}

// Cor do marcador de cada tipo na linha do tempo
export const COR_EVENTO: Record<TipoEvento, string> = {
  TCC_CADASTRADO: "bg-sapphire",
  ORIENTACAO_INICIADA: "bg-flow-green",
  ORIENTACAO_ENCERRADA: "bg-slate-400",
  VERSAO_ENVIADA: "bg-flow-orange",
  VERSAO_AVALIADA: "bg-flow-green",
  PRAZO_CUMPRIDO: "bg-flow-green",
  REUNIAO: "bg-sapphire",
};

export const NOME_EVENTO: Record<TipoEvento, string> = {
  TCC_CADASTRADO: "Cadastro",
  ORIENTACAO_INICIADA: "Orientação",
  ORIENTACAO_ENCERRADA: "Orientação",
  VERSAO_ENVIADA: "Entrega",
  VERSAO_AVALIADA: "Avaliação",
  PRAZO_CUMPRIDO: "Prazo",
  REUNIAO: "Reunião",
};
