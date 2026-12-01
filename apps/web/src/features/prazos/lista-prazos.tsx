import { Selo, Vazio } from "@/components/flow/ui";
import { dataPorExtenso, textoDiasRestantes } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { NOME_MARCO, SITUACAO_PRAZO } from "./tipos";
import type { Prazo } from "./tipos";

/* "Proximos prazos" do painel do aluno: cada marco com a data e quanto falta */
export function ListaPrazos({
  prazos,
  limite,
  mostrarAluno = false,
}: {
  prazos: Prazo[];
  limite?: number;
  // Para quem acompanha varios alunos (coordenacao)
  mostrarAluno?: boolean;
}) {
  const pendentes = prazos.filter((p) => p.situacao !== "CUMPRIDO");
  const visiveis = limite ? pendentes.slice(0, limite) : pendentes;

  if (visiveis.length === 0) {
    return <Vazio>Nenhum prazo pendente por enquanto.</Vazio>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {visiveis.map((prazo) => {
        const { tom } = SITUACAO_PRAZO[prazo.situacao];
        return (
          <li
            key={prazo.id}
            className={cn(
              "flex items-center justify-between gap-3 rounded-lg px-3 py-2.5",
              prazo.situacao === "PROXIMO" && "bg-flow-orange-bg",
              prazo.situacao === "ATRASADO" && "bg-flow-red-bg",
              prazo.situacao === "EM_DIA" && "bg-slate-50",
            )}
          >
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-slate-600">
                {NOME_MARCO[prazo.tipo]}
                {prazo.geral && (
                  <span className="font-normal text-slate-500"> · geral</span>
                )}
                {mostrarAluno && prazo.tcc && (
                  <span className="font-normal text-slate-500">
                    {" · "}
                    {prazo.tcc.aluno.nome}
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500">
                {dataPorExtenso(prazo.dataLimite)}
                {prazo.descricao && ` · ${prazo.descricao}`}
              </div>
            </div>
            <Selo tom={tom} className="shrink-0">
              {prazo.situacao === "EM_DIA" && prazo.diasRestantes > 30
                ? "em dia"
                : textoDiasRestantes(prazo.diasRestantes)}
            </Selo>
          </li>
        );
      })}
    </ul>
  );
}
