import { ROLES_KEY } from '../auth/decorators/roles.decorator';
import { PrazosController } from './prazos.controller';

function papeisDe(metodo: keyof PrazosController): string[] {
  return Reflect.getMetadata(ROLES_KEY, PrazosController.prototype[metodo]);
}

describe('PrazosController', () => {
  it('todos os papeis veem os prazos (o painel do avaliador mostra os do curso)', () => {
    expect(papeisDe('listar')).toEqual(
      expect.arrayContaining([
        'ALUNO',
        'ORIENTADOR',
        'AVALIADOR',
        'COORDENADOR',
      ]),
    );
  });

  it('so orientador e coordenacao criam prazos', () => {
    expect(papeisDe('criar')).toEqual(['ORIENTADOR', 'COORDENADOR']);
  });
});
