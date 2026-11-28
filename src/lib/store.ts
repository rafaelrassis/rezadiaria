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
  voz: string; corrente: boolean; rosario: boolean; arrastar: boolean; tato: boolean; clique: boolean;
};
export const cfgPadrao: Cfg = {
  ler: false, audio: false, dueto: true, vel: 0.92,
  familia: false, contas: false, hora: "20:00", notif: false,
  voz: "sistema", corrente: true, rosario: true, arrastar: true, tato: true, clique: false,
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
export const marcarHoje = () => {
  const h = getHist(), d = diaStr();
  if (!h.includes(d)) { h.push(d); s("terco_hist", h); }
  return h;
};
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
