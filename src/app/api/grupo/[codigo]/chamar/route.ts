import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { chamarGrupo, vapidPronto } from "@/lib/avisoSala";

export const dynamic = "force-dynamic";

/**
 * "Estou entrando": avisa o resto do grupo que alguém abriu a sala agora.
 * Só membro chama, e a sala tem trava de 10 minutos entre chamadas.
 */
export async function POST(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;

  let anon = "";
  try { anon = (((await req.json()) as { anon?: string }).anon ?? "").slice(0, 24); } catch {}

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  const membro = await db().membro.findUnique({ where: { salaId_anon: { salaId: sala.id, anon } } });
  if (!membro) return NextResponse.json({ erro: "nao_membro" }, { status: 403 });

  if (!vapidPronto()) return NextResponse.json({ erro: "sem_vapid" }, { status: 503 });

  const r = await chamarGrupo(sala.id, sala.codigo, sala.nome, membro.nome, anon);
  if (!r.ok) return NextResponse.json({ erro: r.motivo }, { status: r.motivo === "cedo" ? 429 : 409 });
  return NextResponse.json({ ok: true, enviados: r.enviados });
}
