import { BadRequestException } from '@nestjs/common';
import type {
  StatusEtapa,
  StatusTcc,
  TipoEtapa,
} from '../generated/prisma/enums';

// Regras do RF04 sem dependencia de banco, para poderem ser testadas isoladas.

// Margem para o overhead multipart dentro do limite de 4,5 MB da Vercel.
export const TAMANHO_MAXIMO = 4 * 1024 * 1024;

// O tipo e conferido pela assinatura do arquivo (primeiros bytes), nao pelo
// mimetype que o navegador manda, que pode ser qualquer coisa.
const FORMATOS = {
  '.pdf': {
    tipo: 'application/pdf',
    assinatura: Buffer.from('%PDF-'),
  },
  '.docx': {
    tipo: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    assinatura: Buffer.from([0x50, 0x4b, 0x03, 0x04]), // zip
  },
} as const;

// O que o aluno escolhe na tela ao enviar um material
export type TipoMaterial = 'CAPITULO' | 'TCC_COMPLETO' | 'CORRECAO' | 'OUTRO';

// Etapas criadas junto com cada TCC. "Outro material" cria etapas extras
// (tipo OUTRO) na hora do envio.
export const ETAPAS_PADRAO = [
  { nome: 'Pesquisas', tipo: 'CAPITULO', ordem: 1 },
  { nome: 'Introdução', tipo: 'CAPITULO', ordem: 2 },
  { nome: 'Fundamentação teórica', tipo: 'CAPITULO', ordem: 3 },
  { nome: 'Metodologia', tipo: 'CAPITULO', ordem: 4 },
  { nome: 'Resultados', tipo: 'CAPITULO', ordem: 5 },
  { nome: 'TCC completo', tipo: 'TCC_COMPLETO', ordem: 6 },
] as const;

// Devolve o motivo da recusa, ou null se a etapa pode receber o envio.
// Etapa aprovada TAMBEM aceita envio: a nova versao volta para avaliacao e a
// versao aprovada continua no historico.
export function motivoDeRecusaDoEnvio(
  material: TipoMaterial,
  etapa: { tipo: TipoEtapa; status: StatusEtapa },
): string | null {
  if (material === 'CAPITULO' && etapa.tipo !== 'CAPITULO') {
    return 'A etapa escolhida não é um capítulo.';
  }
  if (material === 'TCC_COMPLETO' && etapa.tipo !== 'TCC_COMPLETO') {
    return 'A etapa escolhida não é o TCC completo.';
  }
  if (material === 'CORRECAO' && etapa.status !== 'CORRECAO_SOLICITADA') {
    return 'Esta etapa não tem correção solicitada.';
  }
  if (material === 'OUTRO' && etapa.tipo !== 'OUTRO') {
    return 'Já existe uma etapa com esse nome.';
  }
  return null;
}

// O status do TCC inteiro e sempre calculado a partir das etapas, na mesma
// transacao que muda uma etapa. Assim os dois nunca ficam contraditorios.
// Prioridade: concluida > correcao solicitada > pronto para revisao.
export function statusDoTcc(
  etapas: { tipo: TipoEtapa; status: StatusEtapa }[],
): StatusTcc {
  const completo = etapas.find((e) => e.tipo === 'TCC_COMPLETO');
  if (completo?.status === 'APROVADA') return 'ENTREGA_CONCLUIDA';
  if (etapas.some((e) => e.status === 'CORRECAO_SOLICITADA')) {
    return 'SOLICITADA_CORRECAO';
  }
  if (etapas.some((e) => e.status === 'EM_AVALIACAO')) {
    return 'PRONTO_PARA_REVISAO';
  }
  return 'EM_DESENVOLVIMENTO';
}

export function validarArquivo(nomeOriginal: string, conteudo: Buffer) {
  const extensao = /\.[^.]+$/.exec(nomeOriginal.toLowerCase())?.[0] ?? '';
  const formato = FORMATOS[extensao as keyof typeof FORMATOS];

  if (!formato) {
    throw new BadRequestException('Envie o arquivo em PDF ou DOCX.');
  }
  if (conteudo.length === 0) {
    throw new BadRequestException('O arquivo está vazio.');
  }
  if (conteudo.length > TAMANHO_MAXIMO) {
    throw new BadRequestException('O arquivo passa de 4 MB.');
  }
  if (
    !conteudo.subarray(0, formato.assinatura.length).equals(formato.assinatura)
  ) {
    throw new BadRequestException(
      'O conteúdo do arquivo não é um ' +
        extensao.slice(1).toUpperCase() +
        ' válido.',
    );
  }
  return { extensao, tipo: formato.tipo };
}

// Nome exibido e usado no download: sem caminho e sem caracteres de controle
export function limparNomeArquivo(nome: string) {
  const base = nome.split(/[\\/]/).pop() ?? '';
  // eslint-disable-next-line no-control-regex -- remover controle e o objetivo
  const limpo = base.replace(/[\u0000-\u001f\u007f"]/g, '').trim();
  return (limpo || 'arquivo').slice(0, 150);
}
