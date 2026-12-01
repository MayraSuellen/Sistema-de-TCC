import { AppShell } from "@/components/flow/app-shell";
import { FormComunicado } from "@/features/avisos/form-comunicado";

export const metadata = { title: "FlowTCC — Comunicados" };

export default function Page() {
  return (
    <AppShell
      papel="COORDENADOR"
      titulo="Comunicados"
      subtitulo="Avise alunos, orientadores e banca de uma vez só."
    >
      <FormComunicado />
    </AppShell>
  );
}
