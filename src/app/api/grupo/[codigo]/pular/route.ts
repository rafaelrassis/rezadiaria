import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { diaLocal } from "@/lib/circulo";
import { avisarSala } from "@/lib/escuta";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ codigo: string }> };

/**
 * "Hoje não vou poder." A vez passa para o próximo da rotação, e a marcação
 * automática desta pessoa (se já existia) sai junto — a próxima rodada do cron
 * cria a do novo puxador.
 */
export async function POST(req: Request, ctx: Ctx) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  let anon = "";
  try { anon = (((await req.json()) as { anon?: string }).anon ?? "").slice(0, 24); } catch {}

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  const membro = await db().membro.findUnique({ where: { salaId_anon: { salaId: sala.id, anon } } });
  if (!membro) return NextResponse.json({ erro: "nao_membro" }, { status: 403 });

  const dia = diaLocal(sala.tzOffset);
  await db().pulo.upsert({
    where: { salaId_anon_dia: { salaId: sala.id, anon, dia } },
    update: {},
    create: { salaId: sala.id, anon, dia },
  });
  // a marcação automática dela não vale mais; a da próxima pessoa nasce na
  // rodada seguinte, com a rotação já sem ela
  await db().agenda.deleteMany({
    where: { salaId: sala.id, anon, auto: true, quando: { gte: new Date(Date.now() - 3600_000) } },
  }).catch(() => {});

  await avisarSala(sala.codigo);
  return NextResponse.json({ ok: true, dia });
}

/** Voltar atrás: "consigo sim". */
export async function DELETE(req: Request, ctx: Ctx) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  let anon = "";
  try { anon = (((await req.json()) as { anon?: string }).anon ?? "").slice(0, 24); } catch {}

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ ok: true });

  const { count } = await db().pulo.deleteMany({
    where: { salaId: sala.id, anon, dia: diaLocal(sala.tzOffset) },
  });
  if (count) await avisarSala(sala.codigo);
  return NextResponse.json({ ok: !!count });
}
