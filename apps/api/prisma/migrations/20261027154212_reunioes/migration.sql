-- CreateEnum
CREATE TYPE "FormatoReuniao" AS ENUM ('PRESENCIAL', 'ONLINE');

-- AlterEnum
ALTER TYPE "TipoAviso" ADD VALUE 'REUNIAO';

-- CreateTable
CREATE TABLE "Reuniao" (
    "id" SERIAL NOT NULL,
    "pauta" TEXT NOT NULL,
    "inicio" TIMESTAMP(3) NOT NULL,
    "duracaoMin" INTEGER NOT NULL,
    "formato" "FormatoReuniao" NOT NULL,
    "local" TEXT,
    "ata" TEXT,
    "ataEm" TIMESTAMP(3),
    "canceladaEm" TIMESTAMP(3),
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tccId" INTEGER NOT NULL,
    "autorId" INTEGER NOT NULL,
    "ataAutorId" INTEGER,

    CONSTRAINT "Reuniao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Reuniao_tccId_inicio_idx" ON "Reuniao"("tccId", "inicio");

-- AddForeignKey
ALTER TABLE "Reuniao" ADD CONSTRAINT "Reuniao_tccId_fkey" FOREIGN KEY ("tccId") REFERENCES "Tcc"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reuniao" ADD CONSTRAINT "Reuniao_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Pessoa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reuniao" ADD CONSTRAINT "Reuniao_ataAutorId_fkey" FOREIGN KEY ("ataAutorId") REFERENCES "Pessoa"("id") ON DELETE SET NULL ON UPDATE CASCADE;
