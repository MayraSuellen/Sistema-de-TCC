import { AppShell } from "@/components/flow/app-shell";
import { GestaoPrazos } from "@/features/prazos/gestao-prazos";

export const metadata = { title: "FlowTCC — Prazos gerais" };

export default function Page() {
  return (
    <AppShell
      papel="COORDENADOR"
      titulo="Prazos gerais"
      subtitulo="Datas do calendário do curso, válidas para todos os alunos."
    >
      <GestaoPrazos />
    </AppShell>
  );
}
