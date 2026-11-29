import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem I, O, 0, 1
const gerar = () => Array.from({ length: 6 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join("");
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
    codigo = (b.codigo ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  } catch {}

  if (!anon) return NextResponse.json({ erro: "anon" }, { status: 422 });
  if (dados.length > LIMITE) return NextResponse.json({ erro: "grande" }, { status: 413 });
  if (dados === "null") return NextResponse.json({ erro: "vazio" }, { status: 422 });

  // regravar por cima exige ser o mesmo aparelho que criou
  if (codigo) {
    const atual = await db().backup.findUnique({ where: { codigo } });
    if (!atual) return NextResponse.json({ erro: "nao_encontrado" }, { status: 404 });
    if (atual.anon !== anon) return NextResponse.json({ erro: "nao_e_seu" }, { status: 403 });
    await db().backup.update({ where: { codigo }, data: { dados } });
    return NextResponse.json({ codigo });
  }

  for (let t = 0; t < 6; t++) {
    const c = gerar();
    try {
      await db().backup.create({ data: { codigo: c, dados, anon } });
      return NextResponse.json({ codigo: c });
    } catch { /* colisão: tenta outro */ }
  }
  return NextResponse.json({ erro: "codigo" }, { status: 500 });
}
