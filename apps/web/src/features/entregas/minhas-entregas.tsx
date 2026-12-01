"use client";

import { useState } from "react";
import Link from "next/link";
import { Alerta, Cartao, TituloCartao, Vazio } from "@/components/flow/ui";
import { ApiError } from "@/lib/api";
import { FormEnviarVersao } from "./form-enviar-versao";
import { HistoricoVersoes } from "./historico-versoes";
import { ListaEtapas } from "./lista-etapas";
import { resumoDasEtapas } from "./tipos";
import { UltimasAtividades } from "./ultimas-atividades";
import { useEntregas, useIniciarEtapa } from "./use-entregas";
import { BancaAluno } from "@/features/banca/banca-aluno";
import { useMinhaBanca } from "@/features/banca/use-banca";

function Indicador({
  valor,
  rotulo,
  cor,
}: {
  valor: number;
  rotulo: string;
  cor: string;
}) {
  return (
    <Cartao className="p-5">
      <div className={`text-[26px] font-semibold leading-none ${cor}`}>
        {valor}
      </div>
      <div className="mt-1.5 text-[13px] text-slate-500">{rotulo}</div>
    </Cartao>
  );
}

export function MinhasEntregas() {
  const { data, isLoading, error } = useEntregas();
  const iniciar = useIniciarEtapa();
  const estadoBanca = useMinhaBanca();
  // Etapa escolhida na lista: filtra o historico de versoes
  const [selecionadaId, setSelecionadaId] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  if (isLoading) return <Vazio>Carregando…</Vazio>;
  if (error instanceof ApiError && error.status === 404) {
    return (
      <Vazio>
        Cadastre o seu TCC no{" "}
        <Link href="/aluno" className="font-medium text-sapphire underline">
          painel
        </Link>{" "}
        antes de enviar versões.
      </Vazio>
    );
  }
  if (!data) return <Vazio>Não foi possível carregar as entregas.</Vazio>;

  const { etapas, versoes } = data;
  const resumo = resumoDasEtapas(etapas);
  const banca = estadoBanca.data?.banca;
  const falhaAoConsultarBanca = !!estadoBanca.error || !estadoBanca.data;
  const bancaAguardandoAvaliacoes = !!banca && !banca.encerradaEm;
  const novasEntregasBloqueadas =
    estadoBanca.isLoading || falhaAoConsultarBanca || bancaAguardandoAvaliacoes;
  const motivoBloqueioEntrega = estadoBanca.isLoading
    ? "Verificando o status da banca..."
    : falhaAoConsultarBanca
      ? "Não foi possível verificar o status da banca. As novas entregas estão bloqueadas até a consulta ser restabelecida."
      : bancaAguardandoAvaliacoes
        ? "Seu TCC foi enviado à banca. Aguarde a avaliação de todos os avaliadores antes de enviar uma nova versão."
        : undefined;
  const selecionada = etapas.find((e) => e.id === selecionadaId);
  const versoesExibidas = selecionada
    ? versoes.filter((v) => v.etapa.id === selecionada.id)
    : versoes;

  function aoIniciar(etapaId: number) {
    setErro(null);
    iniciar.mutate(etapaId, {
      onError: (e) => setErro(e.message),
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador
          valor={resumo.aprovadas}
          rotulo="etapas aprovadas"
          cor="text-flow-green"
        />
        <Indicador
          valor={resumo.emAvaliacao}
          rotulo="em avaliação"
          cor="text-flow-orange"
        />
        <Indicador
          valor={resumo.correcoes}
          rotulo="com correção solicitada"
          cor="text-flow-red"
        />
        <Indicador valor={resumo.aFazer} rotulo="a fazer" cor="text-sapphire" />
      </div>
      <BancaAluno versoes={versoes} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="flex flex-col gap-6">
          <Cartao className="p-6">
            <TituloCartao className="mb-1">Etapas do meu TCC</TituloCartao>
            <p className="mb-2 text-[13px] text-slate-500">
              {resumo.aprovadas} de {resumo.total} etapas aprovadas. Clique numa
              etapa para ver só o histórico dela.
            </p>
            <div
              className="mb-4 h-2 overflow-hidden rounded-full bg-slate-200"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={resumo.percentual}
              aria-label="Progresso do TCC"
            >
              <div
                className="h-full rounded-full bg-flow-green"
                style={{ width: `${resumo.percentual}%` }}
              />
            </div>
            {erro && <Alerta>{erro}</Alerta>}
            <ListaEtapas
              etapas={etapas}
              selecionadaId={selecionadaId}
              aoSelecionar={setSelecionadaId}
              aoIniciar={aoIniciar}
              iniciando={iniciar.isPending}
            />
          </Cartao>

          <Cartao className="p-6">
            <FormEnviarVersao
              etapas={etapas}
              bloqueada={novasEntregasBloqueadas}
              motivoBloqueio={motivoBloqueioEntrega}
            />
          </Cartao>
        </div>

        <div className="flex flex-col gap-6">
          <Cartao className="p-6">
            <TituloCartao>
              {selecionada
                ? `Histórico de versões — ${selecionada.nome}`
                : "Histórico de versões"}
            </TituloCartao>
            {selecionada && (
              <button
                type="button"
                onClick={() => setSelecionadaId(null)}
                className="mb-3 text-[13px] font-medium text-sapphire hover:underline"
              >
                Ver todas as etapas
              </button>
            )}
            <HistoricoVersoes
              versoes={versoesExibidas}
              mostrarEtapa={!selecionada}
            />
          </Cartao>

          <Cartao className="p-6">
            <TituloCartao>Últimas atividades</TituloCartao>
            <UltimasAtividades versoes={versoes} />
          </Cartao>
        </div>
      </div>
    </div>
  );
}
