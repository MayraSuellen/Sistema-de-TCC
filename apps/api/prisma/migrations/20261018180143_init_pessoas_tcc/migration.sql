-- CreateEnum
CREATE TYPE "Papel" AS ENUM ('ALUNO', 'ORIENTADOR', 'AVALIADOR', 'COORDENADOR');

-- CreateEnum
CREATE TYPE "StatusTcc" AS ENUM ('EM_DESENVOLVIMENTO', 'PRONTO_PARA_REVISAO', 'SOLICITADA_CORRECAO', 'ENTREGA_CONCLUIDA');

-- CreateTable
CREATE TABLE "Pessoa" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "papel" "Papel" NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pessoa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Aluno" (
    "pessoaId" INTEGER NOT NULL,
    "matricula" TEXT NOT NULL,
    "curso" TEXT NOT NULL,
    "periodo" INTEGER NOT NULL,

    CONSTRAINT "Aluno_pkey" PRIMARY KEY ("pessoaId")
);

-- CreateTable
CREATE TABLE "Orientador" (
    "pessoaId" INTEGER NOT NULL,
    "areaAtuacao" TEXT NOT NULL,
    "limiteOrientandos" INTEGER NOT NULL DEFAULT 25,

    CONSTRAINT "Orientador_pkey" PRIMARY KEY ("pessoaId")
);

-- CreateTable
CREATE TABLE "Coordenador" (
    "pessoaId" INTEGER NOT NULL,
    "departamento" TEXT NOT NULL,

    CONSTRAINT "Coordenador_pkey" PRIMARY KEY ("pessoaId")
);

-- CreateTable
CREATE TABLE "Avaliador" (
    "pessoaId" INTEGER NOT NULL,
    "areaAtuacao" TEXT NOT NULL,
    "instituicao" TEXT NOT NULL,

    CONSTRAINT "Avaliador_pkey" PRIMARY KEY ("pessoaId")
);

-- CreateTable
CREATE TABLE "Tcc" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "resumo" TEXT NOT NULL,
    "areaPesquisa" TEXT NOT NULL,
    "status" "StatusTcc" NOT NULL DEFAULT 'EM_DESENVOLVIMENTO',
    "dataInicio" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "alunoId" INTEGER NOT NULL,

    CONSTRAINT "Tcc_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VinculoOrientacao" (
    "id" SERIAL NOT NULL,
    "dataInicio" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataFim" DATE,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "motivoEncerramento" TEXT,
    "tccId" INTEGER NOT NULL,
    "orientadorId" INTEGER NOT NULL,

    CONSTRAINT "VinculoOrientacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Pessoa_email_key" ON "Pessoa"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Aluno_matricula_key" ON "Aluno"("matricula");

-- CreateIndex
CREATE UNIQUE INDEX "Tcc_alunoId_key" ON "Tcc"("alunoId");

-- CreateIndex
CREATE INDEX "VinculoOrientacao_tccId_idx" ON "VinculoOrientacao"("tccId");

-- CreateIndex
CREATE INDEX "VinculoOrientacao_orientadorId_ativo_idx" ON "VinculoOrientacao"("orientadorId", "ativo");

-- AddForeignKey
ALTER TABLE "Aluno" ADD CONSTRAINT "Aluno_pessoaId_fkey" FOREIGN KEY ("pessoaId") REFERENCES "Pessoa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Orientador" ADD CONSTRAINT "Orientador_pessoaId_fkey" FOREIGN KEY ("pessoaId") REFERENCES "Pessoa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Coordenador" ADD CONSTRAINT "Coordenador_pessoaId_fkey" FOREIGN KEY ("pessoaId") REFERENCES "Pessoa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Avaliador" ADD CONSTRAINT "Avaliador_pessoaId_fkey" FOREIGN KEY ("pessoaId") REFERENCES "Pessoa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tcc" ADD CONSTRAINT "Tcc_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("pessoaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VinculoOrientacao" ADD CONSTRAINT "VinculoOrientacao_tccId_fkey" FOREIGN KEY ("tccId") REFERENCES "Tcc"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VinculoOrientacao" ADD CONSTRAINT "VinculoOrientacao_orientadorId_fkey" FOREIGN KEY ("orientadorId") REFERENCES "Orientador"("pessoaId") ON DELETE RESTRICT ON UPDATE CASCADE;
