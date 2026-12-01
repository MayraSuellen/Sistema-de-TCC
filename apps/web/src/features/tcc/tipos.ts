import type { TccStatus } from "@flowtcc/shared";
import type { SituacaoVersao } from "@/features/entregas/tipos";
import type { SituacaoPrazo, TipoMarco } from "@/features/prazos/tipos";

export interface PessoaResumo {
  id: number;
  nome: string;
  email: string;
}

export interface Tcc {
  id: number;
  titulo: string;
  resumo: string;
  areaPesquisa: string;
  status: TccStatus;
  dataInicio: string;
  orientadorAtual: (PessoaResumo & { areaAtuacao: string }) | null;
}

export interface OrientadorDisponivel extends PessoaResumo {
  areaAtuacao: string | null;
  vagasDisponiveis: number;
}

export interface Orientando {
  id: number;
  titulo: string;
  status: TccStatus;
  aluno: PessoaResumo & {
    matricula: string;
    periodo: number;
    telefone: string | null;
  };
  proximoPrazo: {
    tipo: TipoMarco;
    dataLimite: string;
    situacao: SituacaoPrazo;
    diasRestantes: number;
  } | null;
  ultimaVersao: {
    id: number;
    numero: number;
    etapa: { id: number; nome: string };
    situacao: SituacaoVersao;
  } | null;
  // Etapas esperando o orientador (pode haver mais de uma ao mesmo tempo)
  etapasEmAvaliacao: { id: number; nome: string }[];
}

type Tom = "sucesso" | "alerta" | "perigo" | "neutro";

export const STATUS_TCC: Record<TccStatus, { rotulo: string; tom: Tom }> = {
  EM_DESENVOLVIMENTO: { rotulo: "Em andamento", tom: "neutro" },
  PRONTO_PARA_REVISAO: { rotulo: "Pronto p/ revisão", tom: "alerta" },
  SOLICITADA_CORRECAO: { rotulo: "Correção solicitada", tom: "perigo" },
  ENTREGA_CONCLUIDA: { rotulo: "Entrega aprovada", tom: "sucesso" },
};

export const CHAVE_MEU_TCC = ["tcc", "meu"] as const;
export const CHAVE_ORIENTANDOS = ["tcc", "orientandos"] as const;

export interface TccResumo {
  id: number;
  titulo: string;
  status: TccStatus;
  aluno: { id: number; nome: string; matricula: string };
  orientadorAtual: { id: number; nome: string } | null;
}

export interface Orientacao {
  id: number;
  ativo: boolean;
  dataInicio: string;
  dataFim: string | null;
  motivoEncerramento: string | null;
  orientador: { id: number; nome: string };
}

export const CHAVE_TODOS_TCCS = ["tcc", "todos"] as const;
