import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import * as bcrypt from 'bcryptjs';
import { AppModule } from './../src/app.module';
import { configurarApp } from './../src/configurar-app';
import { PrismaService } from './../src/prisma/prisma.service';

const describeIfDatabase = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDatabase('Prazos HTTP (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let coordenadorId: number;
  let orientadorId: number;
  let outroOrientadorId: number;
  let alunoId: number;
  let outroAlunoId: number;
  let tccId: number;
  let outroTccId: number;
  let prefixo: string;

  const senha = 'Senha@1234';
  const dataFutura = () => {
    const data = new Date();
    data.setUTCDate(data.getUTCDate() + 30);
    return data.toISOString().slice(0, 10);
  };

  async function login(email: string) {
    const resposta = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, senha })
      .expect(200);
    return resposta.body.accessToken as string;
  }

  async function criarPessoa(
    papel: 'ALUNO' | 'ORIENTADOR' | 'COORDENADOR' | 'AVALIADOR',
    indice: string,
  ) {
    const pessoa = await prisma.pessoa.create({
      data: {
        nome: `${papel} RF07 ${indice}`,
        email: `${prefixo}.${papel.toLowerCase()}.${indice}@example.test`,
        senhaHash: await bcrypt.hash(senha, 4),
        papel,
        ...(papel === 'ALUNO'
          ? {
              aluno: {
                create: {
                  matricula: `${Date.now()}${indice}`,
                  curso: 'Sistemas de Informação',
                  periodo: 8,
                },
              },
            }
          : {}),
        ...(papel === 'ORIENTADOR'
          ? {
              orientador: {
                create: {
                  areaAtuacao: 'Engenharia de Software',
                },
              },
            }
          : {}),
        ...(papel === 'COORDENADOR'
          ? {
              coordenador: { create: { departamento: 'TCC' } },
            }
          : {}),
        ...(papel === 'AVALIADOR'
          ? {
              avaliador: {
                create: {
                  areaAtuacao: 'Engenharia de Software',
                  instituicao: 'Universidade',
                },
              },
            }
          : {}),
      },
    });
    return pessoa;
  }

  beforeAll(async () => {
    prefixo = `rf07_${Date.now()}`;
    const modulo: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const coordenador = await criarPessoa('COORDENADOR', '1');
    const orientador = await criarPessoa('ORIENTADOR', '1');
    const outroOrientador = await criarPessoa('ORIENTADOR', '2');
    const aluno = await criarPessoa('ALUNO', '1');
    const outroAluno = await criarPessoa('ALUNO', '2');
    await criarPessoa('AVALIADOR', '1');

    coordenadorId = coordenador.id;
    orientadorId = orientador.id;
    outroOrientadorId = outroOrientador.id;
    alunoId = aluno.id;
    outroAlunoId = outroAluno.id;

    const tcc = await prisma.tcc.create({
      data: {
        titulo: 'TCC RF07 principal',
        resumo: 'Resumo de teste',
        areaPesquisa: 'Engenharia de Software',
        alunoId,
        vinculos: { create: { orientadorId } },
      },
    });
    const outroTcc = await prisma.tcc.create({
      data: {
        titulo: 'TCC RF07 de terceiro',
        resumo: 'Resumo de teste',
        areaPesquisa: 'Engenharia de Software',
        alunoId: outroAlunoId,
        vinculos: { create: { orientadorId: outroOrientadorId } },
      },
    });
    tccId = tcc.id;
    outroTccId = outroTcc.id;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.prazo.deleteMany({
        where: {
          OR: [
            { criadoPorId: coordenadorId },
            { criadoPorId: orientadorId },
            { criadoPorId: outroOrientadorId },
          ],
        },
      });
      await prisma.vinculoOrientacao.deleteMany({
        where: { tccId: { in: [tccId, outroTccId] } },
      });
      await prisma.tcc.deleteMany({
        where: { id: { in: [tccId, outroTccId] } },
      });
      await prisma.pessoa.deleteMany({
        where: { email: { startsWith: `${prefixo}.` } },
      });
    }
    await app?.close();
  });

  it('exige autenticacao para consultar prazos', async () => {
    await request(app.getHttpServer()).get('/prazos').expect(401);
    await request(app.getHttpServer())
      .post('/prazos')
      .send({ tipo: 'DEFESA', dataLimite: dataFutura(), tccId })
      .expect(401);
  });

  it('bloqueia avaliador no modulo de prazos', async () => {
    const token = await login(`${prefixo}.avaliador.1@example.test`);
    await request(app.getHttpServer())
      .get('/prazos')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
    await request(app.getHttpServer())
      .post('/prazos')
      .set('Authorization', `Bearer ${token}`)
      .send({ tipo: 'DEFESA', dataLimite: dataFutura(), tccId })
      .expect(403);
  });

  it('coordenação cria, edita e remove prazo geral', async () => {
    const token = await login(`${prefixo}.coordenador.1@example.test`);
    const criado = await request(app.getHttpServer())
      .post('/prazos')
      .set('Authorization', `Bearer ${token}`)
      .send({
        tipo: 'QUALIFICACAO',
        dataLimite: dataFutura(),
        descricao: 'Prazo geral',
      })
      .expect(201);

    expect(criado.body.geral).toBe(true);

    await request(app.getHttpServer())
      .patch(`/prazos/${criado.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ descricao: 'Prazo geral atualizado' })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/prazos/${criado.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
  });

  it('orientador gerencia somente o TCC que orienta', async () => {
    const token = await login(`${prefixo}.orientador.1@example.test`);
    const criado = await request(app.getHttpServer())
      .post('/prazos')
      .set('Authorization', `Bearer ${token}`)
      .send({ tipo: 'DEFESA', dataLimite: dataFutura(), tccId })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/prazos/${criado.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ descricao: 'Atualizado pelo orientador' })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/prazos/${criado.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);

    await request(app.getHttpServer())
      .post('/prazos')
      .set('Authorization', `Bearer ${token}`)
      .send({ tipo: 'DEFESA', dataLimite: dataFutura(), tccId: outroTccId })
      .expect(403);
  });

  it('aluno consulta somente prazos gerais e do proprio TCC', async () => {
    const coordenadorToken = await login(
      `${prefixo}.coordenador.1@example.test`,
    );
    const geral = await request(app.getHttpServer())
      .post('/prazos')
      .set('Authorization', `Bearer ${coordenadorToken}`)
      .send({ tipo: 'ENTREGA_PARCIAL', dataLimite: dataFutura() })
      .expect(201);
    const proprio = await request(app.getHttpServer())
      .post('/prazos')
      .set('Authorization', `Bearer ${coordenadorToken}`)
      .send({ tipo: 'ENTREGA_PARCIAL', dataLimite: dataFutura(), tccId })
      .expect(201);
    const terceiro = await request(app.getHttpServer())
      .post('/prazos')
      .set('Authorization', `Bearer ${coordenadorToken}`)
      .send({ tipo: 'ENTREGA_PARCIAL', dataLimite: dataFutura(), tccId: outroTccId })
      .expect(201);
    const alunoToken = await login(`${prefixo}.aluno.1@example.test`);
    const resposta = await request(app.getHttpServer())
      .get('/prazos')
      .set('Authorization', `Bearer ${alunoToken}`)
      .expect(200);

    const ids = resposta.body.map((prazo: { id: number }) => prazo.id);
    expect(ids).toEqual(expect.arrayContaining([geral.body.id, proprio.body.id]));
    expect(ids).not.toContain(terceiro.body.id);
  });

  it('aluno nao cria, edita ou remove prazos', async () => {
    const coordenadorToken = await login(
      `${prefixo}.coordenador.1@example.test`,
    );
    const prazo = await request(app.getHttpServer())
      .post('/prazos')
      .set('Authorization', `Bearer ${coordenadorToken}`)
      .send({ tipo: 'ENTREGA_PARCIAL', dataLimite: dataFutura(), tccId })
      .expect(201);
    const alunoToken = await login(`${prefixo}.aluno.1@example.test`);
    await request(app.getHttpServer())
      .post('/prazos')
      .set('Authorization', `Bearer ${alunoToken}`)
      .send({ tipo: 'ENTREGA_PARCIAL', dataLimite: dataFutura(), tccId })
      .expect(403);
    await request(app.getHttpServer())
      .patch(`/prazos/${prazo.body.id}`)
      .set('Authorization', `Bearer ${alunoToken}`)
      .send({ descricao: 'Acesso indevido' })
      .expect(403);
    await request(app.getHttpServer())
      .delete(`/prazos/${prazo.body.id}`)
      .set('Authorization', `Bearer ${alunoToken}`)
      .expect(403);
  });

  it('preserva varias entregas parciais e rejeita defesa duplicada', async () => {
    const token = await login(`${prefixo}.coordenador.1@example.test`);
    await request(app.getHttpServer())
      .post('/prazos')
      .set('Authorization', `Bearer ${token}`)
      .send({ tipo: 'ENTREGA_PARCIAL', dataLimite: dataFutura(), tccId })
      .expect(201);
    await request(app.getHttpServer())
      .post('/prazos')
      .set('Authorization', `Bearer ${token}`)
      .send({ tipo: 'ENTREGA_PARCIAL', dataLimite: dataFutura(), tccId })
      .expect(201);
    await request(app.getHttpServer())
      .post('/prazos')
      .set('Authorization', `Bearer ${token}`)
      .send({ tipo: 'DEFESA', dataLimite: dataFutura(), tccId })
      .expect(409);
  });
});
