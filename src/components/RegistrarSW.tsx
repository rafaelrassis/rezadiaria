"use client";
import { useEffect } from "react";

/**
 * O build entra na URL do sw para que cada deploy registre um worker novo
 * (o navegador compara a URL e os bytes) e o cache antigo seja descartado
 * no `activate`.
 */
export default function RegistrarSW() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const v = process.env.NEXT_PUBLIC_BUILD || "dev";
    navigator.serviceWorker.register(`/sw.js?v=${encodeURIComponent(v)}`).catch(() => {});
  }, []);
  return null;
}
