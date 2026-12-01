"use client";

import Link from "next/link";
import { Avatar, Cartao, TituloCartao } from "@/components/flow/ui";
import { dataPorExtenso, iniciais } from "@/lib/formatos";
import { useOrientacoesAnteriores } from "./use-historico";

/* RF08: alunos que o orientador ja orientou e passaram para outro professor */
export function OrientacoesAnteriores() {
  const { data: anteriores = [] } = useOrientacoesAnteriores();
  if (anteriores.length === 0) return null;

  return (
    <Cartao className="p-6">
      <TituloCartao>Orientações anteriores</TituloCartao>
      <ul className="flex flex-col">
        {anteriores.map((t) => (
          <li
            key={t.id}
            className="flex flex-wrap items-center gap-3 border-b border-slate-100 py-3 first:pt-0 last:border-0 last:pb-0"
          >
            <Avatar iniciais={iniciais(t.aluno.nome)} cor="bg-slate-400" />
            <div className="min-w-0 flex-1 text-[13px]">
              <div className="font-semibold text-slate-600">{t.aluno.nome}</div>
              <div className="text-xs text-slate-500">
                {t.titulo}
                {t.orienteiAte && ` · você orientou até ${dataPorExtenso(t.orienteiAte)}`}
                {t.orientadorAtual && ` · hoje com ${t.orientadorAtual}`}
              </div>
            </div>
            <Link
              href={`/historico?tcc=${t.id}`}
              className="inline-flex rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:border-sapphire hover:text-sapphire"
            >
              Ver histórico
            </Link>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}
