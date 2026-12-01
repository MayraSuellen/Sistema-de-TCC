"use client";

import Link from "next/link";
import { Cartao, Selo, TituloCartao, Vazio } from "@/components/flow/ui";
import { ListaAvisos } from "@/features/avisos/lista-avisos";
import { useAvisos } from "@/features/avisos/use-avisos";
import { ListaPrazos } from "@/features/prazos/lista-prazos";
import { usePrazos } from "@/features/prazos/use-prazos";
import { MeuContato } from "@/features/usuarios/meu-contato";
import { CadastroTcc } from "./cadastro-tcc";
import { STATUS_TCC } from "./tipos";
import type { Tcc } from "./tipos";
import { useMeuTcc } from "./use-tcc";

// "Proximo passo" do prototipo, conforme o status do TCC
const PROXIMO_PASSO: Record<Tcc["status"], { texto: string; acao?: string }> = {
  EM_DESENVOLVIMENTO: {
    texto: "Envie a primeira versão do seu trabalho",
    acao: "Enviar agora",
  },
  PRONTO_PARA_REVISAO: { texto: "Sua última versão está com o orientador" },
  SOLICITADA_CORRECAO: {
    texto: "O orientador pediu correções: envie uma nova versão",
    acao: "Ver comentários",
  },
  ENTREGA_CONCLUIDA: {
    texto: "Entrega aprovada. Siga para a próxima etapa",
    acao: "Enviar próxima",
  },
};

function CartaoMeuContato() {
  return (
    <Cartao className="p-5">
      <MeuContato />
    </Cartao>
  );
}

function ProximoPasso({ status }: { status: Tcc["status"] }) {
  const passo = PROXIMO_PASSO[status];
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-sapphire px-6 py-5">
      <div>
        <div className="text-xs font-medium uppercase tracking-wide text-[#B9C6DA]">
          Próximo passo
        </div>
        <div className="text-base font-semibold text-white">{passo.texto}</div>
      </div>
      {passo.acao && (
        <Link
          href="/aluno/entregas"
          className="rounded-lg border border-white/30 bg-white/15 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/25"
        >
          {passo.acao}
        </Link>
      )}
    </div>
  );
}

export function PainelAluno() {
  const { data: tcc, isLoading, isError } = useMeuTcc();
  const { data: prazos = [] } = usePrazos();
  const { data: avisos } = useAvisos();

  if (isLoading)
    return (
      <div className="flex flex-col gap-5">
        <Vazio>Carregando…</Vazio>
        <CartaoMeuContato />
      </div>
    );
  if (isError)
    return (
      <div className="flex flex-col gap-5">
        <Vazio>Não foi possível carregar o seu TCC.</Vazio>
        <CartaoMeuContato />
      </div>
    );
  if (!tcc)
    return (
      <div className="flex flex-col gap-5">
        <CartaoMeuContato />
        <CadastroTcc />
      </div>
    );

  const status = STATUS_TCC[tcc.status];

  return (
    <div className="flex flex-col gap-5">
      <Cartao className="p-6">
        <Selo tom={status.tom} className="mb-2.5">
          {status.rotulo}
        </Selo>
        <h2 className="mb-1 text-[17px] font-semibold text-sapphire">
          {tcc.titulo}
        </h2>
        <p className="text-[13px] text-slate-500">
          {tcc.orientadorAtual
            ? `Orientador: ${tcc.orientadorAtual.nome}`
            : "Sem orientador no momento"}
          {` · Área: ${tcc.areaPesquisa}`}
        </p>
      </Cartao>

      <ProximoPasso status={tcc.status} />

      <div className="grid gap-5 md:grid-cols-2">
        <Cartao className="p-5">
          <TituloCartao>Próximos prazos</TituloCartao>
          <ListaPrazos prazos={prazos} limite={4} />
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
          <ListaAvisos avisos={avisos?.itens.slice(0, 4) ?? []} />
        </Cartao>
      </div>

      <CartaoMeuContato />
    </div>
  );
}
