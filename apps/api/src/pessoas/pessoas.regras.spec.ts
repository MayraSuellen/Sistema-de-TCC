import { normalizarTelefone } from './pessoas.regras';

describe('normalizarTelefone', () => {
  it('aceita celular e fixo com DDD', () => {
    expect(normalizarTelefone('(27) 99999-8888')).toBe('27999998888');
    expect(normalizarTelefone('27 3333-4444')).toBe('2733334444');
  });

  it('tira o codigo do pais', () => {
    expect(normalizarTelefone('+55 27 99999-8888')).toBe('27999998888');
  });

  it('recusa numero sem DDD ou com DDD comecando em zero', () => {
    expect(normalizarTelefone('99999-8888')).toBeNull();
    expect(normalizarTelefone('(02) 99999-8888')).toBeNull();
  });
});
