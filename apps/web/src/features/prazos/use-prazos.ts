"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import { CHAVE_ORIENTANDOS } from "@/features/tcc/tipos";
import { CHAVE_PRAZOS } from "./tipos";
import type { Prazo, TipoMarco } from "./tipos";

export interface NovoPrazo {
  tipo: TipoMarco;
  dataLimite: string;
  descricao?: string;
  tccId?: number;
}

export function usePrazos() {
  const api = useApi();
  return useQuery({
    queryKey: CHAVE_PRAZOS,
    queryFn: () => api<Prazo[]>("/prazos"),
  });
}

// Prazos aparecem tambem na lista de orientandos (prazo mais proximo)
function useInvalidarPrazos() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: CHAVE_PRAZOS });
    void queryClient.invalidateQueries({ queryKey: CHAVE_ORIENTANDOS });
  };
}

export function useCriarPrazo() {
  const api = useApi();
  const invalidar = useInvalidarPrazos();
  return useMutation({
    mutationFn: (dados: NovoPrazo) =>
      api<Prazo>("/prazos", { method: "POST", body: JSON.stringify(dados) }),
    onSuccess: invalidar,
  });
}

export function useAtualizarPrazo() {
  const api = useApi();
  const invalidar = useInvalidarPrazos();
  return useMutation({
    mutationFn: ({ id, ...dados }: Partial<NovoPrazo> & { id: number }) =>
      api<Prazo>(`/prazos/${id}`, {
        method: "PATCH",
        body: JSON.stringify(dados),
      }),
    onSuccess: invalidar,
  });
}

export function useConcluirPrazo() {
  const api = useApi();
  const invalidar = useInvalidarPrazos();
  return useMutation({
    mutationFn: ({ id, concluido }: { id: number; concluido: boolean }) =>
      api<Prazo>(`/prazos/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ concluido }),
      }),
    onSuccess: invalidar,
  });
}

export function useRemoverPrazo() {
  const api = useApi();
  const invalidar = useInvalidarPrazos();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/prazos/${id}`, { method: "DELETE" }),
    onSuccess: invalidar,
  });
}
