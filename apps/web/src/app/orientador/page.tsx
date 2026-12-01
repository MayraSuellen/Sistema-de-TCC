import { AppShell } from "@/components/flow/app-shell";
import { PainelOrientador } from "@/features/tcc/painel-orientador";

export const metadata = { title: "FlowTCC — Painel do Orientador" };

export default function Page() {
  return (
    <AppShell
      papel="ORIENTADOR"
      titulo="Painel de Orientação"
      subtitulo="Todos os seus orientandos, etapas e pendências em um só lugar."
    >
      <PainelOrientador />
    </AppShell>
  );
}
