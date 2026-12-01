ALTER TABLE "Pessoa" ADD COLUMN "telefone" TEXT;

UPDATE "Pessoa"
SET "telefone" = "Aluno"."telefone"
FROM "Aluno"
WHERE "Pessoa"."id" = "Aluno"."pessoaId";

ALTER TABLE "Aluno" DROP COLUMN "telefone";
