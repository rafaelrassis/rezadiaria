-- Catch-up oportunista dos avisos (o cron externo atrasa) e marcação
-- automática do puxador da vez.

-- AlterTable
ALTER TABLE "Agenda" ADD COLUMN     "auto" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Execucao" (
    "nome" TEXT NOT NULL,
    "em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Execucao_pkey" PRIMARY KEY ("nome")
);
