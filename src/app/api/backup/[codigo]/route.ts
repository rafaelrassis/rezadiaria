import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Resgata uma cópia pelo código. Sem conta: o código é a única chave. */
export async function GET(_req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  const c = codigo.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

  const b = await db().backup.findUnique({ where: { codigo: c } });
  if (!b) return NextResponse.json({ erro: "nao_encontrado" }, { status: 404 });

  let dados: unknown = null;
  try { dados = JSON.parse(b.dados); } catch {}
  return NextResponse.json({ codigo: b.codigo, salvoEm: b.salvoEm, dados });
}
