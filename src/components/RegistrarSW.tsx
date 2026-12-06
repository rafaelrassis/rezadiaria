"use client";
import { useEffect } from "react";

/**
 * O build entra na URL do sw para que cada deploy registre um worker novo
 * (o navegador compara a URL e os bytes) e o cache antigo seja descartado
 * no `activate`.
 */
/** De quanto em quanto tempo este aparelho empurra o relógio das rotinas. */
const PULSO_MS = 10 * 60_000;
const CHAVE = "terco_pulso";

/**
 * Pulso: avisa o servidor que alguém está com o app aberto.
 *
 * Existe porque o cron é externo e atrasa — e quem decide se um aviso atrasado
 * ainda vale é o servidor, não esta tela. Dez minutos de folga por aparelho
 * para não virar uma chamada por navegação.
 */
function pulsar() {
  try {
    const ultimo = Number(localStorage.getItem(CHAVE) ?? 0);
    if (Date.now() - ultimo < PULSO_MS) return;
    localStorage.setItem(CHAVE, String(Date.now()));
  } catch { /* sem localStorage: pulsa uma vez e pronto */ }
  fetch("/api/pulso", { cache: "no-store", keepalive: true }).catch(() => {});
}

export default function RegistrarSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      const v = process.env.NEXT_PUBLIC_BUILD || "dev";
      navigator.serviceWorker.register(`/sw.js?v=${encodeURIComponent(v)}`).catch(() => {});
    }
    // não atrasa a primeira tela: o pulso sai depois que a página assentou
    const t = setTimeout(pulsar, 2500);
    const aoVoltar = () => { if (document.visibilityState === "visible") pulsar(); };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", aoVoltar); };
  }, []);
  return null;
}
