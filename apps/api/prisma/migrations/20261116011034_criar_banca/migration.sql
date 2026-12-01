-- AlterEnum
ALTER TYPE "TipoAviso" ADD VALUE 'BANCA_ENVIADA';

-- CreateTable
CREATE TABLE "Banca" (
    "id" SERIAL NOT NULL,
    "protocolo" TEXT NOT NULL,
    "enviadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tccId" INTEGER NOT NULL,
    "versaoId" INTEGER NOT NULL,
    "remetenteId" INTEGER NOT NULL,

    CONSTRAINT "Banca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BancaMembro" (
    "id" SERIAL NOT NULL,
    "bancaId" INTEGER NOT NULL,
    "avaliadorId" INTEGER NOT NULL,

    CONSTRAINT "BancaMembro_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Banca_protocolo_key" ON "Banca"("protocolo");

-- CreateIndex
CREATE UNIQUE INDEX "Banca_tccId_key" ON "Banca"("tccId");

-- CreateIndex
CREATE UNIQUE INDEX "Banca_versaoId_key" ON "Banca"("versaoId");

-- CreateIndex
CREATE INDEX "Banca_remetenteId_idx" ON "Banca"("remetenteId");

-- CreateIndex
CREATE INDEX "BancaMembro_avaliadorId_idx" ON "BancaMembro"("avaliadorId");

-- CreateIndex
CREATE UNIQUE INDEX "BancaMembro_bancaId_avaliadorId_key" ON "BancaMembro"("bancaId", "avaliadorId");

-- AddForeignKey
ALTER TABLE "Banca" ADD CONSTRAINT "Banca_tccId_fkey" FOREIGN KEY ("tccId") REFERENCES "Tcc"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Banca" ADD CONSTRAINT "Banca_versaoId_fkey" FOREIGN KEY ("versaoId") REFERENCES "VersaoTcc"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Banca" ADD CONSTRAINT "Banca_remetenteId_fkey" FOREIGN KEY ("remetenteId") REFERENCES "Pessoa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BancaMembro" ADD CONSTRAINT "BancaMembro_bancaId_fkey" FOREIGN KEY ("bancaId") REFERENCES "Banca"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BancaMembro" ADD CONSTRAINT "BancaMembro_avaliadorId_fkey" FOREIGN KEY ("avaliadorId") REFERENCES "Pessoa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
