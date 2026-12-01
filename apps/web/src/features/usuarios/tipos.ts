import type { Papel } from "@/features/auth/tipos";

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  telefone: string | null;
  papel: Papel;
  ativo: boolean;
  criadoEm: string;
  aluno: {
    matricula: string;
    curso: string;
    periodo: number;
  } | null;
  orientador: {
    areaAtuacao: string;
    limiteOrientandos: number;
    orientandosAtivos: number;
  } | null;
  avaliador: { areaAtuacao: string; instituicao: string } | null;
  coordenador: { departamento: string } | null;
}

export interface NovoUsuario {
  nome: string;
  email: string;
  senha: string;
  papel: Papel;
  matricula?: string;
  curso?: string;
  periodo?: number;
  telefone?: string;
  areaAtuacao?: string;
  limiteOrientandos?: number;
  instituicao?: string;
  departamento?: string;
}

export interface Contato {
  email: string;
  telefone: string | null;
}

export const NOME_PAPEL: Record<Papel, string> = {
  ALUNO: "Aluno",
  ORIENTADOR: "Orientador",
  AVALIADOR: "Avaliador (banca)",
  COORDENADOR: "Coordenação",
};

export const CHAVE_USUARIOS = ["usuarios"] as const;
export const CHAVE_MEU_CONTATO = ["usuarios", "eu", "contato"] as const;
