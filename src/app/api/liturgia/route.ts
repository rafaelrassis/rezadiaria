import { NextResponse } from "next/server";

export const revalidate = 3600;

type Resp = {
  data: string;
  liturgia?: string;
  cor?: string;
  evangelho?: { referencia?: string; texto?: string };
  erro?: string;
};

/** API pública de liturgia diária (CNBB/Brasil). Se cair, devolvemos erro silencioso. */
const FONTE = "https://liturgia.up.railway.app/v2/";

export async function GET() {
  try {
    const r = await fetch(FONTE, { next: { revalidate: 3600 } });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as Record<string, unknown>;

    const ev = (j.evangelho ?? {}) as Record<string, unknown>;
    const out: Resp = {
      data: String(j.data ?? ""),
      liturgia: typeof j.liturgia === "string" ? j.liturgia : undefined,
      cor: typeof j.cor === "string" ? j.cor : undefined,
      evangelho: {
        referencia: typeof ev.referencia === "string" ? ev.referencia : undefined,
        // só um trecho curto: o app aponta para a fonte, não reproduz a perícope inteira
        texto: typeof ev.texto === "string" ? ev.texto.slice(0, 320).trim() + "…" : undefined,
      },
    };
    return NextResponse.json(out, { headers: { "cache-control": "public, max-age=1800" } });
  } catch {
    return NextResponse.json({ data: "", erro: "indisponivel" } satisfies Resp, { status: 200 });
  }
}
