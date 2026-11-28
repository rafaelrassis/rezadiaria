"use client";
import { useEffect, useRef } from "react";

type Sentinel = { release: () => Promise<void>; released: boolean };

export function useWakeLock(ativo: boolean) {
  const ref = useRef<Sentinel | null>(null);

  useEffect(() => {
    let vivo = true;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<Sentinel> } };

    const pedir = async () => {
      if (!ativo || !nav.wakeLock || ref.current) return;
      try {
        const s = await nav.wakeLock.request("screen");
        if (!vivo) { s.release().catch(() => {}); return; }
        ref.current = s;
      } catch {}
    };
    const soltar = () => {
      ref.current?.release().catch(() => {});
      ref.current = null;
    };
    const onVis = () => { if (document.visibilityState === "visible") pedir(); };

    if (ativo) pedir(); else soltar();
    document.addEventListener("visibilitychange", onVis);
    return () => { vivo = false; document.removeEventListener("visibilitychange", onVis); soltar(); };
  }, [ativo]);
}
