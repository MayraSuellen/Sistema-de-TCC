import { LoginForm } from "@/features/auth/login-form";
import { PainelMarca } from "@/features/auth/painel-marca";

export const metadata = { title: "FlowTCC — Login" };

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-wrap">
      <PainelMarca />
      <LoginForm />
    </div>
  );
}
