export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Opcoes = Omit<RequestInit, "headers"> & {
  token?: string | null;
  headers?: Record<string, string>;
};

async function requisitar(caminho: string, opcoes: Opcoes) {
  const { token, headers, ...resto } = opcoes;
  // Com FormData (upload) o navegador define o Content-Type com o boundary
  const json = !(resto.body instanceof FormData);

  let resposta: Response;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      ...resto,
      headers: {
        ...(json ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch {
    throw new ApiError(
      0,
      "Não foi possível conectar ao servidor. Tente novamente.",
    );
  }

  if (!resposta.ok) {
    let mensagem = "Algo deu errado. Tente novamente.";
    try {
      const corpo = await resposta.json();
      mensagem = Array.isArray(corpo.message)
        ? corpo.message.join(", ")
        : (corpo.message ?? mensagem);
    } catch {
      // resposta sem corpo JSON
    }
    throw new ApiError(resposta.status, mensagem);
  }

  return resposta;
}

export async function api<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const resposta = await requisitar(caminho, opcoes);
  if (resposta.status === 204) return undefined as T;
  return (await resposta.json()) as T;
}


// Baixa um arquivo protegido (precisa do token, entao nao da para usar um <a href>)
export async function baixarArquivo(
  caminho: string,
  token: string | null,
  nomePadrao: string,
) {
  const resposta = await requisitar(caminho, { token });
  const disposicao = resposta.headers.get("content-disposition") ?? "";
  const nome = /filename\*=UTF-8''([^;]+)/.exec(disposicao)?.[1];

  const url = URL.createObjectURL(await resposta.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = nome ? decodeURIComponent(nome) : nomePadrao;
  link.click();
  URL.revokeObjectURL(url);
}
