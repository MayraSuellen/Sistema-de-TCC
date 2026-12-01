import { AppShell } from "@/components/flow/app-shell";
import { Agenda } from "@/features/agenda/agenda";

export const metadata = { title: "FlowTCC — Agenda" };

export default function Page() {
  return (
    <AppShell
      papel="ALUNO"
      titulo="Agenda"
      subtitulo="Marque orientações com seu orientador e guarde o que foi combinado."
    >
      <Agenda />
    </AppShell>
  );
}
