"use client";

/**
 * Id anônimo do aparelho. É a única chave que liga uma pessoa aos próprios
 * pedidos da corrente, então vem do CSPRNG do navegador — `Math.random` é
 * previsível a partir de algumas saídas. Ids antigos continuam valendo: quem
 * já tem um não perde os pedidos que fez.
 */
import { ativarPush, endpointAtual, mensagemPush } from "@/lib/push";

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
  privada: boolean; horario: string | null; dias: string;
  membros: number; rezaramHoje: number; pedidos: number;
  puxada: { por: string; anon: string; passo: number; mudo: boolean } | null;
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

export type SalaCriada = { codigo: string; fixa: boolean; privada?: boolean; chave?: string };

/** Fuso do aparelho em minutos a oeste de UTC (Brasil = 180). */
export const tzOffset = () => new Date().getTimezoneOffset();
export type ErroSala = "sem_banco" | "codigo_em_uso" | "codigo_invalido" | "recusado" | "erro";

export type SalaPrivada = { horario: string; dias: string; meuNome: string };

export async function criarSala(
  nome: string,
  intencao: string,
  fixa?: { codigo: string },
  privada?: SalaPrivada,
): Promise<{ ok: true; sala: SalaCriada } | { ok: false; erro: ErroSala; motivo?: string }> {
  const corpo = fixa
    ? { nome, intencao, fixa: true, codigo: fixa.codigo }
    : privada
      ? { nome, intencao, privada: true, horario: privada.horario, dias: privada.dias,
          tzOffset: tzOffset(), meuNome: privada.meuNome, anon: anonId() }
      : { nome, intencao };
  try {
    const r = await fetch("/api/grupo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
    });
    if (r.ok) {
      const j = (await r.json()) as SalaCriada;
      // a chave vale para a paróquia e para o círculo: é o que muda o horário
      if (j.chave) guardarChave(j.codigo, j.chave);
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


/* ------------------------------------------------------------------ círculo */

export type MembroPublico = { nome: string; anon: string; rezouHoje: boolean; dias: number };
export type PedidoPublico = { id: string; nome: string; texto: string; rezada: number; meu: boolean };

export type MesDoGrupo = {
  ref: string; rezas: number; dias: number;
  placar: { nome: string; dias: number }[];
};

export type SemanaDoPainel = {
  inicio: string; dias: number; rezas: number; conducoes: number;
};

export type AgendaPublica = {
  id: string; nome: string; quando: string; horaLocal: string; meu: boolean;
};

export type ConducaoPublica = {
  nome: string; quando: string; minutos: number; passos: number; seguidores: number;
};

export type Circulo = {
  codigo: string; nome: string | null; privada: boolean;
  horario: string | null; dias: string; tzOffset: number;
  hoje: string; rezaHoje: boolean; sequencia: number; rezaramHoje: number;
  membros: MembroPublico[]; puxador: string | null;
  sou: { membro: boolean; nome: string | null; aviso: boolean; pulouHoje: boolean };
  pedidos: PedidoPublico[];
  mes: MesDoGrupo;
  conducoes: ConducaoPublica[];
  agenda: AgendaPublica[];
  painel: SemanaDoPainel[];
};

/** Liga o aviso do horário: inscreve o push e amarra o endpoint ao membro. */
export async function ativarAvisoDaSala(codigo: string, nome: string, hora: string):
  Promise<{ ok: true } | { ok: false; aviso: string }> {
  const p = await ativarPush(hora);
  if (!p.ok) return { ok: false, aviso: mensagemPush(p.erro) };
  const r = await entrarNoCirculo(codigo, nome);
  return r.ok ? { ok: true } : { ok: false, aviso: "Não deu para ligar o aviso agora." };
}

export async function lerCirculo(codigo: string): Promise<Circulo | null> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/circulo?anon=${encodeURIComponent(anonId())}`, { cache: "no-store" });
    if (!r.ok) return null;
    return (await r.json()) as Circulo;
  } catch { return null; }
}

export type ErroMembro = "nome" | "cheia" | "nao_privada" | "erro";

/** Entra no círculo com um nome. Leva o endpoint do push, se houver. */
export async function entrarNoCirculo(codigo: string, nome: string):
  Promise<{ ok: true } | { ok: false; erro: ErroMembro }> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/membro`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId(), nome, endpoint: await endpointAtual() }),
    });
    if (r.ok) { guardarNome(codigo, nome); return { ok: true }; }
    const j = (await r.json().catch(() => ({}))) as { erro?: ErroMembro };
    return { ok: false, erro: j.erro ?? "erro" };
  } catch { return { ok: false, erro: "erro" }; }
}

export async function sairDoCirculo(codigo: string): Promise<boolean> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/membro`, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId() }),
    });
    try { localStorage.removeItem(`terco_nome_${codigo.toUpperCase()}`); } catch {}
    return r.ok;
  } catch { return false; }
}

/** O nome usado neste aparelho, por sala: evita digitar de novo. */
export const guardarNome = (codigo: string, nome: string) => {
  try { localStorage.setItem(`terco_nome_${codigo.toUpperCase()}`, nome); } catch {}
};
export const lerNome = (codigo: string): string => {
  try { return localStorage.getItem(`terco_nome_${codigo.toUpperCase()}`) ?? ""; } catch { return ""; }
};

/** Marca a reza do dia para a sala. Vale no horário e fora dele. */
export async function registrarReza(codigo: string): Promise<boolean> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/reza`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId() }),
    });
    return r.ok;
  } catch { return false; }
}

export async function pedirNaSala(codigo: string, texto: string):
  Promise<{ estado: "ok" | "limite" | "recusado" | "nao_membro" | "erro"; motivo?: string }> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/pedidos`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId(), texto }),
    });
    if (r.ok) return { estado: "ok" };
    if (r.status === 429) return { estado: "limite" };
    if (r.status === 403) return { estado: "nao_membro" };
    if (r.status === 422) {
      const j = (await r.json().catch(() => ({}))) as { motivo?: string };
      return { estado: "recusado", motivo: j.motivo };
    }
    return { estado: "erro" };
  } catch { return { estado: "erro" }; }
}

export async function rezeiPorPedido(codigo: string, id: string): Promise<boolean> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/pedidos/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId() }),
    });
    return r.ok;
  } catch { return false; }
}

export async function encerrarPedido(codigo: string, id: string): Promise<boolean> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/pedidos/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId() }),
    });
    return r.ok;
  } catch { return false; }
}

/** Muda o horário combinado. Pede a chave recebida na criação. */
export async function definirHorario(
  codigo: string, chave: string, dados: { horario: string | null; dias?: string },
): Promise<{ ok: true } | { ok: false; erro: "chave" | "erro" }> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-sala-chave": chave },
      body: JSON.stringify({ ...dados, tzOffset: tzOffset() }),
    });
    if (r.ok) return { ok: true };
    if (r.status === 401) return { ok: false, erro: "chave" };
    return { ok: false, erro: "erro" };
  } catch { return { ok: false, erro: "erro" }; }
}

export type RespostaChamada = "ok" | "cedo" | "ninguem" | "sem_vapid" | "nao_membro" | "erro";

/** Toca o grupo: "estou entrando". A sala segura uma chamada a cada 10 min. */
export async function chamarGrupo(codigo: string): Promise<RespostaChamada> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/chamar`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId() }),
    });
    if (r.ok) return "ok";
    if (r.status === 429) return "cedo";
    if (r.status === 403) return "nao_membro";
    if (r.status === 503) return "sem_vapid";
    if (r.status === 409) return "ninguem";
    return "erro";
  } catch { return "erro"; }
}

export type PedidoDaSala = { id: string; nome: string; texto: string; rezada: number };

/** Um pedido do grupo para rezar dentro do terço, como faz a corrente. */
export async function sortearPedidoDaSala(codigo: string): Promise<PedidoDaSala | null> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/pedidos/sortear?anon=${encodeURIComponent(anonId())}`, { cache: "no-store" });
    if (!r.ok) return null;
    return ((await r.json()) as { pedido: PedidoDaSala | null }).pedido;
  } catch { return null; }
}


/* ------------------------------------------------------ terço puxado em voz */

/**
 * Manda o passo em que o puxador está. Serve de batimento: sem POST por uns
 * minutos, a condução expira e o grupo volta a rezar no próprio ritmo.
 */
export async function mandarPasso(
  codigo: string, passo: number, avisar = false, mudo?: boolean,
): Promise<"ok" | "ocupada" | "nao_membro" | "erro"> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/puxada`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId(), passo, avisar, ...(mudo === undefined ? {} : { mudo }) }),
    });
    if (r.ok) return "ok";
    if (r.status === 409) return "ocupada";
    if (r.status === 403) return "nao_membro";
    return "erro";
  } catch { return "erro"; }
}

export async function encerrarPuxada(codigo: string): Promise<boolean> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/puxada`, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId() }),
      keepalive: true,
    });
    return r.ok;
  } catch { return false; }
}

/** Ouve só o passo da condução — é o que a tela de reza precisa da sala. */
export function ouvirPuxada(
  codigo: string,
  aoPasso: (p: { por: string; anon: string; passo: number; mudo: boolean } | null) => void,
): () => void {
  return ouvirSala(codigo, (e) => aoPasso(e.puxada), () => aoPasso(null));
}


export type ErroAgenda = "quando" | "passado" | "longe" | "ocupado" | "limite" | "nao_membro" | "erro";

/**
 * Marca uma condução. A hora vem da tela (HH:MM) e o dia é hoje, ou amanhã
 * quando a hora já passou — é como as pessoas combinam de fato ("às 20h").
 */
export async function agendarPuxada(codigo: string, hora: string):
  Promise<{ ok: true } | { ok: false; erro: ErroAgenda; por?: string }> {
  const [h, m] = hora.split(":").map(Number);
  const quando = new Date();
  quando.setHours(h, m, 0, 0);
  if (quando.getTime() < Date.now()) quando.setDate(quando.getDate() + 1);
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/agenda`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId(), quando: quando.toISOString(), horaLocal: hora }),
    });
    if (r.ok) return { ok: true };
    const j = (await r.json().catch(() => ({}))) as { erro?: ErroAgenda; por?: string };
    return { ok: false, erro: j.erro ?? "erro", por: j.por };
  } catch { return { ok: false, erro: "erro" }; }
}

export async function desmarcarPuxada(codigo: string, id: string): Promise<boolean> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/agenda/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId() }),
    });
    return r.ok;
  } catch { return false; }
}


/** "Hoje não vou poder": passa a vez para o próximo da rotação. */
export async function pularAVez(codigo: string, pular = true): Promise<boolean> {
  try {
    const r = await fetch(`/api/grupo/${encodeURIComponent(codigo)}/pular`, {
      method: pular ? "POST" : "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anon: anonId() }),
    });
    return r.ok;
  } catch { return false; }
}

/**
 * Convite da condução para mandar no WhatsApp. É o caminho de quem não tem
 * push ligado — e, num grupo novo, isso é quase todo mundo.
 */
export async function convidarParaSeguir(codigo: string, nomeSala?: string | null):
  Promise<"compartilhado" | "copiado" | "erro"> {
  const url = `${location.origin}/rezar/terco?sala=${codigo.toUpperCase()}&seguir=1`;
  const texto = nomeSala
    ? `Estou puxando o terço do ${nomeSala} agora. Entra que a sua tela acompanha a minha: ${url}`
    : `Estou puxando o terço agora. Entra que a sua tela acompanha a minha: ${url}`;
  const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
  if (nav.share) {
    try { await nav.share({ title: "Terço em grupo", text: texto }); return "compartilhado"; }
    catch { /* cancelou: cai para a cópia */ }
  }
  try { await navigator.clipboard.writeText(texto); return "copiado"; }
  catch { return "erro"; }
}
