import { AppShell } from "@/components/flow/app-shell";
import { MinhasEntregas } from "@/features/entregas/minhas-entregas";

export const metadata = { title: "FlowTCC — Minhas Entregas" };

export default function Page() {
  return (
    <AppShell
      papel="ALUNO"
      titulo="Minhas Entregas"
      subtitulo="Envie uma nova versão e acompanhe o histórico do seu trabalho."
    >
      <MinhasEntregas />
    </AppShell>
  );
}
