import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { diaLocal } from "@/lib/circulo";
import { avisarSala } from "@/lib/escuta";

export const dynamic = "force-dynamic";

/**
 * Marca que esta pessoa rezou pela sala hoje. Chamado ao concluir a reza,
 * esteja o grupo junto ou não: é isto que faz a reza fora do horário ainda
 * contar para a sequência do grupo.
 */
export async function POST(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;

  let anon = "";
  try { anon = (((await req.json()) as { anon?: string }).anon ?? "").slice(0, 24); } catch {}
  if (!anon) return NextResponse.json({ erro: "anon" }, { status: 422 });

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });

  const dia = diaLocal(sala.tzOffset);
  // upsert em vez de create: rezar duas vezes no mesmo dia não duplica o dia
  await db().rezaSala.upsert({
    where: { salaId_anon_dia: { salaId: sala.id, anon, dia } },
    update: {},
    create: { salaId: sala.id, anon, dia },
  });
  await avisarSala(sala.codigo);
  return NextResponse.json({ ok: true, dia });
}
