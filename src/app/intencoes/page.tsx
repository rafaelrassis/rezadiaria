"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { pedirOracao, meusPedidos, MeuPedido } from "@/lib/grupoClient";
import { moderar } from "@/lib/moderacao";

export default function Intencoes() {
  const r = useRouter();
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<"" | "ok" | "limite" | "recusado" | "erro" | "enviando">("");
  const [motivo, setMotivo] = useState("");
  const [meus, setMeus] = useState<MeuPedido[] | null>(null);

  const carregarMeus = useCallback(() => { meusPedidos().then(setMeus).catch(() => {}); }, []);
  useEffect(() => { carregarMeus(); }, [carregarMeus]);

  // o mesmo filtro do servidor roda aqui, para avisar antes de enviar
  const previa = texto.trim().length >= 5 ? moderar(texto) : null;
  const podeEnviar = !!previa?.ok && estado !== "enviando";

  const enviar = async () => {
    setEstado("enviando");
    const r = await pedirOracao(texto);
    setEstado(r.estado);
    setMotivo(r.motivo ?? "");
    if (r.estado === "ok") { setTexto(""); carregarMeus(); }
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

      {!!meus?.length && (
        <>
          <div className="sect">Seus pedidos</div>
          {meus.map((m) => (
            <div className="lit" key={m.id}>
              <p style={{ fontSize: 17 }}>{m.texto}</p>
              <div className="ref">
                {m.rezada === 0
                  ? "ainda não foi sorteado para ninguém"
                  : m.rezada === 1
                  ? "1 pessoa rezou por isto"
                  : `${m.rezada} pessoas rezaram por isto`}
                {m.ativa ? "" : " · fora de circulação"}
              </div>
            </div>
          ))}
          <div className="nota">
            Ninguém sabe que o pedido é seu, e você não sabe quem rezou. Só o número volta.
          </div>
        </>
      )}

      <div className="sect">Seu pedido</div>
      <div className="int">
        <label>Pelo que você quer que rezem</label>
        <input
          value={texto}
          maxLength={140}
          placeholder="pela saúde da minha mãe"
          onChange={(e) => { setTexto(e.target.value); setEstado(""); setMotivo(""); }}
        />
      </div>

      {previa && !previa.ok && (
        <div className="nota" style={{ color: "#d98a6a", marginTop: -4 }}>{previa.motivo}</div>
      )}

      <button className="card dest" disabled={!podeEnviar}
        style={{ opacity: podeEnviar ? 1 : 0.45 }} onClick={enviar}>
        <div>
          <div className="t">{estado === "enviando" ? "Enviando..." : "Pedir oração"}</div>
          <div className="d">anônimo, até 3 pedidos por dia</div>
        </div>
        <div className="seta">›</div>
      </button>

      {estado === "ok" && <div className="nota" style={{ color: "var(--gold)" }}>Pedido enviado. Alguém vai rezar por você hoje.</div>}
      {estado === "limite" && <div className="nota" style={{ color: "#d98a6a" }}>Você já enviou 3 pedidos hoje. Volte amanhã.</div>}
      {estado === "recusado" && <div className="nota" style={{ color: "#d98a6a" }}>{motivo || "Esse pedido não pôde ser publicado."}</div>}
      {estado === "erro" && <div className="nota" style={{ color: "#d98a6a" }}>Não deu para enviar. O servidor pode estar sem banco configurado.</div>}

      <div className="nota">
        Pedidos ficam ativos por 30 dias e passam por um filtro automático: nada de
        links, telefone, e-mail, documentos ou pedidos de dinheiro. Quem recebe o
        pedido pode denunciar, e com três denúncias ele sai de circulação.
        Escreva sem dados pessoais — outras pessoas vão ler.
      </div>
    </div>
  );
}
