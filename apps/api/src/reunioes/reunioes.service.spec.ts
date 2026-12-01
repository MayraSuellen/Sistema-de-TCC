import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { AvisosService } from '../avisos/avisos.service';
import { DisponibilidadeService } from '../disponibilidade/disponibilidade.service';
import { ReunioesRepository } from './reunioes.repository';
import { ReunioesService } from './reunioes.service';

const ALUNO: UsuarioAutenticado = { id: 3, papel: 'ALUNO' };
const ORIENTADOR: UsuarioAutenticado = { id: 2, papel: 'ORIENTADOR' };
const ANTERIOR: UsuarioAutenticado = { id: 9, papel: 'ORIENTADOR' };
const OUTRO: UsuarioAutenticado = { id: 7, papel: 'ORIENTADOR' };

// Carlos (2) orienta hoje; o 9 orientou antes da troca
const TCC = {
  id: 1,
  titulo: 'Acessibilidade em apps de saude',
  alunoId: 3,
  aluno: { pessoa: { id: 3, nome: 'Marina Souza' } },
  vinculos: [
    { orientadorId: 9, ativo: false },
    { orientadorId: 2, ativo: true },
  ],
};

const DAQUI_A_DOIS_DIAS = () =>
  new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
const ONTEM = () => new Date(Date.now() - 24 * 60 * 60 * 1000);

function reuniao(extra: Record<string, unknown> = {}) {
  return {
    id: 5,
    pauta: 'Revisao do Capitulo 1',
    inicio: ONTEM(),
    duracaoMin: 30,
    formato: 'ONLINE',
    local: null,
    ata: null,
    ataEm: null,
    canceladaEm: null,
    criadaEm: new Date(),
    tccId: 1,
    autor: { id: 3, nome: 'Marina Souza' },
    ataAutor: null,
    tcc: TCC,
    ...extra,
  };
}

function criarRepo() {
  return {
    buscarTcc: jest.fn().mockResolvedValue(TCC),
    buscarTccDoAluno: jest.fn().mockResolvedValue(TCC),
    buscarNome: jest.fn().mockResolvedValue({ nome: 'Marina Souza' }),
    listarDoTcc: jest.fn().mockResolvedValue([]),
    buscar: jest.fn().mockResolvedValue(reuniao()),
    criar: jest
      .fn()
      .mockImplementation((d) =>
        Promise.resolve(reuniao({ ...d, tcc: undefined })),
      ),
    criarSeHorarioLivre: jest.fn().mockImplementation((d) =>
      Promise.resolve({
        conflito: false,
        reuniao: reuniao({ ...d, tcc: undefined }),
      }),
    ),

    registrarAta: jest
      .fn()
      .mockImplementation((id, autorId, ata) =>
        Promise.resolve(reuniao({ ata })),
      ),
    cancelar: jest.fn().mockResolvedValue(true),
  };
}

describe('ReunioesService', () => {
  let repo: ReturnType<typeof criarRepo>;
  let avisos: { notificar: jest.Mock };
  let disponibilidade: { verificarReuniao: jest.Mock };
  let service: ReunioesService;

  beforeEach(() => {
    repo = criarRepo();
    avisos = { notificar: jest.fn().mockResolvedValue(undefined) };
    disponibilidade = { verificarReuniao: jest.fn().mockResolvedValue(undefined) };
    service = new ReunioesService(
      repo as unknown as ReunioesRepository,
      avisos as unknown as AvisosService,
      disponibilidade as unknown as DisponibilidadeService,
    );
  });

  const MARCAR = {
    pauta: ' Revisao do Capitulo 2 ',
    duracaoMin: 30,
    formato: 'ONLINE' as const,
    local: ' https://meet.google.com/abc ',
  };

  it('aluno marca no proprio TCC e o orientador atual e avisado', async () => {
    await service.marcar(ALUNO, { ...MARCAR, inicio: DAQUI_A_DOIS_DIAS() });

    const [dados, orientadorId] = repo.criarSeHorarioLivre.mock.calls[0];
    expect(orientadorId).toBe(2);
    expect(dados.tccId).toBe(1);
    expect(dados.pauta).toBe('Revisao do Capitulo 2');
    expect(dados.local).toBe('https://meet.google.com/abc');
    expect(avisos.notificar).toHaveBeenCalledWith(
      [2],
      expect.objectContaining({
        tipo: 'REUNIAO',
        link: '/orientador/agenda?tcc=1',
      }),
    );
  });

  it('aluno so marca dentro da agenda do orientador atual (RF08)', async () => {
    disponibilidade.verificarReuniao.mockRejectedValue(
      new BadRequestException('indisponivel'),
    );

    await expect(
      service.marcar(ALUNO, { ...MARCAR, inicio: DAQUI_A_DOIS_DIAS() }),
    ).rejects.toThrow(BadRequestException);
    expect(disponibilidade.verificarReuniao).toHaveBeenCalledWith(
      2,
      expect.any(Date),
      30,
    );
    expect(repo.criarSeHorarioLivre).not.toHaveBeenCalled();
  });

  it('orientador marca sem passar pela agenda de disponibilidade', async () => {
    await service.marcar(ORIENTADOR, {
      ...MARCAR,
      tccId: 1,
      inicio: DAQUI_A_DOIS_DIAS(),
    });
    expect(disponibilidade.verificarReuniao).not.toHaveBeenCalled();
  });

  it('orientador anterior nao marca reuniao no TCC', async () => {
    await expect(
      service.marcar(ANTERIOR, {
        ...MARCAR,
        tccId: 1,
        inicio: DAQUI_A_DOIS_DIAS(),
      }),
    ).rejects.toThrow(ForbiddenException);
  });
  it('recusa marcar quando o orientador ja tem reuniao no horario', async () => {
    repo.criarSeHorarioLivre.mockResolvedValue({ conflito: true });

    await expect(
      service.marcar(ALUNO, { ...MARCAR, inicio: DAQUI_A_DOIS_DIAS() }),
    ).rejects.toThrow(ConflictException);
    expect(avisos.notificar).not.toHaveBeenCalled();
  });

  it('nao marca reuniao em data que ja passou', async () => {
    await expect(
      service.marcar(ALUNO, { ...MARCAR, inicio: ONTEM().toISOString() }),
    ).rejects.toThrow(BadRequestException);
    expect(repo.criarSeHorarioLivre).not.toHaveBeenCalled();
  });

  it('nao aceita ata numa reuniao que ainda vai acontecer', async () => {
    await expect(
      service.marcar(ALUNO, {
        ...MARCAR,
        inicio: DAQUI_A_DOIS_DIAS(),
        ata: 'Combinado o prazo',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('orientador registra a ata depois da reuniao e o aluno e avisado', async () => {
    const r = await service.registrarAta(ORIENTADOR, 5, {
      ata: ' Ajustes de ABNT ',
    });
    expect(repo.registrarAta).toHaveBeenCalledWith(5, 2, 'Ajustes de ABNT');
    expect(r.situacao).toBe('REALIZADA');
    expect(avisos.notificar).toHaveBeenCalledWith(
      [3],
      expect.objectContaining({ link: '/aluno/agenda' }),
    );
  });

  it('nao cancela reuniao que ja aconteceu', async () => {
    await expect(service.cancelar(ALUNO, 5)).rejects.toThrow(ConflictException);
    expect(repo.cancelar).not.toHaveBeenCalled();
  });

  it('cancela reuniao marcada', async () => {
    repo.buscar.mockResolvedValue(
      reuniao({ inicio: new Date(DAQUI_A_DOIS_DIAS()) }),
    );
    await service.cancelar(ORIENTADOR, 5);
    expect(repo.cancelar).toHaveBeenCalledWith(5);
  });

  it('orientador anterior consulta, mas quem nunca orientou nao', async () => {
    await expect(service.listarDoTcc(ANTERIOR, 1)).resolves.toBeDefined();
    await expect(service.listarDoTcc(OUTRO, 1)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
