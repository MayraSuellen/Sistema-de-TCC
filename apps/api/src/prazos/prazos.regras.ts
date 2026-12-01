// Regras de prazo sem dependencia de banco, para poderem ser testadas isoladas.

export type SituacaoPrazo = 'CUMPRIDO' | 'ATRASADO' | 'PROXIMO' | 'EM_DIA';

// A partir de quantos dias restantes o prazo passa a aparecer como "proximo"
export const DIAS_PARA_PROXIMO = 7;

export const NOME_DO_MARCO = {
  QUALIFICACAO: 'Qualificação',
  ENTREGA_PARCIAL: 'Entrega parcial',
  DEFESA: 'Defesa',
} as const;

const UM_DIA_MS = 24 * 60 * 60 * 1000;

// "Hoje" no fuso da universidade, no formato AAAA-MM-DD
export function hojeNaUniversidade(agora = new Date()) {
  return agora.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

// Campos @db.Date chegam como meia-noite UTC; so a parte da data importa
export function paraDataIso(data: Date) {
  return data.toISOString().slice(0, 10);
}

export function paraDataBr(dataIso: string) {
  const [ano, mes, dia] = dataIso.split('-');
  return `${dia}/${mes}/${ano}`;
}

export function diasAte(dataLimite: Date, hoje: string) {
  return Math.round(
    (Date.parse(paraDataIso(dataLimite)) - Date.parse(hoje)) / UM_DIA_MS,
  );
}

export function situacaoDoPrazo(
  prazo: { dataLimite: Date; concluidoEm: Date | null },
  hoje: string,
) {
  const diasRestantes = diasAte(prazo.dataLimite, hoje);
  let situacao: SituacaoPrazo;
  if (prazo.concluidoEm) situacao = 'CUMPRIDO';
  else if (diasRestantes < 0) situacao = 'ATRASADO';
  else if (diasRestantes <= DIAS_PARA_PROXIMO) situacao = 'PROXIMO';
  else situacao = 'EM_DIA';
  return { situacao, diasRestantes };
}
