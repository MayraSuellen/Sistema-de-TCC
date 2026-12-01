import { AppShell } from "@/components/flow/app-shell";
import { PrazosOrientador } from "@/features/prazos/prazos-orientador";

export const metadata = { title: "FlowTCC — Prazos e Marcos" };

export default function Page() {
  return (
    <AppShell
      papel="ORIENTADOR"
      titulo="Prazos e Marcos"
      subtitulo="Defina datas oficiais e acompanhe o andamento de todos os orientandos."
    >
      <PrazosOrientador />
    </AppShell>
  );
}
