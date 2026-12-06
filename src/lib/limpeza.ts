import { db } from "@/lib/prisma";

/** Presença só vale por 60s; um dia de folga é margem de sobra. */
const PRESENCA_DIAS = 1;
/** A corrente só sorteia pedidos dos últimos 30 dias; 90 é margem para o /admin. */
const INTENCAO_DIAS = 90;
/**
 * Condução que morreu sem ninguém encerrar (o puxador fechou o app). O estado
 * da sala já expira em 3 min pelo relógio; aqui é só o registro, que ficaria
 * aberto para sempre e estragaria a conta de duração.
 */
const PUXADA_ABERTA_MIN = 30;
/** "Hoje não vou poder" só vale para o dia; uma semana é margem de sobra. */
const PULO_DIAS = 7;

/**
 * Nada apagava nada: `Presenca` recebe uma linha por pessoa por sala e só
 * crescia. Roda junto do cron do lembrete, de hora em hora.
 * As denúncias saem junto com o pedido, por `onDelete: Cascade`.
 */
export async function limpar() {
  const agora = Date.now();
  const [presencas, intencoes, pulos] = await Promise.all([
    db().presenca.deleteMany({ where: { vistoEm: { lt: new Date(agora - PRESENCA_DIAS * 86400000) } } }),
    db().intencao.deleteMany({ where: { criadaEm: { lt: new Date(agora - INTENCAO_DIAS * 86400000) } } }),
    db().pulo.deleteMany({ where: { criadoEm: { lt: new Date(agora - PULO_DIAS * 86400000) } } }),
  ]);

  // fecha cada condução pendente no instante do último passo que ela recebeu
  const abertas: { id: string; ultimoEm: Date }[] = await db().puxada.findMany({
    where: { fimEm: null, ultimoEm: { lt: new Date(agora - PUXADA_ABERTA_MIN * 60000) } },
    select: { id: true, ultimoEm: true },
    take: 200,
  });
  for (const p of abertas) {
    await db().puxada.update({ where: { id: p.id }, data: { fimEm: p.ultimoEm } }).catch(() => {});
  }

  return {
    presencas: presencas.count, intencoes: intencoes.count,
    pulos: pulos.count, puxadas: abertas.length,
  };
}
