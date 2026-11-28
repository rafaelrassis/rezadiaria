import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";

const JANELA = 60_000; // presente = visto nos últimos 60s

export async function GET(_req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  const sala = await db().sala.findUnique({
    where: { codigo: codigo.toUpperCase() },
    include: { presencas: { where: { vistoEm: { gte: new Date(Date.now() - JANELA) } } } },
  });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });

  type Pres = { passo: number; total: number };
  const p: Pres[] = sala.presencas;
  const progresso = p.length ? p.reduce((a: number, x: Pres) => a + x.passo / Math.max(x.total, 1), 0) / p.length : 0;
  // estimativa de Ave-Marias rezadas pelo grupo nesta sessão
  const avemarias = p.reduce((a: number, x: Pres) => a + Math.round((x.passo / Math.max(x.total, 1)) * 53), 0);

  return NextResponse.json({
    codigo: sala.codigo, nome: sala.nome, intencao: sala.intencao,
    rezando: p.length, avemarias, progresso: Math.round(progresso * 100),
  });
}

export async function POST(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });

  let anon = "anon", passo = 0, total = 1;
  try {
    const b = (await req.json()) as { anon?: string; passo?: number; total?: number };
    anon = (b.anon ?? "anon").slice(0, 24);
    passo = Math.max(0, Math.min(Number(b.passo) || 0, 10000));
    total = Math.max(1, Math.min(Number(b.total) || 1, 10000));
  } catch {}

  await db().presenca.upsert({
    where: { salaId_anon: { salaId: sala.id, anon } },
    update: { passo, total, vistoEm: new Date() },
    create: { salaId: sala.id, anon, passo, total },
  });
  return NextResponse.json({ ok: true });
}
