"use client";
import { useEffect, useState } from "react";
import { mostraRetrospecto, retrospectoAdvento } from "@/lib/tempos";
import { compartilharAdvento } from "@/lib/card";
import { getHist } from "@/lib/store";

/** Aparece de 24/12 ao fim do tempo do Natal, fechando o ciclo do Advento. */
export default function Retrospecto() {
  const [d, setD] = useState<{ rezados: number; total: number } | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const hoje = new Date();
    if (!mostraRetrospecto(hoje)) return;
    const r = retrospectoAdvento(getHist(), hoje);
    if (r.rezados > 0) setD({ rezados: r.rezados, total: r.total });
  }, []);

  if (!d) return null;
  const pct = Math.round((d.rezados / Math.max(d.total, 1)) * 100);

  return (
    <>
      <div className="sect">Seu Advento</div>
      <div className="lit" style={{ borderColor: "var(--gold2)" }}>
        <h4>Feliz Natal</h4>
        <p>
          Você rezou <strong style={{ color: "var(--gold)" }}>{d.rezados}</strong> dos {d.total} dias
          deste Advento. {pct >= 80 ? "Caminhada inteira." : pct >= 40 ? "Bom caminho." : "Todo dia conta."}
        </p>
        <div className="prog" style={{ marginTop: 12, borderRadius: 2 }}>
          <i style={{ width: `${pct}%` }} />
        </div>
        <button className="card" style={{ marginTop: 14, marginBottom: 0 }}
          onClick={async () => {
            const r = await compartilharAdvento(d.rezados, d.total);
            setMsg(r === "baixado" ? "Imagem salva" : r === "erro" ? "Não deu" : "");
            setTimeout(() => setMsg(""), 2500);
          }}>
          <div><div className="t">Compartilhar</div><div className="d">{msg || "card com as quatro velas"}</div></div>
          <div className="seta">⤴</div>
        </button>
      </div>
    </>
  );
}
