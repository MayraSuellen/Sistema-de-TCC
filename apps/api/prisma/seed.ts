import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = process.env.SEED_COORDENADOR_EMAIL ?? 'coordenacao@flowtcc.dev';
  const senha = process.env.SEED_COORDENADOR_SENHA ?? 'Trocar@123';
  const senhaHash = await bcrypt.hash(senha, 10);

  await prisma.pessoa.upsert({
    where: { email },
    update: {},
    create: {
      nome: 'Coordenacao FlowTCC',
      email,
      senhaHash,
      papel: 'COORDENADOR',
      coordenador: { create: { departamento: 'Coordenacao de Curso' } },
    },
  });

  console.log('Seed concluido. Coordenador: ' + email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
