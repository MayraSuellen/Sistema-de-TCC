import type { EmailService } from '../email/email.service';
import type { AvisosRepository } from './avisos.repository';
import { AvisosService } from './avisos.service';

function criar(emailAtivo: boolean) {
  const repo = {
    criarParaVarios: jest.fn().mockResolvedValue({ count: 2 }),
    emailsAtivos: jest
      .fn()
      .mockResolvedValue(['aluno@uvv.br', 'orientador@uvv.br']),
  };
  const email = {
    ativo: emailAtivo,
    enviarAviso: jest.fn().mockResolvedValue(undefined),
  };
  const service = new AvisosService(
    repo as unknown as AvisosRepository,
    email as unknown as EmailService,
  );
  return { service, repo, email };
}

const AVISO = {
  tipo: 'REUNIAO' as const,
  titulo: 'Reunião marcada',
  link: '/aluno/agenda',
};

describe('AvisosService.notificar (RF09)', () => {
  it('grava o aviso e manda o mesmo aviso por e-mail', async () => {
    const { service, repo, email } = criar(true);

    await service.notificar([3, 2, 3], AVISO);

    expect(repo.criarParaVarios).toHaveBeenCalledWith([3, 2], AVISO);
    expect(repo.emailsAtivos).toHaveBeenCalledWith([3, 2]);
    expect(email.enviarAviso).toHaveBeenCalledWith(
      ['aluno@uvv.br', 'orientador@uvv.br'],
      AVISO,
    );
  });

  it('sem SMTP configurado, so grava o aviso no painel', async () => {
    const { service, repo, email } = criar(false);

    await service.notificar([3], AVISO);

    expect(repo.criarParaVarios).toHaveBeenCalled();
    expect(repo.emailsAtivos).not.toHaveBeenCalled();
    expect(email.enviarAviso).not.toHaveBeenCalled();
  });

  it('sem destinatarios, nao faz nada', async () => {
    const { service, repo, email } = criar(true);

    await service.notificar([], AVISO);

    expect(repo.criarParaVarios).not.toHaveBeenCalled();
    expect(email.enviarAviso).not.toHaveBeenCalled();
  });
});
