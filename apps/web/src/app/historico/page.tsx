import { Suspense } from "react";
import { AppShell } from "@/components/flow/app-shell";
import { Vazio } from "@/components/flow/ui";
import { HistoricoTcc } from "@/features/historico/historico-tcc";

export const metadata = { title: "FlowTCC — Histórico do TCC" };

// O TCC vem na URL (?tcc=1): o site e exportado estatico, sem rotas dinamicas
export default function Page() {
  return (
    <AppShell
      papel={["ALUNO", "ORIENTADOR", "COORDENADOR"]}
      titulo="Histórico do TCC"
      subtitulo="Tudo o que aconteceu no trabalho, inclusive com orientadores anteriores."
    >
      <Suspense fallback={<Vazio>Carregando…</Vazio>}>
        <HistoricoTcc />
      </Suspense>
    </AppShell>
  );
}
