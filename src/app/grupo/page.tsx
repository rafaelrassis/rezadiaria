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

  // sala fixa de paróquia
  const [fixa, setFixa] = useState(false);
  const [codigoFixo, setCodigoFixo] = useState("");
  const [chave, setChave] = useState("");

  const mensagem = (e: string, motivo?: string) =>
    e === "sem_banco" ? "O servidor não tem banco configurado. Veja o README."
    : e === "codigo_em_uso" ? "Esse código já está em uso. Escolha outro."
    : e === "codigo_invalido" ? "O código precisa ter de 4 a 12 letras ou números."
    : e === "recusado" ? (motivo ?? "A intenção não passou no filtro.")
    : "Não deu para criar a sala agora.";

  const criar = async () => {
    setOcupado(true); setErro(null); setChave("");
    const res = await criarSala(nome, intencao, fixa ? { codigo: codigoFixo } : undefined);
    setOcupado(false);
    if (!res.ok) { setErro(mensagem(res.erro, res.motivo)); return; }
    // na sala fixa a chave aparece uma única vez: mostra antes de sair da tela
    if (res.sala.fixa && res.sala.chave) { setChave(res.sala.chave); return; }
    r.push(`/grupo/${res.sala.codigo}`);
  };

  if (chave) {
    return (
      <div className="tela scroll">
        <div className="marca" style={{ fontSize: 28, marginBottom: 14 }}>Sala <em>criada</em></div>
        <div className="codigo">{codigoFixo}</div>
        <div className="lit">
          <h4>Guarde esta chave</h4>
          <p style={{ wordBreak: "break-all", fontFamily: "monospace" }}>{chave}</p>
        </div>
        <div className="nota">
          É com ela que você troca a intenção do dia. Ela aparece só agora — já ficou salva
          neste aparelho, mas anote num lugar seguro para usar de outro celular.
        </div>
        <button className="card" onClick={() => navigator.clipboard?.writeText(chave).catch(() => {})}>
          <div><div className="t">Copiar a chave</div></div><div className="seta">⧉</div>
        </button>
        <button className="card dest" onClick={() => r.push(`/grupo/${codigoFixo}`)}>
          <div><div className="t">Ir para a sala</div></div><div className="seta">›</div>
        </button>
      </div>
    );
  }

  return (
    <div className="tela scroll">
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
        <button className="ico" onClick={() => r.push("/")} aria-label="voltar">‹</button>
        <div className="marca" style={{ fontSize: 28 }}>Rezar em <em>grupo</em></div>
      </div>

      <div className="sect">Entrar numa sala</div>
      <div className="int">
        <label>Código</label>
        <input value={codigo} placeholder="ABCDE" maxLength={12}
          onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
      </div>
      <button className="card" disabled={codigo.length < 4} style={{ opacity: codigo.length < 4 ? 0.45 : 1 }}
        onClick={() => r.push(`/grupo/${codigo}`)}>
        <div><div className="t">Entrar</div><div className="d">rezar junto com quem já está na sala</div></div>
        <div className="seta">›</div>
      </button>

      <div className="sect">Criar uma sala</div>
      <div className="int">
        <label>Nome (opcional)</label>
        <input value={nome} placeholder={fixa ? "Paróquia São José" : "Família Assis"} maxLength={60}
          onChange={(e) => setNome(e.target.value)} />
      </div>
      <div className="int">
        <label>Intenção (opcional)</label>
        <input value={intencao} placeholder="pela saúde do vô" maxLength={140}
          onChange={(e) => setIntencao(e.target.value)} />
      </div>

      <button className={`opt${fixa ? " sel" : ""}`} onClick={() => setFixa(!fixa)}>
        <span>Sala fixa de paróquia</span>
        <small>código que você escolhe, não muda nunca, e a intenção é trocada todo dia</small>
      </button>

      {fixa && (
        <div className="int">
          <label>Código da sala</label>
          <input value={codigoFixo} placeholder="SAOJOSE" maxLength={12}
            onChange={(e) => setCodigoFixo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
        </div>
      )}

      <button className="card dest" onClick={criar} disabled={ocupado || (fixa && codigoFixo.length < 4)}>
        <div>
          <div className="t">{ocupado ? "Criando..." : fixa ? "Criar sala fixa" : "Criar sala"}</div>
          <div className="d">{fixa ? "você recebe uma chave para trocar a intenção do dia" : "você recebe um código de 5 letras para compartilhar"}</div>
        </div>
        <div className="seta">+</div>
      </button>
      {erro && <div className="nota" style={{ color: "#d98a6a" }}>{erro}</div>}
      {fixa && (
        <div className="nota">
          Pensada para a paróquia: imprima o código no mural ou no boletim. Quem entra vê a
          intenção do dia e quantas pessoas estão rezando naquele minuto.
        </div>
      )}
    </div>
  );
}
