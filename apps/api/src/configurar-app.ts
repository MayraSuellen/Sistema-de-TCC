import { INestApplication, ValidationPipe } from '@nestjs/common';

// Configuracao comum ao servidor local (main.ts) e a funcao da Vercel (api/index.js)
export function configurarApp(app: INestApplication) {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Origens permitidas, separadas por virgula (ex.: https://usuario.github.io)
  const origens = (process.env.CORS_ORIGIN ?? 'http://localhost:3000')
    .split(',')
    .map((origem) => origem.trim());
  // Content-Disposition exposto para o front saber o nome do arquivo baixado
  app.enableCors({ origin: origens, exposedHeaders: ['Content-Disposition'] });
}
