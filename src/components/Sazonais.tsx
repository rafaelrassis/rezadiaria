"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { diaDoAdvento, diaNovenaNatal, semanaDoAdvento, tempoDe, ehFinados, ehMesDeMaria, ehSextaDaQuaresma } from "@/lib/tempos";
import { VELAS, diaAdventoDe } from "@/lib/advento";

/** Mostra só o que é do tempo: Advento, Novena de Natal, Via Sacra, Mês de Maria, Finados. */
export default function Sazonais() {
  const r = useRouter();
  const [hoje, setHoje] = useState<Date | null>(null);
  useEffect(() => setHoje(new Date()), []);
  if (!hoje) return null;

  const adv = diaDoAdvento(hoje);
  const sem = semanaDoAdvento(hoje);
  const nat = diaNovenaNatal(hoje);
  const cards: React.ReactNode[] = [];

  if (nat !== null) {
    cards.push(
      <button key="nn" className="card dest" onClick={() => r.push("/rezar/novena-natal")}>
        <div><div className="t">Novena de Natal</div><div className="d">{nat}º dia de 9 · até 24 de dezembro</div></div>
        <div className="seta">›</div>
      </button>
    );
  }

  if (adv !== null && sem !== null) {
    const d = diaAdventoDe(adv);
    cards.push(
      <button key="adv" className="card dest" onClick={() => r.push("/rezar/advento")}>
        <div style={{ flex: 1 }}>
          <div className="t">Advento · {d.titulo}</div>
          <div className="d">{sem}ª semana — vela da {VELAS[sem - 1].nome}</div>
          <div style={{ display: "flex", gap: 7, marginTop: 9 }}>
            {VELAS.map((v, k) => (
              <span key={k} style={{
                width: 11, height: 11, borderRadius: "50%",
                background: k < sem ? v.cor : "#262f3c",
                boxShadow: k === sem - 1 ? `0 0 0 4px ${v.cor}33` : "none",
                display: "block",
              }} />
            ))}
          </div>
        </div>
        <div className="seta">›</div>
      </button>
    );
  }

  if (ehSextaDaQuaresma(hoje) || tempoDe(hoje) === "quaresma") {
    cards.push(
      <button key="vs" className="card dest" onClick={() => r.push("/rezar/viasacra")}>
        <div><div className="t">Via Sacra</div><div className="d">14 estações · tempo da Quaresma</div></div>
        <div className="seta">›</div>
      </button>
    );
  }

  if (ehMesDeMaria(hoje)) {
    cards.push(
      <button key="mm" className="card dest" onClick={() => r.push("/rezar/maria")}>
        <div><div className="t">Mês de Maria</div><div className="d">Dia {hoje.getDate()} de 31</div></div>
        <div className="seta">›</div>
      </button>
    );
  }

  if (ehFinados(hoje)) {
    cards.push(
      <button key="fn" className="card dest" onClick={() => r.push("/rezar/finados")}>
        <div><div className="t">Oração pelos falecidos</div><div className="d">Oitavário de Finados · dia {hoje.getDate()} de 8</div></div>
        <div className="seta">›</div>
      </button>
    );
  }

  if (!cards.length) return null;
  return <>{cards}</>;
}
