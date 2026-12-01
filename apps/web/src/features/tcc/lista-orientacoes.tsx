"use client";

import { Selo } from "@/components/flow/ui";
import { dataPorExtenso } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import type { Orientacao } from "./tipos";

/* Orientadores que passaram pelo TCC, o atual primeiro, com o motivo de cada troca */
export function ListaOrientacoes({ historico }: { historico: Orientacao[] }) {
  return (
    <ol className="flex flex-col">
      {historico.map((v, i) => {
        const ultimo = i === historico.length - 1;
        return (
          <li key={v.id} className="flex gap-3.5">
            <div className="flex flex-col items-center">
              <span
                aria-hidden="true"
                className={cn(
                  "mt-1 h-2.5 w-2.5 shrink-0 rounded-full",
                  v.ativo ? "bg-flow-green" : "bg-slate-300",
                )}
              />
              {!ultimo && <span className="mt-1 w-[1.5px] flex-1 bg-slate-200" />}
            </div>
            <div className={cn("min-w-0 flex-1", !ultimo && "pb-5")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-slate-600">
                  {v.orientador.nome}
                </span>
                {v.ativo && <Selo tom="sucesso">Atual</Selo>}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                desde {dataPorExtenso(v.dataInicio)}
                {v.dataFim && ` até ${dataPorExtenso(v.dataFim)}`}
              </div>
              {v.motivoEncerramento && (
                <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <span className="font-medium">Motivo da troca:</span>{" "}
                  {v.motivoEncerramento}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
