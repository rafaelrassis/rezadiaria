/**
 * Áudio gravado com seleção de voz.
 *
 * Cada voz é uma pasta em public/audio/<voz>/ com os MP3 de mesmo nome.
 * Assim dá para ter a sua voz, a da sua mãe e a de um padre, e cada pessoa
 * escolhe com quem quer rezar. Se o arquivo não existir, cai no TTS do aparelho.
 */
export const AUDIO_BASE = "/audio";

export type Voz = { id: string; nome: string; desc: string };

/** "sistema" = voz sintetizada do aparelho; o resto são pastas de MP3. */
export const VOZES: Voz[] = [
  { id: "sistema", nome: "Voz do aparelho", desc: "sintetizada, sempre disponível" },
  { id: "familia", nome: "Voz da família", desc: "public/audio/familia/" },
  { id: "padre", nome: "Voz do padre", desc: "public/audio/padre/" },
];

export const GRAVAVEIS = new Set([
  "sinal", "credo", "pai", "ave", "gloria", "fatima", "salve",
  "eternoPai", "paixao", "santoDeus", "angelusOra",
  "contricao", "entrega", "anjo",
]);

export type Parte = "guia" | "resp";

export function arquivoDe(voz: string, chave: string, parte: Parte): string | null {
  if (voz === "sistema" || !GRAVAVEIS.has(chave)) return null;
  return `${AUDIO_BASE}/${voz}/${chave}-${parte}.mp3`;
}

/** Guarda o que já deu 404 para não repetir a requisição a cada conta. */
const faltando = new Set<string>();
let atual: HTMLAudioElement | null = null;

export function tocarArquivo(src: string | null): Promise<boolean> {
  if (!src || faltando.has(src) || typeof Audio === "undefined") return Promise.resolve(false);
  return new Promise((res) => {
    let a: HTMLAudioElement;
    try { a = new Audio(src); } catch { faltando.add(src); return res(false); }
    const limpar = () => {
      a.removeEventListener("ended", fim);
      a.removeEventListener("error", falhou);
      a.removeEventListener("stalled", falhou);
    };
    const falhou = () => { faltando.add(src); limpar(); res(false); };
    const fim = () => { limpar(); res(true); };
    a.addEventListener("ended", fim);
    a.addEventListener("error", falhou);
    a.addEventListener("stalled", falhou);
    atual = a;
    a.play().catch(falhou);
  });
}

export function pararArquivo() {
  try { atual?.pause(); atual = null; } catch {}
}

/** Checa se a voz tem pelo menos a Ave-Maria gravada (para mostrar na lista). */
export async function vozDisponivel(voz: string): Promise<boolean> {
  if (voz === "sistema") return true;
  try {
    const r = await fetch(`${AUDIO_BASE}/${voz}/ave-guia.mp3`, { method: "HEAD" });
    return r.ok;
  } catch { return false; }
}
