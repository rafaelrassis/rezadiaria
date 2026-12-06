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
type Insc = { id: string; endpoint: string; p256dh: string; auth: string };

/**
 * Manda um push para uma lista de endpoints, desativando os que morreram.
 * Vive aqui porque três coisas mandam push de sala: o horário combinado, o
 * "estou entrando" e o mural de fim de mês.
 */
async function mandar(
  inscricoes: Insc[], corpo: { title: string; body: string; url: string },
): Promise<{ enviados: number; removidos: number }> {
  let enviados = 0, removidos = 0;
  for (const ins of inscricoes) {
    try {
      await webpush.sendNotification(
        { endpoint: ins.endpoint, keys: { p256dh: ins.p256dh, auth: ins.auth } },
        JSON.stringify(corpo),
      );
      enviados++;
    } catch (e) {
      const st = (e as { statusCode?: number }).statusCode;
      if (st === 404 || st === 410) {
        await db().inscricao.update({ where: { id: ins.id }, data: { ativa: false } }).catch(() => {});
        await db().membro.updateMany({ where: { endpoint: ins.endpoint }, data: { endpoint: null } }).catch(() => {});
        removidos++;
      }
    }
  }
  return { enviados, removidos };
}

/** Inscrições ativas dos membros de uma sala, menos as de quem pediu. */
export async function inscricoesDaSala(salaId: string, exceto?: string): Promise<Insc[]> {
  const membros: { anon: string; endpoint: string | null }[] =
    await db().membro.findMany({ where: { salaId, endpoint: { not: null } } });
  const alvos = membros.filter((m) => m.anon !== exceto).map((m) => m.endpoint!).filter(Boolean);
  if (!alvos.length) return [];
  return db().inscricao.findMany({ where: { endpoint: { in: alvos }, ativa: true } });
}

/** Configura o VAPID; devolve false se o deploy não tem as chaves. */
export function vapidPronto(): boolean {
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:contato@example.com", pub, priv);
  return true;
}

/**
 * "Estou entrando": alguém abre a sala fora do horário e chama o grupo. É o
 * que resolve o problema de ninguém querer entrar primeiro.
 */
export async function chamarGrupo(
  salaId: string, codigo: string, nomeSala: string | null, quem: string, anon: string,
  tipo: "entrando" | "puxando" = "entrando",
): Promise<{ ok: boolean; motivo?: "cedo" | "ninguem"; enviados?: number }> {
  const sala = await db().sala.findUnique({ where: { id: salaId }, select: { chamadoEm: true } });
  // uma chamada a cada 10 minutos por sala: o toque não pode virar spam
  if (sala?.chamadoEm && Date.now() - sala.chamadoEm.getTime() < 10 * 60_000)
    return { ok: false, motivo: "cedo" };

  const inscricoes = await inscricoesDaSala(salaId, anon);
  if (!inscricoes.length) return { ok: false, motivo: "ninguem" };

  const { enviados } = await mandar(inscricoes, tipo === "puxando"
    ? {
        title: `${quem} está puxando o terço`,
        body: "Entre agora e reze no mesmo passo que o grupo.",
        url: `/rezar/terco?sala=${codigo}&seguir=1`,
      }
    : {
        title: `${quem} está entrando`,
        body: nomeSala ? `Vem rezar com o ${nomeSala} agora.` : "Vem rezar agora.",
        url: `/grupo/${codigo}`,
      });
  await db().sala.update({ where: { id: salaId }, data: { chamadoEm: new Date() } }).catch(() => {});
  return { ok: true, enviados };
}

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

    const inscricoes: Insc[] = await db().inscricao.findMany({
      where: { endpoint: { in: endpoints }, ativa: true },
    });
    if (!inscricoes.length) continue;

    const nome = sala.nome || "Seu grupo";
    const corpo = sala.intencao
      ? `${membros.length} no grupo · ${sala.intencao}`
      : "Entrem na sala e rezem juntos.";

    const r = await mandar(inscricoes, {
      title: `${nome} reza agora`, body: corpo, url: `/grupo/${sala.codigo}`,
    });
    enviados += r.enviados; removidos += r.removidos;

    if (r.enviados) {
      await db().sala.update({ where: { id: sala.id }, data: { avisadaEm: agora } }).catch(() => {});
      salasAvisadas++;
    }
  }

  return { enviados, salas: salasAvisadas, removidos };
}

/** Mês anterior ao dia local, em AAAA-MM. */
export function mesAnterior(dia: string): string {
  const [a, m] = dia.split("-").map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
}

/** Hora local em que o mural do mês sai. Cedo demais ninguém vê; tarde, esquece. */
const HORA_MURAL = 10;
/**
 * Até que dia do mês o mural ainda pode sair. Era só o dia 1º, e uma falha do
 * cron naquela hora custava o mural do mês inteiro — a trava `muralEm` já
 * garante um só envio, então esperar três dias não duplica nada.
 */
const ULTIMO_DIA_MURAL = 3;

/**
 * No primeiro dia do mês, o grupo recebe o mural do mês que fechou — com o
 * número já pronto e o link que abre a imagem para compartilhar. Sem isso o
 * mural dependia de alguém lembrar de tocar no botão.
 */
export async function avisarMurais(agora = new Date()) {
  const salas = await db().sala.findMany({
    where: { privada: true },
    include: { membros: { where: { endpoint: { not: null } } } },
  });

  let enviados = 0, salasAvisadas = 0, removidos = 0;
  for (const sala of salas) {
    const local = new Date(agora.getTime() - sala.tzOffset * 60000);
    if (local.getUTCDate() > ULTIMO_DIA_MURAL || local.getUTCHours() !== HORA_MURAL) continue;

    const dia = local.toISOString().slice(0, 10);
    const ref = mesAnterior(dia);
    // um mural por mês por sala
    if (sala.muralEm && mesAnterior(new Date(sala.muralEm.getTime() - sala.tzOffset * 60000).toISOString().slice(0, 10)) === ref) continue;

    const rezas = await db().rezaSala.count({ where: { salaId: sala.id, dia: { startsWith: ref } } });
    if (!rezas) continue; // mês sem nenhuma reza não vira mural

    const inscricoes = await inscricoesDaSala(sala.id);
    if (!inscricoes.length) continue;

    const r = await mandar(inscricoes, {
      title: `O mural do ${sala.nome || "grupo"} está pronto`,
      body: `${rezas} ${rezas === 1 ? "reza" : "rezas"} no mês que passou. Toque para ver e compartilhar.`,
      url: `/grupo/${sala.codigo}?mural=1`,
    });
    enviados += r.enviados; removidos += r.removidos;
    if (r.enviados) {
      await db().sala.update({ where: { id: sala.id }, data: { muralEm: agora } }).catch(() => {});
      salasAvisadas++;
    }
  }
  return { enviados, salas: salasAvisadas, removidos };
}
