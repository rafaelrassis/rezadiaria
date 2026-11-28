"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { criarSala } from "@/lib/grupoClient";

export default function Grupo() {
  const r = useRouter();
  const [nome, setNome] = useState("");
  const [intencao, setIntencao] = useState("");
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const criar = async () => {
    setOcupado(true); setErro(null);
    const c = await criarSala(nome, intencao);
    setOcupado(false);
    if (!c) { setErro("O servidor não tem banco configurado. Veja o README."); return; }
    r.push(`/grupo/${c}`);
  };

  return (
    <div className="tela scroll">
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
        <button className="ico" onClick={() => r.push("/")} aria-label="voltar">‹</button>
        <div className="marca" style={{ fontSize: 28 }}>Rezar em <em>grupo</em></div>
      </div>

      <div className="sect">Entrar numa sala</div>
      <div className="int">
        <label>Código</label>
        <input value={codigo} placeholder="ABCDE" maxLength={5}
          onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
      </div>
      <button className="card" disabled={codigo.length < 5} style={{ opacity: codigo.length < 5 ? 0.45 : 1 }}
        onClick={() => r.push(`/grupo/${codigo}`)}>
        <div><div className="t">Entrar</div><div className="d">rezar junto com quem já está na sala</div></div>
        <div className="seta">›</div>
      </button>

      <div className="sect">Criar uma sala</div>
      <div className="int">
        <label>Nome (opcional)</label>
        <input value={nome} placeholder="Família Assis" maxLength={60} onChange={(e) => setNome(e.target.value)} />
      </div>
      <div className="int">
        <label>Intenção (opcional)</label>
        <input value={intencao} placeholder="pela saúde do vô" maxLength={140} onChange={(e) => setIntencao(e.target.value)} />
      </div>
      <button className="card dest" onClick={criar} disabled={ocupado}>
        <div><div className="t">{ocupado ? "Criando..." : "Criar sala"}</div><div className="d">você recebe um código de 5 letras para compartilhar</div></div>
        <div className="seta">+</div>
      </button>
      {erro && <div className="nota" style={{ color: "#d98a6a" }}>{erro}</div>}
    </div>
  );
}
