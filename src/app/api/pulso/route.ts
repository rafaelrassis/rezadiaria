import { NextResponse } from "next/server";
import { temBanco } from "@/lib/prisma";
import { catchUp } from "@/lib/rotinas";

export const dynamic = "force-dynamic";

/**
 * Pulso do app: qualquer tela aberta empurra o relógio das rotinas.
 *
 * O plano grátis não tem cron de 15 min na Vercel e o GitHub Actions atrasa.
 * A sala já fazia esse catch-up, mas a sala é a tela menos visitada — a home
 * tem muito mais tráfego, e é de lá que vem a chance real de um aviso atrasado
 * sair quase na hora. O cliente só chama de dez em dez minutos, e aqui a
 * rodada só acontece se o relógio estiver parado há mais de vinte.
 */
export async function GET() {
  if (!temBanco) return NextResponse.json({ ok: false });
  const r = await catchUp().catch(() => null);
  return NextResponse.json({ ok: true, rodou: !!r });
}
