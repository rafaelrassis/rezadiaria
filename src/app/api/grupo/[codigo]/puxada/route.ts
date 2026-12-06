import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { avisarSala } from "@/lib/escuta";
import { chamarGrupo, vapidPronto } from "@/lib/avisoSala";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ codigo: string }> };

/**
 * Terço puxado em voz: o aparelho do puxador manda o passo em que está, e os
 * outros seguem pelo SSE que a sala já tinha. Um POST por passo também serve
 * de batimento — a condução expira sozinha se ele fechar o app.
 *
 * `avisar: true` só no primeiro passo: dispara o push que chama o grupo.
 */
export async function POST(req: Request, ctx: Ctx) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;

  let anon = "", passo = 0, avisar = false;
  try {
    const b = (await req.json()) as { anon?: string; passo?: number; avisar?: boolean };
    anon = (b.anon ?? "").slice(0, 24);
    passo = Number.isFinite(b.passo) ? Math.max(0, Math.min(999, Math.floor(Number(b.passo)))) : 0;
    avisar = b.avisar === true;
  } catch {}

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  const membro = await db().membro.findUnique({ where: { salaId_anon: { salaId: sala.id, anon } } });
  if (!membro) return NextResponse.json({ erro: "nao_membro" }, { status: 403 });

  // dois puxadores ao mesmo tempo viraria um empurra-empurra de passo: o
  // primeiro segue conduzindo até a condução dele expirar
  const outro = sala.puxadaEm && sala.puxadaPor && sala.puxadaPor !== membro.nome
    && Date.now() - sala.puxadaEm.getTime() < 180_000;
  if (outro) return NextResponse.json({ erro: "ocupada", por: sala.puxadaPor }, { status: 409 });

  await db().sala.update({
    where: { id: sala.id },
    data: { puxadaPor: membro.nome, puxadaPasso: passo, puxadaEm: new Date() },
  });
  await avisarSala(sala.codigo);

  if (avisar && vapidPronto()) {
    await chamarGrupo(sala.id, sala.codigo, sala.nome, membro.nome, anon, "puxando").catch(() => {});
  }
  return NextResponse.json({ ok: true });
}

/** Encerra a condução (o puxador saiu ou terminou o terço). */
export async function DELETE(req: Request, ctx: Ctx) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  let anon = "";
  try { anon = (((await req.json()) as { anon?: string }).anon ?? "").slice(0, 24); } catch {}

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ ok: true });
  const membro = await db().membro.findUnique({ where: { salaId_anon: { salaId: sala.id, anon } } });
  // só quem está puxando encerra: senão qualquer um derruba a reza do grupo
  if (!membro || sala.puxadaPor !== membro.nome) return NextResponse.json({ ok: false });

  await db().sala.update({
    where: { id: sala.id },
    data: { puxadaPor: null, puxadaPasso: null, puxadaEm: null },
  });
  await avisarSala(sala.codigo);
  return NextResponse.json({ ok: true });
}
