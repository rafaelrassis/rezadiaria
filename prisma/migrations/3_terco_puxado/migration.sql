-- Terço puxado em voz: o puxador conduz e os outros aparelhos seguem o passo.

-- AlterTable
ALTER TABLE "Sala" ADD COLUMN     "puxadaPor" TEXT,
                   ADD COLUMN     "puxadaPasso" INTEGER,
                   ADD COLUMN     "puxadaEm" TIMESTAMP(3);
