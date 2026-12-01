import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { AvisosService } from '../avisos/avisos.service';
import { TccRepository } from './tcc.repository';
import { TccService } from './tcc.service';

const TCC = {
  id: 1,
  titulo: 'Acessibilidade em apps de saude',
  resumo: 'Resumo',
  areaPesquisa: 'IHC',
  status: 'EM_DESENVOLVIMENTO',
  dataInicio: new Date('2026-10-01'),
  alunoId: 10,
  vinculos: [
    {
      orientador: {
        areaAtuacao: 'Engenharia de Software',
        pessoa: { id: 20, nome: 'Carlos Mendes', email: 'carlos@flowtcc.dev' },
      },
    },
  ],
};

const DTO = {
  titulo: '  Acessibilidade em apps de saude  ',
  resumo: 'Resumo',
  areaPesquisa: 'IHC',
  orientadorId: 20,
};

function criarRepo() {
  return {
    buscarPorAluno: jest.fn().mockResolvedValue(null),
    buscarOrientador: jest.fn().mockResolvedValue({
      limiteOrientandos: 25,
      pessoa: { ativo: true },
    }),
    criarSeHouverVaga: jest.fn().mockResolvedValue(TCC),
    atualizar: jest.fn().mockResolvedValue(TCC),
    listarOrientadores: jest.fn(),
    buscarParticipantes: jest.fn().mockResolvedValue({
      id: 1,
      alunoId: 10,
      vinculos: [{ orientadorId: 20 }],
    }),
    transferir: jest
      .fn()
      .mockResolvedValue({ resultado: 'OK', anteriorId: 20 }),
    listarOrientacoes: jest.fn().mockResolvedValue([]),
    buscarNome: jest.fn().mockResolvedValue({ nome: 'Fulano' }),
  };
}

describe('TccService', () => {
  let repo: ReturnType<typeof criarRepo>;
  let service: TccService;
  const avisos = { notificar: jest.fn() };

  beforeEach(() => {
    avisos.notificar.mockReset();
    repo = criarRepo();
    service = new TccService(
      repo as unknown as TccRepository,
      avisos as unknown as AvisosService,
    );
  });

  describe('transferir', () => {
    const DTO_T = { novoOrientadorId: 30, motivo: 'Afastamento do professor' };

    it('troca o orientador e avisa aluno, novo e antigo orientador', async () => {
      await service.transferir(1, DTO_T);
      expect(repo.transferir).toHaveBeenCalledWith(
        1,
        30,
        25,
        'Afastamento do professor',
      );
      const destinatarios = avisos.notificar.mock.calls.map((c) => c[0][0]);
      expect(destinatarios).toEqual([10, 30, 20]);
    });

    it('recusa transferir para o mesmo orientador', async () => {
      await expect(
        service.transferir(1, { ...DTO_T, novoOrientadorId: 20 }),
      ).rejects.toThrow(BadRequestException);
      expect(repo.transferir).not.toHaveBeenCalled();
    });

    it('recusa orientador inativo e orientador sem vaga', async () => {
      repo.buscarOrientador.mockResolvedValueOnce({
        limiteOrientandos: 25,
        pessoa: { ativo: false },
      });
      await expect(service.transferir(1, DTO_T)).rejects.toThrow(
        NotFoundException,
      );

      repo.transferir.mockResolvedValue({
        resultado: 'SEM_VAGA',
        anteriorId: 20,
      });
      await expect(service.transferir(1, DTO_T)).rejects.toThrow(
        'Orientador sem vagas disponíveis',
      );
      expect(avisos.notificar).not.toHaveBeenCalled();
    });

    it('avisa quem era orientador no momento da troca, nao antes', async () => {
      // Outra transferencia passou na frente: o anterior real e o 25
      repo.transferir.mockResolvedValue({ resultado: 'OK', anteriorId: 25 });
      await service.transferir(1, DTO_T);
      const destinatarios = avisos.notificar.mock.calls.map((c) => c[0][0]);
      expect(destinatarios).toEqual([10, 30, 25]);
    });

    it('TCC inexistente', async () => {
      repo.buscarParticipantes.mockResolvedValue(null);
      await expect(service.transferir(99, DTO_T)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('criar', () => {
    it('cria o TCC com o orientador atual e limpa os espacos', async () => {
      const resposta = await service.criar(10, DTO);

      expect(repo.criarSeHouverVaga).toHaveBeenCalledWith(
        expect.objectContaining({
          alunoId: 10,
          titulo: 'Acessibilidade em apps de saude',
        }),
        25,
      );
      expect(resposta.orientadorAtual).toEqual({
        id: 20,
        nome: 'Carlos Mendes',
        email: 'carlos@flowtcc.dev',
        areaAtuacao: 'Engenharia de Software',
      });
    });

    it('recusa quando o aluno ja tem TCC', async () => {
      repo.buscarPorAluno.mockResolvedValue(TCC);
      await expect(service.criar(10, DTO)).rejects.toThrow(ConflictException);
      expect(repo.criarSeHouverVaga).not.toHaveBeenCalled();
    });

    it('recusa orientador inexistente ou inativo', async () => {
      repo.buscarOrientador.mockResolvedValue({
        limiteOrientandos: 25,
        pessoa: { ativo: false },
      });
      await expect(service.criar(10, DTO)).rejects.toThrow(NotFoundException);
    });

    it('recusa quando o orientador nao tem vaga', async () => {
      repo.criarSeHouverVaga.mockResolvedValue(null);
      await expect(service.criar(10, DTO)).rejects.toThrow(
        'Orientador sem vagas disponíveis',
      );
    });

    it('trata envio duplicado simultaneo como conflito', async () => {
      repo.criarSeHouverVaga.mockRejectedValue({ code: 'P2002' });
      await expect(service.criar(10, DTO)).rejects.toThrow(ConflictException);
    });
  });

  it('meu: avisa quando o aluno ainda nao cadastrou o TCC', async () => {
    await expect(service.meu(10)).rejects.toThrow(NotFoundException);
  });

  it('listarOrientadores: calcula vagas sem ficar negativo', async () => {
    repo.listarOrientadores.mockResolvedValue([
      {
        id: 20,
        nome: 'Carlos',
        email: 'c@x',
        orientador: {
          areaAtuacao: 'ES',
          limiteOrientandos: 2,
          _count: { vinculos: 3 },
        },
      },
    ]);
    const [carlos] = await service.listarOrientadores();
    expect(carlos.vagasDisponiveis).toBe(0);
  });
});
