import { AppShell } from "@/components/flow/app-shell";
import { Cartao } from "@/components/flow/ui";
import { FormUsuario } from "@/features/usuarios/form-usuario";
import { ListaUsuarios } from "@/features/usuarios/lista-usuarios";

export const metadata = { title: "FlowTCC — Usuários" };

export default function Page() {
  return (
    <AppShell
      papel="COORDENADOR"
      titulo="Usuários"
      subtitulo="Cadastre alunos, orientadores, avaliadores e coordenadores."
    >
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
        <Cartao className="p-6">
          <FormUsuario />
        </Cartao>
        <Cartao className="p-6">
          <ListaUsuarios />
        </Cartao>
      </div>
    </AppShell>
  );
}
