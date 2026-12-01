"use client";

import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import type { HistoricoTcc, OrientacaoAnterior } from "./tipos";

// tccId undefined = o historico do proprio aluno
export function useHistorico(tccId?: number) {
  const api = useApi();
  return useQuery({
    queryKey: ["historico", tccId ?? "meu"],
    queryFn: () =>
      api<HistoricoTcc>(tccId ? `/tcc/${tccId}/historico` : "/tcc/meu/historico"),
  });
}

export function useOrientacoesAnteriores() {
  const api = useApi();
  return useQuery({
    queryKey: ["historico", "anteriores"],
    queryFn: () => api<OrientacaoAnterior[]>("/tcc/orientacoes-anteriores"),
  });
}
