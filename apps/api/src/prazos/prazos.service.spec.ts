import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { AvisosService } from '../avisos/avisos.service';
import { TccRepository } from '../tcc/tcc.repository';
import { PrazosRepository } from './prazos.repository';
import { hojeNaUniversidade } from './prazos.regras';
import { PrazosService } from './prazos.service';

const ORIENTADOR: UsuarioAutenticado = { id: 20, papel: 'ORIENTADOR' };
const OUTRO_ORIENTADOR: UsuarioAutenticado = { id: 21, papel: 'ORIENTADOR' };
const COORDENADOR: UsuarioAutenticado = { id: 1, papel: 'COORDENADOR' };

// Uma data sempre no futuro, para o teste nao vencer
const ano = Number(hojeNaUniversidade().slice(0, 4)) + 1;
const FUTURO = `${ano}-03-18`;

function prazo(extra: object = {}) {
  return {
    id: 7,
    tipo: 'DEFESA',
    dataLimite: new Date(`${FUTURO}T00:00:00.000Z`),
    descricao: null,
    concluidoEm: null,
    tccId: 3,
    tcc: {
      titulo: 'TCC',
      aluno: { pessoa: { id: 10, nome: 'Marina' } },
    },
    ...extra,
  };
}

describe('PrazosService', () => {
  const repo = {
    listar: jest.fn(),
    buscarPorId: jest.fn(),
    existeMarcoExclusivo: jest.fn(),
    criar: jest.fn(),
    atualizar: jest.fn(),
    remover: jest.fn(),
  };
  const tccs = {
    buscarParticipantes: jest.fn(),
    idsDosTccsOrientados: jest.fn(),
    idDoTccDoAluno: jest.fn(),
  };
  const avisos = { notificar: jest.fn(), notificarPapeis: jest.fn() };
  let service: PrazosService;

  beforeEach(() => {
    jest.resetAllMocks();
    tccs.buscarParticipantes.mockResolvedValue({
      id: 3,
      alunoId: 10,
      vinculos: [{ orientadorId: 20 }],
    });
    repo.criar.mockResolvedValue(prazo());
    repo.atualizar.mockResolvedValue(prazo());
    repo.buscarPorId.mockResolvedValue(prazo());
    repo.existeMarcoExclusivo.mockResolvedValue(null);
    service = new PrazosService(
      repo as unknown as PrazosRepository,
      tccs as unknown as TccRepository,
      avisos as unknown as AvisosService,
    );
  });

  it('orientador cria marco do orientando e o aluno e avisado', async () => {
    const criado = await service.criar(ORIENTADOR, {
      tipo: 'DEFESA',
      dataLimite: FUTURO,
      tccId: 3,
    });

    expect(repo.criar).toHaveBeenCalledWith(
      expect.objectContaining({ tipo: 'DEFESA' }),
      3,
      20,
    );
    expect(avisos.notificar).toHaveBeenCalledWith(
      [10],
      expect.objectContaining({ tipo: 'PRAZO' }),
    );
    expect(criado.situacao).toBe('EM_DIA');
  });

  it('impede duplicar qualificação ou defesa no mesmo TCC', async () => {
    repo.existeMarcoExclusivo.mockResolvedValue({ id: 8 });

    await expect(
      service.criar(ORIENTADOR, {
        tipo: 'DEFESA',
        dataLimite: FUTURO,
        tccId: 3,
      }),
    ).rejects.toThrow('O TCC já possui um prazo de Defesa');
    expect(repo.criar).not.toHaveBeenCalled();
  });

  it('permite varias entregas parciais no mesmo TCC', async () => {
    repo.existeMarcoExclusivo.mockResolvedValue({ id: 8 });
    repo.criar.mockResolvedValue(prazo({ tipo: 'ENTREGA_PARCIAL' }));

    await expect(
      service.criar(ORIENTADOR, {
        tipo: 'ENTREGA_PARCIAL',
        dataLimite: FUTURO,
        tccId: 3,
      }),
    ).resolves.toMatchObject({ tipo: 'ENTREGA_PARCIAL' });
    expect(repo.existeMarcoExclusivo).not.toHaveBeenCalled();
  });

  it('impede trocar o tipo para um marco que o TCC já tem', async () => {
    repo.buscarPorId.mockResolvedValue(prazo({ tipo: 'ENTREGA_PARCIAL' }));
    repo.existeMarcoExclusivo.mockResolvedValue({ id: 8 });

    await expect(
      service.atualizar(ORIENTADOR, 7, { tipo: 'DEFESA' }),
    ).rejects.toThrow(ConflictException);
    expect(repo.existeMarcoExclusivo).toHaveBeenCalledWith(3, 'DEFESA', 7);
    expect(repo.atualizar).not.toHaveBeenCalled();
  });

  it('editar a data de uma defesa não conflita com ela mesma', async () => {
    await service.atualizar(ORIENTADOR, 7, { dataLimite: `${ano}-04-02` });
    expect(repo.existeMarcoExclusivo).not.toHaveBeenCalled();
    expect(repo.atualizar).toHaveBeenCalled();
  });

  it('conflito do indice único na edição vira 409, nao 500', async () => {
    repo.buscarPorId.mockResolvedValue(prazo({ tipo: 'ENTREGA_PARCIAL' }));
    repo.atualizar.mockRejectedValue({ code: 'P2002' });

    await expect(
      service.atualizar(ORIENTADOR, 7, { tipo: 'QUALIFICACAO' }),
    ).rejects.toThrow('O TCC já possui um prazo de Qualificação');
  });

  it('orientador não mexe em prazo de quem não orienta', async () => {
    await expect(
      service.criar(OUTRO_ORIENTADOR, {
        tipo: 'DEFESA',
        dataLimite: FUTURO,
        tccId: 3,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(repo.criar).not.toHaveBeenCalled();
  });

  it('so a coordenação cria prazo geral, e todos são avisados', async () => {
    await expect(
      service.criar(ORIENTADOR, { tipo: 'QUALIFICACAO', dataLimite: FUTURO }),
    ).rejects.toThrow(ForbiddenException);

    repo.criar.mockResolvedValue(prazo({ tccId: null, tcc: null }));
    await service.criar(COORDENADOR, {
      tipo: 'QUALIFICACAO',
      dataLimite: FUTURO,
    });
    expect(avisos.notificarPapeis).toHaveBeenCalledWith(
      ['ALUNO', 'ORIENTADOR'],
      expect.objectContaining({ tipo: 'PRAZO' }),
    );
  });

  it('recusa data no passado ou inexistente', async () => {
    await expect(
      service.criar(ORIENTADOR, {
        tipo: 'DEFESA',
        dataLimite: '2020-01-01',
        tccId: 3,
      }),
    ).rejects.toThrow('A data do prazo já passou');
    await expect(
      service.criar(ORIENTADOR, {
        tipo: 'DEFESA',
        dataLimite: `${ano}-02-30`,
        tccId: 3,
      }),
    ).rejects.toThrow('Data inválida');
  });

  it('marcar como cumprido não gera aviso', async () => {
    await service.atualizar(ORIENTADOR, 7, { concluido: true });
    expect(repo.atualizar).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ concluidoEm: expect.any(Date) }),
    );
    expect(avisos.notificar).not.toHaveBeenCalled();
  });

  it('prazo geral não pode ser marcado como cumprido', async () => {
    repo.buscarPorId.mockResolvedValue(prazo({ tccId: null, tcc: null }));
    await expect(
      service.atualizar(COORDENADOR, 7, { concluido: true }),
    ).rejects.toThrow(BadRequestException);
  });

  it('aluno vê os prazos gerais e os do próprio TCC', async () => {
    tccs.idDoTccDoAluno.mockResolvedValue(3);
    repo.listar.mockResolvedValue([]);
    await service.listar({ id: 10, papel: 'ALUNO' });
    expect(repo.listar).toHaveBeenCalledWith({
      incluirGerais: true,
      tccIds: [3],
    });
  });
});
