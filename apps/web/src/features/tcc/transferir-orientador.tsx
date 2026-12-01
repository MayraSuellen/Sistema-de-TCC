"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Alerta,
  Botao,
  Cartao,
  CampoSelecao,
  CampoTexto,
  Selo,
  Sucesso,
  TituloCartao,
  Vazio,
} from "@/components/flow/ui";
import { ListaOrientacoes } from "./lista-orientacoes";
import { STATUS_TCC } from "./tipos";
import {
  useOrientacoes,
  useOrientadoresDisponiveis,
  useTodosTccs,
  useTransferirTcc,
} from "./use-tcc";

const esquema = z.object({
  novoOrientadorId: z.string().min(1, "Escolha o novo orientador."),
  motivo: z
    .string()
    .trim()
    .min(5, "Explique o motivo (pelo menos 5 caracteres).")
    .max(500, "Use até 500 caracteres."),
});
type Dados = z.infer<typeof esquema>;

export function TransferirOrientador() {
  const tccId = Number(useSearchParams().get("tcc"));
  if (!Number.isInteger(tccId) || tccId <= 0) {
    return <Vazio>Escolha um TCC no painel.</Vazio>;
  }
  return <Transferencia tccId={tccId} />;
}

function Transferencia({ tccId }: { tccId: number }) {
  const { data: tccs, isLoading } = useTodosTccs();
  const tcc = tccs?.find((t) => t.id === tccId);

  if (isLoading) return <Vazio>Carregando…</Vazio>;
  if (!tcc) return <Vazio>TCC não encontrado.</Vazio>;

  const status = STATUS_TCC[tcc.status];

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/coordenador"
        className="inline-flex w-fit items-center gap-1.5 text-[13px] font-medium text-sapphire hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar ao painel
      </Link>

      <Cartao className="p-6">
        <Selo tom={status.tom} className="mb-2.5">
          {status.rotulo}
        </Selo>
        <h2 className="mb-1 text-[17px] font-semibold text-sapphire">{tcc.titulo}</h2>
        <p className="text-[13px] text-slate-500">
          {tcc.aluno.nome} · Orientador atual:{" "}
          {tcc.orientadorAtual?.nome ?? "nenhum"}
        </p>
      </Cartao>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Cartao className="p-6">
          <FormTransferencia
            tccId={tccId}
            orientadorAtualId={tcc.orientadorAtual?.id ?? null}
            nomeAluno={tcc.aluno.nome}
          />
        </Cartao>
        <Cartao className="p-6">
          <TituloCartao>Histórico de orientação</TituloCartao>
          <HistoricoOrientacao tccId={tccId} />
        </Cartao>
      </div>
    </div>
  );
}

function FormTransferencia({
  tccId,
  orientadorAtualId,
  nomeAluno,
}: {
  tccId: number;
  orientadorAtualId: number | null;
  nomeAluno: string;
}) {
  const { data: orientadores = [], isLoading } = useOrientadoresDisponiveis();
  const transferir = useTransferirTcc(tccId);
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: { novoOrientadorId: "", motivo: "" },
  });

  const opcoes = orientadores.filter((o) => o.id !== orientadorAtualId);

  const aoEnviar = handleSubmit(async (dados) => {
    setErro(null);
    setFeito(null);
    try {
      await transferir.mutateAsync({
        novoOrientadorId: Number(dados.novoOrientadorId),
        motivo: dados.motivo,
      });
      const novo = orientadores.find((o) => o.id === Number(dados.novoOrientadorId));
      reset();
      setFeito(
        `Pronto: ${nomeAluno} agora é orientado(a) por ${novo?.nome ?? "outro professor"}. Aluno e orientadores foram avisados.`,
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    }
  });

  return (
    <form onSubmit={aoEnviar} noValidate className="flex flex-col gap-4">
      <TituloCartao className="mb-0">Trocar orientador</TituloCartao>
      <p className="-mt-2 text-[13px] text-slate-500">
        O vínculo atual é encerrado com o motivo abaixo e fica no histórico.
        As entregas já enviadas passam a ser avaliadas pelo novo orientador.
      </p>
      {erro && <Alerta>{erro}</Alerta>}

      <CampoSelecao
        rotulo="Novo orientador"
        erro={errors.novoOrientadorId?.message}
        disabled={isLoading}
        {...register("novoOrientadorId")}
      >
        <option value="">{isLoading ? "Carregando…" : "Escolha o orientador"}</option>
        {opcoes.map((o) => (
          <option key={o.id} value={o.id} disabled={o.vagasDisponiveis === 0}>
            {o.nome}
            {o.areaAtuacao ? ` · ${o.areaAtuacao}` : ""}
            {o.vagasDisponiveis === 0
              ? " (sem vagas)"
              : ` (${o.vagasDisponiveis} ${o.vagasDisponiveis === 1 ? "vaga" : "vagas"})`}
          </option>
        ))}
      </CampoSelecao>

      <CampoTexto
        rotulo="Motivo da troca"
        rows={4}
        placeholder="Ex.: afastamento do professor, mudança de tema da pesquisa."
        erro={errors.motivo?.message}
        {...register("motivo")}
      />

      <Botao type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Transferindo…" : "Confirmar troca"}
      </Botao>
      {feito && <Sucesso>{feito}</Sucesso>}
    </form>
  );
}

function HistoricoOrientacao({ tccId }: { tccId: number }) {
  const { data: historico = [], isLoading } = useOrientacoes(tccId);

  if (isLoading) return <Vazio>Carregando…</Vazio>;
  if (historico.length === 0) return <Vazio>Sem orientadores registrados.</Vazio>;

  return <ListaOrientacoes historico={historico} />;
}
