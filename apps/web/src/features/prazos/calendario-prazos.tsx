"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import ptBrLocale from "@fullcalendar/core/locales/pt-br";
import { iniciais } from "@/lib/formatos";
import type { Reuniao } from "@/features/agenda/tipos";
import { NOME_MARCO } from "./tipos";
import type { Prazo, SituacaoPrazo } from "./tipos";

type ReuniaoCalendario = Pick<
  Reuniao,
  "id" | "pauta" | "inicio" | "duracaoMin"
> & { alunoNome?: string };

// RF08: periodo em que o orientador nao atende (o aluno nao recebe o motivo)
interface BloqueioCalendario {
  id: string;
  inicio: string;
  fim: string;
  motivo?: string | null;
}

const COR: Record<SituacaoPrazo, string> = {
  ATRASADO: "#EF4444",
  PROXIMO: "#F97316",
  EM_DIA: "#1A365D",
  CUMPRIDO: "#0E8A5F",
};

/* Visao do mes, como no prototipo "Prazos e Marcos" */
export default function CalendarioPrazos({
  prazos,
  reunioes = [],
  bloqueios = [],
  mostrarAluno = true,
}: {
  prazos: Prazo[];
  reunioes?: ReuniaoCalendario[];
  bloqueios?: BloqueioCalendario[];
  // false na visao do proprio aluno: nao precisa repetir o nome dele
  mostrarAluno?: boolean;
}) {
  return (
    <div className="calendario-flow text-xs">
      <FullCalendar
        plugins={[dayGridPlugin]}
        initialView="dayGridMonth"
        locale={ptBrLocale}
        height="auto"
        fixedWeekCount={false}
        headerToolbar={{ left: "title", center: "", right: "prev,today,next" }}
        eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
        events={[
          ...prazos.map((p) => ({
            id: `prazo-${p.id}`,
            title:
              p.tcc && mostrarAluno
                ? `${iniciais(p.tcc.aluno.nome)} ${NOME_MARCO[p.tipo]}`
                : p.tcc
                  ? NOME_MARCO[p.tipo]
                  : `${NOME_MARCO[p.tipo]} (geral)`,
            start: p.dataLimite,
            allDay: true,
            backgroundColor: COR[p.situacao],
            borderColor: COR[p.situacao],
          })),
          ...reunioes.map((r) => ({
            id: `reuniao-${r.id}`,
            title: r.alunoNome ? `${r.alunoNome} · ${r.pauta}` : r.pauta,
            start: r.inicio,
            end: new Date(
              new Date(r.inicio).getTime() + r.duracaoMin * 60_000,
            ).toISOString(),
            allDay: false,
            backgroundColor: "#7C3AED",
            borderColor: "#7C3AED",
          })),
          ...bloqueios.map((b) => ({
            id: `bloqueio-${b.id}`,
            title: b.motivo ? `Indisponível · ${b.motivo}` : "Indisponível",
            start: b.inicio,
            end: b.fim,
            allDay: false,
            display: "block" as const,
            backgroundColor: "#64748B",
            borderColor: "#64748B",
          })),
        ]}
      />
      {(reunioes.length > 0 || bloqueios.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          {reunioes.length > 0 && (
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-sm bg-violet-600"
              />
              Reuniões
            </span>
          )}
          {bloqueios.length > 0 && (
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-sm bg-slate-500"
              />
              Indisponível
            </span>
          )}
        </div>
      )}
    </div>
  );
}