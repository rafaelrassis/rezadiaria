"use client";
import { useEffect, useState } from "react";

type PromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISPENSADO = "terco_instalar_dispensado";

/** Convite para instalar o app na tela de início. Some depois de instalado. */
export default function Instalar() {
  const [evt, setEvt] = useState<PromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [mostra, setMostra] = useState(false);
  const [comoIos, setComoIos] = useState(false);

  useEffect(() => {
    // já está instalado? então não convida
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) return;

    let dispensado = false;
    try { dispensado = localStorage.getItem(DISPENSADO) === "1"; } catch {}
    if (dispensado) return;

    const ua = navigator.userAgent;
    const ehIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const ehSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (ehIos && ehSafari) { setIos(true); setMostra(true); }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as PromptEvent);
      setMostra(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", () => setMostra(false));
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const dispensar = () => {
    setMostra(false);
    try { localStorage.setItem(DISPENSADO, "1"); } catch {}
  };

  if (!mostra) return null;

  return (
    <>
      <div className="card dest" style={{ alignItems: "flex-start" }}>
        <div style={{ flex: 1 }}>
          <div className="t">Instalar na tela de início</div>
          <div className="d">
            Abre sem navegador, funciona sem internet e recebe o lembrete diário.
          </div>

          {comoIos && (
            <div className="nota" style={{ padding: "10px 0 0" }}>
              1. Toque em <strong>Compartilhar</strong> na barra do Safari<br />
              2. Role e escolha <strong>Adicionar à Tela de Início</strong><br />
              3. Confirme em <strong>Adicionar</strong>
            </div>
          )}

          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button
              className="bt ativo"
              onClick={async (e) => {
                e.stopPropagation();
                if (ios) { setComoIos((v) => !v); return; }
                if (!evt) return;
                await evt.prompt();
                const r = await evt.userChoice;
                if (r.outcome === "accepted") setMostra(false);
              }}
            >
              {ios ? (comoIos ? "Entendi" : "Como instalar") : "Instalar"}
            </button>
            <button className="bt" onClick={(e) => { e.stopPropagation(); dispensar(); }}>
              Agora não
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
