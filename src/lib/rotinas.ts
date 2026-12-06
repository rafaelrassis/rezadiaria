import { db } from "@/lib/prisma";
import webpush from "web-push";
import {
  avisarAgendas, avisarHorarios, avisarMurais, avisarSemanas, marcarPuxadorDoDia,
} from "@/lib/avisoSala";

/** Nome do marco no banco: uma linha só, atualizada a cada rodada. */
const MARCO = "avisos_sala";

/**
 * Quanto tempo sem rodar faz o catch-up valer a pena. O cron externo dispara
 * de 15 em 15 min; 20 min de folga absorve o atraso normal do GitHub Actions
 * sem transformar cada visita numa rodada.
 */
const ATRASO_MS = 20 * 60_000;

export type Rodada = {
  salas: { enviados: number; salas: number; removidos: number };
  murais: { enviados: number; salas: number; removidos: number };
  semanas: { enviados: number; salas: number; removidos: number };
  agendas: { enviados: number; agendas: number; removidos: number };
  marcadas: { criadas: number };
};

const vazia = (): Rodada => ({
  salas: { enviados: 0, salas: 0, removidos: 0 },
  murais: { enviados: 0, salas: 0, removidos: 0 },
  semanas: { enviados: 0, salas: 0, removidos: 0 },
  agendas: { enviados: 0, agendas: 0, removidos: 0 },
  marcadas: { criadas: 0 },
});

/** Configura o VAPID; false quando o deploy não tem as chaves. */
export function vapid(): boolean {
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:contato@example.com", pub, priv);
  return true;
}

/** Marca que as rotinas rodaram agora. Chamado pelo cron e pelo catch-up. */
export async function marcarRodada(agora = new Date()): Promise<void> {
  await db().execucao.upsert({
    where: { nome: MARCO },
    update: { em: agora },
    create: { nome: MARCO, em: agora },
  }).catch(() => {});
}

/**
 * Todas as rotinas de sala, na ordem em que fazem sentido: primeiro marca o
 * puxador do dia, depois avisa — assim a marcação criada agora já sai no mesmo
 * ciclo quando a hora está perto.
 */
export async function rodarAvisos(agora = new Date()): Promise<Rodada> {
  const r = vazia();
  r.marcadas = await marcarPuxadorDoDia(agora).catch(() => r.marcadas);
  r.salas = await avisarHorarios(agora).catch(() => r.salas);
  r.murais = await avisarMurais(agora).catch(() => r.murais);
  r.semanas = await avisarSemanas(agora).catch(() => r.semanas);
  r.agendas = await avisarAgendas(agora).catch(() => r.agendas);
  await marcarRodada(agora);
  return r;
}

/**
 * Catch-up: roda as rotinas se o cron externo está atrasado.
 *
 * O plano grátis não tem cron de 15 min na Vercel, e o GitHub Actions atrasa
 * quando quer. Então quem abre uma sala também empurra o relógio — é o momento
 * exato em que um aviso atrasado ainda tem valor. Se ninguém abrir o app, nada
 * roda: o catch-up não substitui o cron, cobre o atraso dele.
 *
 * Reivindica o marco antes de trabalhar, para dois acessos ao mesmo tempo não
 * dispararem a rodada duas vezes.
 */
export async function catchUp(agora = new Date()): Promise<Rodada | null> {
  if (!vapid()) return null;
  try {
    const marco: { em: Date } | null = await db().execucao.findUnique({ where: { nome: MARCO } });
    if (marco && agora.getTime() - marco.em.getTime() < ATRASO_MS) return null;
    // reivindica: quem perder a corrida vê o marco novo e desiste
    await marcarRodada(agora);
    return await rodarAvisos(agora);
  } catch { return null; }
}
