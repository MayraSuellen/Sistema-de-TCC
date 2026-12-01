import {
  foraDosHorarios,
  interpretar,
  partesLocais,
  problemaNaReuniao,
  problemaNoBloqueio,
  problemaNosHorarios,
} from './disponibilidade.regras';

const faixa = (diaSemana: number, inicio: string, fim: string) => ({
  id: 'x',
  diaSemana,
  inicio,
  fim,
});

// 2026-10-08 e uma quinta-feira; 17:00Z = 14:00 em Sao Paulo (UTC-3)
const QUINTA_14H = new Date('2026-10-08T17:00:00Z');

describe('horarios semanais', () => {
  it('aceita faixas validas e rejeita fim antes do inicio', () => {
    expect(problemaNosHorarios([faixa(1, '08:00', '12:00')])).toBeNull();
    expect(problemaNosHorarios([faixa(1, '12:00', '08:00')])).toMatch(/depois/);
    expect(problemaNosHorarios([faixa(1, '08:00', '08:00')])).toMatch(/depois/);
  });

  it('rejeita dia da semana invalido e hora mal formada', () => {
    expect(problemaNosHorarios([faixa(7, '08:00', '12:00')])).toMatch(/Dia/);
    expect(problemaNosHorarios([faixa(1, '8:00', '12:00')])).toMatch(/HH:mm/);
  });

  it('rejeita faixas sobrepostas no mesmo dia, mas nao em dias diferentes', () => {
    expect(
      problemaNosHorarios([faixa(1, '08:00', '12:00'), faixa(1, '11:00', '13:00')]),
    ).toMatch(/sobrepostas/);
    expect(
      problemaNosHorarios([faixa(1, '08:00', '12:00'), faixa(2, '11:00', '13:00')]),
    ).toBeNull();
    // faixas que so se encostam nao se sobrepoem
    expect(
      problemaNosHorarios([faixa(1, '08:00', '12:00'), faixa(1, '12:00', '14:00')]),
    ).toBeNull();
  });
});

describe('bloqueios', () => {
  it('o fim precisa ser depois do inicio e ate um ano', () => {
    const inicio = new Date('2026-12-01T00:00:00Z');
    expect(problemaNoBloqueio(inicio, new Date('2026-12-02T00:00:00Z'))).toBeNull();
    expect(problemaNoBloqueio(inicio, inicio)).toMatch(/depois/);
    expect(problemaNoBloqueio(inicio, new Date('2028-01-01T00:00:00Z'))).toMatch(
      /um ano/,
    );
  });
});

describe('fuso da universidade', () => {
  it('converte o instante para dia da semana e minutos em Sao Paulo', () => {
    expect(partesLocais(QUINTA_14H)).toEqual({ diaSemana: 4, minutos: 14 * 60 });
    // 01:00Z de sexta ainda e quinta 22:00 em Sao Paulo
    expect(partesLocais(new Date('2026-10-09T01:00:00Z'))).toEqual({
      diaSemana: 4,
      minutos: 22 * 60,
    });
  });
});

describe('reuniao dentro da agenda', () => {
  it('sem horarios cadastrados nao ha restricao de horario', () => {
    expect(foraDosHorarios([], QUINTA_14H, 60)).toBe(false);
  });

  it('exige que a reuniao inteira caiba em uma faixa do dia', () => {
    const horarios = [faixa(4, '13:00', '15:00')];
    expect(foraDosHorarios(horarios, QUINTA_14H, 60)).toBe(false);
    expect(foraDosHorarios(horarios, QUINTA_14H, 90)).toBe(true); // termina 15:30
    expect(foraDosHorarios([faixa(3, '13:00', '15:00')], QUINTA_14H, 30)).toBe(
      true,
    ); // faixa de quarta
  });

  it('bloqueio recusa reuniao que o atravessa, mesmo dentro do horario', () => {
    const config = {
      horarios: [faixa(4, '08:00', '18:00')],
      bloqueios: [
        {
          id: 'b',
          inicio: '2026-10-08T17:30:00Z', // 14:30
          fim: '2026-10-08T20:00:00Z',
          motivo: 'Consulta',
        },
      ],
    };
    // 14:00-15:00 invade o bloqueio das 14:30
    expect(problemaNaReuniao(config, QUINTA_14H, 60)).toMatch(/indisponível/);
    // o motivo do orientador nao vaza para o aluno
    expect(problemaNaReuniao(config, QUINTA_14H, 60)).not.toMatch(/Consulta/);
    // 14:00-14:30 termina quando o bloqueio comeca: livre
    expect(problemaNaReuniao(config, QUINTA_14H, 30)).toBeNull();
  });
});

describe('leitura do JSON salvo', () => {
  it('arquivo ausente ou corrompido vira agenda vazia', () => {
    const vazia = { horarios: [], bloqueios: [] };
    expect(interpretar(null)).toEqual(vazia);
    expect(interpretar('{nao e json')).toEqual(vazia);
    expect(interpretar('{"horarios":"x"}')).toEqual(vazia);
  });
});
