"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { api } from "@/lib/api";
import type { Usuario } from "./tipos";

interface ContextoAuth {
  usuario: Usuario | null;
  token: string | null;
  carregando: boolean;
  coordenadorOriginal: SessaoCoordenador | null;
  entrar: (email: string, senha: string) => Promise<Usuario>;
  assumirComo: (
    token: string,
    usuario: Usuario,
    coordenador?: SessaoCoordenador,
  ) => void;
  voltarAoCoordenador: () => boolean;
  sair: () => void;
}

export interface SessaoCoordenador {
  token: string;
  usuario: Usuario;
}

interface Sessao extends SessaoCoordenador {
  coordenadorOriginal?: SessaoCoordenador;
}

const CHAVE = "flowtcc.sessao";
const Contexto = createContext<ContextoAuth | null>(null);

function lerSessao(): Sessao | null {
  try {
    const bruto = localStorage.getItem(CHAVE);
    return bruto ? (JSON.parse(bruto) as Sessao) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [coordenadorOriginal, setCoordenadorOriginal] =
    useState<SessaoCoordenador | null>(null);
  const [carregando, setCarregando] = useState(true);

  // Ao abrir o site, confirma com a API se o token guardado ainda vale
  useEffect(() => {
    let ativo = true;

    async function restaurar() {
      const sessao = lerSessao();
      if (!sessao) {
        setCarregando(false);
        return;
      }
      try {
        const atual = await api<Usuario>("/auth/me", { token: sessao.token });
        if (!ativo) return;
        setToken(sessao.token);
        setUsuario({
          id: atual.id,
          nome: atual.nome,
          email: atual.email,
          papel: atual.papel,
        });
        setCoordenadorOriginal(sessao.coordenadorOriginal ?? null);
      } catch {
        const original = sessao.coordenadorOriginal;
        if (!original) {
          localStorage.removeItem(CHAVE);
          return;
        }
        try {
          const atual = await api<Usuario>("/auth/me", { token: original.token });
          if (!ativo) return;
          if (atual.papel !== "COORDENADOR") {
            localStorage.removeItem(CHAVE);
            return;
          }
          const restaurada = {
            token: original.token,
            usuario: {
              id: atual.id,
              nome: atual.nome,
              email: atual.email,
              papel: atual.papel,
            },
          };
          localStorage.setItem(CHAVE, JSON.stringify(restaurada));
          setToken(restaurada.token);
          setUsuario(restaurada.usuario);
          setCoordenadorOriginal(null);
        } catch {
          localStorage.removeItem(CHAVE);
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    restaurar();
    return () => {
      ativo = false;
    };
  }, []);

  const entrar = useCallback(async (email: string, senha: string) => {
    const resposta = await api<{ accessToken: string; usuario: Usuario }>(
      "/auth/login",
      { method: "POST", body: JSON.stringify({ email, senha }) },
    );
    const sessao: Sessao = {
      token: resposta.accessToken,
      usuario: resposta.usuario,
    };
    localStorage.setItem(CHAVE, JSON.stringify(sessao));
    setToken(sessao.token);
    setUsuario(sessao.usuario);
    setCoordenadorOriginal(null);
    return sessao.usuario;
  }, []);

  const assumirComo = useCallback(
    (
      tokenAlvo: string,
      usuarioAlvo: Usuario,
      sessaoCoordenador?: SessaoCoordenador,
    ) => {
      const original =
        sessaoCoordenador ??
        (token && usuario ? { token, usuario } : null);
      if (!original || original.usuario.papel !== "COORDENADOR") {
        throw new Error("Somente a coordenação pode executar como outro usuário.");
      }

      const sessao: Sessao = {
        token: tokenAlvo,
        usuario: usuarioAlvo,
        coordenadorOriginal: original,
      };
      localStorage.setItem(CHAVE, JSON.stringify(sessao));
      setToken(sessao.token);
      setUsuario(sessao.usuario);
      setCoordenadorOriginal(original);
    },
    [token, usuario],
  );

  const voltarAoCoordenador = useCallback(() => {
    if (!coordenadorOriginal) return false;
    localStorage.setItem(CHAVE, JSON.stringify(coordenadorOriginal));
    setToken(coordenadorOriginal.token);
    setUsuario(coordenadorOriginal.usuario);
    setCoordenadorOriginal(null);
    return true;
  }, [coordenadorOriginal]);

  const sair = useCallback(() => {
    localStorage.removeItem(CHAVE);
    setToken(null);
    setUsuario(null);
    setCoordenadorOriginal(null);
  }, []);

  const valor = useMemo(
    () => ({
      usuario,
      token,
      carregando,
      coordenadorOriginal,
      entrar,
      assumirComo,
      voltarAoCoordenador,
      sair,
    }),
    [
      usuario,
      token,
      carregando,
      coordenadorOriginal,
      entrar,
      assumirComo,
      voltarAoCoordenador,
      sair,
    ],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAuth() {
  const contexto = useContext(Contexto);
  if (!contexto) {
    throw new Error("useAuth precisa estar dentro de AuthProvider");
  }
  return contexto;
}
