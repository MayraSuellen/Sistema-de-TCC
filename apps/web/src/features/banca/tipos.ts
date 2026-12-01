export interface Avaliador {
  id: number;
  nome: string;
  areaAtuacao: string | null;
  instituicao: string | null;
}

export interface VersaoDaBanca {
  id: number;
  numero: number;
  arquivoNome: string;
  arquivoTamanho: number;
}

export interface MembroBanca {
  id: number;
  nome: string;
  instituicao: string | null;
  areaAtuacao: string | null;
}

export interface Banca {
  id: number;
  protocolo: string;
  enviadaEm: string;
  encerradaEm: string | null;
  enviadaPor: {
    id: number;
    nome: string;
    papel: "ALUNO" | "COORDENADOR";
  };
  versao: VersaoDaBanca;
  avaliadores: MembroBanca[];
}

export interface EstadoBanca {
  tccId: number;
  banca: Banca | null;
  podeEnviar: boolean;
  motivoBloqueio: string | null;
}

export interface BancaDoAvaliador {
  id: number;
  protocolo: string;
  enviadaEm: string;
  encerradaEm: string | null;
  resultado: "APROVADA" | "REPROVADA" | null;
  membros: {
    nota: number | null;
    comentario: string | null;
    avaliadoEm: string | null;
  }[];
  tcc: {
    id: number;
    titulo: string;
    resumo: string | null;
    areaPesquisa: string | null;
    aluno: string;
  };
  versao: VersaoDaBanca;
}

export interface EnviarBanca {
  versaoId: number;
  avaliadorIds: number[];
}
export interface AvaliarBanca {
  nota: number;
  comentario?: string;
}

export interface RespostaAvaliacaoBanca {
  status: "AGUARDANDO" | "ENCERRADA";
  mensagem: string;
  mediaFinal?: number;
  resultado?: "APROVADA" | "REPROVADA";
}
