import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { codigoValido, esqueceTentativa, excedeuTentativas, identificar, normalizarCodigo } from "@/lib/codigo";

export const dynamic = "force-dynamic";

/** Resgata uma cópia pelo código. Sem conta: o código é a única chave. */
export async function GET(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  const c = normalizarCodigo(codigo);
  if (!codigoValido(c)) return NextResponse.json({ erro: "codigo" }, { status: 422 });

  const quem = identificar(req);
  if (excedeuTentativas(quem)) return NextResponse.json({ erro: "muitas_tentativas" }, { status: 429 });

  const b = await db().backup.findUnique({ where: { codigo: c } });
  if (!b) return NextResponse.json({ erro: "nao_encontrado" }, { status: 404 });
  esqueceTentativa(quem);

  let dados: unknown = null;
  try { dados = JSON.parse(b.dados); } catch {}
  return NextResponse.json({ codigo: b.codigo, salvoEm: b.salvoEm, dados });
}
