import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { avisarSala } from "@/lib/escuta";

export const dynamic = "force-dynamic";

const HORA_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Agendar para depois de uma semana é promessa, não combinado. */
const LIMITE_DIAS = 7;

/**
 * "Vou puxar o terço às 20h." Diferente do `horario` da sala, que é todo dia:
 * aqui uma pessoa marca uma condução sua, e o grupo é avisado pouco antes.
 *
 * O cliente manda o instante em UTC (ele sabe o fuso do aparelho) e a hora
 * como foi lida na tela, que é o que aparece no texto do aviso.
 */
export async function POST(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  const { codigo } = await ctx.params;

  let anon = "", quandoISO = "", horaLocal = "";
  try {
    const b = (await req.json()) as { anon?: string; quando?: string; horaLocal?: string };
    anon = (b.anon ?? "").slice(0, 24);
    quandoISO = (b.quando ?? "").slice(0, 40);
    horaLocal = (b.horaLocal ?? "").slice(0, 5);
  } catch {}

  const quando = new Date(quandoISO);
  if (Number.isNaN(quando.getTime()) || !HORA_RE.test(horaLocal))
    return NextResponse.json({ erro: "quando" }, { status: 422 });
  if (quando.getTime() < Date.now() - 60_000)
    return NextResponse.json({ erro: "passado" }, { status: 422 });
  if (quando.getTime() > Date.now() + LIMITE_DIAS * 86400000)
    return NextResponse.json({ erro: "longe" }, { status: 422 });

  const sala = await db().sala.findUnique({ where: { codigo: codigo.toUpperCase() } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  const membro = await db().membro.findUnique({ where: { salaId_anon: { salaId: sala.id, anon } } });
  if (!membro) return NextResponse.json({ erro: "nao_membro" }, { status: 403 });

  // duas conduções marcadas para a mesma hora na mesma sala não fazem sentido
  const perto = await db().agenda.findFirst({
    where: {
      salaId: sala.id,
      quando: { gte: new Date(quando.getTime() - 30 * 60000), lte: new Date(quando.getTime() + 30 * 60000) },
    },
  });
  if (perto) return NextResponse.json({ erro: "ocupado", por: perto.nome, hora: perto.horaLocal }, { status: 409 });

  // três marcações futuras por pessoa: o resto é lista de intenção, não agenda
  const minhas = await db().agenda.count({
    where: { salaId: sala.id, anon, quando: { gte: new Date() } },
  });
  if (minhas >= 3) return NextResponse.json({ erro: "limite" }, { status: 429 });

  const a = await db().agenda.create({
    data: { salaId: sala.id, anon, nome: membro.nome, quando, horaLocal },
  });
  await avisarSala(sala.codigo);
  return NextResponse.json({ ok: true, id: a.id });
}
