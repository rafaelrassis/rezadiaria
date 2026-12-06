"use client";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ouvirSala, atualizarSala, lerChave, guardarChave, EstadoSala } from "@/lib/grupoClient";
import Circulo from "@/components/Circulo";

export default function Sala({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = use(params);
  const r = useRouter();
  const [s, setS] = useState<EstadoSala | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  // edição da intenção do dia (sala fixa de paróquia)
  const [editando, setEditando] = useState(false);
  const [chave, setChave] = useState("");
  const [rascunho, setRascunho] = useState("");
  const [aviso, setAviso] = useState("");
  const [salvando, setSalvando] = useState(false);
  // cada mudança vinda do SSE manda o círculo reler membros, rezas e pedidos
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    setChave(lerChave(codigo));
    const parar = ouvirSala(
      codigo,
      (d) => { setS(d); setErro(null); setVersao((v) => v + 1); },
      () => setErro("Sala não encontrada ou servidor sem banco."),
    );
    return parar;
  }, [codigo]);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(`${location.origin}/grupo/${codigo.toUpperCase()}`);
      setCopiado(true); setTimeout(() => setCopiado(false), 1800);
    } catch {}
  };

  const salvarIntencao = async () => {
    setSalvando(true); setAviso("");
    const res = await atualizarSala(codigo, chave.trim(), { intencao: rascunho });
    setSalvando(false);
    if (res.ok) {
      guardarChave(codigo, chave.trim());
      setS(res.sala); setEditando(false); setAviso("Intenção do dia publicada.");
      setTimeout(() => setAviso(""), 2500);
    } else {
      setAviso(res.erro === "chave" ? "Chave incorreta." : "Não deu para salvar agora.");
    }
  };

  return (
    <div className="tela scroll">
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <button className="ico" onClick={() => r.push("/")} aria-label="voltar">‹</button>
        <div className="marca" style={{ fontSize: 26 }}>{s?.nome || "Sala"}</div>
      </div>

      {erro && <div className="nota" style={{ color: "#d98a6a" }}>{erro}</div>}

      <div className="codigo">{codigo.toUpperCase()}</div>
      {s?.fixa && <div className="nota" style={{ marginTop: -6 }}>Sala fixa — o código não muda, a intenção é trocada todo dia.</div>}
      {s?.privada && <div className="nota" style={{ marginTop: -6 }}>Sala do grupo — só entra quem recebe o link.</div>}
      <button className="card" onClick={copiar}>
        <div><div className="t">{copiado ? "Link copiado" : "Copiar link da sala"}</div>
          <div className="d">mande no WhatsApp para rezarem juntos</div></div>
        <div className="seta">⧉</div>
      </button>

      {s?.intencao && !editando && (
        <div className="lit"><h4>Intenção da sala</h4><p>{s.intencao}</p></div>
      )}

      {s?.privada && <Circulo codigo={codigo} recarregar={versao} puxada={s.puxada} />}

      {s?.fixa && !editando && (
        <button className="card" onClick={() => { setRascunho(s.intencao ?? ""); setEditando(true); }}>
          <div><div className="t">Trocar a intenção do dia</div>
            <div className="d">só quem tem a chave da sala</div></div>
          <div className="seta">✎</div>
        </button>
      )}

      {editando && (
        <>
          <div className="sect">Intenção do dia</div>
          <div className="int">
            <label>Intenção</label>
            <input value={rascunho} maxLength={140} placeholder="pelas famílias da paróquia"
              onChange={(e) => setRascunho(e.target.value)} />
          </div>
          <div className="int">
            <label>Chave da sala</label>
            <input value={chave} placeholder="cole a chave recebida ao criar"
              onChange={(e) => setChave(e.target.value)} />
          </div>
          <button className="card dest" onClick={salvarIntencao} disabled={salvando || !chave.trim()}>
            <div><div className="t">{salvando ? "Publicando..." : "Publicar"}</div>
              <div className="d">todos na sala passam a ver em segundos</div></div>
            <div className="seta">✓</div>
          </button>
          <button className="card" onClick={() => { setEditando(false); setAviso(""); }}>
            <div><div className="t">Cancelar</div></div><div className="seta">×</div>
          </button>
        </>
      )}
      {aviso && <div className="nota">{aviso}</div>}

      {!s?.privada && (
      <>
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
      <div className="nota">A sala mostra quem está rezando nos últimos 60 segundos e atualiza em tempo real. Ninguém vê nomes nem precisa de conta.</div>
      </>
      )}

      {s?.privada && !!s.rezando && (
        <div className="nota">{s.rezando} {s.rezando === 1 ? "pessoa está" : "pessoas estão"} rezando neste minuto · {s.progresso}% do terço.</div>
      )}
    </div>
  );
}
