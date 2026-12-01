// Regras de reuniao sem dependencia de banco, para poderem ser testadas isoladas.

export type SituacaoReuniao =
  'MARCADA' | 'AGUARDANDO_ATA' | 'REALIZADA' | 'CANCELADA';

export const DURACOES_MIN = [30, 45, 60, 90] as const;

// Ate quando da para marcar uma reuniao (e registrar uma que ja passou)
const UM_DIA_MS = 24 * 60 * 60 * 1000;
export const DIAS_MAXIMOS_A_FRENTE = 180;
export const DIAS_MAXIMOS_ATRAS = 365;

export function situacaoDaReuniao(
  reuniao: { inicio: Date; ata: string | null; canceladaEm: Date | null },
  agora = new Date(),
): SituacaoReuniao {
  if (reuniao.canceladaEm) return 'CANCELADA';
  if (reuniao.inicio > agora) return 'MARCADA';
  return reuniao.ata ? 'REALIZADA' : 'AGUARDANDO_ATA';
}

// Mensagem de erro para uma data fora da janela permitida, ou null se ok
export function problemaNaData(inicio: Date, agora = new Date()) {
  const diferenca = inicio.getTime() - agora.getTime();
  if (diferenca > DIAS_MAXIMOS_A_FRENTE * UM_DIA_MS) {
    return `Marque a reunião para no máximo ${DIAS_MAXIMOS_A_FRENTE} dias à frente.`;
  }
  if (-diferenca > DIAS_MAXIMOS_ATRAS * UM_DIA_MS) {
    return 'Reuniões com mais de um ano não podem ser registradas.';
  }
  return null;
}

// "08/10 as 14h00" no fuso da universidade, para os avisos
export function quandoPorExtenso(inicio: Date) {
  const partes = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(inicio);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value;
  return `${valor('day')}/${valor('month')} às ${valor('hour')}h${valor('minute')}`;
}
