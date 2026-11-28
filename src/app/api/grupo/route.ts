import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";

const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem I, O, 0, 1
const gerar = () => Array.from({ length: 5 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join("");

export async function POST(req: Request) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  let nome = "", intencao = "";
  try {
    const b = (await req.json()) as { nome?: string; intencao?: string };
    nome = (b.nome ?? "").slice(0, 60);
    intencao = (b.intencao ?? "").slice(0, 140);
  } catch {}

  for (let t = 0; t < 6; t++) {
    const codigo = gerar();
    try {
      const s = await db().sala.create({ data: { codigo, nome: nome || null, intencao: intencao || null } });
      return NextResponse.json({ codigo: s.codigo });
    } catch { /* colisão: tenta outro código */ }
  }
  return NextResponse.json({ erro: "codigo" }, { status: 500 });
}
