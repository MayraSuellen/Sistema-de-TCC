import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client';
import { ETAPAS_PADRAO } from '../src/versoes/versoes.regras';

// Perfis de demonstracao (a senha aparece na tela de login do modo demo)
const SENHA_DEMO = 'Senha@1234';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const senhaHash = await bcrypt.hash(SENHA_DEMO, 10);

  await prisma.pessoa.upsert({
    where: { email: 'coordenacao@flowtcc.dev' },
    update: { senhaHash, ativo: true },
    create: {
      nome: 'Coordenação FlowTCC',
      email: 'coordenacao@flowtcc.dev',
      senhaHash,
      papel: 'COORDENADOR',
      coordenador: { create: { departamento: 'Coordenação de Curso' } },
    },
  });

  const carlos = await prisma.pessoa.upsert({
    where: { email: 'carlos.mendes@flowtcc.dev' },
    update: { senhaHash, ativo: true },
    create: {
      nome: 'Carlos Mendes',
      email: 'carlos.mendes@flowtcc.dev',
      senhaHash,
      papel: 'ORIENTADOR',
      orientador: { create: { areaAtuacao: 'Engenharia de Software' } },
    },
  });

  const marina = await prisma.pessoa.upsert({
    where: { email: 'marina.souza@flowtcc.dev' },
    update: { senhaHash, ativo: true },
    create: {
      nome: 'Marina Souza',
      email: 'marina.souza@flowtcc.dev',
      senhaHash,
      papel: 'ALUNO',
      aluno: {
        create: {
          matricula: '20260001',
          curso: 'Sistemas de Informação',
          periodo: 8,
        },
      },
    },
  });

  await prisma.pessoa.upsert({
    where: { email: 'helena.lima@flowtcc.dev' },
    update: { senhaHash, ativo: true },
    create: {
      nome: 'Helena Lima',
      email: 'helena.lima@flowtcc.dev',
      senhaHash,
      papel: 'AVALIADOR',
      avaliador: {
        create: { areaAtuacao: 'Engenharia de Software', instituicao: 'UVV' },
      },
    },
  });

  // TCC da Marina, com o Carlos como orientador atual (so se ainda nao existir)
  const existente = await prisma.tcc.findUnique({
    where: { alunoId: marina.id },
  });
  const tcc =
    existente ??
    (await prisma.tcc.create({
      data: {
        titulo: 'Acessibilidade em aplicativos de saúde',
        resumo:
          'Estudo sobre barreiras de acessibilidade em aplicativos de saúde.',
        areaPesquisa: 'Interação Humano-Computador',
        alunoId: marina.id,
        vinculos: { create: { orientadorId: carlos.id } },
      },
    }));

  // Etapas padrao do TCC. Pode rodar o seed de novo sem duplicar: o par
  // (tccId, nome) e unico, e as que ja existem sao puladas.
  await prisma.etapa.createMany({
    data: ETAPAS_PADRAO.map((e) => ({ ...e, tccId: tcc.id })),
    skipDuplicates: true,
  });

  console.log('Seed de demonstracao concluido (4 perfis e 1 TCC).');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());