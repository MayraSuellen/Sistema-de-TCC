import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormEnviarVersao } from "./form-enviar-versao";

const { mutateAsync } = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
}));

vi.mock("./use-entregas", () => ({
  useEnviarVersao: () => ({ mutateAsync, isPending: false }),
}));

it("recusa no formulário um arquivo acima do limite de 4 MB", async () => {
  const usuario = userEvent.setup();
  render(
    <FormEnviarVersao
      etapas={[
        {
          id: 1,
          nome: "Introdução",
          tipo: "CAPITULO",
          ordem: 1,
          status: "PENDENTE",
          _count: { versoes: 0 },
          versoes: [],
        },
      ]}
    />,
  );

  const arquivoMaiorQueOLimite = new File(
    [new Uint8Array(5 * 1024 * 1024)],
    "introducao.pdf",
    { type: "application/pdf" },
  );
  await usuario.upload(
    screen.getByLabelText(/Arraste o arquivo aqui/),
    arquivoMaiorQueOLimite,
  );

  expect(screen.getByRole("alert")).toHaveTextContent(
    "O arquivo passa de 4 MB.",
  );
  expect(mutateAsync).not.toHaveBeenCalled();
});
