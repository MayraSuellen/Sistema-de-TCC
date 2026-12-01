export const MOSTRAR_ATALHOS =
  process.env.NODE_ENV !== "production" ||
  process.env.NEXT_PUBLIC_MODO_DEMO === "true";

export const SENHA_DEMO = "Senha@1234";

const COORDENACAO = {
  nome: "Coordenação",
  detalhe: "Coordenador",
  iniciais: "CO",
  cor: "bg-slate-600",
  email: "coordenacao@flowtcc.dev",
};

export const ATALHO_COORDENACAO = COORDENACAO;

export const ATALHOS = [
  {
    nome: "Marina Souza",
    detalhe: "Aluna · 8º período",
    iniciais: "MS",
    cor: "bg-sapphire",
    email: "marina.souza@flowtcc.dev",
  },
  {
    nome: "Prof. Carlos Mendes",
    detalhe: "Orientador",
    iniciais: "CM",
    cor: "bg-flow-green",
    email: "carlos.mendes@flowtcc.dev",
  },
  {
    nome: "Profª. Helena Lima",
    detalhe: "Avaliadora (Banca)",
    iniciais: "HL",
    cor: "bg-flow-orange",
    email: "helena.lima@flowtcc.dev",
  },
  COORDENACAO,
];
