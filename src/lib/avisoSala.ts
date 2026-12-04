import webpush from "web-push";
import { db } from "@/lib/prisma";

/**
 * Aviso do horário combinado das salas de círculo.
 *
 * O cron roda de hora em hora, então o aviso sai na virada da hora marcada —
 * não no minuto exato. Preferi isso a um cron por minuto: o grupo combina
 * "20h", e o lembrete chega às 20h.
 *
 * As chaves do push moram em `Inscricao` (o membro só guarda o endpoint),
 * então quem não ativou o lembrete do app não recebe o aviso da sala.
 */
export async function avisarHorarios(agora = new Date()) {
  const salas = await db().sala.findMany({
    where: { privada: true, horario: { not: null } },
    include: { membros: { where: { endpoint: { not: null } } } },
  });

  let enviados = 0, salasAvisadas = 0, removidos = 0;

  for (const sala of salas) {
    const [h] = (sala.horario ?? "").split(":").map(Number);
    const local = new Date(agora.getTime() - sala.tzOffset * 60000);
    if (local.getUTCHours() !== h) continue;
    if (!sala.dias.includes(String(local.getUTCDay()))) continue;

    // um aviso por dia por sala, na data local do grupo
    const dia = local.toISOString().slice(0, 10);
    const jaFoi = sala.avisadaEm
      && new Date(sala.avisadaEm.getTime() - sala.tzOffset * 60000).toISOString().slice(0, 10) === dia;
    if (jaFoi) continue;

    type MembroPush = { id: string; endpoint: string | null };
    const membros: MembroPush[] = sala.membros;
    const endpoints = membros.map((m) => m.endpoint).filter((e): e is string => !!e);
    if (!endpoints.length) continue;

    type Insc = { id: string; endpoint: string; p256dh: string; auth: string };
    const inscricoes: Insc[] = await db().inscricao.findMany({
      where: { endpoint: { in: endpoints }, ativa: true },
    });
    if (!inscricoes.length) continue;

    const nome = sala.nome || "Seu grupo";
    const corpo = sala.intencao
      ? `${membros.length} no grupo · ${sala.intencao}`
      : "Entrem na sala e rezem juntos.";

    let algum = false;
    for (const ins of inscricoes) {
      try {
        await webpush.sendNotification(
          { endpoint: ins.endpoint, keys: { p256dh: ins.p256dh, auth: ins.auth } },
          JSON.stringify({ title: `${nome} reza agora`, body: corpo, url: `/grupo/${sala.codigo}` })
        );
        enviados++; algum = true;
      } catch (e) {
        const st = (e as { statusCode?: number }).statusCode;
        if (st === 404 || st === 410) {
          await db().inscricao.update({ where: { id: ins.id }, data: { ativa: false } }).catch(() => {});
          await db().membro.updateMany({ where: { endpoint: ins.endpoint }, data: { endpoint: null } }).catch(() => {});
          removidos++;
        }
      }
    }

    if (algum) {
      await db().sala.update({ where: { id: sala.id }, data: { avisadaEm: agora } }).catch(() => {});
      salasAvisadas++;
    }
  }

  return { enviados, salas: salasAvisadas, removidos };
}
