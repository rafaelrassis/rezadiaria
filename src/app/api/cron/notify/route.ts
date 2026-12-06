import { NextResponse } from "next/server";
import webpush from "web-push";
import { db, temBanco } from "@/lib/prisma";
import { M, PORDIA } from "@/lib/oracoes";
import { diaDoAdvento, diaNovenaNatal, semanaDoAdvento } from "@/lib/tempos";
import { VELAS, diaAdventoDe } from "@/lib/advento";
import { NOVENA_NATAL } from "@/lib/sazonais";
import { limpar } from "@/lib/limpeza";
import { avisarAgendas, avisarHorarios, avisarMurais, avisarSemanas } from "@/lib/avisoSala";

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

  // antes do VAPID de propósito: a faxina precisa rodar mesmo num deploy
  // sem push configurado, senão a tabela Presenca cresce para sempre
  const limpeza = await limpar().catch(() => ({ presencas: 0, intencoes: 0 }));

  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return NextResponse.json({ erro: "sem_vapid", limpeza }, { status: 503 });

  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:contato@example.com", pub, priv);

  const agora = new Date();

  // aviso do horário combinado das salas de círculo. Fica fora do laço das
  // inscrições porque é por sala, não por aparelho. Com ?todos=1 (cron 1x/dia
  // do Hobby) não sai: cairia na hora errada para todo mundo.
  const umaVezAoDia = new URL(req.url).searchParams.get("todos") === "1";
  const vazio = { enviados: 0, salas: 0, removidos: 0 };
  const salas = umaVezAoDia ? vazio : await avisarHorarios(agora).catch(() => vazio);
  // mural do mês que fechou, no primeiro dia do mês
  const murais = umaVezAoDia ? vazio : await avisarMurais(agora).catch(() => vazio);
  // resumo da semana, domingo à noite na hora local do grupo
  const semanas = umaVezAoDia ? vazio : await avisarSemanas(agora).catch(() => vazio);
  // conduções agendadas que estão para começar
  const agendas = umaVezAoDia
    ? { enviados: 0, agendas: 0, removidos: 0 }
    : await avisarAgendas(agora).catch(() => ({ enviados: 0, agendas: 0, removidos: 0 }));

  // ?todos=1 ignora o horário escolhido e envia para todo mundo.
  // Serve ao cron 1x/dia do plano Hobby da Vercel; de hora em hora, use o GitHub Actions.
  const todos = new URL(req.url).searchParams.get("todos") === "1";
  const inscricoes = await db().inscricao.findMany({ where: { ativa: true } });

  /** Horas do Angelus, na hora local de cada aparelho. */
  const ANGELUS_HORAS = [6, 12, 18];

  let enviadas = 0, removidas = 0, angelus = 0;
  for (const ins of inscricoes) {
    // hora local do aparelho
    const local = new Date(agora.getTime() - ins.tzOffset * 60000);
    const [h] = ins.hora.split(":").map(Number);

    // o Angelus é à parte do lembrete diário: três horários, texto próprio.
    // `todos=1` (cron 1x/dia do Hobby) não dispara Angelus — sairia na hora errada.
    if (!todos && ins.angelus && ANGELUS_HORAS.includes(local.getUTCHours()) && local.getUTCHours() !== h) {
      const desde = ins.angelusEm ? agora.getTime() - ins.angelusEm.getTime() : Infinity;
      if (desde > 2 * 3600_000) {
        const q = local.getUTCHours();
        try {
          await webpush.sendNotification(
            { endpoint: ins.endpoint, keys: { p256dh: ins.p256dh, auth: ins.auth } },
            JSON.stringify({
              title: q === 6 ? "Angelus da manhã" : q === 12 ? "Angelus do meio-dia" : "Angelus da tarde",
              body: "O Anjo do Senhor anunciou a Maria.",
              url: "/rezar/angelus",
            })
          );
          await db().inscricao.update({ where: { id: ins.id }, data: { angelusEm: agora } });
          angelus++;
        } catch { /* endpoint morto cai na limpeza do lembrete diário */ }
      }
    }

    if (!todos && local.getUTCHours() !== h) continue;
    // não manda duas vezes no mesmo dia
    if (ins.enviadaEm && ins.enviadaEm.toISOString().slice(0, 10) === agora.toISOString().slice(0, 10)) continue;

    // no tempo do Advento e na Novena de Natal, o convite é o do dia
    const dataLocal = new Date(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
    const nNatal = diaNovenaNatal(dataLocal);
    const nAdv = diaDoAdvento(dataLocal);
    const semAdv = semanaDoAdvento(dataLocal);

    let titulo = "Hora do terço";
    let corpo: string;
    let destino = "/rezar/terco";

    if (nNatal !== null) {
      titulo = `Novena de Natal · ${nNatal}º dia`;
      corpo = NOVENA_NATAL[nNatal - 1].meditacao;
      destino = "/rezar/novena-natal";
    } else if (nAdv !== null && semAdv !== null) {
      const d = diaAdventoDe(nAdv);
      titulo = `Advento · vela da ${VELAS[semAdv - 1].nome}`;
      corpo = d.meditacao;
      destino = "/rezar/advento";
    } else {
      const mist = M[PORDIA[local.getUTCDay()]].nome;
      corpo = CONVITES[Math.floor(Math.random() * CONVITES.length)].replace("{m}", mist);
    }

    try {
      await webpush.sendNotification(
        { endpoint: ins.endpoint, keys: { p256dh: ins.p256dh, auth: ins.auth } },
        JSON.stringify({ title: titulo, body: corpo, url: destino })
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
  return NextResponse.json({ ok: true, enviadas, angelus, removidas, total: inscricoes.length, limpeza, salas, murais, semanas, agendas });
}
