import { BadRequestException } from '@nestjs/common';
import {
  escolherAvaliadores,
  formatarDataHora,
  motivoDeBloqueioDoEnvio,
  protocoloDaBanca,
} from './banca.regras';

describe('regras da banca', () => {
  it('protocolo fixo por TCC', () => {
    expect(protocoloDaBanca(2026, 7)).toBe('BANCA-2026-0007');
    expect(protocoloDaBanca(2026, 12345)).toBe('BANCA-2026-12345');
  });

  it('aceita de 1 a 3 avaliadores e tira repetidos', () => {
    expect(escolherAvaliadores([4])).toEqual([4]);
    expect(escolherAvaliadores([4, 5, 4, 6])).toEqual([4, 5, 6]);
  });

  it('recusa nenhum avaliador ou mais de 3', () => {
    expect(() => escolherAvaliadores([])).toThrow(BadRequestException);
    expect(() => escolherAvaliadores(undefined)).toThrow(
      'Escolha pelo menos um avaliador',
    );
    expect(() => escolherAvaliadores([1, 2, 3, 4])).toThrow('no máximo 3');
  });

  it('so libera o envio com o TCC completo aprovado', () => {
    expect(motivoDeBloqueioDoEnvio(null)).toContain('não tem a etapa');
    for (const status of [
      'PENDENTE',
      'EM_ANDAMENTO',
      'EM_AVALIACAO',
      'CORRECAO_SOLICITADA',
    ] as const) {
      expect(motivoDeBloqueioDoEnvio({ status })).toContain(
        'precisa aprovar o TCC completo',
      );
    }
    expect(motivoDeBloqueioDoEnvio({ status: 'APROVADA' })).toBeNull();
  });

  it('formata a data no horario de Brasilia', () => {
    // 17:03 UTC = 14:03 em Brasilia
    expect(formatarDataHora(new Date('2026-11-15T17:03:00Z'))).toBe(
      '15/11/2026 às 14:03',
    );
  });
});
