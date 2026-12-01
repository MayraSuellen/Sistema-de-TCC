"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { esquemaSenha } from "@/features/auth/senha";
import {
  Alerta,
  Botao,
  Campo,
  CampoSelecao,
  Sucesso,
  TituloCartao,
} from "@/components/flow/ui";
import type { Papel } from "@/features/auth/tipos";
import { NOME_PAPEL } from "./tipos";
import type { NovoUsuario } from "./tipos";
import { useCadastrarUsuario } from "./use-usuarios";

const PAPEIS = Object.keys(NOME_PAPEL) as Papel[];

// Os campos do perfil so sao obrigatorios para o papel escolhido
const esquema = z
  .object({
    papel: z.enum(["ALUNO", "ORIENTADOR", "AVALIADOR", "COORDENADOR"]),
    nome: z.string().trim().min(3, "Informe o nome completo."),
    email: z.string().trim().email("E-mail inválido."),
    senha: esquemaSenha,
    matricula: z.string().trim(),
    curso: z.string().trim(),
    periodo: z.string(),
    telefone: z.string().trim(),
    areaAtuacao: z.string().trim(),
    limiteOrientandos: z.string(),
    instituicao: z.string().trim(),
    departamento: z.string().trim(),
  })
  .superRefine((d, ctx) => {
    const exigir = (campo: keyof typeof d, mensagem: string) => {
      if (!d[campo]) ctx.addIssue({ code: "custom", path: [campo], message: mensagem });
    };
    if (d.papel === "ALUNO") {
      exigir("matricula", "Informe a matrícula.");
      exigir("curso", "Informe o curso.");
      const periodo = Number(d.periodo);
      if (!Number.isInteger(periodo) || periodo < 1) {
        ctx.addIssue({ code: "custom", path: ["periodo"], message: "Período inválido." });
      }
      if (d.telefone && d.telefone.replace(/\D/g, "").length < 10) {
        ctx.addIssue({
          code: "custom",
          path: ["telefone"],
          message: "Informe o DDD e o número.",
        });
      }
    }
    if (d.papel === "ORIENTADOR" || d.papel === "AVALIADOR") {
      exigir("areaAtuacao", "Informe a área de atuação.");
    }
    if (d.papel === "ORIENTADOR" && d.limiteOrientandos) {
      const limite = Number(d.limiteOrientandos);
      if (!Number.isInteger(limite) || limite < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["limiteOrientandos"],
          message: "Use um número inteiro maior que zero.",
        });
      }
    }
    if (d.papel === "AVALIADOR") exigir("instituicao", "Informe a instituição.");
    if (d.papel === "COORDENADOR") exigir("departamento", "Informe o departamento.");
  });
type Dados = z.infer<typeof esquema>;

const VAZIO: Dados = {
  papel: "ALUNO",
  nome: "",
  email: "",
  senha: "",
  matricula: "",
  curso: "",
  periodo: "",
  telefone: "",
  areaAtuacao: "",
  limiteOrientandos: "",
  instituicao: "",
  departamento: "",
};

// Monta o corpo so com os campos do papel escolhido
function paraEnvio(d: Dados): NovoUsuario {
  const base = { nome: d.nome, email: d.email, senha: d.senha, papel: d.papel };
  switch (d.papel) {
    case "ALUNO":
      return {
        ...base,
        matricula: d.matricula,
        curso: d.curso,
        periodo: Number(d.periodo),
        telefone: d.telefone || undefined,
      };
    case "ORIENTADOR":
      return {
        ...base,
        areaAtuacao: d.areaAtuacao,
        limiteOrientandos: d.limiteOrientandos
          ? Number(d.limiteOrientandos)
          : undefined,
      };
    case "AVALIADOR":
      return { ...base, areaAtuacao: d.areaAtuacao, instituicao: d.instituicao };
    case "COORDENADOR":
      return { ...base, departamento: d.departamento };
  }
}

export function FormUsuario() {
  const cadastrar = useCadastrarUsuario();
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: VAZIO });
  const papel = useWatch({ control, name: "papel" });

  const aoEnviar = handleSubmit(async (dados) => {
    setErro(null);
    setFeito(null);
    try {
      const criado = await cadastrar.mutateAsync(paraEnvio(dados));
      reset({ ...VAZIO, papel: dados.papel });
      setFeito(
        `${criado.nome} foi cadastrado(a). Passe o e-mail e a senha para o primeiro acesso.`,
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    }
  });

  return (
    <form onSubmit={aoEnviar} noValidate className="flex flex-col gap-4">
      <TituloCartao className="mb-0">Novo usuário</TituloCartao>
      {erro && <Alerta>{erro}</Alerta>}

      <CampoSelecao rotulo="Perfil" {...register("papel")}>
        {PAPEIS.map((p) => (
          <option key={p} value={p}>
            {NOME_PAPEL[p]}
          </option>
        ))}
      </CampoSelecao>

      <Campo
        rotulo="Nome completo"
        autoComplete="off"
        erro={errors.nome?.message}
        {...register("nome")}
      />
      <Campo
        rotulo="E-mail"
        type="email"
        autoComplete="off"
        erro={errors.email?.message}
        {...register("email")}
      />
      <Campo
        rotulo="Senha inicial"
        type="password"
        autoComplete="new-password"
        erro={errors.senha?.message}
        {...register("senha")}
      />

      {papel === "ALUNO" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              rotulo="Matrícula"
              erro={errors.matricula?.message}
              {...register("matricula")}
            />
            <Campo
              rotulo="Período"
              type="number"
              min={1}
              erro={errors.periodo?.message}
              {...register("periodo")}
            />
          </div>
          <Campo rotulo="Curso" erro={errors.curso?.message} {...register("curso")} />
          <Campo
            rotulo="Telefone / WhatsApp (opcional)"
            type="tel"
            placeholder="(27) 99999-8888"
            erro={errors.telefone?.message}
            {...register("telefone")}
          />
        </>
      )}

      {(papel === "ORIENTADOR" || papel === "AVALIADOR") && (
        <Campo
          rotulo="Área de atuação"
          erro={errors.areaAtuacao?.message}
          {...register("areaAtuacao")}
        />
      )}
      {papel === "ORIENTADOR" && (
        <Campo
          rotulo="Limite de orientandos (opcional, padrão 25)"
          type="number"
          min={1}
          erro={errors.limiteOrientandos?.message}
          {...register("limiteOrientandos")}
        />
      )}
      {papel === "AVALIADOR" && (
        <Campo
          rotulo="Instituição"
          erro={errors.instituicao?.message}
          {...register("instituicao")}
        />
      )}
      {papel === "COORDENADOR" && (
        <Campo
          rotulo="Departamento"
          erro={errors.departamento?.message}
          {...register("departamento")}
        />
      )}

      <Botao type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Cadastrando…" : "Cadastrar"}
      </Botao>
      {feito && <Sucesso>{feito}</Sucesso>}
    </form>
  );
}
