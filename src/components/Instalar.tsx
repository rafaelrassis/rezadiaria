"use client";
import { useEffect, useState } from "react";

type PromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

declare global {
  interface Window { __bip?: PromptEvent | null }
}

const DISPENSADO = "terco_instalar_dispensado";
type Modo = "nativo" | "ios" | "manual";

/**
 * Convite para instalar na tela de início.
 *
 * O evento beforeinstallprompt é capturado por um script no <head> (ver
 * layout.tsx), porque ele dispara antes do React hidratar. Quando mesmo assim
 * não houver evento — Firefox, Samsung Internet, Chrome que já instalou antes —
 * o card continua aparecendo com o passo a passo manual, para não sumir calado.
 */
export default function Instalar() {
  const [modo, setModo] = useState<Modo | null>(null);
  const [comoFazer, setComoFazer] = useState(false);

  useEffect(() => {
    const instalado =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (instalado) return;

    try { if (localStorage.getItem(DISPENSADO) === "1") return; } catch {}

    const ua = navigator.userAgent;
    const ehIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    if (ehIos) { setModo("ios"); return; }
    if (window.__bip) { setModo("nativo"); return; }

    const pronto = () => setModo("nativo");
    const instaladoAgora = () => setModo(null);
    window.addEventListener("bip-pronto", pronto);
    window.addEventListener("bip-instalado", instaladoAgora);

    // sem evento em 2,5s: mostra o passo a passo manual em vez de nada
    const t = setTimeout(() => setModo((m) => m ?? "manual"), 2500);

    return () => {
      clearTimeout(t);
      window.removeEventListener("bip-pronto", pronto);
      window.removeEventListener("bip-instalado", instaladoAgora);
    };
  }, []);

  if (!modo) return null;

  const instalarNativo = async () => {
    const e = window.__bip;
    if (!e) { setModo("manual"); setComoFazer(true); return; }
    await e.prompt();
    const r = await e.userChoice;
    if (r.outcome === "accepted") { window.__bip = null; setModo(null); }
  };

  const passos =
    modo === "ios"
      ? ["Toque em Compartilhar, na barra do Safari", "Role e escolha Adicionar à Tela de Início", "Confirme em Adicionar"]
      : ["Abra o menu do navegador (⋮ ou ≡)", "Escolha Instalar aplicativo ou Adicionar à tela inicial", "Confirme em Instalar"];

  return (
    <div className="card dest" style={{ alignItems: "flex-start" }}>
      <div style={{ flex: 1 }}>
        <div className="t">Instalar na tela de início</div>
        <div className="d">Abre sem navegador, funciona sem internet e recebe o lembrete diário.</div>

        {comoFazer && (
          <ol className="nota" style={{ padding: "10px 0 0 18px", margin: 0 }}>
            {passos.map((p) => <li key={p} style={{ marginBottom: 4 }}>{p}</li>)}
          </ol>
        )}

        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button
            className="bt ativo"
            onClick={(e) => {
              e.stopPropagation();
              if (modo === "nativo") { void instalarNativo(); return; }
              setComoFazer((v) => !v);
            }}
          >
            {modo === "nativo" ? "Instalar" : comoFazer ? "Entendi" : "Como instalar"}
          </button>
          <button
            className="bt"
            onClick={(e) => {
              e.stopPropagation();
              setModo(null);
              try { localStorage.setItem(DISPENSADO, "1"); } catch {}
            }}
          >
            Agora não
          </button>
        </div>
      </div>
    </div>
  );
}
