"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Bell,
  CalendarClock,
  CalendarDays,
  Clock,
  FileText,
  History,
  House,
  LogOut,
  Megaphone,
  Users,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { Marca } from "@/features/auth/painel-marca";
import { RequireAuth } from "@/features/auth/require-auth";
import type { Papel } from "@/features/auth/tipos";
import { useAvisos } from "@/features/avisos/use-avisos";
import { iniciais } from "@/lib/formatos";
import { cn } from "@/lib/utils";

interface ItemMenu {
  rotulo: string;
  href: string;
  icone: LucideIcon;
}

const MENU: Record<Papel, ItemMenu[]> = {
  ALUNO: [
    { rotulo: "Painel", href: "/aluno", icone: House },
    { rotulo: "Minhas entregas", href: "/aluno/entregas", icone: FileText },
    { rotulo: "Agenda", href: "/aluno/agenda", icone: CalendarClock },
    { rotulo: "Histórico", href: "/historico", icone: History },
  ],
  ORIENTADOR: [
    { rotulo: "Painel", href: "/orientador", icone: House },
    { rotulo: "Prazos", href: "/orientador/prazos", icone: CalendarDays },
    { rotulo: "Agenda", href: "/orientador/agenda", icone: CalendarClock },
    { rotulo: "Disponibilidade", href: "/orientador/disponibilidade", icone: Clock },
  ],
  COORDENADOR: [
    { rotulo: "Painel", href: "/coordenador", icone: House },
    { rotulo: "Usuários", href: "/coordenador/usuarios", icone: Users },
    { rotulo: "Prazos gerais", href: "/coordenador/prazos", icone: CalendarDays },
    { rotulo: "Comunicados", href: "/coordenador/comunicados", icone: Megaphone },
  ],
  AVALIADOR: [{ rotulo: "Painel", href: "/avaliador", icone: House }],
};

const ROTULO_PAPEL: Record<Papel, string> = {
  ALUNO: "Aluno",
  ORIENTADOR: "Orientador",
  COORDENADOR: "Coordenação",
  AVALIADOR: "Avaliador (banca)",
};

// Com trailingSlash o pathname pode vir como "/aluno/"
function semBarraFinal(caminho: string) {
  return caminho.length > 1 ? caminho.replace(/\/$/, "") : caminho;
}

function Menu({ papel }: { papel: Papel }) {
  const atual = semBarraFinal(usePathname());

  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {MENU[papel].map(({ rotulo, href, icone: Icone }) => {
        const ativo = atual === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={ativo ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#B9C6DA] hover:bg-white/5 hover:text-white",
              ativo && "bg-white/10 text-white",
            )}
          >
            <Icone className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}

function Usuario() {
  const { usuario, sair } = useAuth();
  const router = useRouter();
  if (!usuario) return null;

  return (
    <div className="flex items-center gap-2.5 border-white/10 p-2.5 lg:border-t">
      <div
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#8FDCBB] text-xs font-semibold text-sapphire"
      >
        {iniciais(usuario.nome)}
      </div>
      <div className="hidden min-w-0 flex-1 sm:block">
        <div className="truncate text-[13px] font-semibold text-white">
          {usuario.nome}
        </div>
        <div className="text-[11px] text-[#B9C6DA]">
          {ROTULO_PAPEL[usuario.papel]}
        </div>
      </div>
      <button
        type="button"
        aria-label="Sair"
        title="Sair"
        onClick={() => {
          sair();
          router.replace("/login");
        }}
        className="rounded-md p-1 text-[#B9C6DA] hover:text-white"
      >
        <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </button>
    </div>
  );
}

function SinoDeAvisos() {
  const { data } = useAvisos();
  const naoLidos = data?.naoLidos ?? 0;

  return (
    <Link
      href="/avisos"
      aria-label={
        naoLidos > 0 ? `Avisos: ${naoLidos} não lidos` : "Avisos"
      }
      className="relative rounded-md p-1.5 text-slate-500 hover:text-sapphire"
    >
      <Bell className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      {naoLidos > 0 && (
        <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full border-[1.5px] border-white bg-flow-orange px-1 text-center text-[10px] font-semibold leading-[15px] text-white">
          {naoLidos > 9 ? "9+" : naoLidos}
        </span>
      )}
    </Link>
  );
}

/* Estrutura das telas logadas: menu lateral + cabecalho + conteudo */
export function AppShell({
  papel,
  titulo,
  subtitulo,
  acoes,
  children,
}: {
  papel?: Papel | Papel[];
  titulo: string;
  subtitulo?: string;
  acoes?: ReactNode;
  children: ReactNode;
}) {
  return (
    <RequireAuth papel={papel}>
      <ShellLogado titulo={titulo} subtitulo={subtitulo} acoes={acoes}>
        {children}
      </ShellLogado>
    </RequireAuth>
  );
}

function ShellLogado({
  titulo,
  subtitulo,
  acoes,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  acoes?: ReactNode;
  children: ReactNode;
}) {
  const { usuario, coordenadorOriginal, voltarAoCoordenador } = useAuth();
  const router = useRouter();
  if (!usuario) return null;

  return (
    <div className="min-h-screen lg:flex">
      <aside className="flex flex-col gap-4 bg-sapphire px-4 py-4 lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:justify-between lg:py-6">
        <div className="flex flex-col gap-4 lg:gap-8">
          <div className="flex items-center justify-between px-2.5">
            <Marca />
            <div className="lg:hidden">
              <Usuario />
            </div>
          </div>
          <Menu papel={usuario.papel} />
        </div>
        <div className="hidden lg:block">
          <Usuario />
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-5 pb-14 pt-8 lg:px-10">
        {coordenadorOriginal && (
          <div
            role="status"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <p>
              <span className="font-semibold">Executando como {usuario.nome}.</span>{" "}
              Acesso temporário iniciado por {coordenadorOriginal.usuario.nome}.
            </p>
            <button
              type="button"
              onClick={() => {
                if (voltarAoCoordenador()) {
                  router.replace("/coordenador");
                }
              }}
              className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-medium hover:bg-amber-100"
            >
              Voltar para coordenação
            </button>
          </div>
        )}
        <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[22px] font-semibold text-sapphire">{titulo}</h1>
            {subtitulo && (
              <p className="mt-1 text-sm text-slate-500">{subtitulo}</p>
            )}
          </div>
          <div className="flex items-center gap-4">
            {acoes}
            <SinoDeAvisos />
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
