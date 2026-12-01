"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  Alerta,
  Botao,
  Campo,
  Sucesso,
  TituloCartao,
  Vazio,
} from "@/components/flow/ui";
import { hojeIso } from "@/lib/formatos";
import { descreverPeriodo } from "./tipos";
import type { Bloqueio } from "./tipos";
import { useCriarBloqueio, useRemoverBloqueio } from "./use-disponibilidade";

// "2026-12-10" + "14:00" no horario local -> Date
const paraData = (data: string, hora: string) => new Date(`${data}T${hora}`);

/*
 * RF08: bloqueia datas ou horarios especificos (ferias, congresso, aula).
 * Reunioes nesse periodo nao podem ser marcadas pelos alunos.
 */
export function Bloqueios({ bloqueios }: { bloqueios: Bloqueio[] }) {
  const criar = useCriarBloqueio();
  const remover = useRemoverBloqueio();
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [diaInteiro, setDiaInteiro] = useState(true);
  const [horaInicio, setHoraInicio] = useState("08:00");
  const [horaFim, setHoraFim] = useState("12:00");
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState<string | null>(null);

  const vigentes = bloqueios.filter((b) => new Date(b.fim) > new Date());

  async function aoCriar() {
    setErro(null);
    setFeito(null);
    if (!inicio) {
      setErro("Informe a data do bloqueio.");
      return;
    }
    const ultimoDia = fim || inicio;
    let de: Date;
    let ate: Date;
    if (diaInteiro) {
      de = paraData(inicio, "00:00");
      // Termina na meia-noite do dia seguinte ao ultimo dia bloqueado
      ate = paraData(ultimoDia, "00:00");
      ate.setDate(ate.getDate() + 1);
    } else {
      de = paraData(inicio, horaInicio);
      ate = paraData(ultimoDia, horaFim);
    }
    if (ate <= de) {
      setErro("O fim do bloqueio precisa ser depois do início.");
      return;
    }
    if (ate <= new Date()) {
      setErro("Esse período já passou.");
      return;
    }

    try {
      await criar.mutateAsync({
        inicio: de.toISOString(),
        fim: ate.toISOString(),
        motivo: motivo.trim() || undefined,
      });
      setInicio("");
      setFim("");
      setMotivo("");
      setFeito("Período bloqueado. Os alunos não conseguem marcar nele.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    }
  }

  async function aoRemover(id: string) {
    setErro(null);
    setFeito(null);
    try {
      await remover.mutateAsync(id);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <TituloCartao className="mb-1">Bloquear data ou horário</TituloCartao>
        <p className="text-xs text-slate-500">
          Férias, congresso, aula… Nesse período ninguém marca reunião com você.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Campo
          rotulo="De"
          type="date"
          min={hojeIso()}
          value={inicio}
          onChange={(e) => setInicio(e.target.value)}
        />
        <Campo
          rotulo="Até (opcional)"
          type="date"
          min={inicio || hojeIso()}
          value={fim}
          onChange={(e) => setFim(e.target.value)}
        />
      </div>

      <label className="flex items-center gap-2 text-[13px] text-slate-600">
        <input
          type="checkbox"
          checked={diaInteiro}
          onChange={(e) => setDiaInteiro(e.target.checked)}
        />
        Dia inteiro
      </label>

      {!diaInteiro && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo
            rotulo="Horário de início"
            type="time"
            value={horaInicio}
            onChange={(e) => setHoraInicio(e.target.value)}
          />
          <Campo
            rotulo="Horário de fim"
            type="time"
            value={horaFim}
            onChange={(e) => setHoraFim(e.target.value)}
          />
        </div>
      )}

      <Campo
        rotulo="Motivo (só você vê)"
        maxLength={120}
        placeholder="Ex.: Congresso, férias, aula no mestrado"
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
      />

      {erro && <Alerta>{erro}</Alerta>}
      {feito && <Sucesso>{feito}</Sucesso>}
      <Botao disabled={criar.isPending} onClick={aoCriar}>
        {criar.isPending ? "Bloqueando…" : "Bloquear período"}
      </Botao>

      <div>
        <div className="mb-2 text-[13px] font-semibold text-slate-600">
          Períodos bloqueados
        </div>
        {vigentes.length === 0 ? (
          <Vazio>Nenhum período bloqueado.</Vazio>
        ) : (
          <ul className="flex flex-col">
            {vigentes.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between gap-3 border-b border-slate-100 py-2.5 last:border-0"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-slate-600">
                    {descreverPeriodo(b)}
                  </div>
                  {b.motivo && (
                    <div className="truncate text-xs text-slate-500">
                      {b.motivo}
                    </div>
                  )}
                </div>
                <Botao
                  variante="contorno"
                  className="px-3 py-2"
                  disabled={remover.isPending}
                  aria-label={`Remover bloqueio de ${descreverPeriodo(b)}`}
                  onClick={() => aoRemover(b.id)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Botao>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
