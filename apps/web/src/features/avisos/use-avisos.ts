"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import { CHAVE_AVISOS } from "./tipos";
import type { CaixaDeAvisos } from "./tipos";

export function useAvisos() {
  const api = useApi();
  return useQuery({
    queryKey: CHAVE_AVISOS,
    queryFn: () => api<CaixaDeAvisos>("/avisos"),
    refetchInterval: 60_000,
  });
}

export function useMarcarAvisoLido() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    // Sem id marca todos
    mutationFn: (id?: number) =>
      api<void>(id ? `/avisos/${id}/lido` : "/avisos/lidos", {
        method: "PATCH",
      }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CHAVE_AVISOS }),
  });
}
