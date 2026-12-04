import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { avisarSala } from "@/lib/escuta";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ codigo: string; id: string }> };

/** "Rezei por isso": soma uma vez, e quem pediu vê o número subir. */
export async function POST(req: Request, ctx: Ctx) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo, id } = await ctx.params;
  let anon = "";
  try { anon = (((await req.json()) as { anon?: string }).anon ?? "").slice(0, 24); } catch {}

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  const membro = await db().membro.findUnique({ where: { salaId_anon: { salaId: sala.id, anon } } });
  if (!membro) return NextResponse.json({ erro: "nao_membro" }, { status: 403 });

  const { count } = await db().pedidoSala.updateMany({
    where: { id, salaId: sala.id, ativa: true, anon: { not: anon } },
    data: { rezada: { increment: 1 } },
  });
  if (count) await avisarSala(sala.codigo);
  return NextResponse.json({ ok: true });
}

/** Quem pediu pode encerrar o próprio pedido (foi atendido, ou mudou de ideia). */
export async function DELETE(req: Request, ctx: Ctx) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo, id } = await ctx.params;
  let anon = "";
  try { anon = (((await req.json()) as { anon?: string }).anon ?? "").slice(0, 24); } catch {}

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });

  const { count } = await db().pedidoSala.updateMany({
    where: { id, salaId: sala.id, anon },
    data: { ativa: false },
  });
  if (count) await avisarSala(sala.codigo);
  return NextResponse.json({ ok: !!count });
}
