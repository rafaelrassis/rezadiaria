import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { chaveConfere, SEM_CHAVE } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (SEM_CHAVE()) return NextResponse.json({ erro: "sem_admin_secret" }, { status: 503 });
  if (!chaveConfere(req.headers.get("x-admin-key")))
    return NextResponse.json({ erro: "nao_autorizado" }, { status: 401 });
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });

  const agora = Date.now();
  const [intencoes, denunciadas, removidas, inscricoes, salas, presencas] = await Promise.all([
    db().intencao.count({ where: { ativa: true } }),
    db().intencao.count({ where: { denuncias: { gt: 0 }, ativa: true } }),
    db().intencao.count({ where: { ativa: false } }),
    db().inscricao.count({ where: { ativa: true } }),
    db().sala.count(),
    db().presenca.count({ where: { vistoEm: { gte: new Date(agora - 60_000) } } }),
  ]);

  return NextResponse.json({ intencoes, denunciadas, removidas, inscricoes, salas, rezandoAgora: presencas });
}
