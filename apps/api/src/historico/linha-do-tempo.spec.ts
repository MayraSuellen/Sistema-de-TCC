import { DadosHistorico, montarLinhaDoTempo } from './linha-do-tempo';

const d = (iso: string) => new Date(iso);

// Carlos orientou ate 10/09; Paula assumiu na troca
const DADOS: DadosHistorico = {
  titulo: 'Acessibilidade em apps de saude',
  dataInicio: d('2026-08-01'),
  vinculos: [
    {
      dataInicio: d('2026-08-01'),
      dataFim: d('2026-09-10'),
      motivoEncerramento: 'Afastamento do professor',
      orientador: { nome: 'Carlos Mendes' },
    },
    {
      dataInicio: d('2026-09-10'),
      dataFim: null,
      motivoEncerramento: null,
      orientador: { nome: 'Paula Reis' },
    },
  ],
  versoes: [
    {
      numero: 1,
      etapa: { nome: 'Introdução' },
      observacoes: 'Primeira versao',
      situacao: 'CORRECAO_SOLICITADA',
      parecer: 'Rever objetivos',
      enviadaEm: d('2026-08-20T13:00:00Z'),
      avaliadaEm: d('2026-08-22T13:00:00Z'),
      avaliador: { nome: 'Carlos Mendes' },
    },
    {
      numero: 2,
      etapa: { nome: 'Introdução' },
      observacoes: null,
      situacao: 'AGUARDANDO_REVISAO',
      parecer: null,
      enviadaEm: d('2026-09-15T13:00:00Z'),
      avaliadaEm: null,
      avaliador: null,
    },
  ],
  prazos: [
    { tipo: 'QUALIFICACAO', descricao: null, concluidoEm: null },
    {
      tipo: 'ENTREGA_PARCIAL',
      descricao: 'Cap. 1',
      concluidoEm: d('2026-08-25T12:00:00Z'),
    },
  ],
  reunioes: [
    {
      pauta: 'Tema',
      inicio: d('2026-08-05T17:00:00Z'),
      ata: 'Tema aprovado',
      canceladaEm: null,
    },
    {
      pauta: 'Cancelada',
      inicio: d('2026-08-06T17:00:00Z'),
      ata: null,
      canceladaEm: d('2026-08-04'),
    },
    {
      pauta: 'Futura',
      inicio: d('2099-01-01T17:00:00Z'),
      ata: null,
      canceladaEm: null,
    },
  ],
};

describe('montarLinhaDoTempo', () => {
  const eventos = montarLinhaDoTempo(DADOS);

  it('ordena do mais recente para o mais antigo', () => {
    const datas = eventos.map((e) => e.data);
    expect(datas).toEqual([...datas].sort().reverse());
    expect(eventos.at(-1)?.tipo).toBe('TCC_CADASTRADO');
    expect(eventos.at(-1)?.orientador).toBe('Carlos Mendes');
  });

  it('mantem o que aconteceu com o orientador anterior depois da troca', () => {
    const avaliacao = eventos.find((e) => e.tipo === 'VERSAO_AVALIADA');
    expect(avaliacao?.orientador).toBe('Carlos Mendes');
    expect(avaliacao?.detalhe).toBe('Rever objetivos');

    const depois = eventos.find(
      (e) => e.tipo === 'VERSAO_ENVIADA' && e.titulo.includes('versão 2'),
    );
    expect(depois?.orientador).toBe('Paula Reis');
  });

  it('o titulo da versao mostra o nome da etapa', () => {
    const enviada = eventos.find(
      (e) => e.tipo === 'VERSAO_ENVIADA' && e.titulo.includes('versão 1'),
    );
    expect(enviada?.titulo).toBe('Aluno enviou a versão 1 (Introdução).');
  });

  it('registra o fim da orientacao com o motivo', () => {
    const fim = eventos.find((e) => e.tipo === 'ORIENTACAO_ENCERRADA');
    expect(fim?.detalhe).toBe('Afastamento do professor');
    expect(fim?.orientador).toBe('Carlos Mendes');
  });

  it('so entram prazos cumpridos e reunioes que aconteceram', () => {
    expect(eventos.filter((e) => e.tipo === 'PRAZO_CUMPRIDO')).toHaveLength(1);
    const reunioes = eventos.filter((e) => e.tipo === 'REUNIAO');
    expect(reunioes.map((e) => e.titulo)).toEqual(['Reunião: Tema.']);
    expect(reunioes[0].detalhe).toBe('Tema aprovado');
  });
});