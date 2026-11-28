"use client";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { lerSala, EstadoSala } from "@/lib/grupoClient";

export default function Sala({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = use(params);
  const r = useRouter();
  const [s, setS] = useState<EstadoSala | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    let vivo = true;
    const puxar = async () => {
      const d = await lerSala(codigo);
      if (!vivo) return;
      if (!d) setErro("Sala não encontrada ou servidor sem banco.");
      else { setS(d); setErro(null); }
    };
    puxar();
    const t = setInterval(puxar, 10000);
    return () => { vivo = false; clearInterval(t); };
  }, [codigo]);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(`${location.origin}/grupo/${codigo}`);
      setCopiado(true); setTimeout(() => setCopiado(false), 1800);
    } catch {}
  };

  return (
    <div className="tela scroll">
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <button className="ico" onClick={() => r.push("/")} aria-label="voltar">‹</button>
        <div className="marca" style={{ fontSize: 26 }}>{s?.nome || "Sala"}</div>
      </div>

      {erro && <div className="nota" style={{ color: "#d98a6a" }}>{erro}</div>}

      <div className="codigo">{codigo.toUpperCase()}</div>
      <button className="card" onClick={copiar}>
        <div><div className="t">{copiado ? "Link copiado" : "Copiar link da sala"}</div>
          <div className="d">mande no WhatsApp para rezarem juntos</div></div>
        <div className="seta">⧉</div>
      </button>

      {s?.intencao && (
        <div className="lit"><h4>Intenção da sala</h4><p>{s.intencao}</p></div>
      )}

      <div className="streak" style={{ flexDirection: "column", alignItems: "stretch" }}>
        <div className="grupo-n">{s?.rezando ?? 0}</div>
        <div style={{ textAlign: "center", fontSize: 12, color: "var(--dim)", marginTop: 4 }}>
          {s?.rezando === 1 ? "pessoa rezando agora" : "pessoas rezando agora"}
        </div>
        {!!s?.rezando && (
          <>
            <div className="prog" style={{ marginTop: 16 }}>
              <i style={{ width: `${s.progresso}%` }} />
            </div>
            <div style={{ textAlign: "center", fontSize: 11, color: "#5d6675", marginTop: 8 }}>
              o grupo está em {s.progresso}% do terço · cerca de {s.avemarias} Ave-Marias
            </div>
          </>
        )}
      </div>

      <button className="card dest" onClick={() => r.push(`/rezar/terco?sala=${codigo.toUpperCase()}`)}>
        <div><div className="t">Rezar nesta sala</div><div className="d">sua presença aparece para o grupo</div></div>
        <div className="seta">›</div>
      </button>
      <div className="nota">A sala mostra quem está rezando nos últimos 60 segundos. Ninguém vê nomes nem precisa de conta.</div>
    </div>
  );
}
