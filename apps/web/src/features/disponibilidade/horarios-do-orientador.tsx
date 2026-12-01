"use client";

import { Cartao, TituloCartao } from "@/components/flow/ui";
import { descreverPeriodo, NOME_DIA, ORDEM_DIAS } from "./tipos";
import { useDisponibilidadeDoOrientador } from "./use-disponibilidade";

/* Visao do aluno: quando o orientador atende e quando esta indisponivel */
export function HorariosDoOrientador() {
  const { data } = useDisponibilidadeDoOrientador();
  // Sem orientador ou sem dados ainda: nao mostra nada
  if (!data) return null;

  const dias = ORDEM_DIAS.filter((d) => data.horarios.some((h) => h.diaSemana === d));
  if (dias.length === 0 && data.bloqueios.length === 0) return null;

  return (
    <Cartao className="p-6">
      <TituloCartao>Horários do orientador</TituloCartao>
      {dias.length > 0 ? (
        <ul className="flex flex-col gap-1.5 text-[13px] text-slate-600">
          {dias.map((dia) => (
            <li key={dia}>
              <span className="font-medium">{NOME_DIA[dia]}</span>:{" "}
              {data.horarios
                .filter((h) => h.diaSemana === dia)
                .sort((a, b) => a.inicio.localeCompare(b.inicio))
                .map((h) => `${h.inicio} às ${h.fim}`)
                .join(" · ")}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-slate-500">
          Seu orientador não definiu horários fixos de atendimento.
        </p>
      )}
      {data.bloqueios.length > 0 && (
        <div className="mt-4">
          <div className="mb-1.5 text-[13px] font-semibold text-slate-600">
            Períodos indisponíveis
          </div>
          <ul className="flex flex-col gap-1 text-[13px] text-slate-600">
            {data.bloqueios.map((b) => (
              <li key={b.id}>{descreverPeriodo(b)}</li>
            ))}
          </ul>
        </div>
      )}
    </Cartao>
  );
}
