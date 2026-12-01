import { beforeEach, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MinhasEntregas } from "./minhas-entregas";

const { bancaState } = vi.hoisted(() => ({
  bancaState: {
    isLoading: false,
    error: null as Error | null,
    data: null as {
      tccId: number;
      banca: { encerradaEm: string | null } | null;
      podeEnviar: boolean;
      motivoBloqueio: string | null;
    } | null,
  },
}));

vi.mock("./use-entregas", () => ({
  useEntregas: () => ({
    data: {
      tcc: {
        id: 3,
        titulo: "TCC",
        status: "EM_DESENVOLVIMENTO",
        aluno: { id: 10, nome: "Marina Souza" },
      },
      etapas: [
        {
          id: 1,
          nome: "Introdução",
          tipo: "CAPITULO",
          ordem: 1,
          status: "PENDENTE",
          _count: { versoes: 0 },
          versoes: [],
        },
      ],
      versoes: [],
    },
    isLoading: false,
    error: null,
  }),
  useIniciarEtapa: () => ({ mutate: vi.fn(), isPending: false }),
  useEnviarVersao: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock("@/features/banca/use-banca", () => ({
  useMinhaBanca: () => bancaState,
}));

vi.mock("@/features/banca/banca-aluno", () => ({
  BancaAluno: () => null,
}));

vi.mock("./lista-etapas", () => ({ ListaEtapas: () => null }));
vi.mock("./historico-versoes", () => ({ HistoricoVersoes: () => null }));
vi.mock("./ultimas-atividades", () => ({ UltimasAtividades: () => null }));

beforeEach(() => {
  bancaState.isLoading = false;
  bancaState.error = null;
  bancaState.data = {
    tccId: 3,
    banca: { encerradaEm: null },
    podeEnviar: false,
    motivoBloqueio: null,
  };
});

it("bloqueia novas entregas enquanto aguarda todos os avaliadores", () => {
  render(<MinhasEntregas />);

  expect(
    screen.getByText(
      "Seu TCC foi enviado à banca. Aguarde a avaliação de todos os avaliadores antes de enviar uma nova versão.",
    ),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Enviar versão" })).toBeDisabled();
  expect(screen.getByLabelText(/Arraste o arquivo aqui/)).toBeDisabled();
});

it("libera novas entregas depois que a banca foi encerrada", () => {
  bancaState.data = {
    tccId: 3,
    banca: { encerradaEm: "2026-11-24T00:00:00.000Z" },
    podeEnviar: false,
    motivoBloqueio: null,
  };

  render(<MinhasEntregas />);

  expect(screen.getByRole("button", { name: "Enviar versão" })).toBeEnabled();
  expect(
    screen.queryByText(/Aguarde a avaliação de todos os avaliadores/),
  ).not.toBeInTheDocument();
});
