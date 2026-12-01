"use client";

import dynamic from "next/dynamic";
import { Alerta, Cartao, Vazio } from "@/components/flow/ui";
import { usePrazos } from "@/features/prazos/use-prazos";
import { useReunioesDosTccs } from "@/features/agenda/use-reunioes";
import { useOrientandos } from "@/features/tcc/use-tcc";
import { Bloqueios } from "./bloqueios";
import { HorariosSemanais } from "./horarios-semanais";
import { useMinhaDisponibilidade } from "./use-disponibilidade";

// O FullCalendar usa APIs do navegador: carrega so no cliente
const CalendarioPrazos = dynamic(
  () => import("@/features/prazos/calendario-prazos"),
  { ssr: false, loading: () => <Vazio>Carregando calendário…</Vazio> },
);

/* RF08: o orientador cadastra horarios de atendimento e bloqueios */
export function PaginaDisponibilidade() {
  const { data, isLoading, error } = useMinhaDisponibilidade();
  const { data: prazos = [] } = usePrazos();
  const { data: orientandos = [] } = useOrientandos();
  const consultas = useReunioesDosTccs(orientandos.map((o) => o.id));

  if (isLoading) return <Vazio>Carregando…</Vazio>;
  if (!data) {
    return (
      <Alerta>{error?.message ?? "Não foi possível carregar a disponibilidade."}</Alerta>
    );
  }

  const reunioes = consultas.flatMap((c) => {
    const dados = c.data;
    if (!dados) return [];
    return dados.reunioes
      .filter((r) => r.situacao === "MARCADA")
      .map((r) => ({
        id: r.id,
        pauta: r.pauta,
        inicio: r.inicio,
        duracaoMin: r.duracaoMin,
        alunoNome: dados.tcc.aluno.nome,
      }));
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Cartao className="p-6">
          <HorariosSemanais inicial={data.horarios} />
        </Cartao>
        <Cartao className="p-6">
          <Bloqueios bloqueios={data.bloqueios} />
        </Cartao>
      </div>
      <Cartao className="p-6">
        <CalendarioPrazos
          prazos={prazos}
          reunioes={reunioes}
          bloqueios={data.bloqueios}
        />
      </Cartao>
    </div>
  );
}
