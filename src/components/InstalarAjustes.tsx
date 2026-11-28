"use client";
import { useState } from "react";
import { useInstalar } from "@/hooks/useInstalar";

/** Mesma instalação, dentro de Ajustes — vale mesmo depois de "Agora não". */
export default function InstalarAjustes() {
  const { modo, instalado, instalar, passos } = useInstalar();
  const [comoFazer, setComoFazer] = useState(false);

  if (instalado)
    return (
      <div className="row">
        <div>App instalado<small>já está na sua tela de início</small></div>
        <span style={{ color: "var(--gold)" }}>✓</span>
      </div>
    );

  if (!modo) return null;

  return (
    <>
      <div className="row">
        <div>Instalar na tela de início<small>abre sem navegador e funciona sem internet</small></div>
        <button className="bt ativo" style={{ flex: "none", padding: "9px 14px" }}
          onClick={async () => {
            if (modo === "nativo") { if (await instalar()) return; }
            setComoFazer((v) => !v);
          }}>
          {modo === "nativo" ? "Instalar" : comoFazer ? "Entendi" : "Como"}
        </button>
      </div>
      {comoFazer && (
        <ol className="nota" style={{ padding: "0 0 8px 30px", margin: 0 }}>
          {passos.map((p) => <li key={p} style={{ marginBottom: 4 }}>{p}</li>)}
        </ol>
      )}
    </>
  );
}
