"use client";

import { Vazio } from "@/components/flow/ui";
import { tempoRelativo } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import type { Versao } from "./tipos";

interface Atividade {
  chave: string;
  quando: string;
  texto: string;
  cor: string;
}

// As atividades saem das proprias versoes: o envio do aluno e a avaliacao do
// orientador. Nao precisa de tabela nova.
function montarAtividades(versoes: Versao[], limite: number): Atividade[] {
  const itens: Atividade[] = [];
  for (const v of versoes) {
    itens.push({
      chave: `envio-${v.id}`,
      quando: v.enviadaEm,
      texto: `Você enviou a versão ${v.numero} de ${v.etapa.nome}`,
      cor: "bg-slate-300",
    });
    if (
      v.avaliadaEm &&
      (v.situacao === "APROVADA" || v.situacao === "CORRECAO_SOLICITADA")
    ) {
      const quem = v.avaliador?.nome ?? "O orientador";
      itens.push({
        chave: `avaliacao-${v.id}`,
        quando: v.avaliadaEm,
        texto:
          v.situacao === "APROVADA"
            ? `${quem} aprovou a versão ${v.numero} de ${v.etapa.nome}`
            : `${quem} pediu correções na versão ${v.numero} de ${v.etapa.nome}`,
        cor: v.situacao === "APROVADA" ? "bg-flow-green" : "bg-flow-red",
      });
    }
  }
  return itens.sort((a, b) => b.quando.localeCompare(a.quando)).slice(0, limite);
}

export function UltimasAtividades({
  versoes,
  limite = 5,
}: {
  versoes: Versao[];
  limite?: number;
}) {
  const atividades = montarAtividades(versoes, limite);
  if (atividades.length === 0) return <Vazio>Nenhuma atividade ainda.</Vazio>;

  return (
    <ul className="flex flex-col gap-3">
      {atividades.map((a) => (
        <li key={a.chave} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", a.cor)}
          />
          <div className="min-w-0">
            <div className="text-[13px] text-slate-600">{a.texto}</div>
            <div className="text-xs text-slate-500">{tempoRelativo(a.quando)}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}
