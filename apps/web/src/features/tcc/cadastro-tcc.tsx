"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Alerta,
  Botao,
  Campo,
  CampoSelecao,
  CampoTexto,
  Cartao,
  TituloCartao,
} from "@/components/flow/ui";
import { useCadastrarTcc, useOrientadoresDisponiveis } from "./use-tcc";

const esquema = z.object({
  titulo: z.string().trim().min(1, "Informe o título.").max(200),
  areaPesquisa: z.string().trim().min(1, "Informe a área.").max(120),
  resumo: z.string().trim().min(1, "Escreva um resumo.").max(5000),
  orientadorId: z.string().min(1, "Escolha o orientador."),
});
type Dados = z.infer<typeof esquema>;

/* RF02: o aluno cadastra o TCC e escolhe o orientador entre os que tem vaga */
export function CadastroTcc() {
  const { data: orientadores = [], isLoading } = useOrientadoresDisponiveis();
  const cadastrar = useCadastrarTcc();
  const [erro, setErro] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema) });

  const aoEnviar = handleSubmit(async (dados) => {
    setErro(null);
    try {
      await cadastrar.mutateAsync({
        ...dados,
        orientadorId: Number(dados.orientadorId),
      });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    }
  });

  return (
    <Cartao className="max-w-2xl p-6">
      <TituloCartao className="mb-1">Cadastre o seu TCC</TituloCartao>
      <p className="mb-5 text-sm text-slate-500">
        Comece pelo tema e pelo orientador. Dá para ajustar título e resumo
        depois.
      </p>
      <form onSubmit={aoEnviar} noValidate className="flex flex-col gap-4">
        {erro && <Alerta>{erro}</Alerta>}
        <Campo
          rotulo="Título"
          erro={errors.titulo?.message}
          {...register("titulo")}
        />
        <Campo
          rotulo="Área de pesquisa"
          placeholder="Ex.: Interação Humano-Computador"
          erro={errors.areaPesquisa?.message}
          {...register("areaPesquisa")}
        />
        <CampoTexto
          rotulo="Resumo"
          rows={4}
          erro={errors.resumo?.message}
          {...register("resumo")}
        />
        <CampoSelecao
          rotulo="Orientador"
          erro={errors.orientadorId?.message}
          disabled={isLoading}
          {...register("orientadorId")}
        >
          <option value="">
            {isLoading ? "Carregando…" : "Escolha o orientador"}
          </option>
          {orientadores.map((o) => (
            <option key={o.id} value={o.id} disabled={o.vagasDisponiveis === 0}>
              {o.nome}
              {o.areaAtuacao ? ` · ${o.areaAtuacao}` : ""}
              {o.vagasDisponiveis === 0
                ? " (sem vagas)"
                : ` (${o.vagasDisponiveis} ${o.vagasDisponiveis === 1 ? "vaga" : "vagas"})`}
            </option>
          ))}
        </CampoSelecao>
        <Botao type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Cadastrando…" : "Cadastrar TCC"}
        </Botao>
      </form>
    </Cartao>
  );
}
