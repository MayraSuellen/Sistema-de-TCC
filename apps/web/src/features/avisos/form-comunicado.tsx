"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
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
  Sucesso,
  TituloCartao,
} from "@/components/flow/ui";
import { useApi } from "@/hooks/use-api";

const PUBLICOS = {
  TODOS: "Todos (alunos, orientadores e avaliadores)",
  ALUNOS: "Alunos",
  ORIENTADORES: "Orientadores",
  AVALIADORES: "Avaliadores",
} as const;

const esquema = z.object({
  publico: z.enum(["TODOS", "ALUNOS", "ORIENTADORES", "AVALIADORES"]),
  titulo: z.string().trim().min(1, "Informe o título.").max(120),
  mensagem: z.string().trim().min(1, "Escreva a mensagem.").max(2000),
});
type Dados = z.infer<typeof esquema>;

/* A coordenacao publica um comunicado; cada destinatario recebe um aviso */
export function FormComunicado() {
  const api = useApi();
  const publicar = useMutation({
    mutationFn: (dados: Dados) =>
      api<{ destinatarios: number }>("/avisos/comunicados", {
        method: "POST",
        body: JSON.stringify(dados),
      }),
  });
  const [resultado, setResultado] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: { publico: "TODOS", titulo: "", mensagem: "" },
  });

  const aoEnviar = handleSubmit(async (dados) => {
    setErro(null);
    setResultado(null);
    try {
      const { destinatarios } = await publicar.mutateAsync(dados);
      reset();
      setResultado(
        destinatarios === 1
          ? "Comunicado enviado para 1 pessoa."
          : `Comunicado enviado para ${destinatarios} pessoas.`,
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    }
  });

  return (
    <Cartao className="max-w-2xl p-6">
      <TituloCartao>Novo comunicado</TituloCartao>
      <form onSubmit={aoEnviar} noValidate className="flex flex-col gap-4">
        {erro && <Alerta>{erro}</Alerta>}
        <CampoSelecao
          rotulo="Para quem"
          erro={errors.publico?.message}
          {...register("publico")}
        >
          {Object.entries(PUBLICOS).map(([valor, rotulo]) => (
            <option key={valor} value={valor}>
              {rotulo}
            </option>
          ))}
        </CampoSelecao>
        <Campo
          rotulo="Título"
          placeholder="Ex.: Semana de defesas"
          erro={errors.titulo?.message}
          {...register("titulo")}
        />
        <CampoTexto
          rotulo="Mensagem"
          rows={5}
          erro={errors.mensagem?.message}
          {...register("mensagem")}
        />
        <Botao type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Enviando…" : "Publicar comunicado"}
        </Botao>
        {resultado && <Sucesso>{resultado}</Sucesso>}
      </form>
    </Cartao>
  );
}
