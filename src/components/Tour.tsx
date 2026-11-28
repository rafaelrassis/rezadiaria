"use client";
import { useCallback, useEffect, useState } from "react";

export type PassoTour = {
  /** elemento destacado, por data-tour. Sem alvo, o passo é centralizado. */
  alvo?: string;
  titulo: string;
  texto: string;
};

type Caixa = { top: number; left: number; width: number; height: number };

const VISTO = (id: string) => `terco_tour_${id}`;
export const jaViu = (id: string) => {
  try { return localStorage.getItem(VISTO(id)) === "1"; } catch { return false; }
};
export const marcarVisto = (id: string) => {
  try { localStorage.setItem(VISTO(id), "1"); } catch {}
};
export const esquecerTours = () => {
  try { ["inicio", "rezo"].forEach((i) => localStorage.removeItem(VISTO(i))); } catch {}
};

export default function Tour({
  id, passos, aberto, aoFechar,
}: { id: string; passos: PassoTour[]; aberto: boolean; aoFechar: () => void }) {
  const [n, setN] = useState(0);
  const [caixa, setCaixa] = useState<Caixa | null>(null);
  const [passosReais, setPassosReais] = useState<PassoTour[]>([]);

  // descarta passos cujo alvo não está na tela (ex.: cards sazonais fora do tempo)
  useEffect(() => {
    if (!aberto) return;
    const t = setTimeout(() => {
      setPassosReais(passos.filter((p) => !p.alvo || document.querySelector(`[data-tour="${p.alvo}"]`)));
      setN(0);
    }, 240);
    return () => clearTimeout(t);
  }, [aberto, passos]);

  const medir = useCallback(() => {
    const p = passosReais[n];
    if (!p) return;
    if (!p.alvo) { setCaixa(null); return; }
    const el = document.querySelector(`[data-tour="${p.alvo}"]`);
    if (!el) { setCaixa(null); return; }
    const r = el.getBoundingClientRect();
    setCaixa({ top: r.top - 6, left: r.left - 6, width: r.width + 12, height: r.height + 12 });
  }, [n, passosReais]);

  // leva o alvo para a tela antes de medir
  useEffect(() => {
    if (!aberto || !passosReais.length) return;
    const p = passosReais[n];
    const el = p?.alvo ? document.querySelector(`[data-tour="${p.alvo}"]`) : null;
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    const t = setTimeout(medir, el ? 360 : 0);
    return () => clearTimeout(t);
  }, [aberto, n, passosReais, medir]);

  useEffect(() => {
    if (!aberto) return;
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir, true);
    return () => {
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", medir, true);
    };
  }, [aberto, medir]);

  useEffect(() => {
    if (!aberto) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar();
      if (e.key === "ArrowRight" || e.key === "Enter") proximo();
      if (e.key === "ArrowLeft") setN((v) => Math.max(0, v - 1));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  if (!aberto || !passosReais.length) return null;
  const p = passosReais[n];
  const ultimo = n === passosReais.length - 1;

  function fechar() { marcarVisto(id); aoFechar(); }
  function proximo() { if (ultimo) fechar(); else setN((v) => v + 1); }

  // a explicação vai abaixo do alvo, ou acima se não couber
  const altura = typeof window !== "undefined" ? window.innerHeight : 800;
  const abaixo = !caixa || caixa.top + caixa.height < altura * 0.55;
  const estiloBalao: React.CSSProperties = caixa
    ? abaixo
      ? { top: caixa.top + caixa.height + 14 }
      : { bottom: altura - caixa.top + 14 }
    : { top: "50%", transform: "translateY(-50%)" };

  return (
    <div className="tour" onClick={proximo}>
      {caixa && (
        <div
          className="tour-foco"
          style={{ top: caixa.top, left: caixa.left, width: caixa.width, height: caixa.height }}
        />
      )}

      <div className="tour-balao" style={estiloBalao} onClick={(e) => e.stopPropagation()}>
        <div className="tour-passo">{n + 1} de {passosReais.length}</div>
        <div className="tour-tit">{p.titulo}</div>
        <div className="tour-txt">{p.texto}</div>
        <div className="tour-bts">
          <button className="bt" onClick={fechar}>Pular</button>
          {n > 0 && <button className="bt" onClick={() => setN((v) => v - 1)}>Voltar</button>}
          <button className="bt ativo" onClick={proximo}>{ultimo ? "Entendi" : "Próximo"}</button>
        </div>
      </div>
    </div>
  );
}
