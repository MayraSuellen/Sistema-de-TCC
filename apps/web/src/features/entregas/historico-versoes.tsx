"use client";

import { useState } from "react";
import { Botao, Selo, Vazio } from "@/components/flow/ui";
import { tempoRelativo } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { formatarTamanho, SITUACAO_VERSAO } from "./tipos";
import type { Versao } from "./tipos";
import { useBaixarVersao } from "./use-entregas";

/* "Historico de versoes" do prototipo: linha do tempo, mais nova no topo */
export function HistoricoVersoes({
  versoes,
  mostrarObservacoes = true,
  mostrarEtapa = true,
}: {
  versoes: Versao[];
  mostrarObservacoes?: boolean;
  // false quando a lista ja esta filtrada por uma etapa so
  mostrarEtapa?: boolean;
}) {
  const baixar = useBaixarVersao();
  const [erro, setErro] = useState<string | null>(null);

  if (versoes.length === 0) {
    return <Vazio>Nenhuma versão enviada ainda.</Vazio>;
  }

  return (
    <ol className="flex flex-col">
      {erro && <li className="mb-3 text-xs text-flow-red">{erro}</li>}
      {versoes.map((versao, i) => {
        const situacao = SITUACAO_VERSAO[versao.situacao];
        const ultima = i === versoes.length - 1;
        return (
          <li key={versao.id} className="flex gap-3.5">
            <div className="flex flex-col items-center">
              <span
                aria-hidden="true"
                className={cn("mt-1 h-2.5 w-2.5 shrink-0 rounded-full", situacao.cor)}
              />
              {!ultima && <span className="mt-1 w-[1.5px] flex-1 bg-slate-200" />}
            </div>
            <div className={cn("min-w-0 flex-1", !ultima && "pb-5")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-slate-600">
                  v{versao.numero}
                  {mostrarEtapa && ` · ${versao.etapa.nome}`}
                </span>
                <Selo tom={situacao.tom}>{situacao.rotulo}</Selo>
              </div>
              <div className="mb-2 mt-0.5 text-xs text-slate-500">
                enviada {tempoRelativo(versao.enviadaEm)} ·{" "}
                {formatarTamanho(versao.arquivoTamanho)}
              </div>

              {mostrarObservacoes && versao.observacoes && (
                <p className="mb-2 text-xs text-slate-500">
                  <span className="font-medium">Observações:</span>{" "}
                  {versao.observacoes}
                </p>
              )}
              {versao.parecer && (
                <blockquote className="mb-2 whitespace-pre-line rounded-lg bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-600">
                  “{versao.parecer}”
                  {versao.avaliador && (
                    <footer className="mt-1 text-slate-500">
                      — {versao.avaliador.nome}
                    </footer>
                  )}
                </blockquote>
              )}

              <Botao
                variante="contorno"
                className="px-3 py-1.5 text-xs"
                onClick={() => {
                  setErro(null);
                  baixar(versao).catch((e: Error) => setErro(e.message));
                }}
              >
                Baixar {versao.arquivoNome.length > 32 ? "arquivo" : versao.arquivoNome}
              </Botao>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
