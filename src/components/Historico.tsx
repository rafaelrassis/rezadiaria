"use client";
import { useEffect, useState } from "react";
import { getRegistro, horaPreferida, marcos, porDevocao, totalAves, Marco } from "@/lib/store";
import { nomeDevocao } from "@/lib/passos";
import type { Devocao } from "@/lib/passos";
import type { Conjunto } from "@/lib/oracoes";

/** Totais da caminhada: Ave-Marias de sempre, devoções mais rezadas e o próximo marco. */
export default function Historico({ diasSeguidos }: { diasSeguidos: number }) {
  const [aves, setAves] = useState(0);
  const [devs, setDevs] = useState<{ dev: string; n: number }[]>([]);
  const [ms, setMs] = useState<Marco[]>([]);
  const [hp, setHp] = useState<{ hora: number; n: number; total: number } | null>(null);

  useEffect(() => {
    const r = getRegistro();
    const a = totalAves(r);
    setAves(a);
    setDevs(porDevocao(r).slice(0, 4));
    setMs(marcos(diasSeguidos, a));
    setHp(horaPreferida(r));
  }, [diasSeguidos]);

  if (!aves && !devs.length) return null;

  return (
    <>
      <div className="sect">Sua caminhada</div>

      {aves > 0 && (
        <div className="lit">
          <h4>Ave-Marias rezadas</h4>
          <p style={{ fontSize: 34, color: "var(--gold)" }}>{aves.toLocaleString("pt-BR")}</p>
          <div className="ref">desde que você começou a usar o app</div>
        </div>
      )}

      {ms.map((m) => {
        const pct = Math.min(100, Math.round((m.atual / m.alvo) * 100));
        return (
          <div className="lit" key={m.nome}>
            <h4>Próximo marco</h4>
            <p>{m.nome}</p>
            <div className="prog" style={{ marginTop: 10, borderRadius: 2 }}>
              <i style={{ width: `${pct}%` }} />
            </div>
            <div className="ref">
              {m.atual.toLocaleString("pt-BR")} de {m.alvo.toLocaleString("pt-BR")} ·
              faltam {(m.alvo - m.atual).toLocaleString("pt-BR")}
            </div>
          </div>
        );
      })}

      {hp && (
        <div className="lit">
          <h4>A sua hora</h4>
          <p style={{ fontSize: 28, color: "var(--gold)" }}>por volta das {hp.hora}h</p>
          <div className="ref">{hp.n} das suas últimas {hp.total} rezas começaram nesse horário</div>
        </div>
      )}

      {devs.length > 1 && (
        <div className="lit">
          <h4>O que você mais reza</h4>
          {devs.map((d) => (
            <div key={d.dev} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", fontSize: 14 }}>
              <span>{nomeDevocao(d.dev as Devocao, "gloriosos" as Conjunto)}</span>
              <span style={{ color: "var(--gold)" }}>{d.n}×</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
