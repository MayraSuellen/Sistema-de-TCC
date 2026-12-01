"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Alerta, Botao, Campo, Sucesso, TituloCartao } from "@/components/flow/ui";
import { NOME_DIA, ORDEM_DIAS } from "./tipos";
import type { HorarioSemanal } from "./tipos";
import { useSalvarHorarios } from "./use-disponibilidade";

interface Faixa {
  chave: number;
  diaSemana: number;
  inicio: string;
  fim: string;
}

let proximaChave = 1;
const novaFaixa = (diaSemana: number, inicio = "08:00", fim = "12:00"): Faixa => ({
  chave: proximaChave++,
  diaSemana,
  inicio,
  fim,
});

// Mensagem de erro para as faixas digitadas, ou null se ok
function validar(faixas: Faixa[]) {
  for (const f of faixas) {
    if (!f.inicio || !f.fim) return "Preencha o início e o fim de todas as faixas.";
    if (f.fim <= f.inicio) {
      return `${NOME_DIA[f.diaSemana]}: o fim precisa ser depois do início.`;
    }
  }
  for (const dia of ORDEM_DIAS) {
    const doDia = faixas
      .filter((f) => f.diaSemana === dia)
      .sort((a, b) => a.inicio.localeCompare(b.inicio));
    for (let i = 1; i < doDia.length; i++) {
      if (doDia[i].inicio < doDia[i - 1].fim) {
        return `${NOME_DIA[dia]}: há faixas de horário sobrepostas.`;
      }
    }
  }
  return null;
}

/*
 * RF08: horarios em que o orientador atende, por dia da semana. Sem nenhuma
 * faixa, o aluno pode marcar em qualquer horario (so os bloqueios valem).
 */
export function HorariosSemanais({ inicial }: { inicial: HorarioSemanal[] }) {
  const salvar = useSalvarHorarios();
  const [faixas, setFaixas] = useState<Faixa[]>(() =>
    inicial.map((h) => ({
      chave: proximaChave++,
      diaSemana: h.diaSemana,
      inicio: h.inicio,
      fim: h.fim,
    })),
  );
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState<string | null>(null);

  const alterar = (chave: number, campo: "inicio" | "fim", valor: string) => {
    setFeito(null);
    setFaixas((atual) =>
      atual.map((f) => (f.chave === chave ? { ...f, [campo]: valor } : f)),
    );
  };

  async function aoSalvar() {
    setErro(null);
    setFeito(null);
    const problema = validar(faixas);
    if (problema) {
      setErro(problema);
      return;
    }
    try {
      await salvar.mutateAsync(
        faixas.map(({ diaSemana, inicio, fim }) => ({ diaSemana, inicio, fim })),
      );
      setFeito(
        faixas.length === 0
          ? "Horários removidos. Os alunos podem marcar em qualquer horário."
          : "Horários salvos.",
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <TituloCartao className="mb-1">Horários de atendimento</TituloCartao>
        <p className="text-xs text-slate-500">
          Os alunos só conseguem marcar reunião dentro destas faixas. Sem
          nenhuma faixa, qualquer horário é aceito.
        </p>
      </div>

      <ul className="flex flex-col">
        {ORDEM_DIAS.map((dia) => {
          const doDia = faixas.filter((f) => f.diaSemana === dia);
          return (
            <li
              key={dia}
              className="flex flex-wrap items-start gap-3 border-b border-slate-100 py-3 first:pt-0 last:border-0"
            >
              <div className="w-32 pt-2.5 text-[13px] font-medium text-slate-600">
                {NOME_DIA[dia]}
              </div>
              <div className="flex min-w-[240px] flex-1 flex-col gap-2">
                {doDia.length === 0 && (
                  <span className="pt-2.5 text-xs text-slate-400">
                    Sem atendimento
                  </span>
                )}
                {doDia.map((f) => (
                  <div key={f.chave} className="flex items-end gap-2">
                    <Campo
                      rotulo="Das"
                      type="time"
                      value={f.inicio}
                      onChange={(e) => alterar(f.chave, "inicio", e.target.value)}
                    />
                    <Campo
                      rotulo="Às"
                      type="time"
                      value={f.fim}
                      onChange={(e) => alterar(f.chave, "fim", e.target.value)}
                    />
                    <Botao
                      variante="contorno"
                      className="px-3 py-3"
                      aria-label={`Remover faixa de ${NOME_DIA[dia]}`}
                      onClick={() => {
                        setFeito(null);
                        setFaixas((atual) =>
                          atual.filter((x) => x.chave !== f.chave),
                        );
                      }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Botao>
                  </div>
                ))}
              </div>
              <Botao
                variante="contorno"
                className="px-3 py-2 text-xs"
                onClick={() => {
                  setFeito(null);
                  setFaixas((atual) => [
                    ...atual,
                    novaFaixa(
                      dia,
                      doDia.length ? doDia[doDia.length - 1].fim : "08:00",
                      "18:00",
                    ),
                  ]);
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Faixa
              </Botao>
            </li>
          );
        })}
      </ul>

      {erro && <Alerta>{erro}</Alerta>}
      {feito && <Sucesso>{feito}</Sucesso>}
      <Botao disabled={salvar.isPending} onClick={aoSalvar}>
        {salvar.isPending ? "Salvando…" : "Salvar horários"}
      </Botao>
    </div>
  );
}
