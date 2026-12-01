import { AppShell } from "@/components/flow/app-shell";
import { PainelAluno } from "@/features/tcc/painel-aluno";

export const metadata = { title: "FlowTCC — Painel do Aluno" };

export default function Page() {
  return (
    <AppShell
      papel="ALUNO"
      titulo="Painel do Aluno"
      subtitulo="Acompanhe o andamento do seu TCC."
    >
      <PainelAluno />
    </AppShell>
  );
}
