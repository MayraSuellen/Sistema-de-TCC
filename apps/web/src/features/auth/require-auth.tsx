"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-context";
import { ROTA_INICIAL } from "./tipos";
import type { Papel } from "./tipos";

// Sem `papel`, basta estar logado (ex.: pagina de avisos, comum a todos)
export function RequireAuth({
  papel,
  children,
}: {
  papel?: Papel | Papel[];
  children: ReactNode;
}) {
  const { usuario, carregando } = useAuth();
  const router = useRouter();

  const permitidos = papel === undefined ? null : [papel].flat();
  const autorizado =
    !!usuario && (permitidos === null || permitidos.includes(usuario.papel));

  useEffect(() => {
    if (carregando) return;
    if (!usuario) router.replace("/login");
    else if (!autorizado) router.replace(ROTA_INICIAL[usuario.papel]);
  }, [carregando, usuario, autorizado, router]);

  if (carregando || !autorizado) {
    return (
      <div className="grid min-h-screen place-items-center text-sm text-slate-500">
        Carregando…
      </div>
    );
  }

  return <>{children}</>;
}
