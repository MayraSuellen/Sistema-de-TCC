export type TipoAviso =
  | "COMUNICADO"
  | "PRAZO"
  | "ENTREGA_ENVIADA"
  | "ENTREGA_AVALIADA"
  | "ORIENTADOR_ALTERADO"
  | "REUNIAO";

export interface Aviso {
  id: number;
  tipo: TipoAviso;
  titulo: string;
  mensagem: string | null;
  link: string | null;
  lidoEm: string | null;
  criadoEm: string;
}

export interface CaixaDeAvisos {
  naoLidos: number;
  itens: Aviso[];
}

export const CHAVE_AVISOS = ["avisos"] as const;

// Cor do marcador de cada tipo, como na "Atividade recente" do prototipo
export const COR_AVISO: Record<TipoAviso, string> = {
  COMUNICADO: "bg-sapphire",
  PRAZO: "bg-flow-orange",
  ENTREGA_ENVIADA: "bg-flow-orange",
  ENTREGA_AVALIADA: "bg-flow-green",
  ORIENTADOR_ALTERADO: "bg-slate-500",
  REUNIAO: "bg-sapphire",
};
