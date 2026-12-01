"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { CalendarCheck } from "lucide-react";
import { Alerta, Botao, Cartao, TituloCartao, Vazio } from "@/components/flow/ui";
import { diaPorExtenso, horario } from "@/lib/formatos";
import { usePrazos } from "@/features/prazos/use-prazos";
import { HorariosDoOrientador } from "@/features/disponibilidade/horarios-do-orientador";
import { useDisponibilidadeDoOrientador } from "@/features/disponibilidade/use-disponibilidade";
import { FormReuniao } from "./form-reuniao";
import { HistoricoReunioes } from "./historico-reunioes";
import { NOME_FORMATO } from "./tipos";
import type { Reuniao } from "./tipos";
import { useCancelarReuniao, useReunioes } from "./use-reunioes";

// O FullCalendar usa APIs do navegador: carrega so no cliente
const CalendarioPrazos = dynamic(
  () => import("@/features/prazos/calendario-prazos"),
  { ssr: false, loading: () => <Vazio>Carregando calendário…</Vazio> },
);

// Faixa "Reuniao confirmada" do prototipo, com a proxima reuniao marcada
function ProximaReuniao({ reuniao, tccId }: { reuniao: Reuniao; tccId?: number }) {
  const cancelar = useCancelarReuniao(tccId);
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const fim = new Date(new Date(reuniao.inicio).getTime() + reuniao.duracaoMin * 60_000);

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
    <Cartao className="flex flex-wrap items-center gap-4 border-flow-green/30 bg-flow-green-bg/40 p-5">
      <CalendarCheck className="h-6 w-6 text-flow-green" strokeWidth={1.75} aria-hidden="true" />
      <div className="min-w-[220px] flex-1">
        <div className="text-[13px] font-semibold text-flow-green">
          Próxima reunião: {reuniao.pauta}
        </div>
        <div className="text-[13px] text-slate-600">
          {diaPorExtenso(reuniao.inicio)} · {horario(reuniao.inicio)}–
          {horario(fim.toISOString())} · {reuniao.local ?? NOME_FORMATO[reuniao.formato]}
        </div>
        {erro && <Alerta className="mt-2">{erro}</Alerta>}
      </div>
      {confirmando ? (
        <div className="flex items-center gap-2">
          <span className="text-[13px] text-slate-600">Cancelar a reunião?</span>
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
          className="px-3.5 py-2 text-xs"
          onClick={() => setConfirmando(true)}
        >
          Cancelar
        </Botao>
      )}
    </Cartao>
  );
}

/* RF06: agenda do TCC. Sem tccId, e a agenda do proprio aluno */
export function Agenda({ tccId }: { tccId?: number }) {
  const { data, isLoading, error } = useReunioes(tccId);
  // Calendario so na agenda do aluno (sem tccId); o orientador ja tem o dele em Prazos
  const ehAluno = tccId === undefined;
  const { data: prazos = [] } = usePrazos();
  // RF08: periodos em que o orientador esta indisponivel (so na visao do aluno)
  const { data: disponibilidade } = useDisponibilidadeDoOrientador(ehAluno);

  if (isLoading) return <Vazio>Carregando agenda…</Vazio>;
  if (!data) {
    return <Vazio>{error?.message ?? "Não foi possível carregar a agenda."}</Vazio>;
  }

  // A lista vem da mais nova para a mais antiga; a proxima e a marcada mais cedo
  const proxima = data.reunioes.filter((r) => r.situacao === "MARCADA").at(-1);

  return (
    <div className="flex flex-col gap-6">
      {proxima && <ProximaReuniao reuniao={proxima} tccId={tccId} />}
      {ehAluno && (
        <Cartao className="p-6">
          <CalendarioPrazos
            mostrarAluno={false}
            prazos={prazos}
            reunioes={data.reunioes.filter((r) => r.situacao === "MARCADA")}
            bloqueios={disponibilidade?.bloqueios}
          />
        </Cartao>
      )}
      {ehAluno && <HorariosDoOrientador />}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Cartao className="p-6">
          <FormReuniao tccId={tccId} />
        </Cartao>
        <Cartao className="p-6">
          <TituloCartao>Histórico de reuniões</TituloCartao>
          <HistoricoReunioes reunioes={data.reunioes} tccId={tccId} editavel />
        </Cartao>
      </div>
    </div>
  );
}