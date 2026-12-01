import { AppShell } from "@/components/flow/app-shell";
import { PainelResumo } from "@/components/flow/painel-resumo";
import { BancasRecebidas } from "@/features/banca/bancas-recebidas";

export const metadata = {
  title: "FlowTCC — Painel do Avaliador",
};

export default function Page() {
  return (
    <AppShell
      papel="AVALIADOR"
      titulo="Painel do Avaliador"
      subtitulo="Prazos do curso, avisos recentes e trabalhos recebidos para avaliação."
    >
      <div className="flex flex-col gap-6">
        <PainelResumo />
        <BancasRecebidas />
      </div>
    </AppShell>
  );
}