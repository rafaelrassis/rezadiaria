/**
 * Padrões de vibração para rezar sem olhar a tela.
 *
 * Cada tipo de conta tem um toque diferente, distinguível só pelo tato:
 *   Ave-Maria    · um toque curto
 *   Pai-Nosso    · dois toques
 *   fim da dezena· três toques
 *   mistério novo· um toque longo
 *   fim da reza  · dois curtos e um longo
 */
import type { Passo } from "./passos";

export type Marca = "conta" | "paiNosso" | "dezena" | "misterio" | "fim" | "nada";

export const PADROES: Record<Marca, number[]> = {
  conta: [14],
  paiNosso: [24, 75, 24],
  dezena: [16, 55, 16, 55, 16],
  misterio: [60],
  fim: [30, 70, 30, 70, 200],
  nada: [],
};

export function marcaDoPasso(p?: Passo): Marca {
  if (!p) return "nada";
  if (p.x === "fim") return "fim";

  // anúncios e blocos de reflexão: um toque longo
  if (["misterio", "estacao", "parte", "temaDia", "proposito", "exame", "novenaDia"].includes(p.x))
    return "misterio";

  // fecho de dezena: três toques
  if (["gloria", "fatima", "santoDeus", "canto"].includes(p.x)) return "dezena";

  // as contas que se repetem muito: um toque leve
  if (["ave", "paixao", "lad", "vr"].includes(p.x)) return "conta";

  // qualquer outra oração rezada por inteiro (Sinal da Cruz, Creio, Salve
  // Rainha, Pai-Nosso, Eterno Pai, orações da noite...): dois toques.
  // O padrão é este de propósito: rezando sem olhar, nenhum passo pode
  // avançar em silêncio, nem os que vierem a ser acrescentados depois.
  return "paiNosso";
}

export function vibrar(m: Marca, ligado = true) {
  if (!ligado || m === "nada") return;
  try { navigator.vibrate?.(PADROES[m]); } catch {}
}

/** O iPhone ignora navigator.vibrate, então o mesmo ritmo vira som. */
export const temVibracao = () =>
  typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

type Ctx = AudioContext & { state: AudioContextState };
let ctx: Ctx | null = null;

function contexto(): Ctx | null {
  if (typeof window === "undefined") return null;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC() as Ctx;
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch { return null; }
}

/** Precisa ser chamado dentro de um toque, ou o iOS mantém o áudio mudo. */
export function destravarSom() { contexto(); }

function tick(c: Ctx, em: number, ms: number) {
  const o = c.createOscillator(), g = c.createGain();
  // "toc" seco de conta de madeira, bem curto e discreto
  o.type = "triangle";
  o.frequency.setValueAtTime(ms > 40 ? 440 : 760, em);
  g.gain.setValueAtTime(0.0001, em);
  g.gain.exponentialRampToValueAtTime(0.09, em + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, em + ms / 1000 + 0.02);
  o.connect(g); g.connect(c.destination);
  o.start(em); o.stop(em + ms / 1000 + 0.05);
}

/** Toca o mesmo ritmo da vibração, em cliques. */
export function clicar(m: Marca, ligado = true) {
  if (!ligado || m === "nada") return;
  const c = contexto();
  if (!c) return;
  let t = c.currentTime + 0.01;
  PADROES[m].forEach((ms, k) => {
    if (k % 2 === 0) tick(c, t, ms);
    t += ms / 1000;
  });
}

/** Avisa pelo canal que o aparelho tiver. */
export function sinalizar(m: Marca, opts: { tato: boolean; clique: boolean }) {
  vibrar(m, opts.tato);
  clicar(m, opts.clique);
}

/** Descrição curta, para a tela de ajustes. */
export const LEGENDA_TATO = "Ave-Maria: 1 toque · Pai-Nosso: 2 · fim da dezena: 3 · mistério: 1 longo";
export const LEGENDA_CLIQUE = "mesmo ritmo em som, para iPhone, que não vibra";
