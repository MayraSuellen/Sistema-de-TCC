import {
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { UsuarioAutenticado } from './auth.types';
import { AuthService } from './auth.service';
import { PessoasRepository } from '../pessoas/pessoas.repository';
import { JwtService } from '@nestjs/jwt';

const COORDENADOR = {
  id: 1,
  nome: 'Coordenação',
  email: 'coordenacao@flowtcc.dev',
  papel: 'COORDENADOR',
  ativo: true,
  criadoEm: new Date(),
};

const ALUNO = {
  id: 2,
  nome: 'Marina Souza',
  email: 'marina@flowtcc.dev',
  papel: 'ALUNO',
  ativo: true,
  criadoEm: new Date(),
};

describe('AuthService.assumirComo', () => {
  const pessoas = {
    buscarPublicoPorId: jest.fn(),
  };
  const jwt = { signAsync: jest.fn().mockResolvedValue('token-temporario') };
  const service = new AuthService(
    pessoas as unknown as PessoasRepository,
    jwt as unknown as JwtService,
  );
  const coordenadorLogado: UsuarioAutenticado = {
    id: COORDENADOR.id,
    papel: 'COORDENADOR',
  };

  beforeEach(() => {
    pessoas.buscarPublicoPorId.mockReset();
    jwt.signAsync.mockClear();
  });

  it('emite token temporário do perfil ativo e registra o coordenador no token', async () => {
    pessoas.buscarPublicoPorId
      .mockResolvedValueOnce(COORDENADOR)
      .mockResolvedValueOnce(ALUNO);

    await expect(
      service.assumirComo(coordenadorLogado, ALUNO.id),
    ).resolves.toEqual({
      accessToken: 'token-temporario',
      usuario: {
        id: ALUNO.id,
        nome: ALUNO.nome,
        email: ALUNO.email,
        papel: ALUNO.papel,
      },
    });
    expect(jwt.signAsync).toHaveBeenCalledWith(
      {
        sub: ALUNO.id,
        papel: ALUNO.papel,
        impersonadorId: COORDENADOR.id,
      },
      { expiresIn: '15m' },
    );
  });

  it('rejeita coordenador inativo ou rebaixado', async () => {
    pessoas.buscarPublicoPorId.mockResolvedValueOnce({
      ...COORDENADOR,
      ativo: false,
    });

    await expect(
      service.assumirComo(coordenadorLogado, ALUNO.id),
    ).rejects.toThrow(UnauthorizedException);
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('não permite iniciar impersonação aninhada', async () => {
    await expect(
      service.assumirComo(
        { ...coordenadorLogado, impersonadorId: 7 },
        ALUNO.id,
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(pessoas.buscarPublicoPorId).not.toHaveBeenCalled();
  });

  it('não permite executar como a própria conta da coordenação', async () => {
    pessoas.buscarPublicoPorId.mockResolvedValueOnce(COORDENADOR);

    await expect(
      service.assumirComo(coordenadorLogado, COORDENADOR.id),
    ).rejects.toThrow(ForbiddenException);
    expect(pessoas.buscarPublicoPorId).toHaveBeenCalledTimes(1);
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('não permite acessar usuário inexistente ou inativo', async () => {
    pessoas.buscarPublicoPorId
      .mockResolvedValueOnce(COORDENADOR)
      .mockResolvedValueOnce(null);

    await expect(
      service.assumirComo(coordenadorLogado, ALUNO.id),
    ).rejects.toThrow(NotFoundException);
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });
});
