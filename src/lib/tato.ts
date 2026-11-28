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
  if (["gloria", "fatima", "santoDeus"].includes(p.x)) return "dezena";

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

/** Descrição curta, para a tela de ajustes. */
export const LEGENDA_TATO = "Ave-Maria: 1 toque · Pai-Nosso: 2 · fim da dezena: 3 · mistério: 1 longo";
