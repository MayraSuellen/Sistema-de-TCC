import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';

// Guarda os arquivos enviados numa pasta local (UPLOAD_DIR) ou, quando
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY estao definidos, no Supabase
// Storage (usado na publicacao, onde o disco do servidor nao e permanente).
@Injectable()
export class ArmazenamentoService {
  private readonly raiz: string;
  private readonly supabase?: { url: string; chave: string; bucket: string };

  constructor(config: ConfigService) {
    this.raiz = resolve(config.get<string>('UPLOAD_DIR') ?? 'uploads');

    const url = config.get<string>('SUPABASE_URL');
    const chave = config.get<string>('SUPABASE_SERVICE_ROLE_KEY');
    if (url && chave) {
      this.supabase = {
        url: url.replace(/\/$/, ''),
        chave,
        bucket: config.get<string>('SUPABASE_BUCKET') ?? 'versoes',
      };
    }
  }

  // O nome no disco e gerado aqui; o nome original do aluno nunca vira caminho
  async salvar(pasta: string, conteudo: Buffer, extensao: string) {
    const caminho = `${pasta}/${randomUUID()}${extensao}`;
    if (this.supabase) {
      await this.storage(`object/${this.supabase.bucket}/${caminho}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: new Uint8Array(conteudo),
      });
      return caminho;
    }

    const completo = this.resolver(caminho);
    await mkdir(join(completo, '..'), { recursive: true });
    await writeFile(completo, conteudo);
    return caminho;
  }

  async abrir(caminho: string) {
    if (this.supabase) {
      const resposta = await this.storage(
        `object/${this.supabase.bucket}/${caminho}`,
        { method: 'GET' },
        false,
      );
      if (!resposta.ok) throw new NotFoundException('Arquivo não encontrado.');
      return Readable.from(Buffer.from(await resposta.arrayBuffer()));
    }

    const completo = this.resolver(caminho);
    try {
      await access(completo);
    } catch {
      throw new NotFoundException('Arquivo não encontrado.');
    }
    return createReadStream(completo);
  }

  // Documento de texto com nome fixo (ex.: JSON de configuracao). Diferente de
  // salvar(), o caminho e escolhido por quem chama e gravar de novo substitui.
  async gravarTexto(caminho: string, texto: string) {
    if (this.supabase) {
      await this.storage(`object/${this.supabase.bucket}/${caminho}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/octet-stream',
          'x-upsert': 'true',
        },
        body: new Uint8Array(Buffer.from(texto, 'utf8')),
      });
      return;
    }

    const completo = this.resolver(caminho);
    await mkdir(join(completo, '..'), { recursive: true });
    await writeFile(completo, texto, 'utf8');
  }

  // null quando o documento ainda nao existe
  async lerTexto(caminho: string): Promise<string | null> {
    if (this.supabase) {
      const resposta = await this.storage(
        `object/${this.supabase.bucket}/${caminho}`,
        { method: 'GET' },
        false,
      );
      if (resposta.status === 400 || resposta.status === 404) return null;
      if (!resposta.ok) {
        throw new Error(`Supabase Storage respondeu ${resposta.status}`);
      }
      return await resposta.text();
    }

    try {
      return await readFile(this.resolver(caminho), 'utf8');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw e;
    }
  }

  async remover(caminho: string) {
    if (this.supabase) {
      await this.storage(
        `object/${this.supabase.bucket}`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prefixes: [caminho] }),
        },
        false,
      );
      return;
    }

    await rm(this.resolver(caminho), { force: true });
  }

  private async storage(rota: string, init: RequestInit, exigirOk = true) {
    const { url, chave } = this.supabase!;
    const headers = new Headers(init.headers);
    headers.set('apikey', chave);
    headers.set('Authorization', `Bearer ${chave}`);
    const resposta = await fetch(`${url}/storage/v1/${rota}`, {
      ...init,
      headers,
    });
    if (exigirOk && !resposta.ok) {
      throw new Error(
        `Supabase Storage respondeu ${resposta.status}: ${await resposta.text()}`,
      );
    }
    return resposta;
  }

  // Impede que um caminho salvo no banco aponte para fora da pasta
  private resolver(caminho: string) {
    const completo = resolve(this.raiz, caminho);
    if (!completo.startsWith(this.raiz + sep)) {
      throw new NotFoundException('Arquivo não encontrado');
    }
    return completo;
  }
}
