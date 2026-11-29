import { db } from "@/lib/prisma";

/** Presença só vale por 60s; um dia de folga é margem de sobra. */
const PRESENCA_DIAS = 1;
/** A corrente só sorteia pedidos dos últimos 30 dias; 90 é margem para o /admin. */
const INTENCAO_DIAS = 90;

/**
 * Nada apagava nada: `Presenca` recebe uma linha por pessoa por sala e só
 * crescia. Roda junto do cron do lembrete, de hora em hora.
 * As denúncias saem junto com o pedido, por `onDelete: Cascade`.
 */
export async function limpar() {
  const agora = Date.now();
  const [presencas, intencoes] = await Promise.all([
    db().presenca.deleteMany({ where: { vistoEm: { lt: new Date(agora - PRESENCA_DIAS * 86400000) } } }),
    db().intencao.deleteMany({ where: { criadaEm: { lt: new Date(agora - INTENCAO_DIAS * 86400000) } } }),
  ]);
  return { presencas: presencas.count, intencoes: intencoes.count };
}
