import { PainelMarca } from "@/features/auth/painel-marca";
import { RecuperarSenha } from "@/features/auth/recuperar-senha";

export const metadata = { title: "FlowTCC — Recuperar acesso" };

export default function Page() {
  return (
    <div className="flex min-h-screen flex-wrap">
      <PainelMarca />
      <RecuperarSenha />
    </div>
  );
}
