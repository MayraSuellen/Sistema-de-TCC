"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Avatar, Cartao, Selo, TituloCartao, Vazio } from "@/components/flow/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ROTA_INICIAL } from "@/features/auth/tipos";
import { ListaOrientacoes } from "@/features/tcc/lista-orientacoes";
import { STATUS_TCC } from "@/features/tcc/tipos";
import {
  dataPorExtenso,
  formatarTelefone,
  horario,
  iniciais,
  linkWhatsApp,
} from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { COR_EVENTO, NOME_EVENTO } from "./tipos";
import type { Evento } from "./tipos";
import { useHistorico } from "./use-historico";

// Eventos so com data (cadastro, inicio e fim de orientacao) chegam a meia-noite UTC
function quando(e: Evento) {
  const soData =
    e.tipo === "TCC_CADASTRADO" ||
    e.tipo === "ORIENTACAO_INICIADA" ||
    e.tipo === "ORIENTACAO_ENCERRADA";
  if (soData) return dataPorExtenso(e.data);
  return `${dataPorExtenso(new Date(e.data).toLocaleDateString("en-CA"))} · ${horario(e.data)}`;
}

function LinhaDoTempo({ eventos }: { eventos: Evento[] }) {
  return (
    <ol className="flex flex-col">
      {eventos.map((e, i) => {
        const ultimo = i === eventos.length - 1;
        return (
          <li key={`${e.tipo}-${e.data}-${i}`} className="flex gap-3.5">
            <div className="flex flex-col items-center">
              <span
                aria-hidden="true"
                className={cn("mt-1 h-2.5 w-2.5 shrink-0 rounded-full", COR_EVENTO[e.tipo])}
              />
              {!ultimo && <span className="mt-1 w-[1.5px] flex-1 bg-slate-200" />}
            </div>
            <div className={cn("min-w-0 flex-1", !ultimo && "pb-5")}>
              <div className="text-[13px] font-semibold text-slate-600">{e.titulo}</div>
              <div className="mt-0.5 text-xs text-slate-500">
                {NOME_EVENTO[e.tipo]} · {quando(e)}
                {e.orientador && ` · orientação de ${e.orientador}`}
              </div>
              {e.detalhe && (
                <p className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  {e.detalhe}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/*
 * RF08: historico completo do TCC. O TCC vem na URL (?tcc=1); sem ele,
 * e o historico do aluno logado.
 */
export function HistoricoTcc() {
  const { usuario } = useAuth();
  const param = Number(useSearchParams().get("tcc"));
  const tccId = usuario?.papel === "ALUNO" || !param ? undefined : param;

  if (usuario?.papel !== "ALUNO" && !tccId) {
    return <Vazio>Escolha um TCC no painel.</Vazio>;
  }
  return <Historico tccId={tccId} />;
}

function Historico({ tccId }: { tccId?: number }) {
  const { usuario } = useAuth();
  const { data, isLoading, error } = useHistorico(tccId);

  if (isLoading) return <Vazio>Carregando histórico…</Vazio>;
  if (!data) {
    return <Vazio>{error?.message ?? "Não foi possível carregar o histórico."}</Vazio>;
  }

  const { tcc, orientacoes, eventos, somenteLeitura } = data;
  const status = STATUS_TCC[tcc.status];

  return (
    <div className="flex flex-col gap-6">
      {usuario && usuario.papel !== "ALUNO" && (
        <Link
          href={ROTA_INICIAL[usuario.papel]}
          className="inline-flex w-fit items-center gap-1.5 text-[13px] font-medium text-sapphire hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar ao painel
        </Link>
      )}

      <Cartao className="p-6">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar iniciais={iniciais(tcc.aluno.nome)} />
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <Selo tom={status.tom}>{status.rotulo}</Selo>
              {somenteLeitura && usuario?.papel === "ORIENTADOR" && (
                <Selo>Você orientou este TCC antes</Selo>
              )}
            </div>
            <h2 className="text-[17px] font-semibold text-sapphire">{tcc.titulo}</h2>
            <p className="mt-1 text-[13px] text-slate-500">
              {tcc.aluno.nome} · {tcc.aluno.curso}, {tcc.aluno.periodo}º período ·
              Matrícula {tcc.aluno.matricula} · Área: {tcc.areaPesquisa}
            </p>
            <p className="mt-1 text-[13px] text-slate-500">
              {tcc.aluno.email}
              {tcc.aluno.telefone && (
                <>
                  {" · "}
                  <a
                    href={linkWhatsApp(tcc.aluno.telefone)}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-sapphire hover:underline"
                  >
                    WhatsApp {formatarTelefone(tcc.aluno.telefone)}
                  </a>
                </>
              )}
            </p>
          </div>
        </div>
        <p className="mt-4 text-[13px] leading-relaxed text-slate-600">{tcc.resumo}</p>
      </Cartao>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
        <Cartao className="p-6">
          <TituloCartao>Linha do tempo</TituloCartao>
          <LinhaDoTempo eventos={eventos} />
        </Cartao>
        <Cartao className="p-6">
          <TituloCartao>Orientadores</TituloCartao>
          {orientacoes.length === 0 ? (
            <Vazio>Sem orientadores registrados.</Vazio>
          ) : (
            <ListaOrientacoes historico={orientacoes} />
          )}
        </Cartao>
      </div>
    </div>
  );
}
