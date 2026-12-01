-- CreateEnum
CREATE TYPE "EtapaTcc" AS ENUM ('INTRODUCAO', 'FUNDAMENTACAO_TEORICA', 'METODOLOGIA', 'RESULTADOS', 'VERSAO_FINAL');

-- CreateEnum
CREATE TYPE "SituacaoVersao" AS ENUM ('AGUARDANDO_REVISAO', 'CORRECAO_SOLICITADA', 'APROVADA', 'SUBSTITUIDA');

-- CreateTable
CREATE TABLE "VersaoTcc" (
    "id" SERIAL NOT NULL,
    "numero" INTEGER NOT NULL,
    "etapa" "EtapaTcc" NOT NULL,
    "observacoes" TEXT,
    "arquivoNome" TEXT NOT NULL,
    "arquivoTipo" TEXT NOT NULL,
    "arquivoTamanho" INTEGER NOT NULL,
    "arquivoCaminho" TEXT NOT NULL,
    "situacao" "SituacaoVersao" NOT NULL DEFAULT 'AGUARDANDO_REVISAO',
    "parecer" TEXT,
    "enviadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "avaliadaEm" TIMESTAMP(3),
    "tccId" INTEGER NOT NULL,
    "avaliadorId" INTEGER,

    CONSTRAINT "VersaoTcc_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VersaoTcc_tccId_numero_key" ON "VersaoTcc"("tccId", "numero");

-- AddForeignKey
ALTER TABLE "VersaoTcc" ADD CONSTRAINT "VersaoTcc_tccId_fkey" FOREIGN KEY ("tccId") REFERENCES "Tcc"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VersaoTcc" ADD CONSTRAINT "VersaoTcc_avaliadorId_fkey" FOREIGN KEY ("avaliadorId") REFERENCES "Pessoa"("id") ON DELETE SET NULL ON UPDATE CASCADE;
