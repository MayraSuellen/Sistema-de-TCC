/*
  Warnings:

  - A unique constraint covering the columns `[etapaId,numero]` on the table `VersaoTcc` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "TipoEtapa" AS ENUM ('CAPITULO', 'TCC_COMPLETO', 'OUTRO');

-- CreateEnum
CREATE TYPE "StatusEtapa" AS ENUM ('PENDENTE', 'EM_ANDAMENTO', 'EM_AVALIACAO', 'CORRECAO_SOLICITADA', 'APROVADA');

-- DropIndex
DROP INDEX "VersaoTcc_tccId_numero_key";

-- AlterTable
ALTER TABLE "VersaoTcc" ADD COLUMN     "etapaId" INTEGER;

-- CreateTable
CREATE TABLE "Etapa" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoEtapa" NOT NULL,
    "ordem" INTEGER NOT NULL,
    "status" "StatusEtapa" NOT NULL DEFAULT 'PENDENTE',
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tccId" INTEGER NOT NULL,

    CONSTRAINT "Etapa_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Etapa_tccId_ordem_idx" ON "Etapa"("tccId", "ordem");

-- CreateIndex
CREATE UNIQUE INDEX "Etapa_tccId_nome_key" ON "Etapa"("tccId", "nome");

-- CreateIndex
CREATE INDEX "VersaoTcc_tccId_idx" ON "VersaoTcc"("tccId");

-- CreateIndex
CREATE UNIQUE INDEX "VersaoTcc_etapaId_numero_key" ON "VersaoTcc"("etapaId", "numero");

-- AddForeignKey
ALTER TABLE "Etapa" ADD CONSTRAINT "Etapa_tccId_fkey" FOREIGN KEY ("tccId") REFERENCES "Tcc"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VersaoTcc" ADD CONSTRAINT "VersaoTcc_etapaId_fkey" FOREIGN KEY ("etapaId") REFERENCES "Etapa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- =====================================================================
-- BACKFILL dos dados existentes (PostgreSQL). NÃO TESTADO num banco real:
-- rode primeiro num banco local com o seed e depois numa cópia do Supabase.
--
-- Como usar: gere a migration do PASSO 1 com
--   pnpm --filter api exec prisma migrate dev --create-only --name etapas_expandir
-- e COLE este conteúdo no FINAL do migration.sql gerado (o Prisma escreve o DDL;
-- aqui entram só os dados). Depois aplique com pnpm --filter api db:migrate.
-- =====================================================================

-- 1) Cria as 5 etapas padrão para cada TCC que já existe
INSERT INTO "Etapa" ("tccId", "nome", "tipo", "ordem")
SELECT t."id", e."nome", e."tipo"::"TipoEtapa", e."ordem"
FROM "Tcc" t
CROSS JOIN (VALUES
  ('Introdução',            'CAPITULO',     1),
  ('Fundamentação teórica', 'CAPITULO',     2),
  ('Metodologia',           'CAPITULO',     3),
  ('Resultados',            'CAPITULO',     4),
  ('TCC completo',          'TCC_COMPLETO', 5)
) AS e("nome", "tipo", "ordem");

-- 2) Liga cada versão à etapa correspondente ao enum antigo
UPDATE "VersaoTcc" v
SET "etapaId" = et."id"
FROM "Etapa" et
WHERE et."tccId" = v."tccId"
  AND et."ordem" = (CASE v."etapa"::text
        WHEN 'INTRODUCAO'            THEN 1
        WHEN 'FUNDAMENTACAO_TEORICA' THEN 2
        WHEN 'METODOLOGIA'           THEN 3
        WHEN 'RESULTADOS'            THEN 4
        WHEN 'VERSAO_FINAL'          THEN 5
      END);

-- 3) Renumera as versões dentro de cada etapa (v1, v2...) em ordem de envio.
--    Passa por números negativos para nunca colidir com a unique (etapaId, numero).
WITH ranked AS (
  SELECT "id",
         ROW_NUMBER() OVER (PARTITION BY "etapaId" ORDER BY "enviadaEm", "id") AS rn
  FROM "VersaoTcc"
)
UPDATE "VersaoTcc" v
SET "numero" = -r.rn
FROM ranked r
WHERE v."id" = r."id";

UPDATE "VersaoTcc" SET "numero" = -"numero";

-- 4) Calcula o status de cada etapa a partir da última versão que não foi substituída.
--    Etapas sem nenhuma versão continuam PENDENTE.
UPDATE "Etapa" et
SET "status" = (CASE u."situacao"::text
        WHEN 'AGUARDANDO_REVISAO'  THEN 'EM_AVALIACAO'
        WHEN 'CORRECAO_SOLICITADA' THEN 'CORRECAO_SOLICITADA'
        WHEN 'APROVADA'            THEN 'APROVADA'
      END)::"StatusEtapa"
FROM (
  SELECT DISTINCT ON ("etapaId") "etapaId", "situacao"
  FROM "VersaoTcc"
  WHERE "situacao" <> 'SUBSTITUIDA'
  ORDER BY "etapaId", "numero" DESC
) u
WHERE u."etapaId" = et."id";

-- Conferência rápida (rode à mão antes do PASSO 2):
--   SELECT COUNT(*) FROM "VersaoTcc" WHERE "etapaId" IS NULL;   -- tem que dar 0