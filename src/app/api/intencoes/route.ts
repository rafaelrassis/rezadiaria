import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { moderar } from "@/lib/moderacao";

export const dynamic = "force-dynamic";

const LIMITE_DIAS = 30;

/** Sorteia uma intenção de outra pessoa para ser rezada. */
export async function GET(req: Request) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const anon = new URL(req.url).searchParams.get("anon") ?? "";
  const desde = new Date(Date.now() - LIMITE_DIAS * 86400000);

  const total = await db().intencao.count({ where: { ativa: true, criadaEm: { gte: desde }, anon: { not: anon } } });
  if (!total) return NextResponse.json({ intencao: null });

  const [item] = await db().intencao.findMany({
    where: { ativa: true, criadaEm: { gte: desde }, anon: { not: anon } },
    skip: Math.floor(Math.random() * total),
    take: 1,
  });
  if (!item) return NextResponse.json({ intencao: null });

  await db().intencao.update({ where: { id: item.id }, data: { rezada: { increment: 1 } } });
  return NextResponse.json({ intencao: { id: item.id, texto: item.texto, rezada: item.rezada + 1 } });
}

/** Publica um pedido de oração. */
export async function POST(req: Request) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  let texto = "", anon = "anon";
  try {
    const b = (await req.json()) as { texto?: string; anon?: string };
    texto = (b.texto ?? "").trim().slice(0, 140);
    anon = (b.anon ?? "anon").slice(0, 24);
  } catch {}
  const v = moderar(texto);
  if (!v.ok) return NextResponse.json({ erro: "moderacao", motivo: v.motivo }, { status: 422 });

  // trava simples contra enxurrada: 3 pedidos por pessoa por dia
  const hoje = new Date(Date.now() - 86400000);
  const recentes = await db().intencao.count({ where: { anon, criadaEm: { gte: hoje } } });
  if (recentes >= 3) return NextResponse.json({ erro: "limite" }, { status: 429 });

  const i = await db().intencao.create({ data: { texto, anon } });
  return NextResponse.json({ ok: true, id: i.id });
}
