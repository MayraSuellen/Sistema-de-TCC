// RF08: junta tudo o que aconteceu no TCC numa linha do tempo so.
// Sem dependencia de banco, para poder ser testada isolada.
import { NOME_DO_MARCO } from '../prazos/prazos.regras';

export type TipoEvento =
  | 'TCC_CADASTRADO'
  | 'ORIENTACAO_INICIADA'
  | 'ORIENTACAO_ENCERRADA'
  | 'VERSAO_ENVIADA'
  | 'VERSAO_AVALIADA'
  | 'PRAZO_CUMPRIDO'
  | 'REUNIAO';

export interface Evento {
  tipo: TipoEvento;
  data: string;
  titulo: string;
  detalhe: string | null;
  // Quem orientava o TCC quando o evento aconteceu
  orientador: string | null;
}

export interface DadosHistorico {
  titulo: string;
  dataInicio: Date;
  vinculos: {
    dataInicio: Date;
    dataFim: Date | null;
    motivoEncerramento: string | null;
    orientador: { nome: string };
  }[];
  versoes: {
    numero: number;
    // A etapa agora e uma tabela: o nome vem dela (ex.: "Introdução")
    etapa: { nome: string };
    observacoes: string | null;
    situacao: string;
    parecer: string | null;
    enviadaEm: Date;
    avaliadaEm: Date | null;
    avaliador: { nome: string } | null;
  }[];
  prazos: {
    tipo: keyof typeof NOME_DO_MARCO;
    descricao: string | null;
    concluidoEm: Date | null;
  }[];
  reunioes: {
    pauta: string;
    inicio: Date;
    ata: string | null;
    canceladaEm: Date | null;
  }[];
}

const NOME_DECISAO: Record<string, string> = {
  APROVADA: 'aprovada',
  CORRECAO_SOLICITADA: 'com correções pedidas',
};

// Vinculo vigente numa data (dataInicio/dataFim sao dias, sem hora). No dia
// de uma troca valem os dois; fica o mais novo (os vinculos vem por ordem de inicio).
function orientadorEm(dados: DadosHistorico, quando: Date) {
  const dia = quando.toISOString().slice(0, 10);
  const vinculo = dados.vinculos.findLast((v) => {
    const inicio = v.dataInicio.toISOString().slice(0, 10);
    const fim = v.dataFim?.toISOString().slice(0, 10);
    return inicio <= dia && (!fim || dia <= fim);
  });
  return vinculo?.orientador.nome ?? null;
}

export function montarLinhaDoTempo(dados: DadosHistorico): Evento[] {
  const eventos: Evento[] = [];
  const add = (
    tipo: TipoEvento,
    data: Date,
    titulo: string,
    detalhe: string | null = null,
    orientador = orientadorEm(dados, data),
  ) =>
    eventos.push({
      tipo,
      data: data.toISOString(),
      titulo,
      detalhe,
      orientador,
    });

  // O TCC nasce com o primeiro orientador escolhido pelo aluno
  add(
    'TCC_CADASTRADO',
    dados.dataInicio,
    `TCC cadastrado: ${dados.titulo}`,
    null,
    dados.vinculos[0]?.orientador.nome ?? null,
  );

  for (const v of dados.vinculos) {
    add(
      'ORIENTACAO_INICIADA',
      v.dataInicio,
      `${v.orientador.nome} passou a orientar o TCC.`,
      null,
      v.orientador.nome,
    );
    if (v.dataFim) {
      add(
        'ORIENTACAO_ENCERRADA',
        v.dataFim,
        `Fim da orientação de ${v.orientador.nome}`,
        v.motivoEncerramento,
        v.orientador.nome,
      );
    }
  }

  for (const v of dados.versoes) {
    const nome = `versão ${v.numero} (${v.etapa.nome})`;
    add(
      'VERSAO_ENVIADA',
      v.enviadaEm,
      `Aluno enviou a ${nome}.`,
      v.observacoes,
    );
    if (v.avaliadaEm && NOME_DECISAO[v.situacao]) {
      add(
        'VERSAO_AVALIADA',
        v.avaliadaEm,
        `${v.avaliador?.nome ?? 'Orientador'} avaliou a ${nome}: ${NOME_DECISAO[v.situacao]}.`,
        v.parecer,
      );
    }
  }

  for (const p of dados.prazos) {
    if (p.concluidoEm) {
      add(
        'PRAZO_CUMPRIDO',
        p.concluidoEm,
        `Prazo cumprido: ${NOME_DO_MARCO[p.tipo]}.`,
        p.descricao,
      );
    }
  }

  for (const r of dados.reunioes) {
    if (r.canceladaEm) continue;
    // Reunioes futuras ficam na agenda; no historico so o que ja aconteceu
    if (r.inicio > new Date()) continue;
    add('REUNIAO', r.inicio, `Reunião: ${r.pauta}.`, r.ata);
  }

  // Mais recente primeiro; no mesmo instante, mantem a ordem de insercao
  return eventos
    .map((e, i) => ({ e, i }))
    .sort((a, b) => b.e.data.localeCompare(a.e.data) || b.i - a.i)
    .map(({ e }) => e);
}
