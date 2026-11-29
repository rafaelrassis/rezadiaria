import { db } from "@/lib/prisma";

/** Presente = visto nos últimos 60s. */
export const JANELA = 60_000;

export type EstadoSala = {
  codigo: string;
  nome: string | null;
  intencao: string | null;
  fixa: boolean;
  rezando: number;
  avemarias: number;
  progresso: number;
};

/**
 * Estado público de uma sala. Vive aqui porque três rotas leem o mesmo
 * cálculo: o GET, o stream de eventos (SSE) e o PATCH da paróquia.
 */
export async function estadoSala(codigo: string): Promise<EstadoSala | null> {
  const sala = await db().sala.findUnique({
    where: { codigo: codigo.toUpperCase() },
    include: { presencas: { where: { vistoEm: { gte: new Date(Date.now() - JANELA) } } } },
  });
  if (!sala) return null;

  type Pres = { passo: number; total: number };
  const p: Pres[] = sala.presencas;
  const progresso = p.length
    ? p.reduce((a: number, x: Pres) => a + x.passo / Math.max(x.total, 1), 0) / p.length
    : 0;
  // estimativa de Ave-Marias rezadas pelo grupo nesta sessão
  const avemarias = p.reduce((a: number, x: Pres) => a + Math.round((x.passo / Math.max(x.total, 1)) * 53), 0);

  return {
    codigo: sala.codigo,
    nome: sala.nome,
    intencao: sala.intencao,
    fixa: sala.fixa,
    rezando: p.length,
    avemarias,
    progresso: Math.round(progresso * 100),
  };
}

/** Só muda a tela quando algo de fato mudou — o SSE usa isso para não repetir. */
export const assinatura = (e: EstadoSala) =>
  `${e.rezando}|${e.progresso}|${e.avemarias}|${e.intencao ?? ""}|${e.nome ?? ""}`;
