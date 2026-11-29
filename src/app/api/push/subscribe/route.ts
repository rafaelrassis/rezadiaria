import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";

type Body = {
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
  hora?: string;
  tzOffset?: number;
  angelus?: boolean;
};

export async function POST(req: Request) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  let b: Body;
  try { b = (await req.json()) as Body; } catch { return NextResponse.json({ erro: "json" }, { status: 400 }); }

  const s = b.subscription;
  if (!s?.endpoint || !s.keys?.p256dh || !s.keys?.auth)
    return NextResponse.json({ erro: "subscription" }, { status: 400 });

  const hora = /^\d{2}:\d{2}$/.test(b.hora ?? "") ? b.hora! : "20:00";
  const tzOffset = Number.isFinite(b.tzOffset) ? Number(b.tzOffset) : 180;
  const angelus = b.angelus === true;

  await db().inscricao.upsert({
    where: { endpoint: s.endpoint },
    update: { p256dh: s.keys.p256dh, auth: s.keys.auth, hora, tzOffset, ativa: true, angelus },
    create: { endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth, hora, tzOffset, angelus },
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  try {
    const { endpoint } = (await req.json()) as { endpoint: string };
    await db().inscricao.updateMany({ where: { endpoint }, data: { ativa: false } });
  } catch {}
  return NextResponse.json({ ok: true });
}
