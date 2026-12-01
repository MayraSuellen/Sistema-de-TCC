import { z } from "zod";

export const esquemaSenha = z
  .string()
  .min(8, "A senha precisa de pelo menos 8 caracteres.")
  .regex(/\p{Lu}/u, "A senha precisa ter pelo menos uma letra maiúscula.")
  .regex(/[^\p{L}\p{N}]/u, "A senha precisa ter pelo menos um caractere especial.");
