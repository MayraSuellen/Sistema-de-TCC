"use client";

import { Botao, Selo } from "@/components/flow/ui";
import { tempoRelativo } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { STATUS_ETAPA } from "./tipos";
import type { EtapaDoTcc } from "./tipos";

/* "Etapas do meu TCC": o status de cada etapa de uma olhada.
   Clicar numa etapa filtra o historico de versoes ao lado. */
export function ListaEtapas({
  etapas,
  selecionadaId,
  aoSelecionar,
  aoIniciar,
  iniciando = false,
}: {
  etapas: EtapaDoTcc[];
  selecionadaId: number | null;
  aoSelecionar: (id: number | null) => void;
  // Sem esta funcao (visao do orientador), nao aparece o botao "Iniciar etapa"
  aoIniciar?: (id: number) => void;
  iniciando?: boolean;
}) {
  return (
    <ul className="flex flex-col">
      {etapas.map((etapa) => {
        const status = STATUS_ETAPA[etapa.status];
        const ultima = etapa.versoes[0];
        const selecionada = etapa.id === selecionadaId;
        return (
          <li
            key={etapa.id}
            className="flex items-center gap-3 border-b border-slate-100 py-2.5 last:border-0"
          >
            <button
              type="button"
              aria-pressed={selecionada}
              onClick={() => aoSelecionar(selecionada ? null : etapa.id)}
              className={cn(
                "flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50",
                selecionada && "bg-slate-50",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold",
                  status.circulo,
                )}
              >
                {String(etapa.ordem).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-slate-600">
                  {etapa.nome}
                </span>
                <span className="block text-xs text-slate-500">
                  {ultima
                    ? `Última versão: ${ultima.numero} · enviada ${tempoRelativo(ultima.enviadaEm)}`
                    : etapa.status === "EM_ANDAMENTO"
                      ? "Em andamento, ainda sem envio"
                      : "Aguardando envio"}
                </span>
              </span>
              <Selo tom={status.tom}>{status.rotulo}</Selo>
            </button>
            {aoIniciar && etapa.status === "PENDENTE" && (
              <Botao
                variante="contorno"
                className="shrink-0 px-3 py-1.5 text-xs"
                disabled={iniciando}
                onClick={() => aoIniciar(etapa.id)}
              >
                Iniciar etapa
              </Botao>
            )}
          </li>
        );
      })}
    </ul>
  );
}
