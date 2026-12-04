import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { moderar } from "@/lib/moderacao";
import { avisarSala } from "@/lib/escuta";

export const dynamic = "force-dynamic";

/** Pedidos da sala: só quem é membro vê, e só membro pede. */
export async function GET(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  const anon = (new URL(req.url).searchParams.get("anon") ?? "").slice(0, 24);

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  const membro = await db().membro.findUnique({ where: { salaId_anon: { salaId: sala.id, anon } } });
  if (!membro) return NextResponse.json({ erro: "nao_membro" }, { status: 403 });

  type PedidoRow = { id: string; anon: string; nome: string; texto: string; rezada: number };
  const pedidos: PedidoRow[] = await db().pedidoSala.findMany({
    where: { salaId: sala.id, ativa: true },
    orderBy: { criadaEm: "desc" },
    take: 20,
  });
  return NextResponse.json({
    pedidos: pedidos.map((p) => ({ id: p.id, nome: p.nome, texto: p.texto, rezada: p.rezada, meu: p.anon === anon })),
  });
}

export async function POST(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;

  let anon = "", texto = "";
  try {
    const b = (await req.json()) as { anon?: string; texto?: string };
    anon = (b.anon ?? "").slice(0, 24);
    texto = (b.texto ?? "").trim().slice(0, 140);
  } catch {}

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  const membro = await db().membro.findUnique({ where: { salaId_anon: { salaId: sala.id, anon } } });
  if (!membro) return NextResponse.json({ erro: "nao_membro" }, { status: 403 });

  // o grupo se conhece, mas o filtro continua: tem criança rezando junto
  const v = moderar(texto);
  if (!v.ok) return NextResponse.json({ erro: "recusado", motivo: v.motivo }, { status: 422 });

  const hoje = new Date(Date.now() - 86400000);
  const recentes = await db().pedidoSala.count({ where: { salaId: sala.id, anon, criadaEm: { gte: hoje } } });
  if (recentes >= 5) return NextResponse.json({ erro: "limite" }, { status: 429 });

  const p = await db().pedidoSala.create({ data: { salaId: sala.id, anon, nome: membro.nome, texto } });
  await avisarSala(sala.codigo);
  return NextResponse.json({ ok: true, id: p.id });
}
