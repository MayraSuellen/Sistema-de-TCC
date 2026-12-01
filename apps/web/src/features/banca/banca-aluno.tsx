"use client";

import { useState } from "react";
import {
  Alerta,
  Botao,
  Cartao,
  Selo,
  TituloCartao,
  Vazio,
} from "@/components/flow/ui";
import { ApiError } from "@/lib/api";
import type { Versao } from "@/features/entregas/tipos";
import {
  useAvaliadores,
  useEnviarMinhaBanca,
  useMinhaBanca,
} from "./use-banca";

function formatarData(data: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(data));
}

export function BancaAluno({ versoes }: { versoes: Versao[] }) {
  const estado = useMinhaBanca();
  const avaliadores = useAvaliadores();
  const enviar = useEnviarMinhaBanca();

  const [versaoId, setVersaoId] = useState("");
  const [avaliadorIds, setAvaliadorIds] = useState<number[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  if (estado.isLoading) {
    return <Vazio>Carregando informações da banca...</Vazio>;
  }

  if (estado.error instanceof ApiError && estado.error.status === 404) {
    return null;
  }

  if (!estado.data) {
    return (
      <Alerta>
        Não foi possível carregar as informações da banca.
      </Alerta>
    );
  }

  const banca = estado.data.banca;

  const versoesAprovadas = versoes.filter(
    (v) =>
      v.etapa.tipo === "TCC_COMPLETO" &&
      v.etapa.status === "APROVADA" &&
      v.situacao === "APROVADA",
  );

  function alternarAvaliador(id: number) {
    setAvaliadorIds((atuais) =>
      atuais.includes(id)
        ? atuais.filter((item) => item !== id)
        : atuais.length < 3
          ? [...atuais, id]
          : atuais,
    );
  }

  function enviarBanca() {
    setErro(null);

    if (!versaoId) {
      setErro("Selecione a versão aprovada do TCC completo.");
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
        onError: (e) => setErro(e.message),
      },
    );
  }

  return (
    <Cartao className="p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <TituloCartao>Banca avaliadora</TituloCartao>
        {banca && <Selo tom="sucesso">Enviada</Selo>}
      </div>

      {banca ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-emerald-50 p-4">
            <p className="text-sm font-medium text-emerald-800">
              Seu TCC já foi enviado à banca!
            </p>
            <p className="mt-2 text-sm text-emerald-700">
              Protocolo: <strong>{banca.protocolo}</strong>
            </p>
            <p className="mt-1 text-sm text-emerald-700">
              Enviado por {banca.enviadaPor.nome} em{" "}
              {formatarData(banca.enviadaEm)}
            </p>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-800">
              Versão enviada
            </h3>
            <p className="text-sm text-slate-600">
              Versão {banca.versao.numero} — {banca.versao.arquivoNome}
            </p>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-800">
              Avaliadores
            </h3>
            <ul className="space-y-2">
              {banca.avaliadores.map((avaliador) => (
                <li
                  key={avaliador.id}
                  className="rounded-lg border border-slate-200 p-3"
                >
                  <p className="text-sm font-medium text-slate-800">
                    {avaliador.nome}
                  </p>
                  <p className="text-xs text-slate-500">
                    {avaliador.areaAtuacao || "Área não informada"}
                    {avaliador.instituicao
                      ? ` • ${avaliador.instituicao}`
                      : ""}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-sm text-slate-500">
            O envio já foi realizado. Não é possível enviar novamente.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <p className="text-sm text-slate-600">
            Quando o TCC completo estiver aprovado pelo orientador, você
            poderá encaminhá-lo para avaliação. Escolha a versão aprovada
            e de 1 a 3 avaliadores.
          </p>

          {!estado.data.podeEnviar && (
            <Alerta>
              {estado.data.motivoBloqueio ||
                "O envio ainda não está disponível."}
            </Alerta>
          )}

          {versoesAprovadas.length === 0 ? (
            <Alerta>
              Nenhuma versão aprovada do TCC completo foi encontrada.
              Aguarde a aprovação do orientador.
            </Alerta>
          ) : (
            <div>
              <label
                htmlFor="versao-banca"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Versão do TCC completo
              </label>
              <select
                id="versao-banca"
                value={versaoId}
                onChange={(e) => setVersaoId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Selecione uma versão</option>
                {versoesAprovadas.map((versao) => (
                  <option key={versao.id} value={versao.id}>
                    Versão {versao.numero} — {versao.arquivoNome}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <div className="mb-2">
              <h3 className="text-sm font-semibold text-slate-800">
                Escolha os avaliadores
              </h3>
              <p className="text-xs text-slate-500">
                Selecione de 1 a 3 pessoas.
              </p>
            </div>

            {avaliadores.isLoading ? (
              <Vazio>Carregando avaliadores...</Vazio>
            ) : avaliadores.error ? (
              <Alerta>
                Não foi possível carregar a lista de avaliadores.
              </Alerta>
            ) : avaliadores.data?.length ? (
              <div className="space-y-2">
                {avaliadores.data.map((avaliador) => (
                  <label
                    key={avaliador.id}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={avaliadorIds.includes(avaliador.id)}
                      onChange={() => alternarAvaliador(avaliador.id)}
                      disabled={
                        !avaliadorIds.includes(avaliador.id) &&
                        avaliadorIds.length >= 3
                      }
                      className="mt-1"
                    />
                    <span>
                      <span className="block text-sm font-medium text-slate-800">
                        {avaliador.nome}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {avaliador.areaAtuacao || "Área não informada"}
                        {avaliador.instituicao
                          ? ` • ${avaliador.instituicao}`
                          : ""}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <Alerta>
                Não há avaliadores cadastrados disponíveis.
              </Alerta>
            )}
          </div>

          {erro && <Alerta>{erro}</Alerta>}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {avaliadorIds.length} de 3 avaliadores selecionados
            </p>

            <Botao
              onClick={enviarBanca}
              disabled={
                !estado.data.podeEnviar ||
                !versaoId ||
                avaliadorIds.length < 1 ||
                enviar.isPending
              }
            >
              {enviar.isPending ? "Enviando..." : "Enviar para banca"}
            </Botao>
          </div>
        </div>
      )}
    </Cartao>
  );
}