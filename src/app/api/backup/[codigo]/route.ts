import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import {
  codigoValido, esqueceTentativa, excedeuTentativas, identificar,
  normalizarCodigo, novoCodigo, precisaTrocar,
} from "@/lib/codigo";

export const dynamic = "force-dynamic";

/**
 * Troca um código fraco por um de 10 no momento em que ele é usado.
 * Quem acabou de acertar o código provou que a cópia é sua, então a troca não
 * pede nada a ninguém: devolve o novo e a tela avisa para reanotar. Se a troca
 * falhar (colisão improvável, banco ocupado), devolve o antigo — resgatar o
 * histórico importa mais do que girar a chave.
 */
async function trocar(codigo: string): Promise<string> {
  for (let t = 0; t < 6; t++) {
    const novo = novoCodigo();
    try {
      await db().backup.update({ where: { codigo }, data: { codigo: novo } });
      return novo;
    } catch { /* colisão: tenta outro */ }
  }
  return codigo;
}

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

  const trocado = precisaTrocar(b.codigo) ? await trocar(b.codigo) : b.codigo;

  return NextResponse.json({
    codigo: trocado,
    trocado: trocado !== b.codigo,
    salvoEm: b.salvoEm,
    dados,
  });
}
