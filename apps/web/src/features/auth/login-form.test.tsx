import { beforeEach, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginForm } from "./login-form";

const { entrar, substituir } = vi.hoisted(() => ({
  entrar: vi.fn(),
  substituir: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: substituir }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
  }: {
    href: string;
    children: import("react").ReactNode;
  }) => <a href={href}>{children}</a>,
}));

vi.mock("./auth-context", () => ({
  useAuth: () => ({
    usuario: null,
    carregando: false,
    entrar,
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  entrar.mockResolvedValue({ papel: "ALUNO" });
});

it("redireciona o aluno depois de um login bem-sucedido", async () => {
  const usuario = userEvent.setup();
  render(<LoginForm />);

  await usuario.type(
    screen.getByLabelText("E-mail institucional"),
    "aluna@flowtcc.dev",
  );
  await usuario.type(screen.getByLabelText("Senha"), "senha-segura");
  await usuario.click(screen.getByRole("button", { name: "Entrar" }));

  await waitFor(() => {
    expect(entrar).toHaveBeenCalledWith("aluna@flowtcc.dev", "senha-segura");
  });
  expect(substituir).toHaveBeenCalledWith("/aluno");
});
