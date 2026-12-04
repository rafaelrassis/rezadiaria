import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { estadoSala } from "@/lib/sala";
import { chaveDaSalaConfere } from "@/lib/salaChave";
import { avisarSala } from "@/lib/escuta";

export async function GET(_req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  const e = await estadoSala(codigo);
  if (!e) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  return NextResponse.json(e);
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
  await avisarSala(sala.codigo);
  return NextResponse.json({ ok: true });
}

const HORA_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Troca a intenção do dia de uma sala fixa (paróquia) ou o horário combinado
 * de uma sala de círculo. Pede a chave nos dois casos.
 */
export async function PATCH(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });

  const chave = req.headers.get("x-sala-chave");
  if (!chaveDaSalaConfere(chave, sala.chave)) {
    return NextResponse.json({ erro: "chave" }, { status: 401 });
  }

  let nome: string | undefined, intencao: string | undefined;
  let horario: string | null | undefined, dias: string | undefined, tzOffset: number | undefined;
  try {
    const b = (await req.json()) as {
      nome?: string; intencao?: string; horario?: string | null; dias?: string; tzOffset?: number;
    };
    if (typeof b.nome === "string") nome = b.nome.slice(0, 60);
    if (typeof b.intencao === "string") intencao = b.intencao.slice(0, 140);
    if (b.horario === null || b.horario === "") horario = null;
    else if (typeof b.horario === "string" && HORA_RE.test(b.horario)) horario = b.horario;
    if (typeof b.dias === "string") {
      const d = b.dias.replace(/[^0-6]/g, "");
      dias = d ? [...new Set(d)].sort().join("") : "0123456";
    }
    if (Number.isFinite(b.tzOffset)) tzOffset = Number(b.tzOffset);
  } catch {}

  await db().sala.update({
    where: { id: sala.id },
    data: {
      ...(nome !== undefined ? { nome: nome || null } : {}),
      ...(intencao !== undefined ? { intencao: intencao || null } : {}),
      ...(horario !== undefined ? { horario } : {}),
      ...(dias !== undefined ? { dias } : {}),
      ...(tzOffset !== undefined ? { tzOffset } : {}),
      atualizadaEm: new Date(),
    },
  });
  await avisarSala(sala.codigo);
  const e = await estadoSala(codigo);
  return NextResponse.json(e);
}
