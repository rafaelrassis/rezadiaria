-- "Estou entrando" (toque ao grupo, com trava de tempo) e o mural de fim de mês.

-- AlterTable
ALTER TABLE "Sala" ADD COLUMN     "chamadoEm" TIMESTAMP(3),
                   ADD COLUMN     "muralEm" TIMESTAMP(3);
