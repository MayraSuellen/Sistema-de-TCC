// RF08: regras de horarios e bloqueios do orientador, sem dependencia de banco.

export const FUSO = 'America/Sao_Paulo';

export interface HorarioSemanal {
  id: string;
  // 0 = domingo ... 6 = sabado
  diaSemana: number;
  inicio: string; // "HH:mm"
  fim: string; // "HH:mm"
}

export interface Bloqueio {
  id: string;
  inicio: string; // ISO 8601
  fim: string; // ISO 8601
  motivo: string | null;
}

export interface Disponibilidade {
  horarios: HorarioSemanal[];
  bloqueios: Bloqueio[];
}

export const MAX_HORARIOS = 70;
export const MAX_BLOQUEIOS = 200;
// Um bloqueio (ferias, congresso) nao passa de um ano
export const MAX_DURACAO_BLOQUEIO_MS = 366 * 24 * 60 * 60 * 1000;

export const VAZIA: Disponibilidade = { horarios: [], bloqueios: [] };

const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function minutosDoDia(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

// Mensagem de erro para a lista de horarios semanais, ou null se ok
export function problemaNosHorarios(horarios: HorarioSemanal[]) {
  if (horarios.length > MAX_HORARIOS) {
    return `Use no máximo ${MAX_HORARIOS} faixas de horário.`;
  }
  for (const h of horarios) {
    if (!Number.isInteger(h.diaSemana) || h.diaSemana < 0 || h.diaSemana > 6) {
      return 'Dia da semana inválido.';
    }
    if (!HORA.test(h.inicio) || !HORA.test(h.fim)) {
      return 'Use horários no formato HH:mm.';
    }
    if (minutosDoDia(h.fim) <= minutosDoDia(h.inicio)) {
      return 'O fim de cada faixa precisa ser depois do inicio.';
    }
  }
  // Faixas do mesmo dia nao podem se sobrepor
  for (let dia = 0; dia <= 6; dia++) {
    const faixas = horarios
      .filter((h) => h.diaSemana === dia)
      .sort((a, b) => minutosDoDia(a.inicio) - minutosDoDia(b.inicio));
    for (let i = 1; i < faixas.length; i++) {
      if (minutosDoDia(faixas[i].inicio) < minutosDoDia(faixas[i - 1].fim)) {
        return 'Há faixas de horário sobrepostas no mesmo dia.';
      }
    }
  }
  return null;
}

// Mensagem de erro para um bloqueio novo, ou null se ok
export function problemaNoBloqueio(inicio: Date, fim: Date) {
  if (fim.getTime() <= inicio.getTime()) {
    return 'O fim do bloqueio precisa ser depois do inicio.';
  }
  if (fim.getTime() - inicio.getTime() > MAX_DURACAO_BLOQUEIO_MS) {
    return 'Um bloqueio pode durar no máximo um ano.';
  }
  return null;
}

// Dia da semana e minutos desde 00:00, no fuso da universidade
export function partesLocais(instante: Date) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: FUSO,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instante);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value;
  const dias = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return {
    diaSemana: dias.indexOf(valor('weekday') ?? ''),
    minutos: Number(valor('hour')) * 60 + Number(valor('minute')),
  };
}

// O orientador so recebe reuniao dentro das faixas que cadastrou. Sem nenhuma
// faixa cadastrada, nao ha restricao de horario (so os bloqueios valem).
export function foraDosHorarios(
  horarios: HorarioSemanal[],
  inicio: Date,
  duracaoMin: number,
) {
  if (horarios.length === 0) return false;
  const { diaSemana, minutos } = partesLocais(inicio);
  const fim = minutos + duracaoMin;
  return !horarios.some(
    (h) =>
      h.diaSemana === diaSemana &&
      minutosDoDia(h.inicio) <= minutos &&
      fim <= minutosDoDia(h.fim),
  );
}

export function bloqueioQueCobre(
  bloqueios: Bloqueio[],
  inicio: Date,
  duracaoMin: number,
) {
  const ini = inicio.getTime();
  const fim = ini + duracaoMin * 60_000;
  return bloqueios.find(
    (b) =>
      new Date(b.inicio).getTime() < fim && new Date(b.fim).getTime() > ini,
  );
}

// Mensagem de erro para uma reuniao que nao cabe na agenda do orientador
export function problemaNaReuniao(
  config: Disponibilidade,
  inicio: Date,
  duracaoMin: number,
) {
  // O motivo do bloqueio e do orientador: nao vai para a mensagem do aluno
  if (bloqueioQueCobre(config.bloqueios, inicio, duracaoMin)) {
    return 'O orientador está indisponível neste horário. Escolha outro.';
  }
  if (foraDosHorarios(config.horarios, inicio, duracaoMin)) {
    return 'Este horário está fora do atendimento do orientador. Veja os horários disponíveis e escolha outro.';
  }
  return null;
}

// Le o JSON salvo, ignorando o que nao tiver o formato esperado
export function interpretar(texto: string | null): Disponibilidade {
  if (!texto) return { horarios: [], bloqueios: [] };
  try {
    const bruto = JSON.parse(texto) as Partial<Disponibilidade>;
    return {
      horarios: Array.isArray(bruto.horarios) ? bruto.horarios : [],
      bloqueios: Array.isArray(bruto.bloqueios) ? bruto.bloqueios : [],
    };
  } catch {
    return { horarios: [], bloqueios: [] };
  }
}
