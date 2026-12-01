
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { AvisosService } from '../avisos/avisos.service';
import { BancaRepository } from './banca.repository';
import { BancaService } from './banca.service';

const TCC = {
  id: 3,
  titulo: 'Acessibilidade em apps de saude',
  alunoId: 10,
  aluno: { pessoa: { id: 10, nome: 'Marina Souza' } },
  vinculos: [{ orientadorId: 20 }],
};

const BANCA = {
  id: 1,
  protocolo: 'BANCA-2026-0003',
  enviadaEm: new Date('2026-11-15T17:03:00Z'),
  remetente: { id: 10, nome: 'Marina Souza', papel: 'ALUNO' },
  versao: {
    id: 9,
    numero: 2,
    arquivoNome: 'tcc.pdf',
    arquivoTamanho: 10,
  },
  membros: [
    {
      avaliador: {
        id: 40,
        nome: 'Helena Lima',
        avaliador: {
          instituicao: 'UVV',
          areaAtuacao: 'ES',
        },
      },
    },
  ],
};

const ENVIO = { versaoId: 9, avaliadorIds: [40] };

describe('BancaService', () => {
  const repo = {
    buscarTcc: jest.fn(),
    buscarTccDoAluno: jest.fn(),
    buscarBanca: jest.fn(),
    etapaCompleto: jest.fn(),
    listarAvaliadores: jest.fn(),
    idsDosCoordenadores: jest.fn(),
    listarDoAvaliador: jest.fn(),
    enviar: jest.fn(),
  };

  const avisos = { notificar: jest.fn() };
  let service: BancaService;

  const destinatarios = () =>
    avisos.notificar.mock.calls.map((c) => c[0] as number[]);

  beforeEach(() => {
    jest.resetAllMocks();
    repo.buscarTccDoAluno.mockResolvedValue(TCC);
    repo.buscarTcc.mockResolvedValue(TCC);
    repo.buscarBanca.mockResolvedValue(null);
    repo.etapaCompleto.mockResolvedValue({ id: 5, status: 'APROVADA' });
    repo.idsDosCoordenadores.mockResolvedValue([1, 2]);
    repo.enviar.mockResolvedValue({ resultado: 'OK', banca: BANCA });

    service = new BancaService(
      repo as unknown as BancaRepository,
      avisos as unknown as AvisosService,
    );
  });

  describe('envio pelo aluno', () => {
    it('envia, devolve o protocolo e avisa coordenacao, orientador e avaliadores', async () => {
      const r = await service.enviarDoAluno(10, ENVIO);

      expect(repo.enviar).toHaveBeenCalledWith(
        expect.objectContaining({
          tccId: 3,
          remetenteId: 10,
          versaoId: 9,
          avaliadorIds: [40],
        }),
      );

      expect(r.protocolo).toBe('BANCA-2026-0003');
      expect(r.avaliadores).toEqual([
        { id: 40, nome: 'Helena Lima', instituicao: 'UVV', areaAtuacao: 'ES' },
      ]);
      expect(destinatarios()).toEqual([[1, 2], [20], [40]]);
      expect(avisos.notificar.mock.calls[0][1]).toEqual(
        expect.objectContaining({ tipo: 'BANCA_ENVIADA' }),
      );
    });

    it('sem coordenadores cadastrados, os outros avisos continuam', async () => {
      repo.idsDosCoordenadores.mockResolvedValue([]);

      await service.enviarDoAluno(10, ENVIO);

      expect(destinatarios()).toEqual([[20], [40]]);
    });
  });

  describe('envio pela coordenacao', () => {
    it('avisa o aluno, o orientador e os avaliadores', async () => {
      await service.enviarDaCoordenacao(1, 3, {
        versaoId: 9,
        avaliadorIds: [40, 41],
      });

      expect(repo.enviar).toHaveBeenCalledWith(
        expect.objectContaining({
          remetenteId: 1,
          versaoId: 9,
          avaliadorIds: [40, 41],
        }),
      );

      expect(destinatarios()).toEqual([[10], [20], [40, 41]]);
      expect(repo.idsDosCoordenadores).not.toHaveBeenCalled();
    });

    it('TCC inexistente', async () => {
      repo.buscarTcc.mockResolvedValue(null);

      await expect(
        service.enviarDaCoordenacao(1, 99, ENVIO),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('so um lado envia', () => {
    it('se o outro ja enviou, avisa quem foi e quando e nao avisa ninguem', async () => {
      repo.enviar.mockResolvedValue({ resultado: 'JA_ENVIADA', banca: BANCA });

      await expect(
        service.enviarDoAluno(10, ENVIO),
      ).rejects.toThrow(
        'A banca já foi acionada por Marina Souza em 15/11/2026 às 14:03',
      );

      expect(avisos.notificar).not.toHaveBeenCalled();
    });

    it('dois envios no mesmo instante: o banco recusa o segundo', async () => {
      repo.enviar.mockRejectedValue({ code: 'P2002' });

      await expect(
        service.enviarDoAluno(10, ENVIO),
      ).rejects.toThrow(ConflictException);

      expect(avisos.notificar).not.toHaveBeenCalled();
    });
  });

  describe('o que bloqueia o envio', () => {
    it('TCC completo ainda nao aprovado', async () => {
      repo.enviar.mockResolvedValue({
        resultado: 'BLOQUEADO',
        motivo: 'O orientador ainda precisa aprovar o TCC completo',
      });

      await expect(
        service.enviarDoAluno(10, ENVIO),
      ).rejects.toThrow('precisa aprovar o TCC completo');

      expect(avisos.notificar).not.toHaveBeenCalled();
    });

    it('avaliador que nao existe ou esta inativo', async () => {
      repo.enviar.mockResolvedValue({ resultado: 'AVALIADOR_INVALIDO' });

      await expect(
        service.enviarDoAluno(10, ENVIO),
      ).rejects.toThrow('apenas avaliadores cadastrados');
    });

    it('sem avaliador, ou mais de 3, nem chega ao banco', async () => {
      await expect(
        service.enviarDoAluno(10, { versaoId: 9, avaliadorIds: [] }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.enviarDoAluno(10, {
          versaoId: 9,
          avaliadorIds: [1, 2, 3, 4],
        }),
      ).rejects.toThrow(BadRequestException);

      expect(repo.enviar).not.toHaveBeenCalled();
    });

    it('sem versao valida, nem chega ao banco', async () => {
      await expect(
        service.enviarDoAluno(10, { versaoId: 0, avaliadorIds: [40] }),
      ).rejects.toThrow(BadRequestException);

      expect(repo.enviar).not.toHaveBeenCalled();
    });

    it('aluno sem TCC cadastrado', async () => {
      repo.buscarTccDoAluno.mockResolvedValue(null);

      await expect(
        service.enviarDoAluno(10, ENVIO),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('estado da banca', () => {
    it('TCC completo nao aprovado: nao pode enviar e diz o motivo', async () => {
      repo.etapaCompleto.mockResolvedValue({
        id: 5,
        status: 'EM_AVALIACAO',
      });

      const e = await service.doMeuTcc(10);

      expect(e.podeEnviar).toBe(false);
      expect(e.motivoBloqueio).toContain('aprovar o TCC completo');
      expect(e.banca).toBeNull();
    });

    it('TCC completo aprovado e sem banca: pode enviar', async () => {
      const e = await service.doMeuTcc(10);

      expect(e.podeEnviar).toBe(true);
      expect(e.motivoBloqueio).toBeNull();
    });

    it('ja enviada: mostra a banca e nao deixa enviar de novo', async () => {
      repo.buscarBanca.mockResolvedValue(BANCA);

      const e = await service.doMeuTcc(10);

      expect(e.podeEnviar).toBe(false);
      expect(e.banca?.protocolo).toBe('BANCA-2026-0003');
      expect(e.banca?.enviadaPor.nome).toBe('Marina Souza');
    });
  });

  describe('quem pode ver', () => {
    it('coordenacao e orientador atual veem; outro orientador nao', async () => {
      await expect(
        service.doTcc({ id: 1, papel: 'COORDENADOR' }, 3),
      ).resolves.toBeDefined();

      await expect(
        service.doTcc({ id: 20, papel: 'ORIENTADOR' }, 3),
      ).resolves.toBeDefined();

      await expect(
        service.doTcc({ id: 21, papel: 'ORIENTADOR' }, 3),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  it('avaliador ve so as bancas em que foi escolhido', async () => {
    repo.listarDoAvaliador.mockResolvedValue([
      {
        id: 1,
        protocolo: 'BANCA-2026-0003',
        enviadaEm: BANCA.enviadaEm,
        tcc: {
          id: 3,
          titulo: TCC.titulo,
          resumo: 'Resumo',
          areaPesquisa: 'IHC',
          aluno: { pessoa: { nome: 'Marina Souza' } },
        },
        membros: [],
        versao: BANCA.versao,
      },
    ]);

    const [b] = await service.doAvaliador(40);

    expect(repo.listarDoAvaliador).toHaveBeenCalledWith(40);
    expect(b.tcc.aluno).toBe('Marina Souza');
    expect(b.versao.id).toBe(9);
  });
});
