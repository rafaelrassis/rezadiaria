import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Sorteia um pedido do grupo para ser rezado — o mesmo movimento da corrente
 * de estranhos, mas dentro da sala, onde o pedido tem nome. Devolve o pedido
 * de outra pessoa menos rezado, para a atenção se espalhar em vez de ficar
 * toda no pedido mais recente.
 */
export async function GET(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  const anon = (new URL(req.url).searchParams.get("anon") ?? "").slice(0, 24);

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  const membro = await db().membro.findUnique({ where: { salaId_anon: { salaId: sala.id, anon } } });
  if (!membro) return NextResponse.json({ erro: "nao_membro" }, { status: 403 });

  type PedidoRow = { id: string; nome: string; texto: string; rezada: number };
  const [p]: PedidoRow[] = await db().pedidoSala.findMany({
    where: { salaId: sala.id, ativa: true, anon: { not: anon } },
    orderBy: [{ rezada: "asc" }, { criadaEm: "desc" }],
    take: 1,
  });
  if (!p) return NextResponse.json({ pedido: null });

  await db().pedidoSala.update({ where: { id: p.id }, data: { rezada: { increment: 1 } } });
  return NextResponse.json({ pedido: { id: p.id, nome: p.nome, texto: p.texto, rezada: p.rezada + 1 } });
}
