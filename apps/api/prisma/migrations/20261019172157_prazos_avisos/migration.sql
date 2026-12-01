-- CreateEnum
CREATE TYPE "TipoMarco" AS ENUM ('QUALIFICACAO', 'ENTREGA_PARCIAL', 'DEFESA');

-- CreateEnum
CREATE TYPE "TipoAviso" AS ENUM ('COMUNICADO', 'PRAZO', 'ENTREGA_ENVIADA', 'ENTREGA_AVALIADA', 'ORIENTADOR_ALTERADO');

-- CreateTable
CREATE TABLE "Prazo" (
    "id" SERIAL NOT NULL,
    "tipo" "TipoMarco" NOT NULL,
    "dataLimite" DATE NOT NULL,
    "descricao" TEXT,
    "concluidoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "tccId" INTEGER,
    "criadoPorId" INTEGER NOT NULL,

    CONSTRAINT "Prazo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Aviso" (
    "id" SERIAL NOT NULL,
    "tipo" "TipoAviso" NOT NULL,
    "titulo" TEXT NOT NULL,
    "mensagem" TEXT,
    "link" TEXT,
    "lidoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "destinatarioId" INTEGER NOT NULL,

    CONSTRAINT "Aviso_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Prazo_tccId_dataLimite_idx" ON "Prazo"("tccId", "dataLimite");

-- CreateIndex
CREATE INDEX "Aviso_destinatarioId_criadoEm_idx" ON "Aviso"("destinatarioId", "criadoEm");

-- AddForeignKey
ALTER TABLE "Prazo" ADD CONSTRAINT "Prazo_tccId_fkey" FOREIGN KEY ("tccId") REFERENCES "Tcc"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prazo" ADD CONSTRAINT "Prazo_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "Pessoa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aviso" ADD CONSTRAINT "Aviso_destinatarioId_fkey" FOREIGN KEY ("destinatarioId") REFERENCES "Pessoa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
