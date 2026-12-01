"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Alerta,
  Botao,
  Campo,
  CampoTexto,
  Sucesso,
  TituloCartao,
} from "@/components/flow/ui";
import { cn } from "@/lib/utils";
import { DURACOES, NOME_FORMATO } from "./tipos";
import type { FormatoReuniao } from "./tipos";
import { useMarcarReuniao } from "./use-reunioes";

const esquema = z.object({
  pauta: z.string().trim().min(3, "Diga o assunto da reunião.").max(120),
  data: z.string().min(1, "Informe a data."),
  hora: z.string().min(1, "Informe o horário."),
  duracaoMin: z.number(),
  formato: z.enum(["ONLINE", "PRESENCIAL"]),
  local: z.string().trim().max(200),
  ata: z.string().trim().max(5000),
});
type Dados = z.infer<typeof esquema>;

const VAZIO: Dados = {
  pauta: "",
  data: "",
  hora: "",
  duracaoMin: 30,
  formato: "ONLINE",
  local: "",
  ata: "",
};

// "2026-10-08" + "14:00" no horario local -> ISO com fuso
function paraIso(data: string, hora: string) {
  return new Date(`${data}T${hora}`).toISOString();
}

function Opcoes<T extends string | number>({
  rotulo,
  opcoes,
  valor,
  aoEscolher,
}: {
  rotulo: string;
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  aoEscolher: (v: T) => void;
}) {
  return (
    <div>
      <div className="mb-1.5 text-[13px] font-medium text-slate-600">
        {rotulo}
      </div>
      <div role="group" aria-label={rotulo} className="flex flex-wrap gap-1.5">
        {opcoes.map((o) => (
          <button
            key={o.valor}
            type="button"
            aria-pressed={valor === o.valor}
            onClick={() => aoEscolher(o.valor)}
            className={cn(
              "rounded-lg border px-3.5 py-2 text-[13px] font-medium",
              valor === o.valor
                ? "border-sapphire bg-sapphire text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-sapphire hover:text-sapphire",
            )}
          >
            {o.rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}

/*
 * RF06: marcar uma reuniao (data no futuro) ou registrar uma que ja
 * aconteceu (data no passado), ja com a ata.
 */
export function FormReuniao({ tccId }: { tccId?: number }) {
  const marcar = useMarcarReuniao(tccId);
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState<string | null>(null);
  const alertaRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (erro)
      alertaRef.current?.scrollIntoView({
        block: "center",
        behavior: "smooth",
      });
  }, [erro]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: VAZIO });
  const [data, hora, duracaoMin, formato] = useWatch({
    control,
    name: ["data", "hora", "duracaoMin", "formato"],
  });
  const jaAconteceu =
    !!data && !!hora && new Date(`${data}T${hora}`) < new Date();

  const aoEnviar = handleSubmit(async (d) => {
    setErro(null);
    setFeito(null);
    try {
      await marcar.mutateAsync({
        pauta: d.pauta,
        inicio: paraIso(d.data, d.hora),
        duracaoMin: d.duracaoMin,
        formato: d.formato,
        local: d.local || undefined,
        ata: jaAconteceu && d.ata ? d.ata : undefined,
      });
      reset(VAZIO);
      setFeito(
        jaAconteceu
          ? "Reunião registrada no histórico."
          : "Reunião marcada. A outra parte foi avisada.",
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    }
  });

  return (
    <form onSubmit={aoEnviar} noValidate className="flex flex-col gap-4">
      <TituloCartao className="mb-0">Marcar reunião</TituloCartao>
      <p className="-mt-2 text-[13px] text-slate-500">
        Com uma data que já passou, a reunião entra direto no histórico e você
        pode escrever a ata.
      </p>
      {erro && (
        <div ref={alertaRef} role="alert">
          <Alerta>{erro}</Alerta>
        </div>
      )}

      <Campo
        rotulo="Assunto"
        placeholder="Ex.: Revisão do Capítulo 2"
        erro={errors.pauta?.message}
        {...register("pauta")}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          rotulo="Data"
          type="date"
          erro={errors.data?.message}
          {...register("data")}
        />
        <Campo
          rotulo="Horário"
          type="time"
          step={300}
          erro={errors.hora?.message}
          {...register("hora")}
        />
      </div>

      <Opcoes
        rotulo="Duração"
        valor={duracaoMin}
        aoEscolher={(v) => setValue("duracaoMin", v)}
        opcoes={DURACOES.map((m) => ({ valor: m, rotulo: `${m} min` }))}
      />
      <Opcoes<FormatoReuniao>
        rotulo="Formato"
        valor={formato}
        aoEscolher={(v) => setValue("formato", v)}
        opcoes={[
          { valor: "ONLINE", rotulo: NOME_FORMATO.ONLINE },
          { valor: "PRESENCIAL", rotulo: NOME_FORMATO.PRESENCIAL },
        ]}
      />
      <Campo
        rotulo={
          formato === "ONLINE"
            ? "Link da chamada (opcional)"
            : "Sala (opcional)"
        }
        placeholder={
          formato === "ONLINE" ? "https://meet.google.com/…" : "Ex.: Sala 204"
        }
        erro={errors.local?.message}
        {...register("local")}
      />

      {jaAconteceu && (
        <CampoTexto
          rotulo="Ata (opcional)"
          rows={4}
          placeholder="O que foi conversado e o que ficou combinado."
          erro={errors.ata?.message}
          {...register("ata")}
        />
      )}

      <Botao type="submit" disabled={isSubmitting}>
        {isSubmitting
          ? "Salvando…"
          : jaAconteceu
            ? "Registrar reunião"
            : "Marcar reunião"}
      </Botao>
      {feito && <Sucesso>{feito}</Sucesso>}
    </form>
  );
}
