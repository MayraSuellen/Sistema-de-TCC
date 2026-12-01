import {
  diasAte,
  hojeNaUniversidade,
  paraDataBr,
  situacaoDoPrazo,
} from './prazos.regras';

const data = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe('regras de prazo', () => {
  it('usa o dia de Brasilia, nao o de UTC', () => {
    // 01h UTC do dia 20 ainda e dia 19 em Brasilia
    expect(hojeNaUniversidade(new Date('2026-10-20T01:00:00Z'))).toBe(
      '2026-10-19',
    );
  });

  it('conta os dias ate o prazo', () => {
    expect(diasAte(data('2026-10-22'), '2026-10-19')).toBe(3);
    expect(diasAte(data('2026-10-19'), '2026-10-19')).toBe(0);
    expect(diasAte(data('2026-10-17'), '2026-10-19')).toBe(-2);
  });

  it.each([
    ['2026-10-18', null, 'ATRASADO'],
    ['2026-10-19', null, 'PROXIMO'],
    ['2026-10-26', null, 'PROXIMO'],
    ['2026-10-27', null, 'EM_DIA'],
    ['2026-10-01', new Date(), 'CUMPRIDO'],
  ])('prazo em %s (concluido: %s) fica %s', (dia, concluidoEm, esperado) => {
    const { situacao } = situacaoDoPrazo(
      { dataLimite: data(dia), concluidoEm },
      '2026-10-19',
    );
    expect(situacao).toBe(esperado);
  });

  it('formata a data no padrao brasileiro', () => {
    expect(paraDataBr('2026-11-20')).toBe('20/11/2026');
  });
});
