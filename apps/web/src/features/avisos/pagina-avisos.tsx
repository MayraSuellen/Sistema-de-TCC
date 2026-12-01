"use client";

import { Botao, Cartao, Vazio } from "@/components/flow/ui";
import { ListaAvisos } from "./lista-avisos";
import { useAvisos, useMarcarAvisoLido } from "./use-avisos";

export function PaginaAvisos() {
  const { data, isLoading } = useAvisos();
  const marcar = useMarcarAvisoLido();

  if (isLoading || !data) return <Vazio>Carregando avisos…</Vazio>;

  return (
    <Cartao className="max-w-3xl p-6">
      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="text-sm text-slate-500">
          {data.naoLidos === 0
            ? "Tudo lido."
            : data.naoLidos === 1
              ? "1 aviso não lido."
              : `${data.naoLidos} avisos não lidos.`}
        </p>
        {data.naoLidos > 0 && (
          <Botao
            variante="contorno"
            className="px-3 py-2 text-xs"
            disabled={marcar.isPending}
            onClick={() => marcar.mutate(undefined)}
          >
            Marcar todos como lidos
          </Botao>
        )}
      </div>
      <ListaAvisos avisos={data.itens} aoMarcarLido={(id) => marcar.mutate(id)} />
    </Cartao>
  );
}
