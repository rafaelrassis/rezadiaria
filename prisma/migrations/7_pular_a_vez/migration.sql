-- "Hoje não vou poder": a vez passa para o próximo da rotação.

-- CreateTable
CREATE TABLE "Pulo" (
    "id" TEXT NOT NULL,
    "salaId" TEXT NOT NULL,
    "anon" TEXT NOT NULL,
    "dia" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pulo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Pulo_salaId_dia_idx" ON "Pulo"("salaId", "dia");

-- CreateIndex
CREATE INDEX "Pulo_criadoEm_idx" ON "Pulo"("criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "Pulo_salaId_anon_dia_key" ON "Pulo"("salaId", "anon", "dia");

-- AddForeignKey
ALTER TABLE "Pulo" ADD CONSTRAINT "Pulo_salaId_fkey" FOREIGN KEY ("salaId") REFERENCES "Sala"("id") ON DELETE CASCADE ON UPDATE CASCADE;
