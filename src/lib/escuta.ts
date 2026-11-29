import { db } from "@/lib/prisma";

/** Canal único; o payload diz qual sala mudou. Evita nome de canal dinâmico. */
export const CANAL = "sala_mudou";

/**
 * Avisa quem estiver ouvindo que a sala mudou. NOTIFY funciona mesmo pelo
 * pooler, porque sai dentro da transação que já estava sendo escrita.
 * Nunca derruba a rota que chamou: o pior caso é a tela demorar o passo lento.
 */
export async function avisarSala(codigo: string): Promise<void> {
  try {
    await db().$executeRaw`SELECT pg_notify(${CANAL}, ${codigo.toUpperCase()})`;
  } catch { /* sem banco, sem permissão: segue sem avisar */ }
}

/**
 * URL que aceita LISTEN. O pooler do Neon (PgBouncer em transaction mode)
 * não aceita, então só vale a conexão direta — a integração da Vercel com o
 * Neon já expõe DATABASE_URL_UNPOOLED. Sem ela, o SSE cai no laço curto.
 */
export function urlParaEscuta(): string | null {
  const direta = process.env.DATABASE_URL_UNPOOLED ?? process.env.DIRECT_URL;
  if (direta) return direta;
  const u = process.env.DATABASE_URL;
  if (!u) return null;
  if (u.includes("-pooler.") || u.includes("pgbouncer=true")) return null;
  return u;
}
