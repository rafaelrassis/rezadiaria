-- Condução agendada ("vou puxar às 20h") e o resumo semanal da sala.

-- AlterTable
ALTER TABLE "Sala" ADD COLUMN     "semanaEm" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Agenda" (
    "id" TEXT NOT NULL,
    "salaId" TEXT NOT NULL,
    "anon" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "quando" TIMESTAMP(3) NOT NULL,
    "horaLocal" TEXT NOT NULL,
    "avisadoEm" TIMESTAMP(3),
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Agenda_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Agenda_salaId_quando_idx" ON "Agenda"("salaId", "quando");

-- CreateIndex
CREATE INDEX "Agenda_quando_avisadoEm_idx" ON "Agenda"("quando", "avisadoEm");

-- AddForeignKey
ALTER TABLE "Agenda" ADD CONSTRAINT "Agenda_salaId_fkey" FOREIGN KEY ("salaId") REFERENCES "Sala"("id") ON DELETE CASCADE ON UPDATE CASCADE;
