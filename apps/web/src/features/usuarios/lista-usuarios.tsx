"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alerta, Avatar, Selo, TituloCartao, Vazio } from "@/components/flow/ui";
import { useAuth } from "@/features/auth/auth-context";
import type { Papel } from "@/features/auth/tipos";
import { ROTA_INICIAL } from "@/features/auth/tipos";
import { formatarTelefone, iniciais, linkWhatsApp } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { NOME_PAPEL } from "./tipos";
import type { Usuario } from "./tipos";
import { useExecutarComo, useUsuarios } from "./use-usuarios";

const FILTROS: { valor: Papel | null; rotulo: string }[] = [
  { valor: null, rotulo: "Todos" },
  { valor: "ALUNO", rotulo: "Alunos" },
  { valor: "ORIENTADOR", rotulo: "Orientadores" },
  { valor: "AVALIADOR", rotulo: "Avaliadores" },
  { valor: "COORDENADOR", rotulo: "Coordenação" },
];

// Linha de detalhe conforme o papel
function Detalhe({ u }: { u: Usuario }) {
  if (u.aluno) {
    return (
      <>
        <div>
          {u.aluno.curso} · {u.aluno.periodo}º período
        </div>
        <div className="text-xs text-slate-500">Matrícula {u.aluno.matricula}</div>
      </>
    );
  }
  if (u.orientador) {
    return (
      <>
        <div>{u.orientador.areaAtuacao}</div>
        <div className="text-xs text-slate-500">
          {u.orientador.orientandosAtivos} de {u.orientador.limiteOrientandos}{" "}
          orientandos
        </div>
      </>
    );
  }
  if (u.avaliador) {
    return (
      <>
        <div>{u.avaliador.areaAtuacao}</div>
        <div className="text-xs text-slate-500">{u.avaliador.instituicao}</div>
      </>
    );
  }
  return <div>{u.coordenador?.departamento ?? "—"}</div>;
}

function AcaoExecutarComo({ usuario }: { usuario: Usuario }) {
  const router = useRouter();
  const { usuario: usuarioAtual, assumirComo, coordenadorOriginal } = useAuth();
  const executar = useExecutarComo();
  const [erro, setErro] = useState<string | null>(null);

  async function aoExecutar() {
    setErro(null);
    try {
      const sessao = await executar.mutateAsync(usuario.id);
      assumirComo(sessao.accessToken, sessao.usuario);
      router.replace(ROTA_INICIAL[sessao.usuario.papel]);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível acessar o perfil.");
    }
  }

  if (coordenadorOriginal) return <span className="text-slate-400">—</span>;
  if (usuarioAtual?.id === usuario.id) {
    return <span className="text-slate-400">Perfil atual</span>;
  }

  return (
    <div>
      <button
        type="button"
        disabled={!usuario.ativo || executar.isPending}
        onClick={() => void aoExecutar()}
        className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-sapphire hover:border-sapphire disabled:cursor-not-allowed disabled:opacity-50"
      >
        {executar.isPending ? "Acessando…" : "Executar como"}
      </button>
      {erro && <Alerta className="mt-2">{erro}</Alerta>}
    </div>
  );
}

export function ListaUsuarios() {
  const { data: usuarios = [], isLoading } = useUsuarios();
  const [filtro, setFiltro] = useState<Papel | null>(null);
  const visiveis = filtro ? usuarios.filter((u) => u.papel === filtro) : usuarios;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <TituloCartao className="mb-0">Usuários cadastrados</TituloCartao>
        <div role="group" aria-label="Filtrar por perfil" className="flex flex-wrap gap-1.5">
          {FILTROS.map(({ valor, rotulo }) => (
            <button
              key={rotulo}
              type="button"
              aria-pressed={filtro === valor}
              onClick={() => setFiltro(valor)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium",
                filtro === valor
                  ? "border-sapphire bg-sapphire text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-sapphire hover:text-sapphire",
              )}
            >
              {rotulo}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <Vazio>Carregando usuários…</Vazio>
      ) : visiveis.length === 0 ? (
        <Vazio>Nenhum usuário com esse perfil.</Vazio>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-3 font-medium">Nome</th>
                <th className="py-2 pr-3 font-medium">Perfil</th>
                <th className="py-2 pr-3 font-medium">Detalhes</th>
                <th className="py-2 font-medium">Contato</th>
                <th className="py-2 pl-3 font-medium">Acesso</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((u) => (
                <tr key={u.id} className="border-b border-slate-100 last:border-0">
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-3">
                      <Avatar iniciais={iniciais(u.nome)} />
                      <div className="font-semibold text-slate-600">{u.nome}</div>
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <Selo tom={u.ativo ? "neutro" : "perigo"}>
                      {u.ativo ? NOME_PAPEL[u.papel] : "Inativo"}
                    </Selo>
                  </td>
                  <td className="py-3 pr-3">
                    <Detalhe u={u} />
                  </td>
                  <td className="py-3">
                    <div>{u.email}</div>
                    {u.telefone && (
                      <a
                        href={linkWhatsApp(u.telefone)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-sapphire hover:underline"
                      >
                        {formatarTelefone(u.telefone)}
                      </a>
                    )}
                  </td>
                  <td className="py-3 pl-3">
                    <AcaoExecutarComo usuario={u} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
