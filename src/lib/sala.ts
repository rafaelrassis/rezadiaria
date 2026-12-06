import { db } from "@/lib/prisma";
import { diaLocal } from "@/lib/circulo";

/** Presente = visto nos últimos 60s. */
export /**
 * Quanto tempo uma condução sobrevive sem o puxador mandar passo. O aparelho
 * dele avisa a cada passo, então 3 minutos cobre até uma leitura longa e ainda
 * derruba a condução sozinha quando ele fecha o app.
 */
const VIDA_PUXADA = 180_000;

/**
 * Condução viva? Pura e exportada porque é só relógio: o passo do puxador
 * vale enquanto ele seguir mandando passo.
 */
export function puxadaAtiva(
  em: Date | null,
  quem: { anon: string | null; por: string | null; passo: number | null; mudo?: boolean },
  agora = Date.now(),
): { por: string; anon: string; passo: number; mudo: boolean } | null {
  if (!em || !quem.anon) return null;
  if (agora - em.getTime() >= VIDA_PUXADA) return null;
  return { por: quem.por ?? "alguém", anon: quem.anon, passo: quem.passo ?? 0, mudo: quem.mudo === true };
}

const JANELA = 60_000;

export type EstadoSala = {
  codigo: string;
  nome: string | null;
  intencao: string | null;
  fixa: boolean;
  rezando: number;
  avemarias: number;
  progresso: number;
  /// sala de círculo/família: a tela muda, e estes campos vêm preenchidos
  privada: boolean;
  horario: string | null;
  dias: string;
  membros: number;
  /// quantos membros já rezaram hoje, mesmo fora do horário combinado
  rezaramHoje: number;
  pedidos: number;
  /// terço sendo puxado em voz agora, se houver
  puxada: { por: string; anon: string; passo: number; mudo: boolean } | null;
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

  // as contagens do círculo só saem quando a sala é de círculo: a sala comum
  // e a da paróquia não têm membros nem pedidos internos
  const [membros, rezaramHoje, pedidos] = sala.privada
    ? await Promise.all([
        db().membro.count({ where: { salaId: sala.id } }),
        db().rezaSala.count({ where: { salaId: sala.id, dia: diaLocal(sala.tzOffset) } }),
        db().pedidoSala.count({ where: { salaId: sala.id, ativa: true } }),
      ])
    : [0, 0, 0];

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
    puxada: puxadaAtiva(sala.puxadaEm, {
      anon: sala.puxadaAnon, por: sala.puxadaPor, passo: sala.puxadaPasso, mudo: sala.puxadaMudo,
    }),
    privada: sala.privada,
    horario: sala.horario,
    dias: sala.dias,
    membros,
    rezaramHoje,
    pedidos,
  };
}

/** Só muda a tela quando algo de fato mudou — o SSE usa isso para não repetir. */
export const assinatura = (e: EstadoSala) =>
  `${e.rezando}|${e.progresso}|${e.avemarias}|${e.intencao ?? ""}|${e.nome ?? ""}` +
  `|${e.horario ?? ""}|${e.dias}|${e.membros}|${e.rezaramHoje}|${e.pedidos}` +
  `|${e.puxada ? `${e.puxada.anon}:${e.puxada.passo}:${e.puxada.mudo ? 1 : 0}` : ""}`;
