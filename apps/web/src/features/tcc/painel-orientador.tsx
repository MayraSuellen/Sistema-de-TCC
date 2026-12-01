"use client";

import Link from "next/link";
import { Avatar, Cartao, Selo, Vazio } from "@/components/flow/ui";
import { OrientacoesAnteriores } from "@/features/historico/orientacoes-anteriores";
import { NOME_MARCO, SITUACAO_PRAZO } from "@/features/prazos/tipos";
import { MeuContato } from "@/features/usuarios/meu-contato";
import {
  dataCurta,
  formatarTelefone,
  iniciais,
  linkWhatsApp,
  textoDiasRestantes,
} from "@/lib/formatos";
import { STATUS_TCC } from "./tipos";
import type { Orientando } from "./tipos";
import { useOrientandos } from "./use-tcc";
import { useResultadoDetalhadoOrientador } from "@/features/banca/use-banca";

function Indicador({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <Cartao className="p-5">
      <div className="text-[26px] font-semibold leading-none text-sapphire">
        {valor}
      </div>
      <div className="mt-1.5 text-[13px] text-slate-500">{rotulo}</div>
    </Cartao>
  );
}

function PrazoMaisProximo({ prazo }: { prazo: Orientando["proximoPrazo"] }) {
  if (!prazo) return <span className="text-slate-400">—</span>;
  const { tom } = SITUACAO_PRAZO[prazo.situacao];
  return (
    <div>
      <div>
        {NOME_MARCO[prazo.tipo]} · {dataCurta(prazo.dataLimite)}
      </div>
      <Selo tom={tom} className="mt-1">
        {textoDiasRestantes(prazo.diasRestantes)}
      </Selo>
    </div>
  );
}

// RF10: contato do aluno sem precisar procurar no WhatsApp
function ContatoAluno({ aluno }: { aluno: Orientando["aluno"] }) {
  return (
    <div className="flex flex-col gap-0.5 text-xs">
      <a
        href={`mailto:${aluno.email}`}
        className="text-sapphire hover:underline"
      >
        {aluno.email}
      </a>
      {aluno.telefone ? (
        <a
          href={linkWhatsApp(aluno.telefone)}
          target="_blank"
          rel="noreferrer"
          className="text-sapphire hover:underline"
        >
          WhatsApp {formatarTelefone(aluno.telefone)}
        </a>
      ) : (
        <span className="text-slate-400">Sem telefone</span>
      )}
    </div>
  );
}

function AcaoOrientando({ orientando }: { orientando: Orientando }) {
  const href = `/orientador/avaliar?tcc=${orientando.id}`;
  const base =
    "inline-flex w-full items-center justify-center rounded-lg px-3.5 py-2 text-xs font-medium";

  if (orientando.etapasEmAvaliacao.length > 0) {
    return (
      <Link
        href={href}
        className={`${base} bg-sapphire text-white hover:bg-sapphire-600`}
      >
        Revisar
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={`${base} border border-slate-200 bg-white text-slate-600 hover:border-sapphire hover:text-sapphire`}
    >
      Ver entregas
    </Link>
  );
}

function ResultadoBanca({ tccId }: { tccId: number }) {
  const { data, isLoading, isError } = useResultadoDetalhadoOrientador(tccId);

  if (isLoading || isError || !data || !data.encerradaEm) {
    return null;
  }

  return (
    <Cartao className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-700">
            Resultado da Banca
          </div>
          <div className="mt-1 text-sm font-medium text-slate-700">
            Aluno: {data.aluno}
          </div>
          <div className="text-xs text-slate-500">Tema: {data.tituloTcc}</div>
          <div className="text-xs text-slate-500">
            Protocolo: {data.protocolo}
          </div>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            data.resultado === "APROVADA"
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {data.resultado ?? "Sem resultado"}
        </span>
      </div>

      <div className="mt-3 text-lg font-semibold text-slate-700">
        Média final: {data.mediaFinal?.toFixed(2) ?? "—"}
      </div>

      <div className="mt-1 text-xs text-slate-500">
        Encerrada em: {dataCurta(data.encerradaEm)}
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {data.avaliadores.map((avaliador) => (
          <div
            key={avaliador.id}
            className="rounded-lg border border-slate-200 p-3"
          >
            <div className="font-medium text-slate-700">{avaliador.nome}</div>

            {avaliador.instituicao && (
              <div className="text-xs text-slate-500">
                {avaliador.instituicao}
              </div>
            )}

            <div className="mt-2 font-semibold text-sapphire">
              Nota: {avaliador.nota ?? "Não informada"}
            </div>

            <div className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
              {avaliador.comentario || "Sem comentário registrado."}
            </div>
          </div>
        ))}
      </div>
    </Cartao>
  );
}

export function PainelOrientador() {
  const { data: orientandos = [], isLoading } = useOrientandos();

  // Conta orientandos com ao menos uma etapa esperando avaliacao
  const pendentes = orientandos.filter(
    (o) => o.etapasEmAvaliacao.length > 0,
  ).length;

  const vencendo = orientandos.filter(
    (o) => o.proximoPrazo?.situacao === "PROXIMO",
  ).length;

  const atrasados = orientandos.filter(
    (o) => o.proximoPrazo?.situacao === "ATRASADO",
  ).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador valor={orientandos.length} rotulo="orientandos ativos" />
        <Indicador valor={pendentes} rotulo="entregas pendentes de revisão" />
        <Indicador
          valor={vencendo}
          rotulo="prazos vencendo nos próximos 7 dias"
        />
        <Indicador valor={atrasados} rotulo="orientandos com prazo atrasado" />
      </div>

      <Cartao className="overflow-x-auto p-6">
        {isLoading ? (
          <Vazio>Carregando orientandos…</Vazio>
        ) : orientandos.length === 0 ? (
          <Vazio>Você ainda não tem orientandos.</Vazio>
        ) : (
          <table className="w-full min-w-[1040px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-3 font-medium">Aluno</th>
                <th className="py-2 pr-3 font-medium">Tema</th>
                <th className="py-2 pr-3 font-medium">Etapa atual</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-3 font-medium">Prazo mais próximo</th>
                <th className="py-2 pr-3 font-medium">Contato</th>
                <th className="w-[15rem] py-2 font-medium">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {orientandos.map((o) => {
                const status = STATUS_TCC[o.status];

                return (
                  <tr
                    key={o.id}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-3">
                        <Avatar iniciais={iniciais(o.aluno.nome)} />
                        <div>
                          <div className="font-semibold text-slate-600">
                            {o.aluno.nome}
                          </div>
                          <div className="text-xs text-slate-500">
                            {o.aluno.periodo}º período
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="max-w-[280px] py-3 pr-3">{o.titulo}</td>

                    <td className="py-3 pr-3">
                      {o.etapasEmAvaliacao.length > 0 ? (
                        o.etapasEmAvaliacao.map((e) => e.nome).join(", ")
                      ) : o.ultimaVersao ? (
                        o.ultimaVersao.etapa.nome
                      ) : (
                        <span className="text-slate-400">Sem envios</span>
                      )}
                    </td>

                    <td className="py-3 pr-3">
                      <Selo tom={status.tom}>{status.rotulo}</Selo>
                    </td>

                    <td className="py-3 pr-3">
                      <PrazoMaisProximo prazo={o.proximoPrazo} />
                    </td>

                    <td className="py-3 pr-3">
                      <ContatoAluno aluno={o.aluno} />
                    </td>

                    <td className="py-3">
                      <div className="grid grid-cols-[6rem_8rem] justify-end gap-2">
                        <Link
                          href={`/historico?tcc=${o.id}`}
                          className="inline-flex w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:border-sapphire hover:text-sapphire"
                        >
                          Histórico
                        </Link>
                        <AcaoOrientando orientando={o} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Cartao>

      <div className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold text-slate-700">
          Resultados das Bancas
        </h2>

        {orientandos.map((o) => (
          <ResultadoBanca key={o.id} tccId={o.id} />
        ))}
      </div>

      <OrientacoesAnteriores />

      <Cartao className="p-5">
        <MeuContato />
      </Cartao>
    </div>
  );
}
