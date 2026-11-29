import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { avisarSala } from "@/lib/escuta";

export const dynamic = "force-dynamic";

/**
 * Saída explícita da sala. É POST porque `navigator.sendBeacon` só faz POST —
 * e o beacon é o único jeito de o aviso sair quando a aba já está fechando.
 * Sem isso o contador só cai quando a janela de 60s expira.
 */
export async function POST(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;

  let anon = "";
  try {
    const b = (await req.json()) as { anon?: string };
    anon = (b.anon ?? "").slice(0, 24);
  } catch {}
  if (!anon) return NextResponse.json({ ok: true });

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ ok: true });

  // deleteMany não reclama se já não existir: o beacon pode chegar duas vezes
  const { count } = await db().presenca.deleteMany({ where: { salaId: sala.id, anon } });
  if (count) await avisarSala(sala.codigo);
  return NextResponse.json({ ok: true });
}
