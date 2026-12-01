import type { ConfigService } from '@nestjs/config';
import type { Transporter } from 'nodemailer';
import { EmailService } from './email.service';

function config(valores: Record<string, string>) {
  return { get: (chave: string) => valores[chave] } as unknown as ConfigService;
}

const COM_SMTP = {
  SMTP_USER: 'flowtcc@gmail.com',
  SMTP_PASS: 'senha-de-app',
  WEB_URL: 'https://flowtcc.vercel.app/',
};

function criarTransporte() {
  return { sendMail: jest.fn().mockResolvedValue({}) };
}

describe('EmailService', () => {
  it('fica desligado sem SMTP_USER e SMTP_PASS', async () => {
    const transporte = criarTransporte();
    const service = new EmailService(
      config({}),
      transporte as unknown as Transporter,
    );

    await service.enviarAviso(['aluno@uvv.br'], { titulo: 'Prazo' });

    expect(service.ativo).toBe(false);
    expect(transporte.sendMail).not.toHaveBeenCalled();
  });

  it('envia em copia oculta com o link completo do sistema', async () => {
    const transporte = criarTransporte();
    const service = new EmailService(
      config(COM_SMTP),
      transporte as unknown as Transporter,
    );

    await service.enviarAviso(['aluno@uvv.br', 'orientador@uvv.br'], {
      titulo: 'Nova versão enviada',
      mensagem: 'Capítulo 1 aguarda revisão',
      link: '/orientador/avaliar?tcc=1',
    });

    expect(transporte.sendMail).toHaveBeenCalledTimes(1);
    const email = transporte.sendMail.mock.calls[0][0];
    expect(email.bcc).toEqual(['aluno@uvv.br', 'orientador@uvv.br']);
    expect(email.to).toBe('"FlowTCC" <flowtcc@gmail.com>');
    expect(email.subject).toBe('[FlowTCC] Nova versão enviada');
    expect(email.text).toContain(
      'https://flowtcc.vercel.app/orientador/avaliar?tcc=1',
    );
  });

  it('divide listas grandes em lotes de 50', async () => {
    const transporte = criarTransporte();
    const service = new EmailService(
      config(COM_SMTP),
      transporte as unknown as Transporter,
    );
    const emails = Array.from({ length: 120 }, (_, i) => `p${i}@uvv.br`);

    await service.enviarAviso(emails, { titulo: 'Comunicado' });

    expect(transporte.sendMail).toHaveBeenCalledTimes(3);
    expect(transporte.sendMail.mock.calls[2][0].bcc).toHaveLength(20);
  });

  it('nao lanca quando o envio falha', async () => {
    const transporte = {
      sendMail: jest.fn().mockRejectedValue(new Error('SMTP fora')),
    };
    const service = new EmailService(
      config(COM_SMTP),
      transporte as unknown as Transporter,
    );

    await expect(
      service.enviarAviso(['aluno@uvv.br'], { titulo: 'Prazo' }),
    ).resolves.toBeUndefined();
  });

  it('escapa HTML vindo do aviso', async () => {
    const transporte = criarTransporte();
    const service = new EmailService(
      config(COM_SMTP),
      transporte as unknown as Transporter,
    );

    await service.enviarAviso(['aluno@uvv.br'], {
      titulo: '<script>x</script>',
    });

    const email = transporte.sendMail.mock.calls[0][0];
    expect(email.html).toContain('&lt;script&gt;');
    expect(email.html).not.toContain('<script>');
  });
});
