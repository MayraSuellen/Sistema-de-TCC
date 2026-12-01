"use client";

import { useId } from "react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/* Botao: .btn, .btn-primary e .btn-outline do prototipo */
const VARIANTES_BOTAO = {
  primario: "bg-sapphire text-white hover:bg-sapphire-600",
  contorno:
    "border-slate-200 bg-white text-slate-600 hover:border-sapphire hover:text-sapphire",
} as const;

export function Botao({
  variante = "primario",
  type = "button",
  className,
  ...props
}: ComponentProps<"button"> & { variante?: keyof typeof VARIANTES_BOTAO }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-transparent px-5 py-3 text-sm font-medium leading-none transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        VARIANTES_BOTAO[variante],
        className,
      )}
      {...props}
    />
  );
}

const ESTILO_CAMPO =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-[11px] text-sm text-slate-600 placeholder:text-slate-400 focus:border-sapphire focus:outline-2 focus:outline-offset-1 focus:outline-sapphire aria-invalid:border-flow-red disabled:bg-slate-50";

/* Rotulo + controle + mensagem de erro, compartilhado pelos campos */
function Rotulado({
  rotulo,
  erro,
  id,
  children,
}: {
  rotulo: string;
  erro?: string;
  id?: string;
  children: (a11y: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => ReactNode;
}) {
  const gerado = useId();
  const idCampo = id ?? gerado;
  const idErro = `${idCampo}-erro`;

  return (
    <div>
      <label
        htmlFor={idCampo}
        className="mb-1.5 block text-[13px] font-medium text-slate-600"
      >
        {rotulo}
      </label>
      {children({
        id: idCampo,
        "aria-invalid": !!erro,
        "aria-describedby": erro ? idErro : undefined,
      })}
      {erro && (
        <p id={idErro} className="mt-1 text-xs text-flow-red">
          {erro}
        </p>
      )}
    </div>
  );
}

/* Campo: rotulo + input + mensagem de erro, no estilo do prototipo */
export function Campo({
  rotulo,
  erro,
  id,
  className,
  ...props
}: ComponentProps<"input"> & { rotulo: string; erro?: string }) {
  return (
    <Rotulado rotulo={rotulo} erro={erro} id={id}>
      {(a11y) => (
        <input {...a11y} className={cn(ESTILO_CAMPO, className)} {...props} />
      )}
    </Rotulado>
  );
}

export function CampoSelecao({
  rotulo,
  erro,
  id,
  className,
  ...props
}: ComponentProps<"select"> & { rotulo: string; erro?: string }) {
  return (
    <Rotulado rotulo={rotulo} erro={erro} id={id}>
      {(a11y) => (
        <select {...a11y} className={cn(ESTILO_CAMPO, className)} {...props} />
      )}
    </Rotulado>
  );
}

export function CampoTexto({
  rotulo,
  erro,
  id,
  className,
  ...props
}: ComponentProps<"textarea"> & { rotulo: string; erro?: string }) {
  return (
    <Rotulado rotulo={rotulo} erro={erro} id={id}>
      {(a11y) => (
        <textarea
          rows={3}
          {...a11y}
          className={cn(ESTILO_CAMPO, "resize-y", className)}
          {...props}
        />
      )}
    </Rotulado>
  );
}

/* Cartao: .card do prototipo */
export function Cartao({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200 bg-white shadow-flow-sm",
        className,
      )}
      {...props}
    />
  );
}

/* Selo: .badge e suas variantes */
const TONS_SELO = {
  sucesso: "bg-flow-green-bg text-flow-green",
  alerta: "bg-flow-orange-bg text-flow-orange",
  perigo: "bg-flow-red-bg text-flow-red",
  neutro: "bg-slate-100 text-slate-500",
} as const;

export function Selo({
  tom = "neutro",
  className,
  ...props
}: ComponentProps<"span"> & { tom?: keyof typeof TONS_SELO }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        TONS_SELO[tom],
        className,
      )}
      {...props}
    />
  );
}

/* Avatar: .avatar do prototipo (a cor vem como classe, ex.: bg-flow-green) */
export function Avatar({
  iniciais,
  cor = "bg-sapphire",
  className,
}: {
  iniciais: string;
  cor?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-white",
        cor,
        className,
      )}
    >
      {iniciais}
    </div>
  );
}

/* Alerta: faixa de erro de formulario */
export function Alerta({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-lg bg-flow-red-bg px-3 py-2.5 text-[13px] text-flow-red",
        className,
      )}
      {...props}
    />
  );
}

/* Sucesso: faixa verde de confirmacao (ex.: "Mandou bem!" do prototipo) */
export function Sucesso({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="status"
      className={cn(
        "rounded-lg bg-flow-green-bg px-3 py-2.5 text-[13px] text-flow-green",
        className,
      )}
      {...props}
    />
  );
}

/* Titulo de cartao: h2/h3 do prototipo */
export function TituloCartao({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      className={cn("mb-4 text-[15px] font-semibold text-sapphire", className)}
      {...props}
    />
  );
}

/* Mensagem para lista vazia ou carregando */
export function Vazio({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn(
        "rounded-lg bg-slate-50 px-4 py-6 text-center text-[13px] text-slate-500",
        className,
      )}
      {...props}
    />
  );
}
