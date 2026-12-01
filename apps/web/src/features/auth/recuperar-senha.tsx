"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { Alerta, Avatar, Botao, Campo, CampoSelecao } from "@/components/flow/ui";
import {
  ATALHO_COORDENACAO,
  MOSTRAR_ATALHOS,
  SENHA_DEMO,
} from "./demo";
import { useAuth } from "./auth-context";
import type { SessaoCoordenador } from "./auth-context";
import { PainelMarca } from "./painel-marca";
import { ROTA_INICIAL } from "./tipos";
import type { Usuario as UsuarioAutenticado } from "./tipos";
import { api } from "@/lib/api";
import { NOME_PAPEL } from "@/features/usuarios/tipos";
import type { Usuario } from "@/features/usuarios/tipos";

interface RespostaLogin {
  accessToken: string;
  usuario: UsuarioAutenticado;
}

interface RespostaAssumir {
  accessToken: string;
  usuario: UsuarioAutenticado;
}

export function RecuperarSenha() {
  const router = useRouter();
  const { assumirComo } = useAuth();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [sessaoCoordenador, setSessaoCoordenador] =
    useState<SessaoCoordenador | null>(null);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [usuarioId, setUsuarioId] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function validarCoordenador(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    try {
      const resposta = await api<RespostaLogin>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, senha }),
      });
      setSenha("");
      if (resposta.usuario.papel !== "COORDENADOR") {
        setErro("Informe as credenciais de uma conta da coordenação.");
        return;
      }

      const lista = await api<Usuario[]>("/pessoas", {
        token: resposta.accessToken,
      });
      const ativos = lista.filter((usuario) => usuario.ativo);
      const outrosPerfisAtivos = ativos.filter(
        (usuario) => usuario.id !== resposta.usuario.id,
      );
      if (outrosPerfisAtivos.length === 0) {
        setErro("Não há outros perfis ativos para acessar.");
        return;
      }

      setSessaoCoordenador({
        token: resposta.accessToken,
        usuario: resposta.usuario,
      });
      setUsuarios(outrosPerfisAtivos);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível validar o acesso.");
    } finally {
      setCarregando(false);
    }
  }

  async function acessarPerfil(e: FormEvent) {
    e.preventDefault();
    if (!sessaoCoordenador || !usuarioId) {
      setErro("Selecione o perfil cuja senha será alterada.");
      return;
    }

    setErro(null);
    setCarregando(true);
    try {
      const sessao = await api<RespostaAssumir>("/auth/assumir", {
        method: "POST",
        token: sessaoCoordenador.token,
        body: JSON.stringify({ usuarioId: Number(usuarioId) }),
      });
      assumirComo(sessao.accessToken, sessao.usuario, sessaoCoordenador);
      router.replace(ROTA_INICIAL[sessao.usuario.papel]);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível acessar o perfil.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="flex min-w-[320px] flex-[1_1_480px] items-center justify-center bg-white px-8 py-14">
      <div className="w-full max-w-[380px]">
        <div className="mb-8 lg:hidden">
          <PainelMarca />
        </div>
        <Link
          href="/login"
          className="mb-5 inline-block text-[13px] font-medium text-sapphire hover:underline"
        >
          Voltar ao login
        </Link>
        <h2 className="mb-1.5 text-2xl font-semibold text-sapphire">
          Recuperar acesso
        </h2>
        <p className="mb-6 text-sm text-slate-500">
          A coordenação pode acessar temporariamente o perfil para você definir
          uma nova senha.
        </p>

        {erro && <Alerta className="mb-4">{erro}</Alerta>}

        {!sessaoCoordenador ? (
          <>
            <form
              onSubmit={validarCoordenador}
              noValidate
              className="flex flex-col gap-4"
            >
              <Campo
                rotulo="E-mail da coordenação"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Campo
                rotulo="Senha da coordenação"
                type="password"
                autoComplete="current-password"
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
              <Botao
                type="submit"
                className="w-full p-[13px]"
                disabled={carregando || !email || !senha}
              >
                {carregando ? "Verificando…" : "Continuar"}
              </Botao>
            </form>

            {MOSTRAR_ATALHOS && (
              <>
                <div className="my-7 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-xs text-slate-500">
                    ambiente de teste — preencher como
                  </span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(ATALHO_COORDENACAO.email);
                    setSenha(SENHA_DEMO);
                    setErro(null);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3.5 text-left hover:border-sapphire hover:shadow-flow-sm"
                >
                  <Avatar
                    iniciais={ATALHO_COORDENACAO.iniciais}
                    cor={ATALHO_COORDENACAO.cor}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-sapphire">
                      {ATALHO_COORDENACAO.nome}
                    </div>
                    <div className="text-xs text-slate-500">
                      {ATALHO_COORDENACAO.detalhe}
                    </div>
                  </div>
                  <svg
                    viewBox="0 0 24 24"
                    className="h-[18px] w-[18px] shrink-0 fill-none stroke-slate-500"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}
          </>
        ) : (
          <form
            onSubmit={acessarPerfil}
            className="flex flex-col gap-4"
          >
            <CampoSelecao
              rotulo="Perfil para acessar"
              value={usuarioId}
              onChange={(e) => setUsuarioId(e.target.value)}
              required
            >
              <option value="">Selecione um perfil</option>
              {usuarios.map((usuario) => (
                <option key={usuario.id} value={usuario.id}>
                  {usuario.nome} · {NOME_PAPEL[usuario.papel]} · {usuario.email}
                </option>
              ))}
            </CampoSelecao>
            <p className="text-xs text-slate-500">
              O acesso será temporário e identificado como execução pela coordenação.
              Ao entrar, abra “Meu contato” e selecione “Alterar senha”.
            </p>
            <Botao
              type="submit"
              className="w-full p-[13px]"
              disabled={carregando || !usuarioId}
            >
              {carregando ? "Acessando…" : "Acessar perfil"}
            </Botao>
          </form>
        )}
      </div>
    </div>
  );
}
