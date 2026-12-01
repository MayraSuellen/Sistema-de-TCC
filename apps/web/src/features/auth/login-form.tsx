"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Alerta, Avatar, Botao, Campo } from "@/components/flow/ui";
import { ApiError } from "@/lib/api";
import { ATALHOS, MOSTRAR_ATALHOS, SENHA_DEMO } from "./demo";
import { useAuth } from "./auth-context";
import { Marca } from "./painel-marca";
import { ROTA_INICIAL } from "./tipos";

const esquema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Informe o e-mail.")
    .email("Informe um e-mail válido."),
  senha: z.string().min(1, "Informe a senha."),
});

type Dados = z.infer<typeof esquema>;

export function LoginForm() {
  const router = useRouter();
  const { usuario, carregando, entrar } = useAuth();
  const [erro, setErro] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema) });

  // Quem ja esta logado vai direto para o seu painel
  useEffect(() => {
    if (!carregando && usuario) router.replace(ROTA_INICIAL[usuario.papel]);
  }, [carregando, usuario, router]);

  const aoEnviar = handleSubmit(async ({ email, senha }) => {
    setErro(null);
    try {
      const logado = await entrar(email, senha);
      router.replace(ROTA_INICIAL[logado.papel]);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setErro("E-mail ou senha inválidos.");
      } else if (e instanceof ApiError) {
        setErro(e.message);
      } else {
        setErro("Algo deu errado. Tente novamente.");
      }
    }
  });

  return (
    <div className="flex min-w-[320px] flex-[1_1_480px] items-center justify-center bg-white px-8 py-14">
      <div className="w-full max-w-[380px]">
        <div className="mb-8 lg:hidden">
          <Marca claro />
        </div>

        <h2 className="mb-1.5 text-2xl font-semibold text-sapphire">
          Bem-vindo de volta
        </h2>
        <p className="mb-7 text-sm text-slate-500">
          Entre para acompanhar o seu TCC.
        </p>

        <form onSubmit={aoEnviar} noValidate>
          {erro && <Alerta className="mb-4">{erro}</Alerta>}

          <div className="mb-3 flex flex-col gap-4">
            <Campo
              rotulo="E-mail institucional"
              type="email"
              autoComplete="username"
              placeholder="nome.sobrenome@uvv.br"
              erro={errors.email?.message}
              {...register("email")}
            />
            <Campo
              rotulo="Senha"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              erro={errors.senha?.message}
              {...register("senha")}
            />
          </div>

          <div className="mb-5 flex justify-end">
            <Link
              href="/recuperar-senha"
              className="text-[13px] font-medium text-sapphire"
            >
              Esqueci minha senha
            </Link>
          </div>

          <Botao type="submit" disabled={isSubmitting} className="w-full p-[13px]">
            {isSubmitting ? "Entrando…" : "Entrar"}
          </Botao>
        </form>

        {MOSTRAR_ATALHOS && (
          <>
            <div className="my-7 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs text-slate-500">
                ambiente de teste — preencher como
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>
            <div className="flex flex-col gap-2.5">
              {ATALHOS.map((atalho) => (
                <button
                  key={atalho.email}
                  type="button"
                  onClick={() => {
                    setValue("email", atalho.email);
                    setValue("senha", SENHA_DEMO);
                    setErro(null);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3.5 text-left hover:border-sapphire hover:shadow-flow-sm"
                >
                  <Avatar iniciais={atalho.iniciais} cor={atalho.cor} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-sapphire">
                      {atalho.nome}
                    </div>
                    <div className="text-xs text-slate-500">
                      {atalho.detalhe}
                    </div>
                  </div>
                  <svg
                    viewBox="0 0 24 24"
                    className="h-[18px] w-[18px] shrink-0 fill-none stroke-slate-500"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))}
            </div>
          </>
        )}

        <p className="mt-7 text-center text-xs text-slate-500">
          Novo por aqui? Fale com a coordenação do seu curso.
        </p>
      </div>
    </div>
  );
}
