-- A condução passa a ser identificada pelo `anon` (dois membros podem ter o
-- mesmo nome), ganha o pedido de silêncio nos outros aparelhos e um registro
-- por condução.

-- AlterTable
ALTER TABLE "Sala" ADD COLUMN     "puxadaAnon" TEXT,
                   ADD COLUMN     "puxadaMudo" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Puxada" (
    "id" TEXT NOT NULL,
    "salaId" TEXT NOT NULL,
    "anon" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "inicioEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ultimoEm" TIMESTAMP(3) NOT NULL,
    "fimEm" TIMESTAMP(3),
    "passos" INTEGER NOT NULL DEFAULT 0,
    "seguidores" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Puxada_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Puxada_salaId_inicioEm_idx" ON "Puxada"("salaId", "inicioEm");

-- CreateIndex
CREATE INDEX "Puxada_fimEm_idx" ON "Puxada"("fimEm");

-- AddForeignKey
ALTER TABLE "Puxada" ADD CONSTRAINT "Puxada_salaId_fkey" FOREIGN KEY ("salaId") REFERENCES "Sala"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Conduções em andamento no momento do deploy perdem a chave nova: encerra
-- todas, para ninguém ficar com uma sala travada por um `puxadaAnon` nulo.
UPDATE "Sala" SET "puxadaPor" = NULL, "puxadaPasso" = NULL, "puxadaEm" = NULL
 WHERE "puxadaEm" IS NOT NULL;
