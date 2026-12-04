import { NextResponse } from "next/server";
import { temBanco } from "@/lib/prisma";
import { circulo } from "@/lib/circulo";

export const dynamic = "force-dynamic";

/** Estado da sala de círculo: membros, sequência, puxador do dia e pedidos. */
export async function GET(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  const anon = (new URL(req.url).searchParams.get("anon") ?? "").slice(0, 24);
  const c = await circulo(codigo, anon);
  if (!c) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  return NextResponse.json(c);
}
