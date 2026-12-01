export type Papel = "ALUNO" | "ORIENTADOR" | "AVALIADOR" | "COORDENADOR";

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  papel: Papel;
}

export const ROTA_INICIAL: Record<Papel, string> = {
  ALUNO: "/aluno",
  ORIENTADOR: "/orientador",
  COORDENADOR: "/coordenador",
  AVALIADOR: "/avaliador",
};
