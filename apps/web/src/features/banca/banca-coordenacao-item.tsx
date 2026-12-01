"use client";

import { useState } from "react";
import {
  Alerta,
  Botao,
  Selo,
  Vazio,
} from "@/components/flow/ui";
import { useEntregas } from "@/features/entregas/use-entregas";
import {
  useAvaliadores,
  useBancaTcc,
  useEnviarBancaCoordenacao,
} from "./use-banca";

export function BancaCoordenacaoItem({
  tccId,
}: {
  tccId: number;
}) {
  const entregas = useEntregas(tccId);
  const estado = useBancaTcc(tccId);
  const avaliadores = useAvaliadores();
  const enviar = useEnviarBancaCoordenacao(tccId);

  const [aberto, setAberto] = useState(false);
  const [versaoId, setVersaoId] = useState("");
  const [avaliadorIds, setAvaliadorIds] = useState<number[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  if (estado.isLoading) {
    return <span className="text-xs text-slate-400">Carregando...</span>;
  }

  if (estado.error || !estado.data) {
    return (
      <span className="text-xs text-flow-red">
        Erro ao consultar banca
      </span>
    );
  }

  const banca = estado.data.banca;

  if (banca) {
    return (
      <div className="min-w-[180px] space-y-1">
        <Selo tom="sucesso">Enviado à banca</Selo>
        <p className="text-xs text-slate-500">
          {banca.protocolo}
        </p>
        <p className="text-xs text-slate-500">
          Por {banca.enviadaPor.nome}
        </p>
      </div>
    );
  }

  function alternarAvaliador(id: number) {
    setAvaliadorIds((atuais) =>
      atuais.includes(id)
        ? atuais.filter((item) => item !== id)
        : atuais.length < 3
          ? [...atuais, id]
          : atuais,
    );
  }

  function confirmarEnvio() {
    setErro(null);

    if (!versaoId) {
      setErro("Selecione uma versão aprovada.");
      return;
    }

    if (avaliadorIds.length < 1 || avaliadorIds.length > 3) {
      setErro("Selecione entre 1 e 3 avaliadores.");
      return;
    }

    enviar.mutate(
      {
        versaoId: Number(versaoId),
        avaliadorIds,
      },
      {
        onSuccess: () => {
          setAberto(false);
          setVersaoId("");
          setAvaliadorIds([]);
        },
        onError: (e) => setErro(e.message),
      },
    );
  }

  if (!estado.data.podeEnviar) {
    return (
      <span
        className="text-xs text-slate-400"
        title={estado.data.motivoBloqueio ?? ""}
      >
        Aguardando aprovação
      </span>
    );
  }

  if (!aberto) {
    return (
      <Botao
        onClick={() => setAberto(true)}
        disabled={!estado.data.podeEnviar}
      >
        Enviar à banca
      </Botao>
    );
  }

  const versoesAprovadas = (entregas.data?.versoes ?? []).filter(
    (v) =>
      v.etapa.tipo === "TCC_COMPLETO" &&
      v.etapa.status === "APROVADA" &&
      v.situacao === "APROVADA",
  );

  return (
    <div className="min-w-[260px] space-y-3 rounded-lg border border-slate-200 bg-white p-3">
      <p className="text-sm font-semibold text-slate-800">
        Enviar TCC à banca
      </p>

      {entregas.isLoading || avaliadores.isLoading ? (
        <Vazio>Carregando informações...</Vazio>
      ) : entregas.error || avaliadores.error ? (
        <Alerta>
          Não foi possível carregar as versões ou os avaliadores.
        </Alerta>
      ) : (
        <>
          {versoesAprovadas.length === 0 ? (
            <Alerta>
              Não existe versão aprovada do TCC completo.
            </Alerta>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Versão aprovada
              </label>

              <select
                value={versaoId}
                onChange={(e) => setVersaoId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs"
              >
                <option value="">Selecione</option>
                {versoesAprovadas.map((v) => (
                  <option key={v.id} value={v.id}>
                    Versão {v.numero} — {v.arquivoNome}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <p className="mb-2 text-xs font-medium text-slate-700">
              Avaliadores (1 a 3)
            </p>

            <div className="max-h-40 space-y-2 overflow-y-auto">
              {(avaliadores.data ?? []).map((a) => (
                <label
                  key={a.id}
                  className="flex items-start gap-2 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={avaliadorIds.includes(a.id)}
                    onChange={() => alternarAvaliador(a.id)}
                    disabled={
                      !avaliadorIds.includes(a.id) &&
                      avaliadorIds.length >= 3
                    }
                  />

                  <span>
                    <strong>{a.nome}</strong>
                    <span className="block text-slate-500">
                      {a.areaAtuacao || "Área não informada"}
                      {a.instituicao ? ` • ${a.instituicao}` : ""}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </>
      )}

      {erro && <Alerta>{erro}</Alerta>}

      <p className="text-xs text-slate-500">
        {avaliadorIds.length} avaliador(es) selecionado(s).
      </p>

      <div className="flex flex-wrap gap-2">
        <Botao
          onClick={confirmarEnvio}
          disabled={
            entregas.isLoading ||
            !versaoId ||
            avaliadorIds.length === 0 ||
            enviar.isPending ||
            versoesAprovadas.length === 0
          }
        >
          {enviar.isPending ? "Enviando..." : "Confirmar envio"}
        </Botao>

        <Botao
          onClick={() => {
            setAberto(false);
            setErro(null);
          }}
        >
          Cancelar
        </Botao>
      </div>
    </div>
  );
}