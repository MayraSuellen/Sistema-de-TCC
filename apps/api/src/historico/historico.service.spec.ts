import { ForbiddenException } from '@nestjs/common';
import { HistoricoRepository } from './historico.repository';
import { HistoricoService } from './historico.service';

const TCC = {
  id: 1,
  titulo: 'Acessibilidade em apps de saude',
  resumo: 'Resumo',
  areaPesquisa: 'IHC',
  status: 'EM_DESENVOLVIMENTO',
  dataInicio: new Date('2026-08-01'),
  alunoId: 3,
  aluno: {
    matricula: '20260001',
    curso: 'SI',
    periodo: 8,
    pessoa: {
      id: 3,
      nome: 'Marina Souza',
      email: 'marina@flowtcc.dev',
      telefone: null,
    },
  },
  vinculos: [
    {
      id: 1,
      ativo: false,
      dataInicio: new Date('2026-08-01'),
      dataFim: new Date('2026-09-10'),
      motivoEncerramento: 'Afastamento',
      orientadorId: 9,
      orientador: { pessoa: { nome: 'Carlos Mendes' } },
    },
    {
      id: 2,
      ativo: true,
      dataInicio: new Date('2026-09-10'),
      dataFim: null,
      motivoEncerramento: null,
      orientadorId: 2,
      orientador: { pessoa: { nome: 'Paula Reis' } },
    },
  ],
  versoes: [],
  prazos: [],
  reunioes: [],
};

describe('HistoricoService', () => {
  const repo = {
    buscarCompleto: jest.fn().mockResolvedValue(TCC),
    idDoTccDoAluno: jest.fn().mockResolvedValue({ id: 1 }),
  };
  const service = new HistoricoService(repo as unknown as HistoricoRepository);

  it('orientador anterior consulta o historico, so para leitura', async () => {
    const h = await service.doTcc({ id: 9, papel: 'ORIENTADOR' }, 1);
    expect(h.somenteLeitura).toBe(true);
    expect(h.orientacoes.map((o) => o.orientador.nome)).toEqual([
      'Paula Reis',
      'Carlos Mendes',
    ]);
  });

  it('orientador atual e coordenacao tambem consultam', async () => {
    const atual = await service.doTcc({ id: 2, papel: 'ORIENTADOR' }, 1);
    expect(atual.somenteLeitura).toBe(false);
    await expect(
      service.doTcc({ id: 1, papel: 'COORDENADOR' }, 1),
    ).resolves.toBeDefined();
  });

  it('orientador que nunca orientou o TCC nao ve', async () => {
    await expect(
      service.doTcc({ id: 7, papel: 'ORIENTADOR' }, 1),
    ).rejects.toThrow(ForbiddenException);
  });

  it('aluno ve o proprio historico', async () => {
    const h = await service.doAluno(3);
    expect(h.tcc.aluno.nome).toBe('Marina Souza');
  });
});
