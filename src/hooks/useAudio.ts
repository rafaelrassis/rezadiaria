"use client";
import { useCallback, useEffect, useRef } from "react";
import { arquivoDe, pararArquivo, tocarArquivo } from "@/lib/audio";

const dorme = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export type ReprodutorOpts = {
  /** devolve [parte do guia, parte da resposta] do passo atual */
  partesDoPasso: () => [string, string];
  /** chave da oração do passo atual, para procurar o áudio gravado */
  chaveDoPasso: () => string;
  /** total de passos; o loop para no último */
  fim: () => boolean;
  avancar: () => void;
  dueto: boolean;
  vel: number;
  /** id da voz escolhida: "sistema" ou a pasta de MP3 */
  voz: string;
};

export function useReprodutor(opts: ReprodutorOpts) {
  const o = useRef(opts);
  o.current = opts;
  const rodando = useRef(false);
  const parar = useRef(false);

  const voz = useCallback(() => {
    const vs = window.speechSynthesis?.getVoices() ?? [];
    return vs.find((v) => /pt[-_]BR/i.test(v.lang)) ?? vs.find((v) => /^pt/i.test(v.lang));
  }, []);

  const falar = useCallback(
    (txt: string) =>
      new Promise<void>((res) => {
        if (!txt || !window.speechSynthesis) return res();
        try {
          const u = new SpeechSynthesisUtterance(txt);
          u.lang = "pt-BR";
          u.rate = o.current.vel;
          const v = voz();
          if (v) u.voice = v;
          u.onend = () => res();
          u.onerror = () => res();
          window.speechSynthesis.speak(u);
        } catch { res(); }
      }),
    [voz]
  );

  const cancelar = useCallback(() => {
    parar.current = true;
    pararArquivo();
    try { window.speechSynthesis?.cancel(); } catch {}
  }, []);

  /** toca o MP3 gravado; se não houver, usa a voz do aparelho */
  const dizer = useCallback(
    async (texto: string, parte: "guia" | "resp") => {
      const ok = await tocarArquivo(arquivoDe(o.current.voz, o.current.chaveDoPasso(), parte));
      if (!ok) await falar(texto);
    },
    [falar]
  );

  const estimar = (t: string) => Math.max(900, t.split(/\s+/).length * (430 / o.current.vel));

  const tocar = useCallback(async () => {
    if (rodando.current) return;
    rodando.current = true;
    parar.current = false;
    try {
      while (!parar.current && !o.current.fim()) {
        const [g, r] = o.current.partesDoPasso();
        await dizer(g, "guia");
        if (parar.current) break;
        if (r) { if (o.current.dueto) await dorme(estimar(r)); else await dizer(r, "resp"); }
        if (parar.current) break;
        await dorme(260);
        if (parar.current) break;
        o.current.avancar();
        await dorme(60);
      }
    } finally {
      rodando.current = false;
    }
  }, [falar, dizer]);

  useEffect(() => {
    // pré-carrega as vozes no iOS/Android
    try { window.speechSynthesis?.getVoices(); } catch {}
    return () => { pararArquivo(); try { window.speechSynthesis?.cancel(); } catch {} };
  }, []);

  return { tocar, cancelar, falar };
}
