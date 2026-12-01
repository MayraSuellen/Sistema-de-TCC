
"use client";

import { useState } from "react";
import type { BancaDoAvaliador } from "./tipos";
import {
  Alerta,
  Botao,
  Cartao,
  TituloCartao,
  Vazio,
} from "@/components/flow/ui";
import {
  useBaixarArquivoBanca,
  useMinhasBancas,
  useAvaliarBanca,
} from "./use-banca";

function formatarData(data: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(data));
}

function formatarTamanho(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BancasRecebidas() {
  const { data, isLoading, error } = useMinhasBancas();
  const baixarArquivo = useBaixarArquivoBanca();

  if (isLoading) {
    return <Vazio>Carregando bancas recebidas...</Vazio>;
  }

  if (error) {
    return (
      <Alerta>
        Não foi possível carregar suas bancas recebidas.
      </Alerta>
    );
  }

  const bancas = data ?? [];

  // O avaliador só vê como pendentes as bancas
  // em que ainda não registrou sua própria nota.
  const pendentes = bancas.filter((banca) => {
    const membro = banca.membros?.[0];

    return membro?.nota == null && !banca.encerradaEm;
  });

  // Avaliações já registradas ficam no histórico.
  const historico = bancas.filter((banca) => {
    const membro = banca.membros?.[0];

    return membro?.nota != null || !!banca.encerradaEm;
  });

  return (
    <div className="space-y-6">
      <Cartao className="p-6">
        <TituloCartao>Meus TCCs para avaliação</TituloCartao>

        <p className="mb-4 mt-1 text-sm text-slate-500">
          Trabalhos que ainda aguardam sua avaliação.
        </p>

        {pendentes.length === 0 ? (
          <Vazio>Você não possui avaliações pendentes.</Vazio>
        ) : (
          <div className="space-y-4">
            {pendentes.map((banca) => (
              <div
                key={banca.id}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-sapphire">
                    {banca.protocolo}
                  </span>

                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                    Pendente
                  </span>
                </div>

                <h3 className="text-base font-semibold text-slate-800">
                  {banca.tcc.titulo}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Aluno: {banca.tcc.aluno}
                </p>

                {banca.tcc.areaPesquisa && (
                  <p className="mt-1 text-sm text-slate-500">
                    Área: {banca.tcc.areaPesquisa}
                  </p>
                )}

                {banca.tcc.resumo && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {banca.tcc.resumo}
                  </p>
                )}

                <div className="mt-4 rounded-lg bg-slate-50 p-3">
                  <p className="text-sm font-medium text-slate-700">
                    Arquivo enviado
                  </p>

                  <p className="mt-1 break-all text-sm text-slate-600">
                    Versão {banca.versao.numero} — {banca.versao.arquivoNome}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {formatarTamanho(banca.versao.arquivoTamanho)}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">
                    Recebido em {formatarData(banca.enviadaEm)}
                  </p>

                  <Botao
                    onClick={() =>
                      baixarArquivo(
                        banca.versao.id,
                        banca.versao.arquivoNome,
                      )
                    }
                  >
                    Baixar TCC
                  </Botao>
                </div>

                <FormularioAvaliacaoBanca banca={banca} />
              </div>
            ))}
          </div>
        )}
      </Cartao>

      <Cartao className="p-6">
        <TituloCartao>Histórico de avaliações</TituloCartao>

        <p className="mb-4 mt-1 text-sm text-slate-500">
          Consulte suas notas e comentários enviados.
        </p>

        {historico.length === 0 ? (
          <Vazio>Seu histórico de avaliações está vazio.</Vazio>
        ) : (
          <div className="space-y-3">
            {historico.map((banca) => {
              const membro = banca.membros?.[0];

              return (
                <div
                  key={banca.id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <p className="font-semibold text-slate-800">
                    {banca.tcc.aluno}
                  </p>

                  <p className="mt-2 text-sm text-slate-600">
                    Nota:{" "}
                    <span className="font-semibold">
                      {membro?.nota != null
                        ? Number(membro.nota).toFixed(2)
                        : "—"}
                    </span>
                  </p>

                  <p className="mt-1 text-sm text-slate-600">
                    Comentário: {membro?.comentario?.trim() || "Sem comentário"}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </Cartao>
    </div>
  );
}

function FormularioAvaliacaoBanca({
  banca,
}: {
  banca: BancaDoAvaliador;
}) {
  const avaliar = useAvaliarBanca(banca.id);

  const meuMembro = banca.membros?.[0];

  const [nota, setNota] = useState(
    meuMembro?.nota?.toString() ?? "",
  );

  const [comentario, setComentario] = useState(
    meuMembro?.comentario ?? "",
  );

  const notaNumerica = Number(nota);

  const notaInvalida =
    nota.trim() === "" ||
    !Number.isFinite(notaNumerica) ||
    notaNumerica < 0 ||
    notaNumerica > 10;

  return (
    <div className="mt-5 rounded-xl border border-slate-200 p-4">
      <h4 className="font-semibold text-slate-800">
        Avaliação do TCC
      </h4>

      <p className="mt-1 text-sm text-slate-500">
        Atribua uma nota de 0 a 10 e deixe um comentário, se desejar.
      </p>

      <div className="mt-4 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Nota (0 a 10)
          </label>

          <input
            type="number"
            min="0"
            max="10"
            step="0.01"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sapphire"
            placeholder="Ex.: 8.50"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Comentário (opcional)
          </label>

          <textarea
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            rows={4}
            maxLength={5000}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sapphire"
            placeholder="Escreva suas observações sobre o trabalho..."
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Botao
            disabled={avaliar.isPending || notaInvalida}
            onClick={() => {
              avaliar.mutate({
                nota: notaNumerica,
                comentario: comentario.trim() || undefined,
              });
            }}
          >
            {avaliar.isPending ? "Enviando..." : "Enviar avaliação"}
          </Botao>
        </div>

        {avaliar.isSuccess && (
          <p className="mt-3 text-sm text-emerald-700">
            {avaliar.data.mensagem}
          </p>
        )}

        {avaliar.isError && (
          <Alerta>
            Não foi possível enviar a avaliação. Tente novamente.
          </Alerta>
        )}
      </div>
    </div>
  );
}
