import {
  problemaNaData,
  quandoPorExtenso,
  situacaoDaReuniao,
} from './reunioes.regras';

const AGORA = new Date('2026-10-08T15:00:00.000Z');

describe('situacaoDaReuniao', () => {
  it('reuniao no futuro esta marcada', () => {
    const r = {
      inicio: new Date('2026-10-09T17:00:00Z'),
      ata: null,
      canceladaEm: null,
    };
    expect(situacaoDaReuniao(r, AGORA)).toBe('MARCADA');
  });

  it('reuniao que ja passou espera a ata ate alguem registrar', () => {
    const r = {
      inicio: new Date('2026-10-07T17:00:00Z'),
      ata: null,
      canceladaEm: null,
    };
    expect(situacaoDaReuniao(r, AGORA)).toBe('AGUARDANDO_ATA');
    expect(situacaoDaReuniao({ ...r, ata: 'Ajustes ABNT' }, AGORA)).toBe(
      'REALIZADA',
    );
  });

  it('cancelada vale mais que a data', () => {
    const r = {
      inicio: new Date('2026-10-09T17:00:00Z'),
      ata: null,
      canceladaEm: AGORA,
    };
    expect(situacaoDaReuniao(r, AGORA)).toBe('CANCELADA');
  });
});

describe('problemaNaData', () => {
  it('aceita datas dentro da janela', () => {
    expect(problemaNaData(new Date('2026-11-01T12:00:00Z'), AGORA)).toBeNull();
    expect(problemaNaData(new Date('2026-03-01T12:00:00Z'), AGORA)).toBeNull();
  });

  it('recusa reuniao muito no futuro ou antiga demais', () => {
    expect(problemaNaData(new Date('2027-06-01T12:00:00Z'), AGORA)).toMatch(
      /180 dias/,
    );
    expect(problemaNaData(new Date('2025-09-01T12:00:00Z'), AGORA)).toMatch(
      /mais de um ano/,
    );
  });
});

describe('quandoPorExtenso', () => {
  it('mostra a hora no fuso de Sao Paulo', () => {
    expect(quandoPorExtenso(new Date('2026-10-08T17:00:00Z'))).toBe(
      '08/10 às 14h00',
    );
  });
});
