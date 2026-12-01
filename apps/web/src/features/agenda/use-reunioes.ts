"use client";

import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import { CHAVE_AVISOS } from "@/features/avisos/tipos";
import type { NovaReuniao, Reuniao, ReunioesDoTcc } from "./tipos";

// tccId undefined = as reunioes do proprio aluno
const chave = (tccId?: number) => ["reunioes", tccId ?? "meu"] as const;

export function useReunioes(tccId?: number) {
  const api = useApi();
  return useQuery({
    queryKey: chave(tccId),
    queryFn: () =>
      api<ReunioesDoTcc>(tccId ? `/tcc/${tccId}/reunioes` : "/tcc/meu/reunioes"),
  });
}

export function useReunioesDosTccs(tccIds: number[]) {
  const api = useApi();
  return useQueries({
    queries: tccIds.map((tccId) => ({
      queryKey: chave(tccId),
      queryFn: () => api<ReunioesDoTcc>(`/tcc/${tccId}/reunioes`),
    })),
  });
}

// Toda alteracao recarrega a lista do TCC (e os avisos, que podem ter mudado)
function useAoAlterar(tccId?: number) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: chave(tccId) });
    void queryClient.invalidateQueries({ queryKey: CHAVE_AVISOS });
  };
}

export function useMarcarReuniao(tccId?: number) {
  const api = useApi();
  const aoAlterar = useAoAlterar(tccId);
  return useMutation({
    mutationFn: (dados: NovaReuniao) =>
      api<Reuniao>("/reunioes", {
        method: "POST",
        body: JSON.stringify({ ...dados, tccId }),
      }),
    onSuccess: aoAlterar,
  });
}

export function useRegistrarAta(tccId?: number) {
  const api = useApi();
  const aoAlterar = useAoAlterar(tccId);
  return useMutation({
    mutationFn: ({ id, ata }: { id: number; ata: string }) =>
      api<Reuniao>(`/reunioes/${id}/ata`, {
        method: "PATCH",
        body: JSON.stringify({ ata }),
      }),
    onSuccess: aoAlterar,
  });
}

export function useCancelarReuniao(tccId?: number) {
  const api = useApi();
  const aoAlterar = useAoAlterar(tccId);
  return useMutation({
    mutationFn: (id: number) =>
      api<void>(`/reunioes/${id}/cancelamento`, { method: "PATCH" }),
    onSuccess: aoAlterar,
  });
}
