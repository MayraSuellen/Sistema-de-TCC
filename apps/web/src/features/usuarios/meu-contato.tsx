"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { ChevronDown, ChevronUp, Eye, EyeOff } from "lucide-react";
import { Alerta, Botao, Campo, Sucesso, TituloCartao } from "@/components/flow/ui";
import { esquemaSenha } from "@/features/auth/senha";
import { formatarTelefone } from "@/lib/formatos";
import type { Contato } from "./tipos";
import {
  useAtualizarContato,
  useAtualizarSenha,
  useMeuContato,
} from "./use-usuarios";

/* Perfil de contato e senha do usuario autenticado */
export function MeuContato() {
  const { data: contato, isError, error } = useMeuContato();
  return (
    <FormContato
      contato={contato}
      erroContato={
        isError
          ? error instanceof Error
            ? error.message
            : "Não foi possível carregar os dados de contato."
          : null
      }
    />
  );
}

function telefoneNaTela(contato?: Contato) {
  return contato?.telefone ? formatarTelefone(contato.telefone) : "";
}

function FormContato({
  contato,
  erroContato,
}: {
  contato?: Contato;
  erroContato: string | null;
}) {
  const atualizar = useAtualizarContato();
  const atualizarSenha = useAtualizarSenha();
  const [telefone, setTelefone] = useState<string | null>(null);
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [alteracaoSenhaAberta, setAlteracaoSenhaAberta] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  const [erroSenha, setErroSenha] = useState<string | null>(null);
  const [senhaFeita, setSenhaFeita] = useState(false);

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setFeito(false);
    try {
      const atualizado = await atualizar.mutateAsync(
        telefone ?? telefoneNaTela(contato),
      );
      setTelefone(telefoneNaTela(atualizado));
      setFeito(true);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    }
  }

  async function aoAtualizarSenha(e: FormEvent) {
    e.preventDefault();
    setErroSenha(null);
    setSenhaFeita(false);
    const senhaValidada = esquemaSenha.safeParse(senha);
    if (!senhaValidada.success) {
      setErroSenha(senhaValidada.error.issues[0]?.message ?? "Senha inválida.");
      return;
    }
    try {
      await atualizarSenha.mutateAsync(senha);
      setSenha("");
      setSenhaFeita(true);
    } catch (e) {
      setErroSenha(e instanceof Error ? e.message : "Algo deu errado.");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <TituloCartao className="mb-0">Meu contato</TituloCartao>
      {erroContato && <Alerta>{erroContato}</Alerta>}
      {contato && (
        <form onSubmit={aoEnviar} noValidate className="flex flex-col gap-3">
          <div className="text-[13px] text-slate-600">
            <span className="font-medium">E-mail:</span> {contato.email}
          </div>
          {erro && <Alerta>{erro}</Alerta>}
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1">
              <Campo
                rotulo="Telefone / WhatsApp"
                type="tel"
                placeholder="(27) 99999-8888"
                value={telefone ?? telefoneNaTela(contato)}
                onChange={(e) => setTelefone(e.target.value)}
              />
            </div>
            <Botao
              type="submit"
              variante="contorno"
              disabled={atualizar.isPending}
            >
              {atualizar.isPending ? "Salvando…" : "Salvar"}
            </Botao>
          </div>
          {feito && <Sucesso>Contato atualizado.</Sucesso>}
        </form>
      )}
      <div className="border-t border-slate-100 pt-4">
        <button
          type="button"
          className="inline-flex items-center gap-2 text-sm font-medium text-sapphire hover:underline"
          onClick={() => {
            setAlteracaoSenhaAberta((aberta) => !aberta);
            setSenha("");
            setErroSenha(null);
            setSenhaFeita(false);
            setMostrarSenha(false);
          }}
          aria-expanded={alteracaoSenhaAberta}
          aria-controls="form-alterar-senha"
        >
          {alteracaoSenhaAberta ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          Alterar senha
        </button>
        {alteracaoSenhaAberta && (
          <form
            id="form-alterar-senha"
            onSubmit={aoAtualizarSenha}
            noValidate
            className="mt-4 flex flex-col gap-3"
          >
            {erroSenha && <Alerta>{erroSenha}</Alerta>}
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1">
                <Campo
                  rotulo="Nova senha"
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  aria-describedby="senha-regras"
                />
                <p id="senha-regras" className="mt-1 text-xs text-slate-500">
                  Mínimo de 8 caracteres, uma letra maiúscula e um caractere especial.
                </p>
              </div>
              <button
                type="button"
                className="mb-2 inline-flex items-center gap-1 text-sm text-sapphire hover:underline"
                onClick={() => setMostrarSenha((mostrar) => !mostrar)}
                aria-label={
                  mostrarSenha ? "Ocultar nova senha" : "Mostrar nova senha"
                }
                aria-pressed={mostrarSenha}
              >
                {mostrarSenha ? <EyeOff size={16} /> : <Eye size={16} />}
                {mostrarSenha ? "Ocultar" : "Mostrar"}
              </button>
              <Botao
                type="submit"
                variante="contorno"
                disabled={atualizarSenha.isPending || !senha}
              >
                {atualizarSenha.isPending ? "Salvando…" : "Salvar nova senha"}
              </Botao>
            </div>
            {senhaFeita && <Sucesso>Senha alterada.</Sucesso>}
          </form>
        )}
      </div>
    </div>
  );
}
