// Regras de cadastro sem dependencia de banco, para poderem ser testadas isoladas.

// Telefone com DDD: 10 digitos (fixo) ou 11 (celular). Aceita o +55 na frente.
// Retorna so os digitos, ou null se o numero nao for valido.
export function normalizarTelefone(texto: string) {
  let digitos = texto.replace(/\D/g, '');
  if (digitos.length > 11 && digitos.startsWith('55')) {
    digitos = digitos.slice(2);
  }
  if (digitos.length !== 10 && digitos.length !== 11) return null;
  if (digitos.startsWith('0')) return null;
  return digitos;
}
