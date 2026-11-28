import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { chaveConfere, SEM_CHAVE } from "@/lib/admin";

export const dynamic = "force-dynamic";

const negar = () => NextResponse.json({ erro: "nao_autorizado" }, { status: 401 });

function guarda(req: Request) {
  if (SEM_CHAVE()) return NextResponse.json({ erro: "sem_admin_secret" }, { status: 503 });
  if (!chaveConfere(req.headers.get("x-admin-key"))) return negar();
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  return null;
}

export async function GET(req: Request) {
  const bloqueio = guarda(req);
  if (bloqueio) return bloqueio;

  const filtro = new URL(req.url).searchParams.get("filtro") ?? "denunciadas";
  const where =
    filtro === "denunciadas" ? { denuncias: { gt: 0 } }
    : filtro === "removidas" ? { ativa: false }
    : filtro === "ativas" ? { ativa: true }
    : {};

  const itens = await db().intencao.findMany({
    where,
    orderBy: [{ denuncias: "desc" }, { criadaEm: "desc" }],
    take: 200,
  });
  return NextResponse.json({ itens });
}

export async function POST(req: Request) {
  const bloqueio = guarda(req);
  if (bloqueio) return bloqueio;

  let id = "", acao = "";
  try {
    const b = (await req.json()) as { id?: string; acao?: string };
    id = b.id ?? ""; acao = b.acao ?? "";
  } catch {}
  if (!id) return NextResponse.json({ erro: "id" }, { status: 400 });

  // aprovar: volta a circular e fica imune a novas denúncias
  // remover: sai de circulação
  // restaurar: volta a circular, zerando as denúncias
  const dados =
    acao === "aprovar" ? { ativa: true, revisada: true }
    : acao === "remover" ? { ativa: false }
    : acao === "restaurar" ? { ativa: true, denuncias: 0 }
    : null;
  if (!dados) return NextResponse.json({ erro: "acao" }, { status: 400 });

  if (acao === "restaurar") await db().denuncia.deleteMany({ where: { intencaoId: id } });
  const i = await db().intencao.update({ where: { id }, data: dados });
  return NextResponse.json({ ok: true, item: i });
}
