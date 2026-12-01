"use client";

import Link from "next/link";
import { Cartao, TituloCartao } from "@/components/flow/ui";
import { ListaAvisos } from "@/features/avisos/lista-avisos";
import { useAvisos } from "@/features/avisos/use-avisos";
import { ListaPrazos } from "@/features/prazos/lista-prazos";
import { usePrazos } from "@/features/prazos/use-prazos";
import { MeuContato } from "@/features/usuarios/meu-contato";

/* Proximos prazos + atividade recente, para os papeis sem painel proprio */
export function PainelResumo() {
  const { data: prazos = [] } = usePrazos();
  const { data: avisos } = useAvisos();

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Cartao className="p-5">
        <TituloCartao>Próximos prazos</TituloCartao>
        <ListaPrazos prazos={prazos} limite={5} mostrarAluno />
      </Cartao>
      <Cartao className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <TituloCartao className="mb-0">Atividade recente</TituloCartao>
          <Link
            href="/avisos"
            className="text-[13px] font-medium text-sapphire hover:underline"
          >
            Ver todos
          </Link>
        </div>
        <ListaAvisos avisos={avisos?.itens.slice(0, 5) ?? []} />
      </Cartao>
      <Cartao className="p-5 md:col-span-2">
        <MeuContato />
      </Cartao>
    </div>
  );
}
