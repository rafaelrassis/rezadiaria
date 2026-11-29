import { NextResponse } from "next/server";
import { temBanco } from "@/lib/prisma";
import { limpar } from "@/lib/limpeza";

export const dynamic = "force-dynamic";

/** A limpeza já roda junto do lembrete; esta rota é para disparar na mão. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (secret && auth !== `Bearer ${secret}`)
    return NextResponse.json({ erro: "nao_autorizado" }, { status: 401 });
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });

  return NextResponse.json({ ok: true, limpeza: await limpar() });
}
