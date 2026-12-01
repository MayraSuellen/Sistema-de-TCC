"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import type { Bloqueio, Disponibilidade } from "./tipos";

const CHAVE = ["disponibilidade"] as const;

// enabled = false evita chamar a API fora do perfil de orientador
export function useMinhaDisponibilidade(enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: [...CHAVE, "minha"] as const,
    queryFn: () => api<Disponibilidade>("/disponibilidade"),
    enabled,
  });
}

// Visao do aluno: horarios do orientador atual (sem o motivo dos bloqueios)
export function useDisponibilidadeDoOrientador(enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: [...CHAVE, "meu-orientador"] as const,
    queryFn: () => api<Disponibilidade>("/disponibilidade/meu-orientador"),
    retry: false,
    enabled,
  });
}

function useAoAlterar() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: CHAVE });
  };
}

export function useSalvarHorarios() {
  const api = useApi();
  const aoAlterar = useAoAlterar();
  return useMutation({
    mutationFn: (horarios: { diaSemana: number; inicio: string; fim: string }[]) =>
      api<Disponibilidade>("/disponibilidade/horarios", {
        method: "PUT",
        body: JSON.stringify({ horarios }),
      }),
    onSuccess: aoAlterar,
  });
}

export function useCriarBloqueio() {
  const api = useApi();
  const aoAlterar = useAoAlterar();
  return useMutation({
    mutationFn: (dados: { inicio: string; fim: string; motivo?: string }) =>
      api<Bloqueio>("/disponibilidade/bloqueios", {
        method: "POST",
        body: JSON.stringify(dados),
      }),
    onSuccess: aoAlterar,
  });
}

export function useRemoverBloqueio() {
  const api = useApi();
  const aoAlterar = useAoAlterar();
  return useMutation({
    mutationFn: (id: string) =>
      api<void>(`/disponibilidade/bloqueios/${id}`, { method: "DELETE" }),
    onSuccess: aoAlterar,
  });
}
