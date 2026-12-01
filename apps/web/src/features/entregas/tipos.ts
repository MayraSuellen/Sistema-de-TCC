import type { TccStatus } from "@flowtcc/shared";

export type TipoEtapa = "CAPITULO" | "TCC_COMPLETO" | "OUTRO";

export type StatusEtapa =
  | "PENDENTE"
  | "EM_ANDAMENTO"
  | "EM_AVALIACAO"
  | "CORRECAO_SOLICITADA"
  | "APROVADA";

// O que o aluno escolhe no formulario ao enviar um material
export type TipoMaterial = "CAPITULO" | "TCC_COMPLETO" | "CORRECAO" | "OUTRO";

export type SituacaoVersao =
  "AGUARDANDO_REVISAO" | "CORRECAO_SOLICITADA" | "APROVADA" | "SUBSTITUIDA";

export interface EtapaResumo {
  id: number;
  nome: string;
  tipo: TipoEtapa;
  ordem: number;
  status: StatusEtapa;
}

export interface Versao {
  id: number;
  numero: number; // conta dentro da etapa (v1, v2...)
  etapa: EtapaResumo;
  observacoes: string | null;
  arquivoNome: string;
  arquivoTipo: string;
  arquivoTamanho: number;
  situacao: SituacaoVersao;
  parecer: string | null;
  enviadaEm: string;
  avaliadaEm: string | null;
  avaliador: { id: number; nome: string } | null;
}

export interface EtapaDoTcc extends EtapaResumo {
  _count: { versoes: number };
  // So a versao mais recente da etapa
  versoes: {
    id: number;
    numero: number;
    situacao: SituacaoVersao;
    enviadaEm: string;
  }[];
}

export interface EntregasDoTcc {
  tcc: {
    id: number;
    titulo: string;
    status: TccStatus;
    aluno: { id: number; nome: string };
  };
  etapas: EtapaDoTcc[];
  versoes: Versao[];
}

type Tom = "sucesso" | "alerta" | "perigo" | "neutro";

export const STATUS_ETAPA: Record<
  StatusEtapa,
  { rotulo: string; tom: Tom; circulo: string }
> = {
  PENDENTE: {
    rotulo: "Pendente",
    tom: "neutro",
    circulo: "bg-slate-200 text-slate-600",
  },
  EM_ANDAMENTO: {
    rotulo: "Em andamento",
    tom: "neutro",
    circulo: "bg-slate-500 text-white",
  },
  EM_AVALIACAO: {
    rotulo: "Em avaliação",
    tom: "alerta",
    circulo: "bg-flow-orange text-white",
  },
  CORRECAO_SOLICITADA: {
    rotulo: "Correção solicitada",
    tom: "perigo",
    circulo: "bg-flow-red text-white",
  },
  APROVADA: {
    rotulo: "Aprovada",
    tom: "sucesso",
    circulo: "bg-flow-green text-white",
  },
};

export const SITUACAO_VERSAO: Record<
  SituacaoVersao,
  { rotulo: string; tom: Tom; cor: string }
> = {
  AGUARDANDO_REVISAO: {
    rotulo: "Em avaliação",
    tom: "alerta",
    cor: "bg-flow-orange",
  },
  CORRECAO_SOLICITADA: {
    rotulo: "Correção solicitada",
    tom: "perigo",
    cor: "bg-flow-red",
  },
  APROVADA: { rotulo: "Aprovada", tom: "sucesso", cor: "bg-flow-green" },
  SUBSTITUIDA: { rotulo: "Substituída", tom: "neutro", cor: "bg-slate-300" },
};

export const TIPOS_MATERIAL: { valor: TipoMaterial; rotulo: string }[] = [
  { valor: "CAPITULO", rotulo: "Parte ou capítulo do TCC" },
  { valor: "TCC_COMPLETO", rotulo: "TCC completo" },
  { valor: "CORRECAO", rotulo: "Versão com correções solicitadas" },
  { valor: "OUTRO", rotulo: "Outro material" },
];

// Os cards e o progresso contam so as etapas do TCC; "outro material" fica de fora
export function resumoDasEtapas(etapas: EtapaDoTcc[]) {
  const principais = etapas.filter((e) => e.tipo !== "OUTRO");
  const conta = (...status: StatusEtapa[]) =>
    principais.filter((e) => status.includes(e.status)).length;
  const aprovadas = conta("APROVADA");
  return {
    total: principais.length,
    aprovadas,
    emAvaliacao: conta("EM_AVALIACAO"),
    correcoes: conta("CORRECAO_SOLICITADA"),
    aFazer: conta("PENDENTE", "EM_ANDAMENTO"),
    percentual: principais.length
      ? Math.round((aprovadas / principais.length) * 100)
      : 0,
  };
}

// Margem para o overhead multipart dentro do limite de 4,5 MB da Vercel.
export const TAMANHO_MAXIMO = 4 * 1024 * 1024;
export const EXTENSOES_ACEITAS = [".pdf", ".docx"];

export function formatarTamanho(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}
