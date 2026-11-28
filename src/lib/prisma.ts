import type { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { prisma?: PrismaClient };

/** O app funciona sem banco: só grupo e lembrete diário dependem dele. */
export const temBanco = !!process.env.DATABASE_URL;

/**
 * Criado sob demanda, nunca na carga do módulo — assim um deploy sem
 * DATABASE_URL (ou sem `prisma generate`) não derruba o resto do app.
 */
export function db(): PrismaClient {
  if (g.prisma) return g.prisma;
  // require tardio de propósito: evita avaliar @prisma/client no build
  const { PrismaClient: PC } = require("@prisma/client") as { PrismaClient: new (o?: unknown) => PrismaClient };
  const c = new PC({ log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"] });
  if (process.env.NODE_ENV !== "production") g.prisma = c;
  return c;
}
