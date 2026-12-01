import { AppShell } from "@/components/flow/app-shell";
import { PainelCoordenacao } from "@/features/tcc/painel-coordenacao";

export const metadata = { title: "FlowTCC — Painel da Coordenação" };

export default function Page() {
  return (
    <AppShell
      papel="COORDENADOR"
      titulo="Painel da Coordenação"
      subtitulo="TCCs do curso, orientadores, prazos e avisos."
    >
      <PainelCoordenacao />
    </AppShell>
  );
}
