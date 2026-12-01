"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/auth-context";
import type { Usuario as UsuarioAutenticado } from "@/features/auth/tipos";
import { useApi } from "@/hooks/use-api";
import { CHAVE_MEU_CONTATO, CHAVE_USUARIOS } from "./tipos";
import type { Contato, NovoUsuario, Usuario } from "./tipos";

export function useUsuarios() {
  const api = useApi();
  return useQuery({
    queryKey: CHAVE_USUARIOS,
    queryFn: () => api<Usuario[]>("/pessoas"),
  });
}

// RF01: a coordenacao cadastra alunos, orientadores, avaliadores e coordenadores
export function useCadastrarUsuario() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: NovoUsuario) =>
      api<{ id: number; nome: string }>("/pessoas", {
        method: "POST",
        body: JSON.stringify(dados),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHAVE_USUARIOS });
      // Um orientador novo aparece na escolha do TCC e na troca de orientador
      void queryClient.invalidateQueries({ queryKey: ["tcc", "orientadores"] });
    },
  });
}

// RF10: contato do aluno logado
export function useMeuContato() {
  const api = useApi();
  const { usuario } = useAuth();
  return useQuery({
    queryKey: [...CHAVE_MEU_CONTATO, usuario?.id],
    queryFn: () => api<Contato>("/pessoas/eu/contato"),
    enabled: usuario !== null,
  });
}

export function useAtualizarContato() {
  const api = useApi();
  const { usuario } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (telefone: string) =>
      api<Contato>("/pessoas/eu/contato", {
        method: "PATCH",
        body: JSON.stringify({ telefone }),
      }),
    onSuccess: (contato) => {
        queryClient.setQueryData(
          [...CHAVE_MEU_CONTATO, usuario?.id],
          contato,
        );
    },
  });
}

export function useAtualizarSenha() {
  const api = useApi();
  return useMutation({
    mutationFn: (senha: string) =>
      api<{ atualizado: boolean }>("/pessoas/eu/senha", {
        method: "PATCH",
        body: JSON.stringify({ senha }),
      }),
  });
}

export function useExecutarComo() {
  const api = useApi();
  return useMutation({
    mutationFn: (usuarioId: number) =>
      api<{ accessToken: string; usuario: UsuarioAutenticado }>(
        "/auth/assumir",
        {
          method: "POST",
          body: JSON.stringify({ usuarioId }),
        },
      ),
  });
}
