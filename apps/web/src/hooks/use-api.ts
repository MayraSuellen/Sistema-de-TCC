"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/features/auth/auth-context";
import { ROTA_INICIAL } from "@/features/auth/tipos";

type Opcoes = Parameters<typeof api>[1];

// api() com o token da sessao. Se a sessao expirou (401), volta para o login.
export function useApi() {
  const { token, sair, coordenadorOriginal, voltarAoCoordenador } = useAuth();
  const router = useRouter();

  return useCallback(
    async <T>(caminho: string, opcoes: Opcoes = {}) => {
      try {
        return await api<T>(caminho, { ...opcoes, token });
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          if (coordenadorOriginal && voltarAoCoordenador()) {
            router.replace(ROTA_INICIAL.COORDENADOR);
          } else {
            sair();
            router.replace("/login");
          }
        }
        throw e;
      }
    },
    [token, sair, coordenadorOriginal, voltarAoCoordenador, router],
  );
}

