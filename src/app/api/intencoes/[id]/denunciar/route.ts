import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { LIMITE_DENUNCIAS } from "@/lib/moderacao";

export const dynamic = "force-dynamic";

/** Denúncia de um pedido. Uma por pessoa; ao chegar no limite, sai de circulação. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { id } = await ctx.params;

  let anon = "anon";
  try { anon = (((await req.json()) as { anon?: string }).anon ?? "anon").slice(0, 24); } catch {}

  const alvo = await db().intencao.findUnique({ where: { id } });
  if (!alvo) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });

  try {
    await db().denuncia.create({ data: { intencaoId: id, anon } });
  } catch {
    // já havia denunciado: não conta duas vezes
    return NextResponse.json({ ok: true, repetida: true });
  }

  const n = await db().denuncia.count({ where: { intencaoId: id } });
  // um pedido já revisado por um humano não cai por denúncia
  const tirar = n >= LIMITE_DENUNCIAS && !alvo.revisada;
  await db().intencao.update({
    where: { id },
    data: { denuncias: n, ...(tirar ? { ativa: false } : {}) },
  });

  return NextResponse.json({ ok: true, denuncias: n, removida: tirar });
}
