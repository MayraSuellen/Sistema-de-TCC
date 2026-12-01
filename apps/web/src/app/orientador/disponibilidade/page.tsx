import { AppShell } from "@/components/flow/app-shell";
import { PaginaDisponibilidade } from "@/features/disponibilidade/pagina-disponibilidade";

export const metadata = { title: "FlowTCC — Disponibilidade" };

export default function Page() {
  return (
    <AppShell
      papel="ORIENTADOR"
      titulo="Disponibilidade"
      subtitulo="Defina quando você atende e bloqueie datas em que não pode receber reuniões."
    >
      <PaginaDisponibilidade />
    </AppShell>
  );
}
