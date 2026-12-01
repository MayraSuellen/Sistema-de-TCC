"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import { ApiError } from "@/lib/api";
import { CHAVE_PRAZOS } from "@/features/prazos/tipos";
import { CHAVE_MEU_TCC, CHAVE_ORIENTANDOS, CHAVE_TODOS_TCCS } from "./tipos";
import type {
  Orientacao,
  Orientando,
  OrientadorDisponivel,
  Tcc,
  TccResumo,
} from "./tipos";

// null = o aluno ainda nao cadastrou o TCC (a API responde 404)
export function useMeuTcc() {
  const api = useApi();
  return useQuery({
    queryKey: CHAVE_MEU_TCC,
    queryFn: async () => {
      try {
        return await api<Tcc>("/tcc/meu");
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
  });
}

export function useOrientadoresDisponiveis(habilitado = true) {
  const api = useApi();
  return useQuery({
    queryKey: ["tcc", "orientadores"],
    queryFn: () => api<OrientadorDisponivel[]>("/tcc/orientadores"),
    enabled: habilitado,
  });
}

export interface NovoTcc {
  titulo: string;
  resumo: string;
  areaPesquisa: string;
  orientadorId: number;
}

export function useCadastrarTcc() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: NovoTcc) =>
      api<Tcc>("/tcc", { method: "POST", body: JSON.stringify(dados) }),
    onSuccess: (tcc) => {
      queryClient.setQueryData(CHAVE_MEU_TCC, tcc);
      void queryClient.invalidateQueries({ queryKey: CHAVE_PRAZOS });
    },
  });
}

export function useOrientandos() {
  const api = useApi();
  return useQuery({
    queryKey: CHAVE_ORIENTANDOS,
    queryFn: () => api<Orientando[]>("/tcc/orientandos"),
  });
}

export function useTodosTccs() {
  const api = useApi();
  return useQuery({
    queryKey: CHAVE_TODOS_TCCS,
    queryFn: () => api<TccResumo[]>("/tcc"),
  });
}

export function useOrientacoes(tccId: number) {
  const api = useApi();
  return useQuery({
    queryKey: ["tcc", tccId, "orientacoes"],
    queryFn: () => api<Orientacao[]>(`/tcc/${tccId}/orientacoes`),
  });
}

// RF11: a resposta e o historico atualizado
export function useTransferirTcc(tccId: number) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { novoOrientadorId: number; motivo: string }) =>
      api<Orientacao[]>(`/tcc/${tccId}/transferencia`, {
        method: "POST",
        body: JSON.stringify(dados),
      }),
    onSuccess: (historico) => {
      queryClient.setQueryData(["tcc", tccId, "orientacoes"], historico);
      void queryClient.invalidateQueries({ queryKey: CHAVE_TODOS_TCCS });
      void queryClient.invalidateQueries({ queryKey: ["tcc", "orientadores"] });
    },
  });
}
