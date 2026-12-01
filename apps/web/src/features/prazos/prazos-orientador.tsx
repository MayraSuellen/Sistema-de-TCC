"use client";

import { Vazio } from "@/components/flow/ui";
import { useOrientandos } from "@/features/tcc/use-tcc";
import { GestaoPrazos } from "./gestao-prazos";

export function PrazosOrientador() {
  const { data: orientandos, isLoading } = useOrientandos();
  if (isLoading || !orientandos) return <Vazio>Carregando…</Vazio>;
  return <GestaoPrazos orientandos={orientandos} />;
}
