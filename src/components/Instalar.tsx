"use client";
import { useEffect, useState } from "react";
import { DISPENSADO, useInstalar } from "@/hooks/useInstalar";

/** Convite de instalação no topo. Depois de dispensado, fica em Ajustes. */
export default function Instalar() {
  const { modo, instalado, instalar, passos } = useInstalar();
  const [dispensado, setDispensado] = useState(true);
  const [comoFazer, setComoFazer] = useState(false);

  useEffect(() => {
    try { setDispensado(localStorage.getItem(DISPENSADO) === "1"); } catch { setDispensado(false); }
  }, []);

  if (instalado || !modo || dispensado) return null;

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
          <button className="bt ativo" onClick={async (e) => {
            e.stopPropagation();
            if (modo === "nativo") { if (await instalar()) return; }
            setComoFazer((v) => !v);
          }}>
            {modo === "nativo" ? "Instalar" : comoFazer ? "Entendi" : "Como instalar"}
          </button>
          <button className="bt" onClick={(e) => {
            e.stopPropagation();
            setDispensado(true);
            try { localStorage.setItem(DISPENSADO, "1"); } catch {}
          }}>
            Agora não
          </button>
        </div>
      </div>
    </div>
  );
}
