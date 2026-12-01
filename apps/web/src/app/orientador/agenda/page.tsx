import { Suspense } from "react";
import { AppShell } from "@/components/flow/app-shell";
import { Vazio } from "@/components/flow/ui";
import { AgendaOrientador } from "@/features/agenda/agenda-orientador";

export const metadata = { title: "FlowTCC — Agenda" };

// O TCC vem na URL (?tcc=1): o site e exportado estatico, sem rotas dinamicas
export default function Page() {
  return (
    <AppShell
      papel="ORIENTADOR"
      titulo="Agenda"
      subtitulo="Reuniões de orientação e atas de cada orientando."
    >
      <Suspense fallback={<Vazio>Carregando…</Vazio>}>
        <AgendaOrientador />
      </Suspense>
    </AppShell>
  );
}
