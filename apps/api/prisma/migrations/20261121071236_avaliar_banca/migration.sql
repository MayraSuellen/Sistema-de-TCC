-- CreateEnum
CREATE TYPE "ResultadoBanca" AS ENUM ('APROVADA', 'REPROVADA');

-- AlterTable
ALTER TABLE "Banca" ADD COLUMN     "encerradaEm" TIMESTAMP(3),
ADD COLUMN     "mediaFinal" DOUBLE PRECISION,
ADD COLUMN     "resultado" "ResultadoBanca";

-- AlterTable
ALTER TABLE "BancaMembro" ADD COLUMN     "avaliadoEm" TIMESTAMP(3),
ADD COLUMN     "comentario" TEXT,
ADD COLUMN     "nota" DOUBLE PRECISION;
