import { NextResponse } from "next/server";
import webpush from "web-push";
import { db, temBanco } from "@/lib/prisma";
import { M, PORDIA } from "@/lib/oracoes";

export const dynamic = "force-dynamic";

const CONVITES = [
  "Dez minutos com Nossa Senhora.",
  "Separe este momento. Ela espera.",
  "Hoje são os {m}. Vamos rezar?",
  "O dia foi longo. Termine rezando.",
];

/** Chamado pelo Vercel Cron a cada hora. Envia a quem marcou essa hora no seu fuso. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (secret && auth !== `Bearer ${secret}`)
    return NextResponse.json({ erro: "nao_autorizado" }, { status: 401 });

  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return NextResponse.json({ erro: "sem_vapid" }, { status: 503 });

  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:contato@example.com", pub, priv);

  const agora = new Date();
  // ?todos=1 ignora o horário escolhido e envia para todo mundo.
  // Serve ao cron 1x/dia do plano Hobby da Vercel; de hora em hora, use o GitHub Actions.
  const todos = new URL(req.url).searchParams.get("todos") === "1";
  const inscricoes = await db().inscricao.findMany({ where: { ativa: true } });

  let enviadas = 0, removidas = 0;
  for (const ins of inscricoes) {
    // hora local do aparelho
    const local = new Date(agora.getTime() - ins.tzOffset * 60000);
    const [h] = ins.hora.split(":").map(Number);
    if (!todos && local.getUTCHours() !== h) continue;
    // não manda duas vezes no mesmo dia
    if (ins.enviadaEm && ins.enviadaEm.toISOString().slice(0, 10) === agora.toISOString().slice(0, 10)) continue;

    const mist = M[PORDIA[local.getUTCDay()]].nome;
    const corpo = CONVITES[Math.floor(Math.random() * CONVITES.length)].replace("{m}", mist);

    try {
      await webpush.sendNotification(
        { endpoint: ins.endpoint, keys: { p256dh: ins.p256dh, auth: ins.auth } },
        JSON.stringify({ title: "Hora do terço", body: corpo, url: "/rezar/terco" })
      );
      await db().inscricao.update({ where: { id: ins.id }, data: { enviadaEm: agora } });
      enviadas++;
    } catch (e) {
      const st = (e as { statusCode?: number }).statusCode;
      if (st === 404 || st === 410) {
        await db().inscricao.update({ where: { id: ins.id }, data: { ativa: false } });
        removidas++;
      }
    }
  }
  return NextResponse.json({ ok: true, enviadas, removidas, total: inscricoes.length });
}
