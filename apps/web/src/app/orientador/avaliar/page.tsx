import { Suspense } from "react";
import { AppShell } from "@/components/flow/app-shell";
import { Vazio } from "@/components/flow/ui";
import { AvaliarEntrega } from "@/features/entregas/avaliar-entrega";

export const metadata = { title: "FlowTCC — Avaliar Entrega" };

// O TCC vem na URL (?tcc=1): o site e exportado estatico, sem rotas dinamicas
export default function Page() {
  return (
    <AppShell papel="ORIENTADOR" titulo="Avaliar Entrega">
      <Suspense fallback={<Vazio>Carregando…</Vazio>}>
        <AvaliarEntrega />
      </Suspense>
    </AppShell>
  );
}
