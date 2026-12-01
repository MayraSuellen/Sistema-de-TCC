"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { CampoSelecao, Cartao, Vazio } from "@/components/flow/ui";
import { useOrientandos } from "@/features/tcc/use-tcc";
import { Agenda } from "./agenda";

/* O orientador escolhe o orientando; o TCC fica na URL (?tcc=1) */
export function AgendaOrientador() {
  const router = useRouter();
  const tccDaUrl = Number(useSearchParams().get("tcc"));
  const { data: orientandos = [], isLoading } = useOrientandos();

  if (isLoading) return <Vazio>Carregando orientandos…</Vazio>;
  if (orientandos.length === 0) {
    return <Vazio>Você ainda não tem orientandos.</Vazio>;
  }

  const tccId = orientandos.some((o) => o.id === tccDaUrl)
    ? tccDaUrl
    : orientandos[0].id;

  return (
    <div className="flex flex-col gap-6">
      <Cartao className="p-5">
        <CampoSelecao
          rotulo="Orientando"
          value={tccId}
          onChange={(e) =>
            router.replace(`/orientador/agenda?tcc=${e.target.value}`)
          }
        >
          {orientandos.map((o) => (
            <option key={o.id} value={o.id}>
              {o.aluno.nome} · {o.titulo}
            </option>
          ))}
        </CampoSelecao>
      </Cartao>
      <Agenda key={tccId} tccId={tccId} />
    </div>
  );
}
