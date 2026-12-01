import { BadRequestException } from '@nestjs/common';
import {
  ETAPAS_PADRAO,
  limparNomeArquivo,
  motivoDeRecusaDoEnvio,
  statusDoTcc,
  TAMANHO_MAXIMO,
  validarArquivo,
} from './versoes.regras';

const PDF = Buffer.from('%PDF-1.7\n...');
const DOCX = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);

describe('regras de versao', () => {
  it('aceita PDF e DOCX de verdade', () => {
    expect(validarArquivo('TCC_Cap2_v3.PDF', PDF)).toEqual({
      extensao: '.pdf',
      tipo: 'application/pdf',
    });
    expect(validarArquivo('cap1.docx', DOCX).extensao).toBe('.docx');
  });

  it('recusa outros formatos', () => {
    expect(() => validarArquivo('foto.png', PDF)).toThrow(BadRequestException);
    expect(() => validarArquivo('sem-extensao', PDF)).toThrow(
      'Envie o arquivo em PDF ou DOCX',
    );
  });

  it('recusa arquivo renomeado para .pdf', () => {
    expect(() =>
      validarArquivo('virus.pdf', Buffer.from('MZ\x90\x00')),
    ).toThrow('não é um PDF válido');
  });

  it('recusa arquivo vazio', () => {
    expect(() => validarArquivo('a.pdf', Buffer.alloc(0))).toThrow('vazio');
  });

  it('aceita arquivo no limite de 4 MB e recusa o próximo byte', () => {
    const noLimite = Buffer.alloc(TAMANHO_MAXIMO);
    Buffer.from('%PDF-').copy(noLimite);
    expect(validarArquivo('limite.pdf', noLimite).extensao).toBe('.pdf');

    const acimaDoLimite = Buffer.alloc(TAMANHO_MAXIMO + 1);
    Buffer.from('%PDF-').copy(acimaDoLimite);
    expect(() => validarArquivo('grande.pdf', acimaDoLimite)).toThrow(
      'O arquivo passa de 4 MB',
    );
  });

  it('limpa o nome do arquivo', () => {
    expect(limparNomeArquivo('C:\\fakepath\\Capítulo 2.pdf')).toBe(
      'Capítulo 2.pdf',
    );
    expect(limparNomeArquivo('../../etc/passwd')).toBe('passwd');
    expect(limparNomeArquivo('a"b\n.pdf')).toBe('ab.pdf');
  });
});

describe('etapas', () => {
  it('toda etapa padrao tem nome unico e so ha um TCC completo', () => {
    const nomes = ETAPAS_PADRAO.map((e) => e.nome);
    expect(new Set(nomes).size).toBe(nomes.length);
    expect(ETAPAS_PADRAO.filter((e) => e.tipo === 'TCC_COMPLETO')).toHaveLength(
      1,
    );
  });

  describe('motivoDeRecusaDoEnvio', () => {
    it('aceita capitulo pendente, em andamento, em avaliacao ou com correcao', () => {
      for (const status of [
        'PENDENTE',
        'EM_ANDAMENTO',
        'EM_AVALIACAO',
        'CORRECAO_SOLICITADA',
      ] as const) {
        expect(
          motivoDeRecusaDoEnvio('CAPITULO', { tipo: 'CAPITULO', status }),
        ).toBeNull();
      }
    });

    it('etapa aprovada continua aceitando novas versoes', () => {
      expect(
        motivoDeRecusaDoEnvio('CAPITULO', {
          tipo: 'CAPITULO',
          status: 'APROVADA',
        }),
      ).toBeNull();
      expect(
        motivoDeRecusaDoEnvio('TCC_COMPLETO', {
          tipo: 'TCC_COMPLETO',
          status: 'APROVADA',
        }),
      ).toBeNull();
      expect(
        motivoDeRecusaDoEnvio('OUTRO', { tipo: 'OUTRO', status: 'APROVADA' }),
      ).toBeNull();
    });

    it('"versao com correcoes" nao vale para etapa aprovada', () => {
      expect(
        motivoDeRecusaDoEnvio('CORRECAO', {
          tipo: 'CAPITULO',
          status: 'APROVADA',
        }),
      ).toContain('não tem correção solicitada');
    });

    it('o tipo de material tem que combinar com a etapa', () => {
      expect(
        motivoDeRecusaDoEnvio('CAPITULO', {
          tipo: 'TCC_COMPLETO',
          status: 'PENDENTE',
        }),
      ).toContain('não é um capítulo');
      expect(
        motivoDeRecusaDoEnvio('TCC_COMPLETO', {
          tipo: 'CAPITULO',
          status: 'PENDENTE',
        }),
      ).toContain('não é o TCC completo');
      expect(
        motivoDeRecusaDoEnvio('OUTRO', {
          tipo: 'CAPITULO',
          status: 'PENDENTE',
        }),
      ).toContain('Já existe');
    });

    it('versao com correcoes so vale para etapa com correcao solicitada', () => {
      expect(
        motivoDeRecusaDoEnvio('CORRECAO', {
          tipo: 'CAPITULO',
          status: 'EM_AVALIACAO',
        }),
      ).toContain('não tem correção solicitada');
      expect(
        motivoDeRecusaDoEnvio('CORRECAO', {
          tipo: 'CAPITULO',
          status: 'CORRECAO_SOLICITADA',
        }),
      ).toBeNull();
    });
  });

  describe('statusDoTcc', () => {
    const cap = (
      status: 'PENDENTE' | 'EM_AVALIACAO' | 'CORRECAO_SOLICITADA' | 'APROVADA',
    ) => ({ tipo: 'CAPITULO', status }) as const;
    const completo = (status: 'PENDENTE' | 'EM_AVALIACAO' | 'APROVADA') =>
      ({ tipo: 'TCC_COMPLETO', status }) as const;

    it('sem nada enviado, o TCC esta em desenvolvimento', () => {
      expect(statusDoTcc([cap('PENDENTE'), completo('PENDENTE')])).toBe(
        'EM_DESENVOLVIMENTO',
      );
    });

    it('aprovar um capitulo NAO conclui o TCC', () => {
      expect(statusDoTcc([cap('APROVADA'), completo('PENDENTE')])).toBe(
        'EM_DESENVOLVIMENTO',
      );
    });

    it('etapa em avaliacao deixa o TCC pronto para revisao', () => {
      expect(statusDoTcc([cap('EM_AVALIACAO'), completo('PENDENTE')])).toBe(
        'PRONTO_PARA_REVISAO',
      );
    });

    it('correcao solicitada em qualquer etapa tem prioridade sobre revisao', () => {
      expect(
        statusDoTcc([
          cap('EM_AVALIACAO'),
          cap('CORRECAO_SOLICITADA'),
          completo('PENDENTE'),
        ]),
      ).toBe('SOLICITADA_CORRECAO');
    });

    it('so a aprovacao do TCC completo conclui a entrega', () => {
      expect(statusDoTcc([cap('APROVADA'), completo('APROVADA')])).toBe(
        'ENTREGA_CONCLUIDA',
      );
    });

    it('reenviar o TCC completo ja aprovado tira a conclusao', () => {
      expect(statusDoTcc([cap('APROVADA'), completo('EM_AVALIACAO')])).toBe(
        'PRONTO_PARA_REVISAO',
      );
    });
  });
});
