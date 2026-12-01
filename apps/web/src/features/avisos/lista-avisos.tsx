"use client";

import Link from "next/link";
import { Vazio } from "@/components/flow/ui";
import { tempoRelativo } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { COR_AVISO } from "./tipos";
import type { Aviso } from "./tipos";

/* "Atividade recente" do prototipo. Com `aoMarcarLido`, mostra o botao de lido. */
export function ListaAvisos({
  avisos,
  aoMarcarLido,
}: {
  avisos: Aviso[];
  aoMarcarLido?: (id: number) => void;
}) {
  if (avisos.length === 0) {
    return <Vazio>Nenhum aviso por aqui.</Vazio>;
  }

  return (
    <ul className="flex flex-col gap-4">
      {avisos.map((aviso) => {
        const naoLido = !aviso.lidoEm;
        return (
          <li key={aviso.id} className="flex gap-3">
            <span
              aria-hidden="true"
              className={cn(
                "mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full",
                naoLido ? COR_AVISO[aviso.tipo] : "bg-slate-200",
              )}
            />
            <div className="min-w-0 flex-1">
              <div
                className={cn(
                  "text-[13px] text-slate-600",
                  naoLido && "font-semibold",
                )}
              >
                {aviso.link ? (
                  <Link href={aviso.link} className="hover:text-sapphire">
                    {aviso.titulo}
                  </Link>
                ) : (
                  aviso.titulo
                )}
                {naoLido && <span className="sr-only"> (não lido)</span>}
              </div>
              {aviso.mensagem && (
                <p className="mt-0.5 whitespace-pre-line text-[13px] text-slate-500">
                  {aviso.mensagem}
                </p>
              )}
              <div className="mt-0.5 text-xs text-slate-500">
                {tempoRelativo(aviso.criadoEm)}
              </div>
            </div>
            {aoMarcarLido && naoLido && (
              <button
                type="button"
                onClick={() => aoMarcarLido(aviso.id)}
                className="self-start text-xs font-medium text-sapphire hover:underline"
              >
                Marcar como lido
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
