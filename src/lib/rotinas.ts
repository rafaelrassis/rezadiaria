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

/** Marca que as rotinas rodaram agora. Chamado pelo cron, que não disputa. */
export async function marcarRodada(agora = new Date()): Promise<void> {
  await db().execucao.upsert({
    where: { nome: MARCO },
    update: { em: agora },
    create: { nome: MARCO, em: agora },
  }).catch(() => {});
}

/**
 * Reivindica a rodada numa única consulta, e devolve se ela é nossa.
 *
 * Era ler-e-depois-escrever: com o pulso de todo aparelho aberto batendo no
 * mesmo endpoint, dois acessos no mesmo instante liam o marco velho e rodavam
 * os dois. O `ON CONFLICT ... WHERE` resolve no banco — quem perde a corrida
 * não recebe linha nenhuma de volta e desiste.
 */
async function reivindicar(agora: Date, limite: Date): Promise<boolean> {
  const linhas = await db().$queryRaw<{ nome: string }[]>`
    INSERT INTO "Execucao" ("nome", "em") VALUES (${MARCO}, ${agora})
    ON CONFLICT ("nome") DO UPDATE SET "em" = ${agora}
      WHERE "Execucao"."em" < ${limite}
    RETURNING "nome"
  `;
  return linhas.length > 0;
}

/**
 * Todas as rotinas de sala, na ordem em que fazem sentido: primeiro marca o
 * puxador do dia, depois avisa — assim a marcação criada agora já sai no mesmo
 * ciclo quando a hora está perto.
 *
 * Quem chega pelo `catchUp` já reivindicou o marco; o cron chama direto e
 * marca no fim, porque ele é o dono do relógio.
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
    if (!(await reivindicar(agora, new Date(agora.getTime() - ATRASO_MS)))) return null;
    return await rodarAvisos(agora);
  } catch { return null; }
}
