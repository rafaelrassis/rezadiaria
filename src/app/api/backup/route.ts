import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { codigoValido, normalizarCodigo, novoCodigo, precisaTrocar } from "@/lib/codigo";

export const dynamic = "force-dynamic";

/** ~90 KB cobre anos de reza; acima disso é outra coisa tentando entrar. */
const LIMITE = 90_000;

/** Grava (ou regrava) a cópia e devolve o código de resgate. */
export async function POST(req: Request) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });

  let dados = "", anon = "", codigo = "";
  try {
    const b = (await req.json()) as { dados?: unknown; anon?: string; codigo?: string };
    dados = JSON.stringify(b.dados ?? null);
    anon = (b.anon ?? "").slice(0, 24);
    codigo = normalizarCodigo(b.codigo ?? "");
  } catch {}

  if (!anon) return NextResponse.json({ erro: "anon" }, { status: 422 });
  if (dados.length > LIMITE) return NextResponse.json({ erro: "grande" }, { status: 413 });
  if (dados === "null") return NextResponse.json({ erro: "vazio" }, { status: 422 });

  // regravar por cima exige ser o mesmo aparelho que criou
  if (codigo && !codigoValido(codigo)) return NextResponse.json({ erro: "codigo" }, { status: 422 });

  if (codigo) {
    const atual = await db().backup.findUnique({ where: { codigo } });
    if (!atual) return NextResponse.json({ erro: "nao_encontrado" }, { status: 404 });
    if (atual.anon !== anon) return NextResponse.json({ erro: "nao_e_seu" }, { status: 403 });

    // aparelho que ainda carrega um código fraco troca na próxima gravação
    if (precisaTrocar(codigo)) {
      for (let t = 0; t < 6; t++) {
        const novo = novoCodigo();
        try {
          await db().backup.update({ where: { codigo }, data: { dados, codigo: novo } });
          return NextResponse.json({ codigo: novo, trocado: true });
        } catch { /* colisão: tenta outro */ }
      }
    }

    await db().backup.update({ where: { codigo }, data: { dados } });
    return NextResponse.json({ codigo, trocado: false });
  }

  for (let t = 0; t < 6; t++) {
    const c = novoCodigo();
    try {
      await db().backup.create({ data: { codigo: c, dados, anon } });
      return NextResponse.json({ codigo: c, trocado: false });
    } catch { /* colisão: tenta outro */ }
  }
  return NextResponse.json({ erro: "codigo" }, { status: 500 });
}
