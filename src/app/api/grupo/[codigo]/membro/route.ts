import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { avisarSala } from "@/lib/escuta";

export const dynamic = "force-dynamic";

/** Teto de gente numa sala de círculo: é um grupo, não uma paróquia. */
const LIMITE = 50;

/** Entrar no círculo com um nome. O nome é só para o grupo — não há conta. */
export async function POST(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;

  let anon = "", nome = "", endpoint: string | null = null;
  try {
    const b = (await req.json()) as { anon?: string; nome?: string; endpoint?: string };
    anon = (b.anon ?? "").slice(0, 24);
    nome = (b.nome ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
    endpoint = (b.endpoint ?? "").slice(0, 500) || null;
  } catch {}
  if (!anon || nome.length < 2) return NextResponse.json({ erro: "nome" }, { status: 422 });

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  if (!sala.privada) return NextResponse.json({ erro: "nao_privada" }, { status: 409 });

  const ja = await db().membro.findUnique({ where: { salaId_anon: { salaId: sala.id, anon } } });
  if (!ja) {
    const n = await db().membro.count({ where: { salaId: sala.id } });
    if (n >= LIMITE) return NextResponse.json({ erro: "cheia" }, { status: 409 });
  }

  await db().membro.upsert({
    where: { salaId_anon: { salaId: sala.id, anon } },
    update: { nome, ...(endpoint ? { endpoint } : {}) },
    create: { salaId: sala.id, anon, nome, endpoint },
  });
  await avisarSala(sala.codigo);
  return NextResponse.json({ ok: true, nome });
}

/** Sair do círculo de vez (diferente de sair da reza daquele momento). */
export async function DELETE(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  let anon = "";
  try { anon = (((await req.json()) as { anon?: string }).anon ?? "").slice(0, 24); } catch {}
  if (!anon) return NextResponse.json({ ok: true });

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ ok: true });
  await db().membro.deleteMany({ where: { salaId: sala.id, anon } });
  await avisarSala(sala.codigo);
  return NextResponse.json({ ok: true });
}
