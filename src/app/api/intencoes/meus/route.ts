import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Os pedidos de quem está perguntando, com quantas pessoas já rezaram por eles.
 * O contador `rezada` já existia e nunca voltava para quem pediu.
 * O id anônimo do aparelho é a única chave: não há conta nem nome.
 */
export async function GET(req: Request) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const anon = (new URL(req.url).searchParams.get("anon") ?? "").slice(0, 24);
  if (!anon) return NextResponse.json({ pedidos: [] });

  const pedidos = await db().intencao.findMany({
    where: { anon },
    orderBy: { criadaEm: "desc" },
    take: 50,
    select: { id: true, texto: true, rezada: true, ativa: true, criadaEm: true },
  });
  return NextResponse.json({ pedidos });
}
