"use client";

/**
 * Id anônimo do aparelho. É a única chave que liga uma pessoa aos próprios
 * pedidos da corrente, então vem do CSPRNG do navegador — `Math.random` é
 * previsível a partir de algumas saídas. Ids antigos continuam valendo: quem
 * já tem um não perde os pedidos que fez.
 */
export function anonId(): string {
  try {
    let v = localStorage.getItem("terco_anon");
    if (!v) { v = sortear(); localStorage.setItem("terco_anon", v); }
    return v;
  } catch { return "anon"; }
}

function sortear(): string {
  const LETRAS = "abcdefghijklmnopqrstuvwxyz0123456789";
  try {
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    return [...b].map((x) => LETRAS[x % LETRAS.length]).join("");
  } catch {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }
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

/**
 * Avisa que esta pessoa saiu. Usa sendBeacon porque na hora do `pagehide`
 * um fetch comum costuma ser cancelado antes de sair.
 */
export function sairDaSala(codigo: string) {
  const corpo = JSON.stringify({ anon: anonId() });
  const url = `/api/grupo/${encodeURIComponent(codigo)}/sair`;
  try {
    const blob = new Blob([corpo], { type: "application/json" });
    if (navigator.sendBeacon?.(url, blob)) return;
  } catch {}
  // keepalive mantém a requisição viva mesmo com a aba fechando
  try { fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: corpo, keepalive: true }); } catch {}
}

export type EstadoSala = {
  codigo: string; nome: string | null; intencao: string | null; fixa: boolean;
  rezando: number; avemarias: number; progresso: number;
};

export async function lerSala(codigo: string): Promise<EstadoSala | null> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}`, { cache: "no-store" });
    if (!r.ok) return null;
    return (await r.json()) as EstadoSala;
  } catch { return null; }
}

/**
 * Acompanha a sala em tempo real por SSE, com polling de 10s como rede de
 * segurança (navegador sem EventSource, proxy que corta o stream, servidor
 * sem banco). Devolve a função que encerra tudo.
 */
export function ouvirSala(
  codigo: string,
  aoMudar: (e: EstadoSala) => void,
  aoFalhar?: () => void,
): () => void {
  let vivo = true;
  let es: EventSource | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;

  const polling = () => {
    if (timer || !vivo) return;
    const puxar = async () => {
      const d = await lerSala(codigo);
      if (!vivo) return;
      if (d) aoMudar(d); else aoFalhar?.();
    };
    puxar();
    timer = setInterval(puxar, 10000);
  };

  if (typeof EventSource === "undefined") {
    polling();
  } else {
    try {
      es = new EventSource(`/api/grupo/${encodeURIComponent(codigo)}/eventos`);
      es.addEventListener("sala", (ev) => {
        if (!vivo) return;
        try { aoMudar(JSON.parse((ev as MessageEvent).data) as EstadoSala); } catch {}
      });
      es.addEventListener("fim", () => { aoFalhar?.(); });
      let falhas = 0;
      es.onerror = () => {
        // o stream se encerra de propósito a cada ~50s e o EventSource
        // reconecta sozinho; só caímos para o polling se insistir em falhar
        if (!vivo || es?.readyState === EventSource.CONNECTING) return;
        if (++falhas >= 2) { es?.close(); es = null; polling(); }
      };
    } catch { polling(); }
  }

  return () => {
    vivo = false;
    es?.close();
    if (timer) clearInterval(timer);
  };
}

export type SalaCriada = { codigo: string; fixa: boolean; chave?: string };
export type ErroSala = "sem_banco" | "codigo_em_uso" | "codigo_invalido" | "recusado" | "erro";

export async function criarSala(
  nome: string,
  intencao: string,
  fixa?: { codigo: string },
): Promise<{ ok: true; sala: SalaCriada } | { ok: false; erro: ErroSala; motivo?: string }> {
  try {
    const r = await fetch("/api/grupo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(fixa ? { nome, intencao, fixa: true, codigo: fixa.codigo } : { nome, intencao }),
    });
    if (r.ok) {
      const j = (await r.json()) as SalaCriada;
      if (j.fixa && j.chave) guardarChave(j.codigo, j.chave);
      return { ok: true, sala: j };
    }
    const j = (await r.json().catch(() => ({}))) as { erro?: string; motivo?: string };
    if (r.status === 503) return { ok: false, erro: "sem_banco" };
    if (r.status === 409) return { ok: false, erro: "codigo_em_uso" };
    if (j.erro === "codigo_invalido") return { ok: false, erro: "codigo_invalido" };
    if (j.erro === "recusado") return { ok: false, erro: "recusado", motivo: j.motivo };
    return { ok: false, erro: "erro" };
  } catch { return { ok: false, erro: "erro" }; }
}

/** A chave da sala fixa fica no aparelho de quem criou, para não ser digitada toda vez. */
export const guardarChave = (codigo: string, chave: string) => {
  try { localStorage.setItem(`terco_sala_${codigo.toUpperCase()}`, chave); } catch {}
};
export const lerChave = (codigo: string): string => {
  try { return localStorage.getItem(`terco_sala_${codigo.toUpperCase()}`) ?? ""; } catch { return ""; }
};

/** Troca a intenção do dia de uma sala fixa. */
export async function atualizarSala(
  codigo: string, chave: string, dados: { nome?: string; intencao?: string },
): Promise<{ ok: true; sala: EstadoSala } | { ok: false; erro: "chave" | "erro" }> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-sala-chave": chave },
      body: JSON.stringify(dados),
    });
    if (r.ok) return { ok: true, sala: (await r.json()) as EstadoSala };
    if (r.status === 401) return { ok: false, erro: "chave" };
    return { ok: false, erro: "erro" };
  } catch { return { ok: false, erro: "erro" }; }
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

export type RespostaPedido = { estado: "ok" | "limite" | "recusado" | "erro"; motivo?: string };

export async function pedirOracao(texto: string): Promise<RespostaPedido> {
  try {
    const r = await fetch("/api/intencoes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ texto, anon: anonId() }),
    });
    if (r.ok) return { estado: "ok" };
    if (r.status === 429) return { estado: "limite" };
    if (r.status === 422) {
      const j = (await r.json().catch(() => ({}))) as { motivo?: string };
      return { estado: "recusado", motivo: j.motivo };
    }
    return { estado: "erro" };
  } catch { return { estado: "erro" }; }
}

export async function denunciarIntencao(id: string): Promise<boolean> {
  try {
    const r = await fetch(`/api/intencoes/${encodeURIComponent(id)}/denunciar`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId() }),
    });
    return r.ok;
  } catch { return false; }
}

export type MeuPedido = { id: string; texto: string; rezada: number; ativa: boolean; criadaEm: string };

/** Os próprios pedidos, com quantas pessoas já rezaram por cada um. */
export async function meusPedidos(): Promise<MeuPedido[] | null> {
  try {
    const r = await fetch(`/api/intencoes/meus?anon=${encodeURIComponent(anonId())}`, { cache: "no-store" });
    if (!r.ok) return null;
    return ((await r.json()) as { pedidos: MeuPedido[] }).pedidos ?? [];
  } catch { return null; }
}
