"use client";

export function anonId(): string {
  try {
    let v = localStorage.getItem("terco_anon");
    if (!v) { v = Math.random().toString(36).slice(2, 10); localStorage.setItem("terco_anon", v); }
    return v;
  } catch { return "anon"; }
}

export async function pingGrupo(codigo: string, passo: number, total: number) {
  try {
    await fetch(`/api/grupo/${encodeURIComponent(codigo)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId(), passo, total }),
    });
  } catch {}
}

export type EstadoSala = {
  codigo: string; nome: string | null; intencao: string | null;
  rezando: number; avemarias: number; progresso: number;
};

export async function lerSala(codigo: string): Promise<EstadoSala | null> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}`, { cache: "no-store" });
    if (!r.ok) return null;
    return (await r.json()) as EstadoSala;
  } catch { return null; }
}

export async function criarSala(nome: string, intencao: string): Promise<string | null> {
  try {
    const r = await fetch("/api/grupo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nome, intencao }),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { codigo: string };
    return j.codigo;
  } catch { return null; }
}

export type IntencaoPublica = { id: string; texto: string; rezada: number };

export async function sortearIntencao(): Promise<IntencaoPublica | null> {
  try {
    const r = await fetch(`/api/intencoes?anon=${encodeURIComponent(anonId())}`, { cache: "no-store" });
    if (!r.ok) return null;
    const j = (await r.json()) as { intencao: IntencaoPublica | null };
    return j.intencao;
  } catch { return null; }
}

export async function pedirOracao(texto: string): Promise<"ok" | "limite" | "erro"> {
  try {
    const r = await fetch("/api/intencoes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ texto, anon: anonId() }),
    });
    if (r.ok) return "ok";
    if (r.status === 429) return "limite";
    return "erro";
  } catch { return "erro"; }
}
