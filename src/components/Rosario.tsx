"use client";
import { Passo } from "@/lib/passos";

/**
 * Rosário desenhado: a coroa de 5 dezenas (50 contas pequenas + 5 grandes)
 * e o pendente (cruz, 1 grande, 3 pequenas, 1 grande). A conta da vez acende.
 *
 * Posições do pendente: 0 cruz · 1 Creio · 2-4 as três Ave-Marias · 5 Glória
 * Coroa: 6 em diante, em grupos de 11 (1 Pai-Nosso + 10 Ave-Marias).
 */
export function posicaoNoRosario(p: Passo | undefined): number {
  if (!p) return -1;
  if (p.x === "sinal") return 0;
  if (p.x === "credo") return 1;
  // orações iniciais: as três Ave-Marias e o Glória do pendente
  if (p.x === "ave" && !p.dez && p.tot === 3) return 1 + (p.n ?? 1);
  if (p.x === "gloria" && !p.dez) return 5;
  if (p.x === "pai" && !p.dez) return 1; // Pai-Nosso inicial fica na conta do Creio

  const dez = p.dez ?? 0;
  if (!dez) return -1;
  const base = 6 + (dez - 1) * 11;
  if (p.x === "pai") return base;
  if (p.x === "ave") return base + (p.n ?? 1);
  if (p.x === "gloria" || p.x === "fatima") return base + 10;
  return -1;
}

const R = 86;          // raio da coroa
const CX = 100, CY = 108;

/** Pontos das 55 contas da coroa, começando no alto e girando no sentido horário. */
function pontosCoroa() {
  const pts: { x: number; y: number; grande: boolean; i: number }[] = [];
  const total = 55;
  for (let k = 0; k < total; k++) {
    // a cada 11 contas, a primeira é o Pai-Nosso (grande)
    const grande = k % 11 === 0;
    const a = (k / total) * Math.PI * 2 - Math.PI / 2;
    pts.push({ x: CX + R * Math.cos(a), y: CY + R * Math.sin(a), grande, i: 6 + k });
  }
  return pts;
}

export default function Rosario({ passo, compacto = false }: { passo?: Passo; compacto?: boolean }) {
  const pos = posicaoNoRosario(passo);
  const coroa = pontosCoroa();
  const ouro = "#d9b26a", apagado = "#2a3444";
  const cor = (i: number) => (i === pos ? ouro : i < pos ? "#7a6336" : apagado);
  const brilho = (i: number) => (i === pos ? `drop-shadow(0 0 5px ${ouro})` : "none");

  // pendente: desce do ponto de baixo da coroa
  const py = CY + R;
  const pend = [
    { i: 5, y: py + 18, grande: false },
    { i: 4, y: py + 34, grande: false },
    { i: 3, y: py + 48, grande: false },
    { i: 2, y: py + 62, grande: false },
    { i: 1, y: py + 80, grande: true },
  ];

  return (
    <svg viewBox="0 0 200 290" width={compacto ? 132 : 188} role="img"
      aria-label="Rosário com a conta atual destacada" style={{ display: "block", margin: "0 auto" }}>
      {/* fio da coroa */}
      <circle cx={CX} cy={CY} r={R} fill="none" stroke="#1e2733" strokeWidth="1.5" />
      {/* fio do pendente */}
      <line x1={CX} y1={py} x2={CX} y2={py + 88} stroke="#1e2733" strokeWidth="1.5" />

      {coroa.map((c) => (
        <circle key={c.i} cx={c.x} cy={c.y} r={c.grande ? 4.6 : 3.1}
          fill={cor(c.i)} style={{ filter: brilho(c.i), transition: "fill .2s" }} />
      ))}

      {pend.map((c) => (
        <circle key={c.i} cx={CX} cy={c.y} r={c.grande ? 4.6 : 3.1}
          fill={cor(c.i)} style={{ filter: brilho(c.i), transition: "fill .2s" }} />
      ))}

      {/* cruz */}
      <g style={{ filter: brilho(0), transition: "fill .2s" }}>
        <rect x={CX - 1.8} y={py + 90} width="3.6" height="22" rx="1.4" fill={cor(0)} />
        <rect x={CX - 8} y={py + 96} width="16" height="3.6" rx="1.4" fill={cor(0)} />
      </g>
    </svg>
  );
}
