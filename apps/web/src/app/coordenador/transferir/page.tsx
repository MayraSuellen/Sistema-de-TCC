import { Suspense } from "react";
import { AppShell } from "@/components/flow/app-shell";
import { Vazio } from "@/components/flow/ui";
import { TransferirOrientador } from "@/features/tcc/transferir-orientador";

export const metadata = { title: "FlowTCC — Trocar orientador" };

// O TCC vem na URL (?tcc=1): o site e exportado estatico, sem rotas dinamicas
export default function Page() {
  return (
    <AppShell papel="COORDENADOR" titulo="Trocar orientador">
      <Suspense fallback={<Vazio>Carregando…</Vazio>}>
        <TransferirOrientador />
      </Suspense>
    </AppShell>
  );
}
