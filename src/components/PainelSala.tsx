"use client";
import type { SemanaDoPainel } from "@/lib/grupoClient";

/**
 * Oito semanas da sala em barras. SVG escrito à mão porque o app não carrega
 * biblioteca de gráfico para desenhar oito retângulos — e porque assim ele
 * herda a paleta do tema sem configuração.
 *
 * A barra é o número de dias com reza (0 a 7); o ponto dourado em cima marca
 * as semanas em que alguém puxou o terço em voz.
 */
export default function PainelSala({ semanas }: { semanas: SemanaDoPainel[] }) {
  if (!semanas.length) return null;

  const L = 320, A = 120, pad = 18;
  const larg = (L - pad * 2) / semanas.length;
  const alvo = 7; // dias da semana: a barra cheia é a semana inteira rezada
  const total = semanas.reduce((n, s) => n + s.rezas, 0);
  const conducoes = semanas.reduce((n, s) => n + s.conducoes, 0);

  const rotulo = (inicio: string) => {
    const [, m, d] = inicio.split("-");
    return `${d}/${m}`;
  };

  return (
    <>
      <svg viewBox={`0 0 ${L} ${A}`} width="100%" role="img"
        aria-label={`Dias de reza por semana nas últimas ${semanas.length} semanas`}>
        {/* linha da semana cheia */}
        <line x1={pad} y1={22} x2={L - pad} y2={22} stroke="var(--linha, #2a3444)" strokeDasharray="3 4" />
        {semanas.map((s, k) => {
          const h = Math.round(((A - 44) * Math.min(s.dias, alvo)) / alvo);
          const x = pad + k * larg + larg * 0.18;
          const w = larg * 0.64;
          const y = A - 26 - h;
          const ultima = k === semanas.length - 1;
          return (
            <g key={s.inicio}>
              {s.dias > 0 && (
                <rect x={x} y={y} width={w} height={h} rx={3}
                  fill={ultima ? "var(--ouro, #d9b26a)" : "var(--dim, #5d6675)"} />
              )}
              {s.conducoes > 0 && (
                <circle cx={x + w / 2} cy={Math.max(14, y - 7)} r={3} fill="var(--ouro, #d9b26a)" />
              )}
              <text x={x + w / 2} y={A - 10} textAnchor="middle" fontSize="9"
                fill="var(--dim, #5d6675)">{rotulo(s.inicio)}</text>
            </g>
          );
        })}
      </svg>
      <div className="nota" style={{ marginTop: -4 }}>
        {total} {total === 1 ? "reza" : "rezas"} nas últimas {semanas.length} semanas
        {conducoes ? ` · ${conducoes} ${conducoes === 1 ? "terço puxado" : "terços puxados"} em voz` : ""}
        {" · "}a linha pontilhada é a semana inteira rezada.
      </div>
    </>
  );
}
