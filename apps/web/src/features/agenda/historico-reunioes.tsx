"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Alerta, Botao, CampoTexto, Selo, Vazio } from "@/components/flow/ui";
import { horario } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { NOME_FORMATO, SITUACAO_REUNIAO } from "./tipos";
import type { Reuniao } from "./tipos";
import { useRegistrarAta, useCancelarReuniao } from "./use-reunioes";

const MESES_CURTOS = [
  "JAN",
  "FEV",
  "MAR",
  "ABR",
  "MAI",
  "JUN",
  "JUL",
  "AGO",
  "SET",
  "OUT",
  "NOV",
  "DEZ",
];

// Bloco "SET / 24" do historico do prototipo
function BlocoData({ inicio }: { inicio: string }) {
  const d = new Date(inicio);
  return (
    <div className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-slate-50 py-1.5">
      <span className="text-[10px] font-semibold tracking-wide text-slate-500">
        {MESES_CURTOS[d.getMonth()]}
      </span>
      <span className="text-lg font-semibold leading-none text-sapphire">
        {String(d.getDate()).padStart(2, "0")}
      </span>
    </div>
  );
}

function FormAta({ reuniao, tccId }: { reuniao: Reuniao; tccId?: number }) {
  const registrar = useRegistrarAta(tccId);
  const [ata, setAta] = useState(reuniao.ata ?? "");
  const [erro, setErro] = useState<string | null>(null);

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    if (!ata.trim()) {
      setErro("Escreva o que foi conversado.");
      return;
    }
    setErro(null);
    try {
      await registrar.mutateAsync({ id: reuniao.id, ata });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    }
  }

  return (
    <form onSubmit={aoEnviar} noValidate className="mt-2 flex flex-col gap-2">
      {erro && <Alerta>{erro}</Alerta>}
      <CampoTexto
        rotulo="Ata da reunião"
        rows={3}
        placeholder="O que foi conversado e o que ficou combinado."
        value={ata}
        onChange={(e) => setAta(e.target.value)}
      />
      <Botao
        type="submit"
        variante="contorno"
        className="self-start px-3.5 py-2 text-xs"
        disabled={registrar.isPending}
      >
        {registrar.isPending ? "Salvando…" : "Salvar ata"}
      </Botao>
    </form>
  );
}
function CancelarReuniao({
  reuniao,
  tccId,
}: {
  reuniao: Reuniao;
  tccId?: number;
}) {
  const cancelar = useCancelarReuniao(tccId);
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function aoCancelar() {
    setErro(null);
    try {
      await cancelar.mutateAsync(reuniao.id);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
      setConfirmando(false);
    }
  }

  return (
    <div className="mt-2 flex flex-col gap-2">
      {erro && <Alerta>{erro}</Alerta>}
      {confirmando ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-600">
            Cancelar a reunião de{" "}
            {new Date(reuniao.inicio).toLocaleDateString("pt-BR")} às{" "}
            {horario(reuniao.inicio)}?
          </span>
          <Botao
            variante="contorno"
            className="px-3.5 py-2 text-xs"
            onClick={() => setConfirmando(false)}
          >
            Não
          </Botao>
          <Botao
            className="bg-flow-red px-3.5 py-2 text-xs hover:bg-flow-red/90"
            disabled={cancelar.isPending}
            onClick={aoCancelar}
          >
            {cancelar.isPending ? "Cancelando…" : "Sim, cancelar"}
          </Botao>
        </div>
      ) : (
        <Botao
          variante="contorno"
          className="self-start px-3.5 py-2 text-xs"
          onClick={() => setConfirmando(true)}
        >
          Cancelar reunião
        </Botao>
      )}
    </div>
  );
}

/*
 * Historico de reunioes do TCC. Com `editavel`, quem participa registra a ata
 * das reunioes que ja aconteceram.
 */
export function HistoricoReunioes({
  reunioes,
  tccId,
  editavel = false,
}: {
  reunioes: Reuniao[];
  tccId?: number;
  editavel?: boolean;
}) {
  if (reunioes.length === 0) {
    return <Vazio>Nenhuma reunião registrada ainda.</Vazio>;
  }

  return (
    <ul className="flex flex-col">
      {reunioes.map((r) => {
        const situacao = SITUACAO_REUNIAO[r.situacao];
        return (
          <li
            key={r.id}
            className="flex gap-3.5 border-b border-slate-100 py-3.5 first:pt-0 last:border-0 last:pb-0"
          >
            <BlocoData inicio={r.inicio} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-[13px] font-semibold text-slate-600",
                    r.situacao === "CANCELADA" && "text-slate-400 line-through",
                  )}
                >
                  {r.pauta}
                </span>
                <Selo tom={situacao.tom}>{situacao.rotulo}</Selo>
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                {horario(r.inicio)} · {r.duracaoMin} min ·{" "}
                {NOME_FORMATO[r.formato]}
                {r.local && ` · ${r.local}`}
              </div>
              {r.ata && (
                <p className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <span className="font-medium">Ata</span>
                  {r.ataAutor && ` (${r.ataAutor.nome})`}: {r.ata}
                </p>
              )}
              {editavel && r.situacao === "MARCADA" && (
                <CancelarReuniao reuniao={r} tccId={tccId} />
              )}
              {editavel && r.situacao === "AGUARDANDO_ATA" && (
                <FormAta reuniao={r} tccId={tccId} />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
