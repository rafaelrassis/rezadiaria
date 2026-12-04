-- Salas privadas de círculo/família: membros com nome, horário combinado,
-- sequência do grupo (reza assíncrona) e pedidos internos da sala.

-- AlterTable
ALTER TABLE "Sala" ADD COLUMN     "privada" BOOLEAN NOT NULL DEFAULT false,
                   ADD COLUMN     "horario" TEXT,
                   ADD COLUMN     "tzOffset" INTEGER NOT NULL DEFAULT 180,
                   ADD COLUMN     "dias" TEXT NOT NULL DEFAULT '0123456',
                   ADD COLUMN     "avisadaEm" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Membro" (
    "id" TEXT NOT NULL,
    "salaId" TEXT NOT NULL,
    "anon" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "endpoint" TEXT,
    "entrouEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "avisadoEm" TIMESTAMP(3),

    CONSTRAINT "Membro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RezaSala" (
    "id" TEXT NOT NULL,
    "salaId" TEXT NOT NULL,
    "anon" TEXT NOT NULL,
    "dia" TEXT NOT NULL,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RezaSala_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedidoSala" (
    "id" TEXT NOT NULL,
    "salaId" TEXT NOT NULL,
    "anon" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "rezada" INTEGER NOT NULL DEFAULT 0,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PedidoSala_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Membro_salaId_entrouEm_idx" ON "Membro"("salaId", "entrouEm");

-- CreateIndex
CREATE UNIQUE INDEX "Membro_salaId_anon_key" ON "Membro"("salaId", "anon");

-- CreateIndex
CREATE INDEX "RezaSala_salaId_dia_idx" ON "RezaSala"("salaId", "dia");

-- CreateIndex
CREATE UNIQUE INDEX "RezaSala_salaId_anon_dia_key" ON "RezaSala"("salaId", "anon", "dia");

-- CreateIndex
CREATE INDEX "PedidoSala_salaId_ativa_criadaEm_idx" ON "PedidoSala"("salaId", "ativa", "criadaEm");

-- AddForeignKey
ALTER TABLE "Membro" ADD CONSTRAINT "Membro_salaId_fkey" FOREIGN KEY ("salaId") REFERENCES "Sala"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RezaSala" ADD CONSTRAINT "RezaSala_salaId_fkey" FOREIGN KEY ("salaId") REFERENCES "Sala"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoSala" ADD CONSTRAINT "PedidoSala_salaId_fkey" FOREIGN KEY ("salaId") REFERENCES "Sala"("id") ON DELETE CASCADE ON UPDATE CASCADE;
