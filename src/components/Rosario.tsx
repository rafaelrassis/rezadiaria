"use client";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Passo } from "@/lib/passos";

/**
 * Rosário desenhado: a coroa de 5 dezenas (50 contas pequenas + 5 grandes)
 * e o pendente (cruz, Creio, três Ave-Marias, Glória). A conta da vez acende.
 *
 * Posições: 0 cruz · 1 Creio/Pai-Nosso inicial · 2-4 as três Ave-Marias ·
 * 5 Glória · 6 em diante a coroa, em grupos de 11 (1 Pai-Nosso + 10 Ave-Marias).
 *
 * Dá para rezar arrastando o dedo pelas contas, como num rosário de verdade.
 */
export function posicaoNoRosario(p: Passo | undefined): number {
  if (!p) return -1;
  if (p.x === "sinal") return 0;
  if (p.x === "credo") return 1;
  if (p.x === "ave" && !p.dez && p.tot === 3) return 1 + (p.n ?? 1);
  if (p.x === "gloria" && !p.dez) return 5;
  if (p.x === "pai" && !p.dez) return 1;

  const dez = p.dez ?? 0;
  if (!dez) return -1;
  const base = 6 + (dez - 1) * 11;
  if (p.x === "pai") return base;
  if (p.x === "ave") return base + (p.n ?? 1);
  if (p.x === "gloria" || p.x === "fatima") return base + 10;
  return -1;
}

const R = 86, CX = 100, CY = 108;
const PY = CY + R;
const ALTURA = 310;
const ALCANCE = 11; // contas à frente que o dedo alcança: a primeira e a última são vizinhas
const RAIO_TOQUE = 19; // tolerância do dedo, em unidades do viewBox

type Conta = { i: number; x: number; y: number; grande: boolean };

function montarContas(): Conta[] {
  const cs: Conta[] = [];
  // pendente, da cruz para cima
  cs.push({ i: 0, x: CX, y: PY + 100, grande: false });          // cruz
  cs.push({ i: 1, x: CX, y: PY + 80, grande: true });            // Creio
  cs.push({ i: 2, x: CX, y: PY + 62, grande: false });
  cs.push({ i: 3, x: CX, y: PY + 48, grande: false });
  cs.push({ i: 4, x: CX, y: PY + 34, grande: false });
  cs.push({ i: 5, x: CX, y: PY + 18, grande: false });            // Glória
  // coroa: 55 contas, Pai-Nosso a cada 11; começa embaixo, onde o pendente se une, e sobe pela direita
  for (let k = 0; k < 55; k++) {
    const a = Math.PI / 2 - (k / 55) * Math.PI * 2;
    cs.push({ i: 6 + k, x: CX + R * Math.cos(a), y: CY + R * Math.sin(a), grande: k % 11 === 0 });
  }
  return cs;
}

export default function Rosario({
  passo, compacto = false, onConta,
}: {
  passo?: Passo;
  compacto?: boolean;
  /** chamado quando o dedo chega numa conta à frente da atual */
  onConta?: (n: number) => void;
}) {
  const pos = posicaoNoRosario(passo);
  // trecho em curso (a dezena, ou o pendente), para ver de relance quantas faltam;
  // no anúncio do mistério não há conta, mas a dezena já é conhecida
  const dezAtual = passo?.dez ?? 0;
  const [ini, fim] = dezAtual ? [6 + (dezAtual - 1) * 11, 5 + dezAtual * 11] : pos >= 0 ? [1, 5] : [0, -1];
  // sem conta própria (anúncio, canto), o que já foi rezado continua aceso
  const rezadas = pos >= 0 ? pos : passo?.x === "canto" ? fim + 1 : dezAtual ? ini : -1;
  const contas = useMemo(montarContas, []);
  const svgRef = useRef<SVGSVGElement>(null);
  const ultima = useRef(-1);
  const arrastando = useRef(false);
  // anúncio do mistério não tem conta (pos -1): vale a última conhecida
  const ultimaPos = useRef(-1);
  useEffect(() => { if (pos >= 0) ultimaPos.current = pos; }, [pos]);

  const contaSob = useCallback(
    (cx: number, cy: number): number => {
      const el = svgRef.current;
      if (!el) return -1;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return -1;
      // converte a tela para o viewBox (200 x ALTURA)
      const x = ((cx - r.left) / r.width) * 200;
      const y = ((cy - r.top) / r.height) * ALTURA;
      let achada = -1, menor = RAIO_TOQUE;
      const ref = ultimaPos.current;
      for (const c of contas) {
        if (ref >= 0 && c.i > ref + ALCANCE) continue;
        const d = Math.hypot(c.x - x, c.y - y);
        if (d < menor) { menor = d; achada = c.i; }
      }
      return achada;
    },
    [contas]
  );

  const mover = useCallback(
    (cx: number, cy: number) => {
      if (!onConta) return;
      const n = contaSob(cx, cy);
      // só avança, e nunca duas vezes na mesma conta
      if (n < 0 || n === ultima.current || n <= pos) return;
      ultima.current = n;
      onConta(n);
    },
    [contaSob, onConta, pos]
  );

  const interativo = !!onConta;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 200 ${ALTURA}`}
      width={compacto ? 132 : 188}
      role="img"
      aria-label="Rosário. Arraste o dedo pelas contas para rezar."
      style={{ display: "block", margin: "0 auto", touchAction: interativo ? "none" : undefined }}
      onPointerDown={(e) => {
        if (!interativo) return;
        arrastando.current = true;
        ultima.current = -1;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        mover(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => { if (arrastando.current) mover(e.clientX, e.clientY); }}
      onPointerUp={() => { arrastando.current = false; ultima.current = -1; }}
      onPointerCancel={() => { arrastando.current = false; ultima.current = -1; }}
      onClick={(e) => e.stopPropagation()}
    >
      <circle cx={CX} cy={CY} r={R} fill="none" stroke="#1e2733" strokeWidth="1.5" />
      <line x1={CX} y1={PY} x2={CX} y2={PY + 88} stroke="#1e2733" strokeWidth="1.5" />

      {contas.filter((c) => c.i > 0).map((c) => {
        const atual = c.i === pos;
        const naVez = c.i >= ini && c.i <= fim;
        return (
          <circle
            key={c.i}
            cx={c.x}
            cy={c.y}
            r={(c.grande ? 4.6 : 3.1) + (naVez ? 0.5 : 0)}
            fill={atual ? "#d9b26a" : c.i < rezadas ? "#7a6336" : naVez ? "var(--conta-vez)" : "var(--conta)"}
            style={{ filter: atual ? "drop-shadow(0 0 5px #d9b26a)" : "none", transition: "fill .2s" }}
          />
        );
      })}

      {/* cruz */}
      <g style={{ filter: pos === 0 ? "drop-shadow(0 0 5px #d9b26a)" : "none" }}>
        <rect x={CX - 1.8} y={PY + 90} width="3.6" height="22" rx="1.4"
          fill={pos === 0 ? "#d9b26a" : rezadas > 0 ? "#7a6336" : "var(--conta)"} />
        <rect x={CX - 8} y={PY + 96} width="16" height="3.6" rx="1.4"
          fill={pos === 0 ? "#d9b26a" : rezadas > 0 ? "#7a6336" : "var(--conta)"} />
      </g>

      {/* alvo maior do dedo, invisível, para o arraste pegar bem */}
      {interativo && contas.map((c) => (
        <circle key={`h${c.i}`} cx={c.x} cy={c.y} r={9} fill="transparent" />
      ))}
    </svg>
  );
}
