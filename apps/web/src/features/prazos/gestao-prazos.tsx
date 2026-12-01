"use client";

import { useEffect, useState } from "react";
import type { ComponentProps } from "react";
import dynamic from "next/dynamic";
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
  Selo,
  Sucesso,
  TituloCartao,
  Vazio,
} from "@/components/flow/ui";
import type { Orientando } from "@/features/tcc/tipos";
import { dataCurta, hojeIso, textoDiasRestantes } from "@/lib/formatos";
import { useReunioesDosTccs } from "@/features/agenda/use-reunioes";
import { useMinhaDisponibilidade } from "@/features/disponibilidade/use-disponibilidade";
import { NOME_MARCO, SITUACAO_PRAZO } from "./tipos";
import type { Prazo, TipoMarco } from "./tipos";
import {
  useAtualizarPrazo,
  useConcluirPrazo,
  useCriarPrazo,
  usePrazos,
  useRemoverPrazo,
} from "./use-prazos";

// O FullCalendar usa APIs do navegador: carrega so no cliente
const CalendarioPrazos = dynamic(() => import("./calendario-prazos"), {
  ssr: false,
  loading: () => <Vazio>Carregando calendário…</Vazio>,
});

const TIPOS = Object.keys(NOME_MARCO) as TipoMarco[];

const esquema = z.object({
  tccId: z.string(),
  tipo: z.enum(["QUALIFICACAO", "ENTREGA_PARCIAL", "DEFESA"]),
  dataLimite: z.string().min(1, "Informe a data."),
  descricao: z.string().trim().max(300, "Use até 300 caracteres."),
});
type Dados = z.infer<typeof esquema>;

const VAZIO: Dados = {
  tccId: "",
  tipo: "ENTREGA_PARCIAL",
  dataLimite: "",
  descricao: "",
};

function mensagemDeErro(e: unknown) {
  return e instanceof Error ? e.message : "Algo deu errado. Tente novamente.";
}

/*
 * Orientador: passa `orientandos` e cria marcos individuais.
 * Coordenacao: sem `orientandos`, cria prazos gerais (valem para todos).
 */
export function GestaoPrazos({ orientandos }: { orientandos?: Orientando[] }) {
  const porAluno = orientandos !== undefined;
  const { data: prazos = [], isLoading } = usePrazos();
  const consultasReunioes = useReunioesDosTccs(
    orientandos?.map((orientando) => orientando.id) ?? [],
  );
  const reunioes = consultasReunioes.flatMap((consulta) => {
    const dados = consulta.data;
    if (!dados) return [];
    return dados.reunioes
      .filter((reuniao) => reuniao.situacao === "MARCADA")
      .map((reuniao) => ({
        id: reuniao.id,
        pauta: reuniao.pauta,
        inicio: reuniao.inicio,
        duracaoMin: reuniao.duracaoMin,
        alunoNome: dados.tcc.aluno.nome,
      }));
  });
  const erroReunioes = consultasReunioes.find(
    (consulta) => consulta.error,
  )?.error;
  // RF08: bloqueios do orientador tambem aparecem no calendario de prazos
  const { data: disponibilidade } = useMinhaDisponibilidade(porAluno);
  const criar = useCriarPrazo();
  const atualizar = useAtualizarPrazo();
  const [editando, setEditando] = useState<Prazo | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: VAZIO });

  useEffect(() => {
    reset(
      editando
        ? {
            tccId: editando.tcc ? String(editando.tcc.id) : "",
            tipo: editando.tipo,
            dataLimite: editando.dataLimite,
            descricao: editando.descricao ?? "",
          }
        : VAZIO,
    );
  }, [editando, reset]);

  const aoEnviar = handleSubmit(async (dados) => {
    setErro(null);
    setAviso(null);
    if (porAluno && !editando && !dados.tccId) {
      setError("tccId", { message: "Escolha o aluno." });
      return;
    }
    // Prazo atrasado pode ser editado sem trocar a data; data nova precisa ser futura
    const mudouData = !editando || dados.dataLimite !== editando.dataLimite;
    if (mudouData && dados.dataLimite < hojeIso()) {
      setError("dataLimite", { message: "A data já passou." });
      return;
    }
    try {
      const campos = {
        tipo: dados.tipo,
        dataLimite: dados.dataLimite,
        descricao: dados.descricao,
      };
      if (editando) {
        await atualizar.mutateAsync({ id: editando.id, ...campos });
        setEditando(null);
        setAviso("Prazo atualizado. O aluno foi avisado da nova data.");
      } else {
        await criar.mutateAsync({
          ...campos,
          tccId: porAluno ? Number(dados.tccId) : undefined,
        });
        reset(VAZIO);
        setAviso(
          porAluno
            ? "Prazo salvo. O aluno foi avisado."
            : "Prazo geral salvo. Alunos e orientadores foram avisados.",
        );
      }
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Cartao className="p-6">
          <TituloCartao>
            {editando ? "Editar prazo" : porAluno ? "Novo marco" : "Novo prazo geral"}
          </TituloCartao>
          <form onSubmit={aoEnviar} noValidate className="flex flex-col gap-4">
            {erro && <Alerta>{erro}</Alerta>}

            {porAluno && (
              <CampoSelecao
                rotulo="Aluno"
                erro={errors.tccId?.message}
                disabled={!!editando}
                {...register("tccId")}
              >
                <option value="">Escolha o aluno</option>
                {orientandos.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.aluno.nome}
                  </option>
                ))}
              </CampoSelecao>
            )}

            <CampoSelecao
              rotulo="Tipo de marco"
              erro={errors.tipo?.message}
              {...register("tipo")}
            >
              {TIPOS.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {NOME_MARCO[tipo]}
                </option>
              ))}
            </CampoSelecao>

            <Campo
              rotulo="Data final"
              type="date"
              min={hojeIso()}
              erro={errors.dataLimite?.message}
              {...register("dataLimite")}
            />

            <CampoTexto
              rotulo="Observações"
              placeholder="Ex.: entrega do Capítulo 2 revisado."
              erro={errors.descricao?.message}
              {...register("descricao")}
            />

            <div className="flex gap-3">
              <Botao type="submit" disabled={isSubmitting} className="flex-1">
                {isSubmitting
                  ? "Salvando…"
                  : editando
                    ? "Salvar alterações"
                    : porAluno
                      ? "Salvar e avisar aluno"
                      : "Salvar e avisar todos"}
              </Botao>
              {editando && (
                <Botao variante="contorno" onClick={() => setEditando(null)}>
                  Cancelar
                </Botao>
              )}
            </div>
            {aviso && <Sucesso>{aviso}</Sucesso>}
          </form>
        </Cartao>

        <Cartao className="p-6">
          {erroReunioes && (
            <Alerta className="mb-3">
              Não foi possível carregar as reuniões no calendário:{" "}
              {String(erroReunioes)}
            </Alerta>
          )}
          <CalendarioPrazos
            prazos={prazos}
            reunioes={reunioes}
            bloqueios={disponibilidade?.bloqueios}
          />
        </Cartao>
      </div>

      <Cartao className="p-6">
        <TituloCartao>
          {porAluno ? "Próximos prazos — todos os orientandos" : "Todos os prazos"}
        </TituloCartao>
        {isLoading ? (
          <Vazio>Carregando prazos…</Vazio>
        ) : prazos.length === 0 ? (
          <Vazio>Nenhum prazo cadastrado ainda.</Vazio>
        ) : (
          <TabelaPrazos
            prazos={prazos}
            podeEditar={(p) => (porAluno ? !p.geral : true)}
            aoEditar={(p) => {
              setAviso(null);
              setEditando(p);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
      </Cartao>
    </div>
  );
}

function TabelaPrazos({
  prazos,
  podeEditar,
  aoEditar,
}: {
  prazos: Prazo[];
  podeEditar: (prazo: Prazo) => boolean;
  aoEditar: (prazo: Prazo) => void;
}) {
  const concluir = useConcluirPrazo();
  const remover = useRemoverPrazo();
  const [confirmandoRemocao, setConfirmandoRemocao] = useState<number | null>(
    null,
  );
  const [erro, setErro] = useState<string | null>(null);

  async function executar(acao: () => Promise<unknown>) {
    setErro(null);
    try {
      await acao();
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  }

  return (
    <div className="overflow-x-auto">
      {erro && <Alerta className="mb-3">{erro}</Alerta>}
      <table className="w-full min-w-[640px] text-left text-[13px]">
        <thead>
          <tr className="border-b border-slate-200 text-xs text-slate-500">
            <th className="py-2 pr-3 font-medium">Aluno</th>
            <th className="py-2 pr-3 font-medium">Marco</th>
            <th className="py-2 pr-3 font-medium">Data</th>
            <th className="py-2 pr-3 font-medium">Dias restantes</th>
            <th className="py-2 pr-3 font-medium">Status</th>
            <th className="py-2 font-medium">
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {prazos.map((prazo) => {
            const { rotulo, tom } = SITUACAO_PRAZO[prazo.situacao];
            const editavel = podeEditar(prazo);
            return (
              <tr key={prazo.id} className="border-b border-slate-100 last:border-0">
                <td className="py-3 pr-3 font-medium text-slate-600">
                  {prazo.tcc ? prazo.tcc.aluno.nome : "Todos (geral)"}
                </td>
                <td className="py-3 pr-3">
                  {NOME_MARCO[prazo.tipo]}
                  {prazo.descricao && (
                    <div className="text-xs text-slate-500">{prazo.descricao}</div>
                  )}
                </td>
                <td className="py-3 pr-3">{dataCurta(prazo.dataLimite)}</td>
                <td className="py-3 pr-3">
                  {prazo.situacao === "CUMPRIDO"
                    ? "—"
                    : textoDiasRestantes(prazo.diasRestantes)}
                </td>
                <td className="py-3 pr-3">
                  <Selo tom={tom}>{rotulo}</Selo>
                </td>
                <td className="py-3">
                  {editavel && (
                    <div className="flex justify-end gap-2">
                      {confirmandoRemocao === prazo.id ? (
                        <>
                          <BotaoTabela
                            perigo
                            onClick={() =>
                              executar(() => remover.mutateAsync(prazo.id))
                            }
                          >
                            Confirmar remoção
                          </BotaoTabela>
                          <BotaoTabela onClick={() => setConfirmandoRemocao(null)}>
                            Cancelar
                          </BotaoTabela>
                        </>
                      ) : (
                        <>
                          {!prazo.geral && (
                            <BotaoTabela
                              onClick={() =>
                                executar(() =>
                                  concluir.mutateAsync({
                                    id: prazo.id,
                                    concluido: prazo.situacao !== "CUMPRIDO",
                                  }),
                                )
                              }
                            >
                              {prazo.situacao === "CUMPRIDO"
                                ? "Reabrir"
                                : "Marcar cumprido"}
                            </BotaoTabela>
                          )}
                          <BotaoTabela onClick={() => aoEditar(prazo)}>
                            Editar
                          </BotaoTabela>
                          <BotaoTabela onClick={() => setConfirmandoRemocao(prazo.id)}>
                            Remover
                          </BotaoTabela>
                        </>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function BotaoTabela({
  perigo,
  ...props
}: ComponentProps<"button"> & { perigo?: boolean }) {
  return (
    <Botao
      variante="contorno"
      className={`px-3 py-1.5 text-xs ${perigo ? "border-flow-red text-flow-red hover:border-flow-red hover:text-flow-red" : ""}`}
      {...props}
    />
  );
}
