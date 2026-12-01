/*
  Warnings:

  - You are about to drop the column `etapa` on the `VersaoTcc` table. All the data in the column will be lost.
  - Made the column `etapaId` on table `VersaoTcc` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "VersaoTcc" DROP COLUMN "etapa",
ALTER COLUMN "etapaId" SET NOT NULL;

-- DropEnum
DROP TYPE "EtapaTcc";
