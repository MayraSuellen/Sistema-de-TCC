"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/features/auth/auth-context";
import { baixarArquivo } from "@/lib/api";

import type {
  Avaliador,
  Banca,
  BancaDoAvaliador,
  EnviarBanca,
  EstadoBanca,
  AvaliarBanca,
  RespostaAvaliacaoBanca,
} from "./tipos";

const CHAVE_MINHA_BANCA = ["banca", "meu"] as const;
const CHAVE_AVALIADORES = ["banca", "avaliadores"] as const;
const CHAVE_MINHAS_BANCAS = ["banca", "minhas"] as const;

const chaveBancaTcc = (tccId: number) => ["banca", "tcc", tccId] as const;

export function useMinhaBanca() {
  const api = useApi();

  return useQuery({
    queryKey: CHAVE_MINHA_BANCA,
    queryFn: () => api<EstadoBanca>("/tcc/meu/banca"),
    refetchInterval: (query) =>
      query.state.data?.banca && !query.state.data.banca.encerradaEm
        ? 30_000
        : false,
  });
}

export function useBancaTcc(tccId: number) {
  const api = useApi();

  return useQuery({
    queryKey: chaveBancaTcc(tccId),
    queryFn: () => api<EstadoBanca>(`/tcc/${tccId}/banca`),
    enabled: tccId > 0,
  });
}

export function useAvaliadores() {
  const api = useApi();

  return useQuery({
    queryKey: CHAVE_AVALIADORES,
    queryFn: () => api<Avaliador[]>("/banca/avaliadores"),
  });
}

export function useMinhasBancas() {
  const api = useApi();

  return useQuery({
    queryKey: CHAVE_MINHAS_BANCAS,
    queryFn: () => api<BancaDoAvaliador[]>("/banca/minhas"),
  });
}

export function useEnviarMinhaBanca() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dados: EnviarBanca) =>
      api<Banca>("/tcc/meu/banca", {
        method: "POST",
        body: JSON.stringify(dados),
      }),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: CHAVE_MINHA_BANCA,
      });

      queryClient.invalidateQueries({
        queryKey: CHAVE_MINHAS_BANCAS,
      });
    },
  });
}

export function useEnviarBancaCoordenacao(tccId: number) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dados: EnviarBanca) =>
      api<Banca>(`/tcc/${tccId}/banca`, {
        method: "POST",
        body: JSON.stringify(dados),
      }),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: chaveBancaTcc(tccId),
      });

      queryClient.invalidateQueries({
        queryKey: CHAVE_MINHAS_BANCAS,
      });
    },
  });
}

export function useBaixarArquivoBanca() {
  const { token } = useAuth();

  return (versaoId: number, arquivoNome: string) =>
    baixarArquivo(`/versoes/${versaoId}/arquivo`, token, arquivoNome);
}
export function useAvaliarBanca(bancaId: number) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dados: AvaliarBanca) =>
      api<RespostaAvaliacaoBanca>(`/banca/${bancaId}/avaliar`, {
        method: "POST",
        body: JSON.stringify(dados),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CHAVE_MINHAS_BANCAS });
    },
  });
}
export interface ResultadoDetalhadoOrientador {
  protocolo: string;
  enviadaEm: string;
  encerradaEm: string | null;
  mediaFinal: number | null;
  aluno: string;

  tituloTcc: string;
  resultado: "APROVADA" | "REPROVADA" | null;
  avaliadores: {
    id: number;
    nome: string;
    nota: number | null;
    comentario: string | null;
    avaliadoEm: string | null;
    instituicao: string | null;
    areaAtuacao: string | null;
  }[];
}

export function useResultadoDetalhadoOrientador(tccId: number) {
  const api = useApi();

  return useQuery({
    queryKey: ["banca", "resultado", tccId],
    queryFn: () =>
      api<ResultadoDetalhadoOrientador>(`/tcc/${tccId}/banca/resultado`),
    enabled: tccId > 0,
  });
}
