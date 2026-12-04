import { NextResponse } from "next/server";
import { db, temBanco } from "@/lib/prisma";
import { hashDaChave, novaChaveDaSala } from "@/lib/salaChave";
import { moderar } from "@/lib/moderacao";

const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem I, O, 0, 1
const gerar = () => Array.from({ length: 5 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join("");

/** Código escolhido pela paróquia: 4 a 12 letras/números, sem acento. */
const CODIGO_FIXO_RE = /^[A-Z0-9]{4,12}$/;

/** Horário combinado da sala: HH:MM. */
const HORA_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function POST(req: Request) {
  if (!temBanco) return NextResponse.json({ erro: "sem_banco" }, { status: 503 });
  let nome = "", intencao = "", fixa = false, pedido = "";
  let privada = false, horario: string | null = null, dias = "0123456", tzOffset = 180;
  let meuNome = "", anon = "";
  try {
    const b = (await req.json()) as {
      nome?: string; intencao?: string; fixa?: boolean; codigo?: string;
      privada?: boolean; horario?: string; dias?: string; tzOffset?: number;
      meuNome?: string; anon?: string;
    };
    nome = (b.nome ?? "").slice(0, 60);
    intencao = (b.intencao ?? "").slice(0, 140);
    fixa = b.fixa === true;
    pedido = (b.codigo ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
    privada = b.privada === true;
    horario = HORA_RE.test(b.horario ?? "") ? b.horario! : null;
    const d = (b.dias ?? "").replace(/[^0-6]/g, "");
    dias = d ? [...new Set(d)].sort().join("") : "0123456";
    tzOffset = Number.isFinite(b.tzOffset) ? Number(b.tzOffset) : 180;
    meuNome = (b.meuNome ?? "").trim().slice(0, 40);
    anon = (b.anon ?? "").slice(0, 24);
  } catch {}

  // a intenção vai para a tela de estranhos, então passa pelo mesmo filtro
  if (intencao) {
    const v = moderar(intencao);
    if (!v.ok) return NextResponse.json({ erro: "recusado", motivo: v.motivo }, { status: 422 });
  }

  if (fixa) {
    if (!CODIGO_FIXO_RE.test(pedido))
      return NextResponse.json({ erro: "codigo_invalido" }, { status: 422 });
    const existe = await db().sala.findUnique({ where: { codigo: pedido } });
    if (existe) return NextResponse.json({ erro: "codigo_em_uso" }, { status: 409 });

    const chave = novaChaveDaSala();
    const s = await db().sala.create({
      data: { codigo: pedido, nome: nome || null, intencao: intencao || null, fixa: true, chave: hashDaChave(chave) },
    });
    // a chave aparece uma única vez: só o hash fica guardado
    return NextResponse.json({ codigo: s.codigo, fixa: true, chave });
  }

  for (let t = 0; t < 6; t++) {
    const codigo = gerar();
    try {
      // a sala privada também recebe chave: é com ela que se muda o horário
      // combinado depois, de qualquer aparelho
      const chave = privada ? novaChaveDaSala() : null;
      const s = await db().sala.create({
        data: {
          codigo, nome: nome || null, intencao: intencao || null,
          ...(privada ? { privada: true, horario, dias, tzOffset, chave: hashDaChave(chave!) } : {}),
        },
      });
      // quem cria a sala do círculo já entra nela
      if (privada && anon && meuNome) {
        await db().membro.create({ data: { salaId: s.id, anon, nome: meuNome } }).catch(() => {});
      }
      return NextResponse.json({ codigo: s.codigo, fixa: false, privada, ...(chave ? { chave } : {}) });
    } catch { /* colisão: tenta outro código */ }
  }
  return NextResponse.json({ erro: "codigo" }, { status: 500 });
}
