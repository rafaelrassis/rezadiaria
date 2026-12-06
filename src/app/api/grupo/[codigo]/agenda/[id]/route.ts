import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { avisarSala } from "@/lib/escuta";

export const dynamic = "force-dynamic";

/** Desmarca a própria condução. */
export async function DELETE(req: Request, ctx: { params: Promise<{ codigo: string; id: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo, id } = await ctx.params;
  let anon = "";
  try { anon = (((await req.json()) as { anon?: string }).anon ?? "").slice(0, 24); } catch {}

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ ok: true });

  const { count } = await db().agenda.deleteMany({ where: { id, salaId: sala.id, anon } });
  if (count) await avisarSala(sala.codigo);
  return NextResponse.json({ ok: !!count });
}
