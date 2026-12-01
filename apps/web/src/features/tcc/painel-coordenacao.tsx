"use client";

import Link from "next/link";
import { PainelResumo } from "@/components/flow/painel-resumo";
import { Avatar, Cartao, Selo, TituloCartao, Vazio } from "@/components/flow/ui";
import { iniciais } from "@/lib/formatos";
import { STATUS_TCC } from "./tipos";
import { useTodosTccs } from "./use-tcc";
import { BancaCoordenacaoItem } from "@/features/banca/banca-coordenacao-item";

export function PainelCoordenacao() {
  const { data: tccs = [], isLoading } = useTodosTccs();

  return (
    <div className="flex flex-col gap-6">
      <Cartao className="overflow-x-auto p-6">
        <TituloCartao>TCCs do curso</TituloCartao>
        {isLoading ? (
          <Vazio>Carregando TCCs…</Vazio>
        ) : tccs.length === 0 ? (
          <Vazio>Nenhum TCC cadastrado ainda.</Vazio>
        ) : (
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-3 font-medium">Aluno</th>
                <th className="py-2 pr-3 font-medium">Tema</th>
                <th className="py-2 pr-3 font-medium">Orientador atual</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-3 font-medium">Banca</th>
                <th className="py-2 font-medium">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {tccs.map((t) => {
                const status = STATUS_TCC[t.status];
                return (
                  <tr key={t.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-3">
                        <Avatar iniciais={iniciais(t.aluno.nome)} />
                        <div>
                          <div className="font-semibold text-slate-600">
                            {t.aluno.nome}
                          </div>
                          <div className="text-xs text-slate-500">
                            Matrícula {t.aluno.matricula}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="max-w-[280px] py-3 pr-3">{t.titulo}</td>
                    <td className="py-3 pr-3">
                      {t.orientadorAtual?.nome ?? (
                        <span className="text-flow-red">Sem orientador</span>
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      <Selo tom={status.tom}>{status.rotulo}</Selo>
                    </td>
                    <td className="py-3 pr-3">
                      <BancaCoordenacaoItem tccId={t.id} />
                    </td>
                    <td className="flex justify-end gap-2 py-3">
                      <Link
                        href={`/historico?tcc=${t.id}`}
                        className="inline-flex whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:border-sapphire hover:text-sapphire"
                      >
                        Histórico
                      </Link>
                      <Link
                        href={`/coordenador/transferir?tcc=${t.id}`}
                        className="inline-flex whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:border-sapphire hover:text-sapphire"
                      >
                        Trocar orientador
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Cartao>
      <PainelResumo />
    </div>
  );
}
