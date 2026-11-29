import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { chaveConfere, SEM_CHAVE } from "@/lib/admin";
import { hashDaChave, novaChaveDaSala } from "@/lib/salaChave";

export const dynamic = "force-dynamic";

const guarda = (req: Request) => {
  if (SEM_CHAVE()) return NextResponse.json({ erro: "sem_admin_secret" }, { status: 503 });
  if (!chaveConfere(req.headers.get("x-admin-key")))
    return NextResponse.json({ erro: "nao_autorizado" }, { status: 401 });
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  return null;
};

/** Salas fixas de paróquia, para o caso de o responsável perder a chave. */
export async function GET(req: Request) {
  const nao = guarda(req);
  if (nao) return nao;

  const salas = await db().sala.findMany({
    where: { fixa: true },
    orderBy: { criadaEm: "desc" },
    select: { codigo: true, nome: true, intencao: true, criadaEm: true, atualizadaEm: true },
    take: 200,
  });
  return NextResponse.json({ salas });
}

/**
 * Gera uma chave nova para uma sala fixa. A antiga para de valer na hora.
 * É a única recuperação possível: só o hash da chave fica guardado.
 */
export async function POST(req: Request) {
  const nao = guarda(req);
  if (nao) return nao;

  let codigo = "";
  try {
    const b = (await req.json()) as { codigo?: string };
    codigo = (b.codigo ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
  } catch {}
  if (!codigo) return NextResponse.json({ erro: "codigo" }, { status: 422 });

  const sala = await db().sala.findUnique({ where: { codigo } });
  if (!sala) return NextResponse.json({ erro: "nao_encontrada" }, { status: 404 });
  if (!sala.fixa) return NextResponse.json({ erro: "nao_e_fixa" }, { status: 422 });

  const chave = novaChaveDaSala();
  await db().sala.update({ where: { id: sala.id }, data: { chave: hashDaChave(chave) } });
  // aparece uma vez só: daqui em diante existe só o hash
  return NextResponse.json({ codigo: sala.codigo, chave });
}
