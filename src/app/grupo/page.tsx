"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { criarSala, guardarNome } from "@/lib/grupoClient";

const NOMES_DIAS = ["D", "S", "T", "Q", "Q", "S", "S"];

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

  // sala de círculo (família, amigos): membros com nome e horário combinado
  const [privada, setPrivada] = useState(false);
  const [meuNome, setMeuNome] = useState("");
  const [hora, setHora] = useState("20:00");
  const [dias, setDias] = useState("0123456");
  const [criada, setCriada] = useState("");

  const mensagem = (e: string, motivo?: string) =>
    e === "sem_banco" ? "O servidor não tem banco configurado. Veja o README."
    : e === "codigo_em_uso" ? "Esse código já está em uso. Escolha outro."
    : e === "codigo_invalido" ? "O código precisa ter de 4 a 12 letras ou números."
    : e === "recusado" ? (motivo ?? "A intenção não passou no filtro.")
    : "Não deu para criar a sala agora.";

  const criar = async () => {
    setOcupado(true); setErro(null); setChave("");
    const res = await criarSala(
      nome, intencao,
      fixa ? { codigo: codigoFixo } : undefined,
      privada && !fixa ? { horario: hora, dias, meuNome: meuNome.trim() } : undefined,
    );
    setOcupado(false);
    if (!res.ok) { setErro(mensagem(res.erro, res.motivo)); return; }
    // a chave aparece uma única vez: mostra antes de sair da tela
    if (res.sala.chave) {
      if (res.sala.privada) { guardarNome(res.sala.codigo, meuNome.trim()); setCriada(res.sala.codigo); }
      setChave(res.sala.chave);
      return;
    }
    r.push(`/grupo/${res.sala.codigo}`);
  };

  if (chave) {
    return (
      <div className="tela scroll">
        <div className="marca" style={{ fontSize: 28, marginBottom: 14 }}>Sala <em>criada</em></div>
        <div className="codigo">{criada || codigoFixo}</div>
        <div className="lit">
          <h4>Guarde esta chave</h4>
          <p style={{ wordBreak: "break-all", fontFamily: "monospace" }}>{chave}</p>
        </div>
        <div className="nota">
          É com ela que você {criada ? "muda o horário combinado" : "troca a intenção do dia"}. Ela aparece
          só agora — já ficou salva neste aparelho, mas anote num lugar seguro para usar de outro celular.
        </div>
        <button className="card" onClick={() => navigator.clipboard?.writeText(chave).catch(() => {})}>
          <div><div className="t">Copiar a chave</div></div><div className="seta">⧉</div>
        </button>
        <button className="card dest" onClick={() => r.push(`/grupo/${criada || codigoFixo}`)}>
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

      <button className={`opt${privada ? " sel" : ""}`}
        onClick={() => { setPrivada(!privada); if (!privada) setFixa(false); }}>
        <span>Sala do meu grupo</span>
        <small>família, círculo de amigos, pastoral — entra quem recebe o link, com nome, horário combinado e sequência do grupo</small>
      </button>

      {privada && (
        <>
          <div className="int">
            <label>Seu nome no grupo</label>
            <input value={meuNome} placeholder="Rafael" maxLength={40}
              onChange={(e) => setMeuNome(e.target.value)} />
          </div>
          <div className="int">
            <label>Horário combinado</label>
            <input value={hora} type="time" onChange={(e) => setHora(e.target.value)} />
          </div>
          <div style={{ display: "flex", gap: 6, margin: "4px 0 12px" }}>
            {NOMES_DIAS.map((d, k) => (
              <button key={k} className={`opt${dias.includes(String(k)) ? " sel" : ""}`}
                style={{ flex: 1, textAlign: "center", padding: "10px 0" }}
                onClick={() => setDias((v) =>
                  v.includes(String(k)) ? [...v].filter((x) => x !== String(k)).join("") : [...v, String(k)].sort().join(""))}>
                <span>{d}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <button className={`opt${fixa ? " sel" : ""}`}
        onClick={() => { setFixa(!fixa); if (!fixa) setPrivada(false); }}>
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

      <button className="card dest" onClick={criar}
        disabled={ocupado || (fixa && codigoFixo.length < 4) || (privada && (meuNome.trim().length < 2 || !dias))}>
        <div>
          <div className="t">{ocupado ? "Criando..." : fixa ? "Criar sala fixa" : privada ? "Criar sala do grupo" : "Criar sala"}</div>
          <div className="d">{fixa ? "você recebe uma chave para trocar a intenção do dia"
            : privada ? "você recebe o link do convite para mandar no WhatsApp"
            : "você recebe um código de 5 letras para compartilhar"}</div>
        </div>
        <div className="seta">+</div>
      </button>
      {erro && <div className="nota" style={{ color: "#d98a6a" }}>{erro}</div>}
      {privada && (
        <div className="nota">
          No horário combinado todos recebem o aviso. Quem não conseguir entrar na hora pode rezar
          depois: o dia conta igual para a sequência do grupo.
        </div>
      )}
      {fixa && (
        <div className="nota">
          Pensada para a paróquia: imprima o código no mural ou no boletim. Quem entra vê a
          intenção do dia e quantas pessoas estão rezando naquele minuto.
        </div>
      )}
    </div>
  );
}
