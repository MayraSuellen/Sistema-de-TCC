const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

// Datas sem horario chegam da API como "AAAA-MM-DD"
function partes(dataIso: string) {
  const [ano, mes, dia] = dataIso.slice(0, 10).split("-").map(Number);
  return { ano, mes, dia };
}

/** "09 de outubro" (com o ano quando nao for o ano corrente) */
export function dataPorExtenso(dataIso: string) {
  const { ano, mes, dia } = partes(dataIso);
  const texto = `${String(dia).padStart(2, "0")} de ${MESES[mes - 1]}`;
  return ano === new Date().getFullYear() ? texto : `${texto} de ${ano}`;
}

/** "09 out" */
export function dataCurta(dataIso: string) {
  const { mes, dia } = partes(dataIso);
  return `${String(dia).padStart(2, "0")} ${MESES[mes - 1].slice(0, 3)}`;
}

/** "3 dias", "hoje", "amanhã", "venceu há 2 dias" */
export function textoDiasRestantes(dias: number) {
  if (dias === 0) return "hoje";
  if (dias === 1) return "amanhã";
  if (dias > 1) return `${dias} dias`;
  if (dias === -1) return "venceu ontem";
  return `venceu há ${-dias} dias`;
}

/** "hoje às 11h42", "ontem", "há 9 dias" */
export function tempoRelativo(dataHoraIso: string, agora = new Date()) {
  const data = new Date(dataHoraIso);
  const meiaNoite = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((meiaNoite(agora) - meiaNoite(data)) / 86_400_000);

  if (dias <= 0) {
    const h = String(data.getHours()).padStart(2, "0");
    const m = String(data.getMinutes()).padStart(2, "0");
    return `hoje às ${h}h${m}`;
  }
  if (dias === 1) return "ontem";
  return `há ${dias} dias`;
}

export function iniciais(nome: string) {
  const partesNome = nome.trim().split(/\s+/);
  const primeira = partesNome[0]?.[0] ?? "";
  const ultima = partesNome.length > 1 ? partesNome.at(-1)![0] : "";
  return (primeira + ultima).toUpperCase();
}

/** Data de hoje no fuso local, "AAAA-MM-DD" (para o min de inputs de data) */
export function hojeIso() {
  return new Date().toLocaleDateString("en-CA");
}

/** "27999998888" -> "(27) 99999-8888" */
export function formatarTelefone(digitos: string) {
  const ddd = digitos.slice(0, 2);
  const numero = digitos.slice(2);
  const corte = numero.length - 4;
  return `(${ddd}) ${numero.slice(0, corte)}-${numero.slice(corte)}`;
}

/** Link para abrir a conversa no WhatsApp (o numero vai com o 55 do Brasil) */
export function linkWhatsApp(digitos: string) {
  return `https://wa.me/55${digitos}`;
}

/** Data e hora (ISO com fuso) no horario local: "14h00" */
export function horario(dataHoraIso: string) {
  const d = new Date(dataHoraIso);
  return `${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}`;
}

/** "Quinta-feira, 08 de outubro" (data e hora ISO, no horario local) */
export function diaPorExtenso(dataHoraIso: string) {
  const d = new Date(dataHoraIso);
  const semana = d.toLocaleDateString("pt-BR", { weekday: "long" });
  return `${semana[0].toUpperCase()}${semana.slice(1)}, ${dataPorExtenso(
    d.toLocaleDateString("en-CA"),
  )}`;
}
