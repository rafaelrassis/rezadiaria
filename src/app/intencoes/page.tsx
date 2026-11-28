"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { pedirOracao } from "@/lib/grupoClient";

export default function Intencoes() {
  const r = useRouter();
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<"" | "ok" | "limite" | "erro" | "enviando">("");

  const enviar = async () => {
    setEstado("enviando");
    setEstado(await pedirOracao(texto));
    if (estado !== "erro") setTexto("");
  };

  return (
    <div className="tela scroll">
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <button className="ico" onClick={() => r.push("/")} aria-label="voltar">‹</button>
        <div className="marca" style={{ fontSize: 26 }}>Corrente de <em>intenções</em></div>
      </div>

      <div className="lit">
        <h4>Como funciona</h4>
        <p>
          Você escreve um pedido, sem nome e sem conta. Ele aparece para outra pessoa
          durante a 3ª dezena do terço dela. E na sua 3ª dezena aparece o pedido de
          alguém que você não conhece.
        </p>
      </div>

      <div className="sect">Seu pedido</div>
      <div className="int">
        <label>Pelo que você quer que rezem</label>
        <input
          value={texto}
          maxLength={140}
          placeholder="pela saúde da minha mãe"
          onChange={(e) => { setTexto(e.target.value); setEstado(""); }}
        />
      </div>

      <button className="card dest" disabled={texto.trim().length < 3 || estado === "enviando"}
        style={{ opacity: texto.trim().length < 3 ? 0.45 : 1 }} onClick={enviar}>
        <div>
          <div className="t">{estado === "enviando" ? "Enviando..." : "Pedir oração"}</div>
          <div className="d">anônimo, até 3 pedidos por dia</div>
        </div>
        <div className="seta">›</div>
      </button>

      {estado === "ok" && <div className="nota" style={{ color: "var(--gold)" }}>Pedido enviado. Alguém vai rezar por você hoje.</div>}
      {estado === "limite" && <div className="nota" style={{ color: "#d98a6a" }}>Você já enviou 3 pedidos hoje. Volte amanhã.</div>}
      {estado === "erro" && <div className="nota" style={{ color: "#d98a6a" }}>Não deu para enviar. O servidor pode estar sem banco configurado.</div>}

      <div className="nota">
        Pedidos ficam ativos por 30 dias. Não escreva dados pessoais, nomes completos
        ou telefone — outras pessoas vão ler.
      </div>
    </div>
  );
}
