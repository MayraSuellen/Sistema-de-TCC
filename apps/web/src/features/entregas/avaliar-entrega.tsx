"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  Alerta,
  Avatar,
  Botao,
  Cartao,
  CampoTexto,
  Selo,
  Sucesso,
  TituloCartao,
  Vazio,
} from "@/components/flow/ui";
import { STATUS_TCC } from "@/features/tcc/tipos";
import { iniciais, tempoRelativo } from "@/lib/formatos";
import { HistoricoVersoes } from "./historico-versoes";
import { formatarTamanho } from "./tipos";
import type { Versao } from "./tipos";
import { useAvaliarVersao, useBaixarVersao, useEntregas } from "./use-entregas";

export function AvaliarEntrega() {
  const tccId = Number(useSearchParams().get("tcc"));
  if (!Number.isInteger(tccId) || tccId <= 0) {
    return <Vazio>Escolha um orientando no painel.</Vazio>;
  }
  return <Avaliacao tccId={tccId} />;
}

function Avaliacao({ tccId }: { tccId: number }) {
  const { data, isLoading, error } = useEntregas(tccId);
  // Fica aqui (e nao no formulario) porque o formulario some quando a lista recarrega
  const [decidido, setDecidido] = useState<string | null>(null);
  // Mais de uma etapa pode estar esperando avaliacao ao mesmo tempo
  const [escolhidaId, setEscolhidaId] = useState<number | null>(null);

  if (isLoading) return <Vazio>Carregando…</Vazio>;
  if (!data) {
    return <Vazio>{error?.message ?? "Não foi possível carregar a entrega."}</Vazio>;
  }

  const { tcc, versoes } = data;
  const pendentes = versoes.filter((v) => v.situacao === "AGUARDANDO_REVISAO");
  const pendente = pendentes.find((v) => v.id === escolhidaId) ?? pendentes[0];
  const status = STATUS_TCC[tcc.status];

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/orientador"
        className="inline-flex w-fit items-center gap-1.5 text-[13px] font-medium text-sapphire hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar ao painel
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <Avatar iniciais={iniciais(tcc.aluno.nome)} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] font-semibold text-sapphire">
            {tcc.aluno.nome}
            {pendente && ` — ${pendente.etapa.nome}`}
          </h2>
          <p className="text-[13px] text-slate-500">{tcc.titulo}</p>
        </div>
        <Selo tom={status.tom}>{status.rotulo}</Selo>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Cartao className="flex flex-col gap-4 p-6">
          {decidido && <Sucesso>{decidido}</Sucesso>}
          {pendentes.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {pendentes.map((v) => (
                <Botao
                  key={v.id}
                  variante={v.id === pendente?.id ? undefined : "contorno"}
                  className="px-3 py-1.5 text-xs"
                  onClick={() => {
                    setEscolhidaId(v.id);
                    setDecidido(null);
                  }}
                >
                  {v.etapa.nome} · v{v.numero}
                </Botao>
              ))}
            </div>
          )}
          {pendente ? (
            <FormAvaliacao
              key={pendente.id}
              tccId={tccId}
              versao={pendente}
              primeiroNome={tcc.aluno.nome.split(" ")[0]}
              aoDecidir={setDecidido}
            />
          ) : (
            <>
              <TituloCartao>Nada para revisar</TituloCartao>
              <Vazio>
                {versoes.length === 0
                  ? "O aluno ainda não enviou nenhuma versão."
                  : "Nenhuma versão está aguardando avaliação. Quando o aluno enviar outra, ela aparece aqui."}
              </Vazio>
            </>
          )}
        </Cartao>
        <Cartao className="p-6">
          <TituloCartao>Histórico de versões</TituloCartao>
          <HistoricoVersoes versoes={versoes} />
        </Cartao>
      </div>
    </div>
  );
}

function FormAvaliacao({
  tccId,
  versao,
  primeiroNome,
  aoDecidir,
}: {
  tccId: number;
  versao: Versao;
  primeiroNome: string;
  aoDecidir: (mensagem: string) => void;
}) {
  const avaliar = useAvaliarVersao(tccId);
  const baixar = useBaixarVersao();
  const [parecer, setParecer] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  async function decidir(decisao: "APROVADA" | "CORRECAO_SOLICITADA") {
    setErro(null);
    if (decisao === "CORRECAO_SOLICITADA" && !parecer.trim()) {
      setErro(`Escreva o que ${primeiroNome} precisa corrigir.`);
      return;
    }
    try {
      await avaliar.mutateAsync({ id: versao.id, decisao, parecer: parecer.trim() });
      aoDecidir(
        decisao === "APROVADA"
          ? `Etapa aprovada. ${primeiroNome} foi avisado(a).`
          : `Correção solicitada. ${primeiroNome} foi avisado(a).`,
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <TituloCartao className="mb-1">
          Versão {versao.numero} · {versao.etapa.nome}
        </TituloCartao>
        <p className="text-xs text-slate-500">enviada {tempoRelativo(versao.enviadaEm)}</p>
      </div>

      <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium text-slate-600">
            {versao.arquivoNome}
          </div>
          <div className="text-xs text-slate-500">
            {formatarTamanho(versao.arquivoTamanho)}
          </div>
        </div>
        <Botao
          variante="contorno"
          className="px-3 py-1.5 text-xs"
          onClick={() => baixar(versao).catch((e: Error) => setErro(e.message))}
        >
          Baixar
        </Botao>
      </div>

      {versao.observacoes && (
        <div>
          <div className="mb-1.5 text-[13px] font-medium text-slate-600">
            Observações de {primeiroNome}
          </div>
          <p className="whitespace-pre-line rounded-lg bg-slate-50 px-3 py-2.5 text-[13px] text-slate-600">
            “{versao.observacoes}”
          </p>
        </div>
      )}

      {erro && <Alerta>{erro}</Alerta>}

      <CampoTexto
        rotulo={`Comentários para ${primeiroNome}`}
        rows={5}
        maxLength={5000}
        placeholder="O que está bom e o que precisa mudar."
        value={parecer}
        onChange={(e) => setParecer(e.target.value)}
      />
      <p className="-mt-3 text-xs text-slate-500">
        O comentário fica vinculado à versão {versao.numero} e aparece no histórico.
      </p>

      <div className="flex flex-wrap gap-3">
        <Botao
          variante="contorno"
          className="flex-1"
          disabled={avaliar.isPending}
          onClick={() => decidir("CORRECAO_SOLICITADA")}
        >
          Solicitar correção
        </Botao>
        <Botao
          className="flex-1"
          disabled={avaliar.isPending}
          onClick={() => decidir("APROVADA")}
        >
          Aprovar etapa
        </Botao>
      </div>
      <p className="text-center text-xs text-slate-500">
        {primeiroNome} será avisado(a) assim que você decidir.
      </p>
    </div>
  );
}
