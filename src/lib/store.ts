"use client";

const j = <T,>(k: string, d: T): T => {
  if (typeof window === "undefined") return d;
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; }
};
const s = (k: string, v: unknown) => {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
};

export const diaStr = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};

export type Cfg = {
  ler: boolean; audio: boolean; dueto: boolean; vel: number;
  familia: boolean; contas: boolean; hora: string; notif: boolean;
  /** 0 normal · 1 grande · 2 enorme — para quem enxerga pouco */
  fonte: number;
  /** "escuro" (padrão) ou "claro", para rezar no sol */
  tema: string;
  voz: string; corrente: boolean; rosario: boolean; arrastar: boolean; tato: boolean; clique: boolean;
  /**
   * Opt-in para o pedido de um estranho continuar aparecendo com o modo
   * família ligado. Desligado de propósito: no modo família a tela costuma
   * estar na TV, com criança lendo em voz alta.
   */
  correnteFamilia: boolean;
  /** lembrete do Angelus às 6h, 12h e 18h */
  angelus: boolean;
  /** pintura clássica em cada mistério; sem arquivo em /arte, não muda nada */
  arte: boolean;
  /** Ave Maria cantada entre as dezenas do terço */
  cantado: boolean;
  /** sorteia quem puxa cada dezena, para rezar em família num aparelho só */
  revezar: boolean;
};
export const cfgPadrao: Cfg = {
  ler: false, audio: false, dueto: true, vel: 0.92,
  familia: false, contas: false, hora: "20:00", notif: false,
  fonte: 0, tema: "escuro",
  voz: "sistema", corrente: true, rosario: true, arrastar: true, tato: true, clique: false,
  correnteFamilia: false, angelus: false, arte: true, cantado: false, revezar: false,
};

export const getCfg = (): Cfg => {
  const salvo = j<Partial<Cfg>>("terco_cfg", {});
  const c = { ...cfgPadrao, ...salvo };
  // num aparelho que não vibra (iPhone), o clique sonoro entra no lugar
  if (salvo.clique === undefined && typeof navigator !== "undefined" && typeof navigator.vibrate !== "function")
    c.clique = true;
  return c;
};
export const setCfg = (c: Cfg) => s("terco_cfg", c);

export const getHist = (): string[] => j<string[]>("terco_hist", []);

/** Uma linha por reza concluída, para o histórico e os marcos. */
/** `h` = hora local (0-23) em que a reza terminou; ausente nos registros antigos. */
export type Registro = { d: string; dev: string; aves: number; h?: number };
export const getRegistro = (): Registro[] => j<Registro[]>("terco_registro", []);

export const marcarHoje = (dev = "terco", aves = 0) => {
  const h = getHist(), d = diaStr();
  if (!h.includes(d)) { h.push(d); s("terco_hist", h); }
  const r = getRegistro();
  r.push({ d, dev, aves, h: new Date().getHours() });
  // guarda no máximo 2000 linhas, o bastante para anos de reza
  s("terco_registro", r.slice(-2000));
  return h;
};

/** Ave-Marias rezadas desde sempre. */
export const totalAves = (r = getRegistro()) => r.reduce((a, x) => a + (x.aves || 0), 0);

/** Quantas vezes cada devoção foi rezada, da mais frequente para a menos. */
export function porDevocao(r = getRegistro()): { dev: string; n: number }[] {
  const m = new Map<string, number>();
  for (const x of r) m.set(x.dev, (m.get(x.dev) ?? 0) + 1);
  return [...m.entries()].map(([dev, n]) => ({ dev, n })).sort((a, b) => b.n - a.n);
}

/**
 * A que horas a pessoa costuma rezar, pela moda das últimas rezas.
 * Serve para sugerir o lembrete nesse horário em vez de ela escolher no chute.
 * Só responde com lastro: menos de 5 rezas com hora não dizem nada.
 */
export function horaPreferida(r = getRegistro()): { hora: number; n: number; total: number } | null {
  const comHora = r.filter((x) => typeof x.h === "number");
  if (comHora.length < 5) return null;
  const caixas = new Map<number, number>();
  for (const x of comHora) caixas.set(x.h as number, (caixas.get(x.h as number) ?? 0) + 1);
  const [hora, n] = [...caixas.entries()].sort((a, b) => b[1] - a[1])[0];
  // sem concentração não há padrão: exige pelo menos 40% das rezas na mesma hora
  if (n / comHora.length < 0.4) return null;
  return { hora, n, total: comHora.length };
}

/** "20:00" a partir da hora cheia, no formato que o input[type=time] espera. */
export const horaCheia = (h: number) => `${String(h).padStart(2, "0")}:00`;

export type Marco = { nome: string; alvo: number; atual: number; tipo: "dias" | "aves" };

/** Próximo marco de dias seguidos e de Ave-Marias. */
export function marcos(diasSeguidos: number, aves: number): Marco[] {
  const metasDias = [7, 30, 54, 100, 365];
  const metasAves = [1000, 5000, 10000, 54000];
  const out: Marco[] = [];
  const d = metasDias.find((m) => diasSeguidos < m);
  if (d) out.push({ nome: d === 54 ? "Novena de 54 dias" : `${d} dias seguidos`, alvo: d, atual: diasSeguidos, tipo: "dias" });
  const a = metasAves.find((m) => aves < m);
  if (a) out.push({ nome: `${a.toLocaleString("pt-BR")} Ave-Marias`, alvo: a, atual: aves, tipo: "aves" });
  return out;
}
export const streak = (h = getHist()) => {
  const set = new Set(h);
  const d = new Date();
  if (!set.has(diaStr(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(diaStr(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
};

export const getIntencoes = (): string[] => j<string[]>("terco_int", ["", "", "", "", ""]);
export const setIntencoes = (v: string[]) => s("terco_int", v);

export type Pos = { dev: string; conj: string; i: number; novena?: string; dia?: number };
export const getPos = (): Pos | null => j<Pos | null>("terco_pos", null);
export const setPos = (p: Pos) => s("terco_pos", p);
export const limparPos = () => s("terco_pos", null);

export const getNovena = (slug: string) => j<{ dia: number; ultimo: string }>(`terco_nv_${slug}`, { dia: 1, ultimo: "" });
export const avancarNovena = (slug: string) => {
  const n = getNovena(slug), hoje = diaStr();
  if (n.ultimo !== hoje) s(`terco_nv_${slug}`, { dia: Math.min(n.dia + 1, 9), ultimo: hoje });
};

/**
 * A corrente só entra na tela se a pessoa quis — e, no modo família, só com
 * o opt-in explícito, porque aí o texto de um estranho vai para a TV.
 */
export const mostraCorrente = (c: Cfg) => c.corrente && (!c.familia || c.correnteFamilia);

/** Quem reza junto, para o revezamento das dezenas. Fica só neste aparelho. */
export const getFamilia = (): string[] => j<string[]>("terco_familia", []);
export const setFamilia = (v: string[]) => s("terco_familia", v.map((x) => x.trim()).filter(Boolean).slice(0, 12));

/** De quem é a vez na dezena `dez` (1-based). */
export const quemPuxa = (nomes: string[], dez: number): string | null =>
  nomes.length ? nomes[(dez - 1) % nomes.length] : null;
