import { Injectable, NotFoundException } from '@nestjs/common';
import { EmailService } from '../email/email.service';
import type { Papel } from '../generated/prisma/enums';
import { AvisosRepository, NovoAviso } from './avisos.repository';
import {
  PublicarComunicadoDto,
  PublicoComunicado,
} from './dto/publicar-comunicado.dto';

const PAPEIS_DO_PUBLICO: Record<PublicoComunicado, Papel[]> = {
  TODOS: ['ALUNO', 'ORIENTADOR', 'AVALIADOR'],
  ALUNOS: ['ALUNO'],
  ORIENTADORES: ['ORIENTADOR'],
  AVALIADORES: ['AVALIADOR'],
};

@Injectable()
export class AvisosService {
  constructor(
    private readonly repo: AvisosRepository,
    private readonly email: EmailService,
  ) {}

  // Usado pelos outros modulos (prazos, entregas, transferencia)
  async notificar(destinatarioIds: number[], aviso: NovoAviso) {
    const unicos = [...new Set(destinatarioIds)];
    if (unicos.length === 0) return;
    await this.repo.criarParaVarios(unicos, aviso);

    // RF09: o mesmo aviso tambem vai por e-mail (quando o SMTP esta configurado)
    if (this.email.ativo) {
      const emails = await this.repo.emailsAtivos(unicos);
      await this.email.enviarAviso(emails, aviso);
    }
  }

  async notificarPapeis(papeis: Papel[], aviso: NovoAviso) {
    await this.notificar(await this.repo.idsAtivosPorPapel(papeis), aviso);
  }

  async publicarComunicado(dto: PublicarComunicadoDto) {
    const ids = await this.repo.idsAtivosPorPapel(
      PAPEIS_DO_PUBLICO[dto.publico],
    );
    await this.notificar(ids, {
      tipo: 'COMUNICADO',
      titulo: dto.titulo.trim(),
      mensagem: dto.mensagem.trim(),
    });
    return { destinatarios: ids.length };
  }

  async listar(pessoaId: number) {
    const [itens, naoLidos] = await Promise.all([
      this.repo.listar(pessoaId),
      this.repo.contarNaoLidos(pessoaId),
    ]);
    return { naoLidos, itens };
  }

  async marcarLido(pessoaId: number, id: number) {
    const { count } = await this.repo.marcarLido(pessoaId, id);
    if (count === 0) {
      throw new NotFoundException('Aviso não encontrado ou já lido.');
    }
  }

  async marcarTodosLidos(pessoaId: number) {
    await this.repo.marcarTodosLidos(pessoaId);
  }
}
