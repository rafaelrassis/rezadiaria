"use client";
import { useCallback, useEffect, useState } from "react";

type PromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

declare global {
  interface Window { __bip?: PromptEvent | null }
}

export const DISPENSADO = "terco_instalar_dispensado";
export type Modo = "nativo" | "ios" | "manual";

export const PASSOS: Record<Exclude<Modo, "nativo">, string[]> = {
  ios: [
    "Toque em Compartilhar, na barra do Safari",
    "Role e escolha Adicionar à Tela de Início",
    "Confirme em Adicionar",
  ],
  manual: [
    "Abra o menu do navegador (⋮ ou ≡)",
    "Escolha Instalar aplicativo ou Adicionar à tela inicial",
    "Confirme em Instalar",
  ],
};

/**
 * Estado da instalação do app.
 *
 * O evento beforeinstallprompt é capturado por um script no <head>
 * (layout.tsx), porque dispara antes do React hidratar.
 */
export function useInstalar() {
  const [modo, setModo] = useState<Modo | null>(null);
  const [instalado, setInstalado] = useState(false);

  useEffect(() => {
    const jaInstalado =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (jaInstalado) { setInstalado(true); return; }

    const ua = navigator.userAgent;
    const ehIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (ehIos) { setModo("ios"); return; }
    if (window.__bip) { setModo("nativo"); return; }

    const pronto = () => setModo("nativo");
    const fim = () => { setInstalado(true); setModo(null); };
    window.addEventListener("bip-pronto", pronto);
    window.addEventListener("bip-instalado", fim);
    // sem evento em 2,5s: oferece o passo a passo manual em vez de nada
    const t = setTimeout(() => setModo((m) => m ?? "manual"), 2500);

    return () => {
      clearTimeout(t);
      window.removeEventListener("bip-pronto", pronto);
      window.removeEventListener("bip-instalado", fim);
    };
  }, []);

  /** Abre o instalador do navegador. Devolve false quando só resta o passo a passo. */
  const instalar = useCallback(async (): Promise<boolean> => {
    const e = window.__bip;
    if (!e) { setModo("manual"); return false; }
    await e.prompt();
    const r = await e.userChoice;
    if (r.outcome === "accepted") {
      window.__bip = null;
      setInstalado(true);
      setModo(null);
      try { localStorage.removeItem(DISPENSADO); } catch {}
      return true;
    }
    return false;
  }, []);

  const passos = modo && modo !== "nativo" ? PASSOS[modo] : PASSOS.manual;
  return { modo, instalado, instalar, passos };
}
