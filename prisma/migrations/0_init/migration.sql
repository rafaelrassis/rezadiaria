-- Baseline: o estado que o `prisma db push` já havia criado no banco.
-- Num banco novo, o `migrate deploy` roda isto; no banco que já existe,
-- o scripts/migrar.mjs marca esta migração como aplicada sem reexecutar.

-- CreateTable
CREATE TABLE "Inscricao" (
    "id" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "hora" TEXT NOT NULL DEFAULT '20:00',
    "tzOffset" INTEGER NOT NULL DEFAULT 180,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "enviadaEm" TIMESTAMP(3),
    "angelus" BOOLEAN NOT NULL DEFAULT false,
    "angelusEm" TIMESTAMP(3),

    CONSTRAINT "Inscricao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sala" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT,
    "intencao" TEXT,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fixa" BOOLEAN NOT NULL DEFAULT false,
    "chave" TEXT,
    "atualizadaEm" TIMESTAMP(3),

    CONSTRAINT "Sala_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Presenca" (
    "id" TEXT NOT NULL,
    "salaId" TEXT NOT NULL,
    "anon" TEXT NOT NULL,
    "passo" INTEGER NOT NULL DEFAULT 0,
    "total" INTEGER NOT NULL DEFAULT 1,
    "vistoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Presenca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Intencao" (
    "id" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "anon" TEXT NOT NULL,
    "rezada" INTEGER NOT NULL DEFAULT 0,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "denuncias" INTEGER NOT NULL DEFAULT 0,
    "revisada" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Intencao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Denuncia" (
    "id" TEXT NOT NULL,
    "intencaoId" TEXT NOT NULL,
    "anon" TEXT NOT NULL,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Denuncia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Backup" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "dados" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "salvoEm" TIMESTAMP(3) NOT NULL,
    "anon" TEXT NOT NULL,

    CONSTRAINT "Backup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Inscricao_endpoint_key" ON "Inscricao"("endpoint");

-- CreateIndex
CREATE INDEX "Inscricao_ativa_hora_idx" ON "Inscricao"("ativa", "hora");

-- CreateIndex
CREATE UNIQUE INDEX "Sala_codigo_key" ON "Sala"("codigo");

-- CreateIndex
CREATE INDEX "Presenca_salaId_vistoEm_idx" ON "Presenca"("salaId", "vistoEm");

-- CreateIndex
CREATE UNIQUE INDEX "Presenca_salaId_anon_key" ON "Presenca"("salaId", "anon");

-- CreateIndex
CREATE INDEX "Intencao_ativa_criadaEm_idx" ON "Intencao"("ativa", "criadaEm");

-- CreateIndex
CREATE UNIQUE INDEX "Denuncia_intencaoId_anon_key" ON "Denuncia"("intencaoId", "anon");

-- CreateIndex
CREATE UNIQUE INDEX "Backup_codigo_key" ON "Backup"("codigo");

-- CreateIndex
CREATE INDEX "Backup_salvoEm_idx" ON "Backup"("salvoEm");

-- AddForeignKey
ALTER TABLE "Presenca" ADD CONSTRAINT "Presenca_salaId_fkey" FOREIGN KEY ("salaId") REFERENCES "Sala"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Denuncia" ADD CONSTRAINT "Denuncia_intencaoId_fkey" FOREIGN KEY ("intencaoId") REFERENCES "Intencao"("id") ON DELETE CASCADE ON UPDATE CASCADE;
