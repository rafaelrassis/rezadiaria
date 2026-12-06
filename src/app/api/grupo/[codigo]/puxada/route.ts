import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { avisarSala } from "@/lib/escuta";
import { chamarGrupo, vapidPronto } from "@/lib/avisoSala";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ codigo: string }> };

/** Mesma vida da condução que o estado da sala usa (`VIDA_PUXADA`). */
const VIDA = 180_000;
/** Presença vale 60s: é a janela que conta quem estava rezando junto. */
const JANELA_PRESENCA = 60_000;

/**
 * Terço puxado em voz: o aparelho do puxador manda o passo em que está, e os
 * outros seguem pelo SSE que a sala já tinha. Um POST por passo também serve
 * de batimento — a condução expira sozinha se ele fechar o app.
 *
 * `avisar: true` só no primeiro passo: dispara o push que chama o grupo.
 * `mudo` carrega o pedido de silêncio nos outros aparelhos.
 */
export async function POST(req: Request, ctx: Ctx) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;

  let anon = "", passo = 0, avisar = false, mudo: boolean | undefined;
  try {
    const b = (await req.json()) as { anon?: string; passo?: number; avisar?: boolean; mudo?: boolean };
    anon = (b.anon ?? "").slice(0, 24);
    passo = Number.isFinite(b.passo) ? Math.max(0, Math.min(999, Math.floor(Number(b.passo)))) : 0;
    avisar = b.avisar === true;
    if (typeof b.mudo === "boolean") mudo = b.mudo;
  } catch {}

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  const membro = await db().membro.findUnique({ where: { salaId_anon: { salaId: sala.id, anon } } });
  if (!membro) return NextResponse.json({ erro: "nao_membro" }, { status: 403 });

  // dois puxadores ao mesmo tempo viraria um empurra-empurra de passo: o
  // primeiro segue conduzindo até a condução dele expirar. A comparação é por
  // `anon` — dois membros do grupo podem se chamar igual.
  const viva = !!sala.puxadaEm && Date.now() - sala.puxadaEm.getTime() < VIDA;
  if (viva && sala.puxadaAnon && sala.puxadaAnon !== anon)
    return NextResponse.json({ erro: "ocupada", por: sala.puxadaPor }, { status: 409 });

  const minha = viva && sala.puxadaAnon === anon;

  await db().sala.update({
    where: { id: sala.id },
    data: {
      puxadaAnon: anon, puxadaPor: membro.nome, puxadaPasso: passo, puxadaEm: new Date(),
      ...(mudo !== undefined ? { puxadaMudo: mudo } : minha ? {} : { puxadaMudo: false }),
    },
  });

  // registro da condução: uma linha por condução, para depois saber se a reza
  // junto pegou — quem puxou, até onde foi, quantos estavam rezando no pico
  const presentes = await db().presenca.count({
    where: { salaId: sala.id, vistoEm: { gte: new Date(Date.now() - JANELA_PRESENCA) } },
  });
  type Log = { id: string; passos: number; seguidores: number };
  const [aberta]: Log[] = minha
    ? await db().puxada.findMany({
        where: { salaId: sala.id, anon, fimEm: null },
        orderBy: { inicioEm: "desc" }, take: 1,
        select: { id: true, passos: true, seguidores: true },
      })
    : [];

  if (aberta) {
    await db().puxada.update({
      where: { id: aberta.id },
      data: {
        passos: Math.max(aberta.passos, passo),
        seguidores: Math.max(aberta.seguidores, Math.max(0, presentes - 1)),
      },
    }).catch(() => {});
  } else {
    await db().puxada.create({
      data: { salaId: sala.id, anon, nome: membro.nome, passos: passo, seguidores: Math.max(0, presentes - 1) },
    }).catch(() => {});
  }

  await avisarSala(sala.codigo);

  if (avisar && vapidPronto()) {
    await chamarGrupo(sala.id, sala.codigo, sala.nome, membro.nome, anon, "puxando").catch(() => {});
  }
  return NextResponse.json({ ok: true });
}

/** Encerra a condução (o puxador saiu ou terminou o terço). */
export async function DELETE(req: Request, ctx: Ctx) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;
  let anon = "";
  try { anon = (((await req.json()) as { anon?: string }).anon ?? "").slice(0, 24); } catch {}

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ ok: true });
  // só quem está puxando encerra: senão qualquer um derruba a reza do grupo
  if (!anon || sala.puxadaAnon !== anon) return NextResponse.json({ ok: false });

  await db().sala.update({
    where: { id: sala.id },
    data: { puxadaAnon: null, puxadaPor: null, puxadaPasso: null, puxadaEm: null, puxadaMudo: false },
  });
  await db().puxada.updateMany({
    where: { salaId: sala.id, anon, fimEm: null },
    data: { fimEm: new Date() },
  }).catch(() => {});
  await avisarSala(sala.codigo);
  return NextResponse.json({ ok: true });
}
