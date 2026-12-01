"use client";

import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import { baixarArquivo } from "@/lib/api";
import { useAuth } from "@/features/auth/auth-context";
import { CHAVE_MEU_TCC, CHAVE_ORIENTANDOS } from "@/features/tcc/tipos";
import type { EntregasDoTcc, TipoMaterial, Versao } from "./tipos";

// tccId undefined = as entregas do proprio aluno
const chave = (tccId?: number) => ["entregas", tccId ?? "meu"] as const;

export function useEntregas(tccId?: number) {
  const api = useApi();
  return useQuery({
    queryKey: chave(tccId),
    queryFn: () =>
      api<EntregasDoTcc>(tccId ? `/tcc/${tccId}/versoes` : "/tcc/meu/versoes"),
  });
}

export interface DadosEnvio {
  tipoMaterial: TipoMaterial;
  etapaId?: number; // CAPITULO, TCC_COMPLETO e CORRECAO
  nomeOutro?: string; // OUTRO
  observacoes: string;
  arquivo: File;
}

export function useEnviarVersao() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: DadosEnvio) => {
      const form = new FormData();
      form.append("tipoMaterial", dados.tipoMaterial);
      if (dados.etapaId) form.append("etapaId", String(dados.etapaId));
      if (dados.nomeOutro) form.append("nomeOutro", dados.nomeOutro);
      if (dados.observacoes) form.append("observacoes", dados.observacoes);
      form.append("arquivo", dados.arquivo);
      return api<Versao>("/tcc/meu/versoes", { method: "POST", body: form });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chave() });
      void queryClient.invalidateQueries({ queryKey: CHAVE_MEU_TCC });
    },
  });
}

// Pendente -> em andamento. A API responde com as entregas ja atualizadas.
export function useIniciarEtapa() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (etapaId: number) =>
      api<EntregasDoTcc>(`/tcc/meu/etapas/${etapaId}/iniciar`, {
        method: "POST",
      }),
    onSuccess: (dados) => {
      queryClient.setQueryData(chave(), dados);
    },
  });
}

export function useAvaliarVersao(tccId: number) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...dados
    }: {
      id: number;
      decisao: "APROVADA" | "CORRECAO_SOLICITADA";
      parecer: string;
    }) =>
      api<Versao>(`/versoes/${id}/avaliacao`, {
        method: "PATCH",
        body: JSON.stringify(dados),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chave(tccId) });
      void queryClient.invalidateQueries({ queryKey: CHAVE_ORIENTANDOS });
    },
  });
}

export function useBaixarVersao() {
  const { token } = useAuth();
  return useCallback(
    (versao: Versao) =>
      baixarArquivo(`/versoes/${versao.id}/arquivo`, token, versao.arquivoNome),
    [token],
  );
}