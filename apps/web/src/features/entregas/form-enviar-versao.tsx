"use client";

import { useRef, useState } from "react";
import type { DragEvent, FormEvent } from "react";
import { X } from "lucide-react";
import {
  Alerta,
  Botao,
  Campo,
  CampoSelecao,
  CampoTexto,
  Sucesso,
  TituloCartao,
} from "@/components/flow/ui";
import { cn } from "@/lib/utils";
import {
  EXTENSOES_ACEITAS,
  formatarTamanho,
  TAMANHO_MAXIMO,
  TIPOS_MATERIAL,
} from "./tipos";
import type { EtapaDoTcc, TipoMaterial } from "./tipos";
import { useEnviarVersao } from "./use-entregas";

function problemaNoArquivo(arquivo: File) {
  const extensao = /\.[^.]+$/.exec(arquivo.name.toLowerCase())?.[0] ?? "";
  if (!EXTENSOES_ACEITAS.includes(extensao)) return "Envie um PDF ou DOCX.";
  if (arquivo.size > TAMANHO_MAXIMO) return "O arquivo passa de 4 MB.";
  if (arquivo.size === 0) return "O arquivo está vazio.";
  return null;
}

export function FormEnviarVersao({
  etapas,
  bloqueada = false,
  motivoBloqueio,
}: {
  etapas: EtapaDoTcc[];
  bloqueada?: boolean;
  motivoBloqueio?: string;
}) {
  const enviar = useEnviarVersao();
  const entrada = useRef<HTMLInputElement>(null);

  const capitulos = etapas.filter((e) => e.tipo === "CAPITULO");
  const completo = etapas.find((e) => e.tipo === "TCC_COMPLETO");
  const comCorrecao = etapas.filter((e) => e.status === "CORRECAO_SOLICITADA");
  const primeiroAberto = capitulos.find((e) => e.status !== "APROVADA");

  // Se ha correcao pendente, ja abre na opcao de reenviar a versao corrigida
  const [tipo, setTipo] = useState<TipoMaterial>(
    comCorrecao.length > 0 ? "CORRECAO" : "CAPITULO",
  );
  const [capituloId, setCapituloId] = useState("");
  const [correcaoId, setCorrecaoId] = useState("");
  const [nomeOutro, setNomeOutro] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviada, setEnviada] = useState<string | null>(null);

  // A lista de etapas muda depois de cada envio; o valor escolhido so vale
  // enquanto a etapa ainda esta na lista
  const capituloEfetivo = capitulos.some((e) => String(e.id) === capituloId)
    ? capituloId
    : String(primeiroAberto?.id ?? capitulos[0]?.id ?? "");
  const correcaoEfetiva = comCorrecao.some((e) => String(e.id) === correcaoId)
    ? correcaoId
    : String(comCorrecao[0]?.id ?? "");

  const etapaEscolhida =
    tipo === "CAPITULO"
      ? capitulos.find((e) => String(e.id) === capituloEfetivo)
      : tipo === "TCC_COMPLETO"
        ? completo
        : tipo === "CORRECAO"
          ? comCorrecao.find((e) => String(e.id) === correcaoEfetiva)
          : undefined;
  const outroExistente =
    tipo === "OUTRO"
      ? etapas.find((e) => e.tipo === "OUTRO" && e.nome === nomeOutro.trim())
      : undefined;

  function escolher(novo: File | undefined) {
    if (bloqueada) return;
    setEnviada(null);
    if (!novo) return;
    const problema = problemaNoArquivo(novo);
    setErro(problema);
    setArquivo(problema ? null : novo);
  }

  function aoSoltar(e: DragEvent) {
    e.preventDefault();
    setArrastando(false);
    escolher(e.dataTransfer.files[0]);
  }

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    if (bloqueada) return;
    setEnviada(null);

    if (tipo === "OUTRO" && !nomeOutro.trim()) {
      setErro("Informe o nome do material.");
      return;
    }
    if (tipo !== "OUTRO" && !etapaEscolhida) {
      setErro(
        tipo === "CORRECAO"
          ? "Nenhuma etapa tem correção solicitada."
          : "Escolha a etapa.",
      );
      return;
    }
    if (!arquivo) {
      setErro("Escolha o arquivo da versão.");
      return;
    }

    setErro(null);
    try {
      const versao = await enviar.mutateAsync({
        tipoMaterial: tipo,
        etapaId: tipo === "OUTRO" ? undefined : etapaEscolhida?.id,
        nomeOutro: tipo === "OUTRO" ? nomeOutro.trim() : undefined,
        observacoes: observacoes.trim(),
        arquivo,
      });
      setEnviada(
        `Mandou bem! A versão ${versao.numero} (${versao.etapa.nome}) foi enviada para o orientador.`,
      );
      setArquivo(null);
      setObservacoes("");
      setNomeOutro("");
      if (entrada.current) entrada.current.value = "";
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    }
  }

  return (
    <form onSubmit={aoEnviar} noValidate>
      <TituloCartao>Nova entrega</TituloCartao>
      {bloqueada && (
        <Alerta>
          {motivoBloqueio ??
            "As novas entregas estão temporariamente bloqueadas."}
        </Alerta>
      )}
      <fieldset disabled={bloqueada} className="min-w-0 border-0 p-0">
        <div className="flex flex-col gap-4">
          {erro && <Alerta>{erro}</Alerta>}

          <CampoSelecao
            rotulo="Tipo de material"
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value as TipoMaterial);
              setErro(null);
            }}
          >
            {TIPOS_MATERIAL.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.rotulo}
              </option>
            ))}
          </CampoSelecao>

          {tipo === "CAPITULO" && (
            <CampoSelecao
              rotulo="Capítulo / etapa"
              value={capituloEfetivo}
              onChange={(e) => setCapituloId(e.target.value)}
            >
              {capitulos.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                  {e.status === "APROVADA" ? " (aprovada)" : ""}
                </option>
              ))}
            </CampoSelecao>
          )}

          {tipo === "CORRECAO" &&
            (comCorrecao.length === 0 ? (
              <p className="text-[13px] text-slate-500">
                Nenhuma etapa tem correção solicitada no momento.
              </p>
            ) : (
              <CampoSelecao
                rotulo="Etapa com correção solicitada"
                value={correcaoEfetiva}
                onChange={(e) => setCorrecaoId(e.target.value)}
              >
                {comCorrecao.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nome}
                  </option>
                ))}
              </CampoSelecao>
            ))}

          {tipo === "OUTRO" && (
            <>
              <Campo
                rotulo="Nome do material"
                placeholder="Ex.: Plano de pesquisa"
                maxLength={100}
                value={nomeOutro}
                onChange={(e) => setNomeOutro(e.target.value)}
              />
              {outroExistente && (
                <p className="-mt-2 text-xs text-slate-500">
                  Já existe um material com esse nome: este envio será uma nova
                  versão dele.
                </p>
              )}
            </>
          )}

          {etapaEscolhida?.status === "EM_AVALIACAO" && (
            <p className="text-xs text-slate-500">
              Esta etapa já tem uma versão em avaliação. Ao enviar outra, a
              anterior será marcada como substituída.
            </p>
          )}
          {etapaEscolhida?.status === "APROVADA" && (
            <p className="text-xs text-slate-500">
              Esta etapa já foi aprovada. Se você enviar uma nova versão, ela
              será avaliada de novo e a etapa volta para{" "}
              <strong>Em avaliação</strong>. A versão aprovada continua no
              histórico.
            </p>
          )}

          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-slate-600">
              Arquivo
            </span>
            {arquivo && (
              <div className="mb-2.5 flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium text-slate-600">
                    {arquivo.name}
                  </div>
                  <div className="text-xs text-slate-500">
                    {formatarTamanho(arquivo.size)}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Remover arquivo"
                  onClick={() => {
                    setArquivo(null);
                    if (entrada.current) entrada.current.value = "";
                  }}
                  className="rounded p-1 text-slate-500 hover:text-flow-red"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setArrastando(true);
              }}
              onDragLeave={() => setArrastando(false)}
              onDrop={aoSoltar}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-1 rounded-lg border-[1.5px] border-dashed border-slate-300 px-4 py-6 text-center focus-within:border-sapphire hover:border-sapphire",
                arrastando && "border-sapphire bg-slate-50",
              )}
            >
              <span className="text-[13px] text-slate-600">
                Arraste {arquivo ? "outro" : "o"} arquivo aqui ou{" "}
                <span className="font-medium text-sapphire">
                  clique para selecionar
                </span>
              </span>
              <span className="text-xs text-slate-500">
                PDF ou DOCX, até 4 MB
              </span>
              <input
                ref={entrada}
                type="file"
                accept={EXTENSOES_ACEITAS.join(",")}
                className="sr-only"
                onChange={(e) => escolher(e.target.files?.[0])}
              />
            </label>
          </div>

          <CampoTexto
            rotulo="Observações"
            placeholder="O que mudou nesta versão?"
            value={observacoes}
            maxLength={2000}
            onChange={(e) => setObservacoes(e.target.value)}
          />

          <Botao type="submit" disabled={enviar.isPending}>
            {enviar.isPending ? "Enviando…" : "Enviar versão"}
          </Botao>

          {enviada && (
            <Sucesso>
              <div className="font-semibold">{enviada}</div>
              <div className="mt-0.5 text-slate-500">
                A etapa agora está <strong>Em avaliação</strong>.
              </div>
            </Sucesso>
          )}
        </div>
      </fieldset>
    </form>
  );
}
