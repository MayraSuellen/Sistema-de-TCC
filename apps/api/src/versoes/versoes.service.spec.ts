import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ArmazenamentoService } from '../armazenamento/armazenamento.service';
import { AvisosService } from '../avisos/avisos.service';
import { VersoesRepository } from './versoes.repository';
import { VersoesService } from './versoes.service';
import { BancaRepository } from '../banca/banca.repository';

const TCC = {
  id: 3,
  titulo: 'TCC',
  status: 'EM_DESENVOLVIMENTO',
  alunoId: 10,
  aluno: { pessoa: { id: 10, nome: 'Marina Souza' } },
  vinculos: [{ orientadorId: 20 }],
};

const VERSAO = {
  id: 7,
  numero: 3,
  etapa: { id: 2, nome: 'Fundamentação teórica' },
  observacoes: null,
  situacao: 'AGUARDANDO_REVISAO',
  avaliador: { id: 20, nome: 'Carlos Mendes' },
};

const PDF = {
  originalname: 'Capítulo 2.pdf',
  buffer: Buffer.from('%PDF-1.7 conteudo'),
};

describe('VersoesService', () => {
  const repo = {
    buscarTcc: jest.fn(),
    buscarTccDoAluno: jest.fn(),
    listarDoTcc: jest.fn(),
    listarEtapas: jest.fn(),
    buscarComTcc: jest.fn(),
    iniciarEtapa: jest.fn(),
    criar: jest.fn(),
    avaliar: jest.fn(),
  };
  const armazenamento = {
    salvar: jest.fn(),
    abrir: jest.fn(),
    remover: jest.fn(),
  };
  const avisos = { notificar: jest.fn() };
  let service: VersoesService;

  const bancaRepo = {
    buscarBanca: jest.fn(),
    avaliadorPodeAbrir: jest.fn(),
  };

  beforeEach(() => {
    jest.resetAllMocks();
    repo.buscarTccDoAluno.mockResolvedValue(TCC);
    repo.buscarTcc.mockResolvedValue(TCC);
    repo.listarDoTcc.mockResolvedValue([]);
    repo.listarEtapas.mockResolvedValue([]);
    repo.buscarComTcc.mockResolvedValue({
      ...VERSAO,
      arquivoCaminho: 'tcc-3/x.pdf',
      tcc: TCC,
    });
    repo.criar.mockResolvedValue({ resultado: 'OK', versao: VERSAO });
    repo.avaliar.mockResolvedValue({ ...VERSAO, situacao: 'APROVADA' });
    repo.iniciarEtapa.mockResolvedValue(true);
    armazenamento.salvar.mockResolvedValue('tcc-3/x.pdf');
    bancaRepo.buscarBanca.mockResolvedValue(null);
    service = new VersoesService(
      repo as unknown as VersoesRepository,
      armazenamento as unknown as ArmazenamentoService,
      avisos as unknown as AvisosService,
      bancaRepo as unknown as BancaRepository,
    );
  });

  describe('enviar', () => {
    it('salva o arquivo, registra a versao e avisa o orientador', async () => {
      await service.enviar(10, { tipoMaterial: 'CAPITULO', etapaId: 2 }, PDF);

      expect(armazenamento.salvar).toHaveBeenCalledWith(
        'tcc-3',
        PDF.buffer,
        '.pdf',
      );
      expect(repo.criar).toHaveBeenCalledWith(
        expect.objectContaining({
          tccId: 3,
          tipoMaterial: 'CAPITULO',
          destino: { etapaId: 2 },
          arquivoNome: 'Capítulo 2.pdf',
          arquivoTipo: 'application/pdf',
          arquivoCaminho: 'tcc-3/x.pdf',
        }),
      );
      expect(avisos.notificar).toHaveBeenCalledWith(
        [20],
        expect.objectContaining({
          tipo: 'ENTREGA_ENVIADA',
          link: '/orientador/avaliar?tcc=3',
        }),
      );
    });

    it('bloqueia novas versoes enquanto a banca aguarda avaliacao', async () => {
      bancaRepo.buscarBanca.mockResolvedValue({ encerradaEm: null });

      await expect(
        service.enviar(10, { tipoMaterial: 'CAPITULO', etapaId: 2 }, PDF),
      ).rejects.toThrow(ConflictException);

      expect(armazenamento.salvar).not.toHaveBeenCalled();
      expect(repo.criar).not.toHaveBeenCalled();
    });

    it('permite nova versao depois da avaliacao de todos os membros', async () => {
      bancaRepo.buscarBanca.mockResolvedValue({
        encerradaEm: new Date('2026-11-24T00:00:00Z'),
      });

      await service.enviar(10, { tipoMaterial: 'CAPITULO', etapaId: 2 }, PDF);

      expect(armazenamento.salvar).toHaveBeenCalled();
      expect(repo.criar).toHaveBeenCalled();
    });

    it('etapaId que chega como texto (formulario) vira numero', async () => {
      await service.enviar(
        10,
        { tipoMaterial: 'CAPITULO', etapaId: '2' as unknown as number },
        PDF,
      );
      expect(repo.criar).toHaveBeenCalledWith(
        expect.objectContaining({ destino: { etapaId: 2 } }),
      );
    });

    it('outro material vai pelo nome, sem espacos nas pontas', async () => {
      await service.enviar(
        10,
        { tipoMaterial: 'OUTRO', nomeOutro: '  Plano de pesquisa  ' },
        PDF,
      );
      expect(repo.criar).toHaveBeenCalledWith(
        expect.objectContaining({
          tipoMaterial: 'OUTRO',
          destino: { nomeOutro: 'Plano de pesquisa' },
        }),
      );
    });

    it('sem etapa, ou outro material sem nome, nao salva nada', async () => {
      await expect(
        service.enviar(10, { tipoMaterial: 'CAPITULO' }, PDF),
      ).rejects.toThrow('Escolha a etapa');
      await expect(
        service.enviar(10, { tipoMaterial: 'OUTRO', nomeOutro: '   ' }, PDF),
      ).rejects.toThrow('Informe o nome do material');
      expect(armazenamento.salvar).not.toHaveBeenCalled();
    });

    it('sem arquivo ou com formato errado nao salva nada', async () => {
      await expect(
        service.enviar(10, { tipoMaterial: 'CAPITULO', etapaId: 1 }, undefined),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.enviar(
          10,
          { tipoMaterial: 'CAPITULO', etapaId: 1 },
          { originalname: 'a.png', buffer: Buffer.from('x') },
        ),
      ).rejects.toThrow(BadRequestException);
      expect(armazenamento.salvar).not.toHaveBeenCalled();
    });

    it('apaga o arquivo se o banco falhar', async () => {
      repo.criar.mockRejectedValue({ code: 'P2002' });
      await expect(
        service.enviar(10, { tipoMaterial: 'CAPITULO', etapaId: 1 }, PDF),
      ).rejects.toThrow(ConflictException);
      expect(armazenamento.remover).toHaveBeenCalledWith('tcc-3/x.pdf');
    });

    it('etapa que recusa o envio da erro, apaga o arquivo e nao avisa', async () => {
      repo.criar.mockResolvedValue({
        resultado: 'RECUSADA',
        motivo: 'Esta etapa não tem correção solicitada',
      });
      await expect(
        service.enviar(10, { tipoMaterial: 'CAPITULO', etapaId: 1 }, PDF),
      ).rejects.toThrow('não tem correção');
      expect(armazenamento.remover).toHaveBeenCalledWith('tcc-3/x.pdf');
      expect(avisos.notificar).not.toHaveBeenCalled();
    });

    it('etapa de outro TCC ou inexistente da 404 e apaga o arquivo', async () => {
      repo.criar.mockResolvedValue({ resultado: 'ETAPA_NAO_ENCONTRADA' });
      await expect(
        service.enviar(10, { tipoMaterial: 'CAPITULO', etapaId: 99 }, PDF),
      ).rejects.toThrow(NotFoundException);
      expect(armazenamento.remover).toHaveBeenCalledWith('tcc-3/x.pdf');
    });
  });

  describe('iniciarEtapa', () => {
    it('inicia a etapa pendente do proprio TCC', async () => {
      await service.iniciarEtapa(10, 2);
      expect(repo.iniciarEtapa).toHaveBeenCalledWith(3, 2);
    });

    it('etapa que nao esta pendente da conflito', async () => {
      repo.iniciarEtapa.mockResolvedValue(false);
      await expect(service.iniciarEtapa(10, 2)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('avaliar', () => {
    const ORIENTADOR = { id: 20, papel: 'ORIENTADOR' as const };

    it('aprova e avisa o aluno', async () => {
      await service.avaliar(ORIENTADOR, 7, { decisao: 'APROVADA' });
      expect(repo.avaliar).toHaveBeenCalledWith(7, 3, 20, 'APROVADA', null);
      expect(avisos.notificar).toHaveBeenCalledWith(
        [10],
        expect.objectContaining({ tipo: 'ENTREGA_AVALIADA' }),
      );
    });

    it('pedir correcao exige parecer', async () => {
      await expect(
        service.avaliar(ORIENTADOR, 7, {
          decisao: 'CORRECAO_SOLICITADA',
          parecer: '   ',
        }),
      ).rejects.toThrow('Escreva o que o aluno precisa corrigir');
    });

    it('so o orientador atual avalia', async () => {
      await expect(
        service.avaliar({ id: 21, papel: 'ORIENTADOR' }, 7, {
          decisao: 'APROVADA',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('versao ja avaliada da conflito', async () => {
      repo.avaliar.mockResolvedValue(null);
      await expect(
        service.avaliar(ORIENTADOR, 7, { decisao: 'APROVADA' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  it('aluno nao ve entregas de outro TCC', async () => {
    await expect(
      service.abrirArquivo({ id: 11, papel: 'ALUNO' }, 7),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.listarDoTcc({ id: 21, papel: 'ORIENTADOR' }, 3),
    ).rejects.toThrow(ForbiddenException);
  });
});
