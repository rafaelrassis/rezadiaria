/**
 * Áudio gravado: se existir o arquivo, ele toca; se não, cai no TTS do aparelho.
 * Basta colocar os MP3 em public/audio/ com estes nomes — nada mais a mudar.
 */
export const AUDIO_BASE = "/audio";

/** chaves que valem a pena gravar (as orações que mais se repetem) */
export const GRAVAVEIS = new Set([
  "sinal", "credo", "pai", "ave", "gloria", "fatima", "salve",
  "eternoPai", "paixao", "santoDeus", "angelusOra",
]);

export type Parte = "guia" | "resp";

export function arquivoDe(chave: string, parte: Parte): string | null {
  if (!GRAVAVEIS.has(chave)) return null;
  return `${AUDIO_BASE}/${chave}-${parte}.mp3`;
}

/** Memória do que já falhou, para não tentar o mesmo 404 a cada conta. */
const faltando = new Set<string>();

export function tocarArquivo(src: string | null): Promise<boolean> {
  if (!src || faltando.has(src) || typeof Audio === "undefined") return Promise.resolve(false);
  return new Promise((res) => {
    let a: HTMLAudioElement;
    try { a = new Audio(src); } catch { faltando.add(src); return res(false); }
    const falhou = () => { faltando.add(src); limpar(); res(false); };
    const fim = () => { limpar(); res(true); };
    const limpar = () => {
      a.removeEventListener("ended", fim);
      a.removeEventListener("error", falhou);
      a.removeEventListener("stalled", falhou);
    };
    a.addEventListener("ended", fim);
    a.addEventListener("error", falhou);
    a.addEventListener("stalled", falhou);
    a.play().catch(falhou);
    atual = a;
  });
}

let atual: HTMLAudioElement | null = null;
export function pararArquivo() {
  try { atual?.pause(); atual = null; } catch {}
}
