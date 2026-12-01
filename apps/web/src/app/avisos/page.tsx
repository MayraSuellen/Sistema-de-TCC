import { AppShell } from "@/components/flow/app-shell";
import { PaginaAvisos } from "@/features/avisos/pagina-avisos";

export const metadata = { title: "FlowTCC — Avisos" };

export default function Page() {
  return (
    <AppShell titulo="Avisos" subtitulo="Prazos, entregas e comunicados.">
      <PaginaAvisos />
    </AppShell>
  );
}
