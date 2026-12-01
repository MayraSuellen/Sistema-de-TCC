import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

export interface EmailAviso {
  titulo: string;
  mensagem?: string;
  link?: string;
}

// O Gmail aceita ate 100 destinatarios por mensagem; os avisos vao em copia
// oculta, em lotes, para ninguem ver o e-mail dos outros.
const LOTE = 50;

// RF09: copia por e-mail dos avisos do sistema. So envia quando SMTP_USER e
// SMTP_PASS estao definidos; sem eles, os avisos continuam so no painel.
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly transporte?: Transporter;
  private readonly remetente?: string;
  private readonly urlWeb?: string;

  constructor(config: ConfigService, transporte?: Transporter) {
    const usuario = config.get<string>('SMTP_USER');
    const senha = config.get<string>('SMTP_PASS');
    if (!usuario || !senha) return;

    const porta = Number(config.get<string>('SMTP_PORT') ?? 465);
    this.transporte =
      transporte ??
      createTransport({
        host: config.get<string>('SMTP_HOST') ?? 'smtp.gmail.com',
        port: porta,
        secure: porta === 465,
        auth: { user: usuario, pass: senha },
      });
    this.remetente = `"FlowTCC" <${usuario}>`;
    this.urlWeb = config.get<string>('WEB_URL')?.replace(/\/$/, '');
  }

  get ativo() {
    return this.transporte !== undefined;
  }

  // Nunca lanca: falha no e-mail nao pode desfazer a acao que gerou o aviso
  async enviarAviso(emails: string[], aviso: EmailAviso) {
    if (!this.transporte || emails.length === 0) return;

    const endereco =
      aviso.link && this.urlWeb ? `${this.urlWeb}${aviso.link}` : undefined;
    const texto = [aviso.mensagem, endereco && `Acesse: ${endereco}`]
      .filter(Boolean)
      .join('\n\n');

    for (let i = 0; i < emails.length; i += LOTE) {
      try {
        await this.transporte.sendMail({
          from: this.remetente,
          to: this.remetente,
          bcc: emails.slice(i, i + LOTE),
          subject: `[FlowTCC] ${aviso.titulo}`,
          text: `${texto || aviso.titulo}\n\n--\nAviso automático do FlowTCC.`,
          html: montarHtml(aviso.titulo, aviso.mensagem, endereco),
        });
      } catch (erro) {
        this.logger.warn(`Falha ao enviar aviso por e-mail: ${String(erro)}`);
      }
    }
  }
}

function escapar(texto: string) {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function montarHtml(titulo: string, mensagem?: string, endereco?: string) {
  const corpo = mensagem
    ? `<p style="margin:0 0 16px;white-space:pre-line">${escapar(mensagem)}</p>`
    : '';
  const botao = endereco
    ? `<p style="margin:0 0 16px"><a href="${escapar(endereco)}" style="color:#111">Abrir no FlowTCC</a></p>`
    : '';
  return `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111;max-width:560px">
<h2 style="font-size:16px;margin:0 0 12px">${escapar(titulo)}</h2>
${corpo}${botao}<p style="margin:0;color:#666;font-size:12px">Aviso automático do FlowTCC.</p>
</div>`;
}
