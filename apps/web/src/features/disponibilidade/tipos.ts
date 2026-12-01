// RF08: horarios de atendimento e bloqueios do calendario do orientador

export interface HorarioSemanal {
  id: string;
  // 0 = domingo ... 6 = sabado
  diaSemana: number;
  inicio: string; // "HH:mm"
  fim: string; // "HH:mm"
}

export interface Bloqueio {
  id: string;
  inicio: string; // ISO com fuso
  fim: string;
  // O aluno nao recebe o motivo
  motivo?: string | null;
}

export interface Disponibilidade {
  horarios: HorarioSemanal[];
  bloqueios: Bloqueio[];
}

export const NOME_DIA = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

// Segunda a sexta primeiro, como o orientador pensa na semana
export const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];

const dd = (n: number) => String(n).padStart(2, "0");
const diaMes = (d: Date) => `${dd(d.getDate())}/${dd(d.getMonth() + 1)}`;
const hora = (d: Date) => `${dd(d.getHours())}h${dd(d.getMinutes())}`;
const meiaNoite = (d: Date) => d.getHours() === 0 && d.getMinutes() === 0;

/** "10/12 a 20/12 (dia inteiro)" ou "08/10, 14h00 às 16h00" */
export function descreverPeriodo(b: Pick<Bloqueio, "inicio" | "fim">) {
  const ini = new Date(b.inicio);
  const fim = new Date(b.fim);
  if (meiaNoite(ini) && meiaNoite(fim)) {
    const ultimoDia = new Date(fim.getTime() - 60_000);
    return diaMes(ini) === diaMes(ultimoDia)
      ? `${diaMes(ini)} (dia inteiro)`
      : `${diaMes(ini)} a ${diaMes(ultimoDia)} (dia inteiro)`;
  }
  return diaMes(ini) === diaMes(fim)
    ? `${diaMes(ini)}, ${hora(ini)} às ${hora(fim)}`
    : `${diaMes(ini)} ${hora(ini)} a ${diaMes(fim)} ${hora(fim)}`;
}
