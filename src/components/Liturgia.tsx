"use client";
import { useEffect, useState } from "react";

type Lit = { data: string; liturgia?: string; cor?: string; evangelho?: { referencia?: string; texto?: string }; erro?: string };

export default function Liturgia() {
  const [l, setL] = useState<Lit | null>(null);

  useEffect(() => {
    fetch("/api/liturgia").then((r) => r.json()).then(setL).catch(() => {});
  }, []);

  if (!l || l.erro || !l.evangelho?.referencia) return null;

  return (
    <>
      <div className="sect">Evangelho de hoje</div>
      <div className="lit">
        <h4>{l.liturgia ?? "Liturgia diária"}</h4>
        {l.evangelho.texto && <p>{l.evangelho.texto}</p>}
        <div className="ref">
          {l.evangelho.referencia}
          {l.cor ? ` · cor ${l.cor}` : ""}
        </div>
      </div>
    </>
  );
}
