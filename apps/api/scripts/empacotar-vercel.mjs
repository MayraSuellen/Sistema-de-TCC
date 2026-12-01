// Junta o build do Nest (dist/) e as dependencias num unico arquivo ESM e o
// publica no formato Build Output da Vercel: uma funcao que atende todas as rotas.
// O carregador CommonJS da Vercel nao aceita require() de pacotes ESM, e o
// Nest 12 so e publicado como ESM, por isso o bundle.
import { build } from 'esbuild';
import { rm, writeFile } from 'node:fs/promises';

const saida = '.vercel/output';
const funcao = `${saida}/functions/index.func`;
await rm(saida, { recursive: true, force: true });

await build({
  stdin: {
    contents: `
      import { NestFactory } from '@nestjs/core';
      import appModule from './dist/app.module.js';
      import configurar from './dist/configurar-app.js';

      let servidor;

      async function criarServidor() {
        const app = await NestFactory.create(appModule.AppModule);
        configurar.configurarApp(app);
        await app.init();
        return app.getHttpAdapter().getInstance();
      }

      // Cria o app uma vez por instancia e reaproveita nas requisicoes seguintes
      export default async function handler(req, res) {
        servidor ??= criarServidor();
        const express = await servidor;
        return express(req, res);
      }
    `,
    resolveDir: process.cwd(),
    sourcefile: 'vercel-entrada.mjs',
  },
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  outfile: `${funcao}/index.mjs`,
  // Pacotes opcionais do Nest que este projeto nao usa
  external: [
    '@nestjs/microservices',
    '@nestjs/microservices/*',
    '@nestjs/websockets',
    '@nestjs/websockets/*',
    '@fastify/*',
    'class-transformer/storage',
  ],
  // O codigo CommonJS do dist/ ainda chama require() por dentro do bundle
  banner: {
    js: "import { createRequire as __criarRequire } from 'node:module'; const require = __criarRequire(import.meta.url);",
  },
  logLevel: 'warning',
});

await writeFile(
  `${funcao}/.vc-config.json`,
  JSON.stringify({
    runtime: 'nodejs22.x',
    handler: 'index.mjs',
    launcherType: 'Nodejs',
    shouldAddHelpers: false,
    maxDuration: 30,
  }),
);
await writeFile(
  `${saida}/config.json`,
  JSON.stringify({ version: 3, routes: [{ src: '/(.*)', dest: '/index' }] }),
);
