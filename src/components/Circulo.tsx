"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Circulo as EstadoCirculo, lerCirculo, entrarNoCirculo, sairDoCirculo, lerNome,
  pedirNaSala, rezeiPorPedido, encerrarPedido, definirHorario, lerChave, guardarChave,
  ativarAvisoDaSala, chamarGrupo, agendarPuxada, desmarcarPuxada, pularAVez, convidarParaSeguir,
} from "@/lib/grupoClient";
import { ativarPush, mensagemPush, pushSuportado } from "@/lib/push";
import { compartilharMural } from "@/lib/card";
import Switch from "@/components/Switch";
import PainelSala from "@/components/PainelSala";

const NOMES_DIAS = ["D", "S", "T", "Q", "Q", "S", "S"];

/**
 * Tela da sala de círculo (família, grupo de amigos, pastoral).
 *
 * O que a separa da sala comum: os membros ficam guardados com nome, há um
 * horário combinado com aviso, e o dia conta para o grupo mesmo quando a
 * pessoa reza sozinha mais tarde.
 */
export default function Circulo(
  { codigo, recarregar, puxada }:
  { codigo: string; recarregar: number; puxada: { por: string; passo: number } | null },
) {
  const r = useRouter();
  const qs = useSearchParams();
  const [c, setC] = useState<EstadoCirculo | null>(null);
  const [nome, setNome] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [aviso, setAviso] = useState("");

  const [pedido, setPedido] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [rezados, setRezados] = useState<string[]>([]);

  // aviso do horário: pedido na própria entrada, senão o convidado entra e
  // nunca recebe o lembrete da sala
  const [querAviso, setQuerAviso] = useState(true);
  const [temPush, setTemPush] = useState(true);
  const [ligandoAviso, setLigandoAviso] = useState(false);
  const [compart, setCompart] = useState("");
  const [chamando, setChamando] = useState(false);
  const [horaAgenda, setHoraAgenda] = useState("20:00");
  const [marcando, setMarcando] = useState(false);
  const muralAberto = useRef(false);

  const [editHora, setEditHora] = useState(false);
  const [hora, setHora] = useState("20:00");
  const [dias, setDias] = useState("0123456");
  const [chave, setChave] = useState("");

  const puxar = () => { lerCirculo(codigo).then((d) => d && setC(d)); };

  useEffect(() => {
    setNome(lerNome(codigo));
    setChave(lerChave(codigo));
    setTemPush(pushSuportado());
  }, [codigo]);
  useEffect(puxar, [codigo, recarregar]);
  useEffect(() => {
    if (!c) return;
    setHora(c.horario ?? "20:00");
    setDias(c.dias);
  }, [c?.horario, c?.dias]);

  const entrar = async () => {
    setEntrando(true); setAviso("");
    // a permissão vem antes de entrar: assim o endpoint já sobe junto do nome
    if (querAviso && temPush && c?.horario) {
      const p = await ativarPush(c.horario);
      if (!p.ok) setAviso(mensagemPush(p.erro));
    }
    const res = await entrarNoCirculo(codigo, nome.trim());
    setEntrando(false);
    if (!res.ok) {
      setAviso(res.erro === "nome" ? "Escreva seu nome (2 letras no mínimo)."
        : res.erro === "cheia" ? "A sala já está com 50 pessoas."
        : "Não deu para entrar agora.");
      return;
    }
    puxar();
  };

  const enviarPedido = async () => {
    setEnviando(true); setAviso("");
    const res = await pedirNaSala(codigo, pedido.trim());
    setEnviando(false);
    if (res.estado === "ok") { setPedido(""); puxar(); return; }
    setAviso(res.estado === "limite" ? "Cinco pedidos por dia, por pessoa."
      : res.estado === "recusado" ? (res.motivo ?? "O pedido não passou no filtro.")
      : "Não deu para enviar agora.");
  };

  const rezei = async (id: string) => {
    setRezados((v) => [...v, id]);
    if (await rezeiPorPedido(codigo, id)) puxar();
  };

  const mural = async () => {
    if (!c) return;
    const res = await compartilharMural({
      nome: c.nome || "Nosso grupo",
      codigo: c.codigo,
      sequencia: c.sequencia,
      ref: c.mes.ref,
      rezas: c.mes.rezas,
      dias: c.mes.dias,
      placar: c.mes.placar,
    });
    setCompart(res === "baixado" ? "Imagem salva no aparelho" : res === "erro" ? "Não deu para gerar" : "");
    setTimeout(() => setCompart(""), 2800);
  };

  // o push do fim de mês abre a sala com ?mural=1: a imagem sai sem mais toques
  useEffect(() => {
    if (!c?.sou.membro || muralAberto.current || qs.get("mural") !== "1") return;
    muralAberto.current = true;
    void mural();
  }, [c?.sou.membro, qs]);

  const chamar = async () => {
    setChamando(true); setAviso("");
    const res = await chamarGrupo(codigo);
    setChamando(false);
    setAviso(
      res === "ok" ? "O grupo foi avisado."
      : res === "cedo" ? "O grupo já foi chamado nos últimos 10 minutos."
      : res === "ninguem" ? "Ninguém do grupo tem o aviso ligado ainda."
      : res === "sem_vapid" ? "O servidor está sem as chaves de notificação."
      : "Não deu para avisar agora.",
    );
    setTimeout(() => setAviso(""), 3500);
  };

  const marcar = async () => {
    setMarcando(true); setAviso("");
    const res = await agendarPuxada(codigo, horaAgenda);
    setMarcando(false);
    if (res.ok) { puxar(); return; }
    setAviso(
      res.erro === "ocupado" ? `${res.por} já vai puxar perto dessa hora.`
      : res.erro === "limite" ? "Três conduções marcadas por pessoa é o teto."
      : res.erro === "longe" ? "Dá para marcar até uma semana à frente."
      : res.erro === "passado" ? "Essa hora já passou."
      : "Não deu para marcar agora.",
    );
    setTimeout(() => setAviso(""), 3500);
  };

  const salvarHora = async () => {
    const res = await definirHorario(codigo, chave.trim(), { horario: hora, dias });
    if (res.ok) {
      guardarChave(codigo, chave.trim());
      setEditHora(false); setAviso("Horário combinado.");
      setTimeout(() => setAviso(""), 2500);
      puxar();
    } else setAviso(res.erro === "chave" ? "Chave incorreta." : "Não deu para salvar.");
  };

  if (!c) return <div className="nota">Carregando a sala…</div>;

  // quem abre o link de convite e ainda não é do grupo escolhe um nome
  if (!c.sou.membro) {
    return (
      <>
        <div className="lit">
          <h4>Convite</h4>
          <p>
            {c.nome ? `${c.nome} está rezando em grupo.` : "Você foi convidado a rezar em grupo."}
            {c.horario ? ` Todos os dias às ${c.horario}.` : ""}
          </p>
        </div>
        <div className="sect">Entrar no grupo</div>
        <div className="int">
          <label>Como você quer aparecer</label>
          <input value={nome} placeholder="Rafael" maxLength={40}
            onChange={(e) => setNome(e.target.value)} />
        </div>
        {c.horario && temPush && (
          <div className="row">
            <div>
              Avisar às {c.horario}
              <small>uma notificação quando o grupo começar</small>
            </div>
            <Switch on={querAviso} onToggle={() => setQuerAviso(!querAviso)} />
          </div>
        )}
        <button className="card dest" onClick={entrar} disabled={entrando || nome.trim().length < 2}>
          <div><div className="t">{entrando ? "Entrando..." : "Entrar no grupo"}</div>
            <div className="d">seu nome fica só entre os {c.membros.length} do grupo</div></div>
          <div className="seta">›</div>
        </button>
        {aviso && <div className="nota" style={{ color: "#d98a6a" }}>{aviso}</div>}
        <div className="nota">Continua sem conta e sem senha: o nome e a presença moram neste aparelho.</div>
      </>
    );
  }

  const faltam = c.membros.filter((m) => !m.rezouHoje);

  return (
    <>
      <div className="streak" style={{ flexDirection: "column", alignItems: "stretch" }}>
        <div className="grupo-n">{c.sequencia}</div>
        <div style={{ textAlign: "center", fontSize: 12, color: "var(--dim)", marginTop: 4 }}>
          {c.sequencia === 1 ? "dia seguido do grupo" : "dias seguidos do grupo"}
        </div>
        <div style={{ textAlign: "center", fontSize: 11, color: "#5d6675", marginTop: 8 }}>
          hoje {c.rezaramHoje} de {c.membros.length} já rezaram
        </div>
      </div>

      {c.horario && (
        <div className="lit">
          <h4>Horário combinado</h4>
          <p>
            {c.horario} · {c.dias.length === 7 ? "todos os dias" : [...c.dias].map((d) => NOMES_DIAS[+d]).join(" ")}
            {!c.rezaHoje && " · hoje o grupo não reza"}
          </p>
        </div>
      )}

      {c.horario && temPush && !c.sou.aviso && (
        <button className="card" disabled={ligandoAviso} onClick={async () => {
          setLigandoAviso(true); setAviso("");
          const res = await ativarAvisoDaSala(codigo, c.sou.nome ?? "", c.horario!);
          setLigandoAviso(false);
          if (res.ok) puxar(); else setAviso(res.aviso);
        }}>
          <div><div className="t">{ligandoAviso ? "Ligando..." : `Avisar às ${c.horario}`}</div>
            <div className="d">sem isso você não recebe o lembrete do grupo</div></div>
          <div className="seta">🔔</div>
        </button>
      )}

      {c.puxador && (
        <div className="lit">
          <h4>Hoje quem puxa é</h4>
          <p>{c.puxador}{c.puxador === c.sou.nome ? " — é você" : ""}</p>
          {c.sou.pulouHoje ? (
            <button className="bt" style={{ flex: "none", marginTop: 8 }}
              onClick={async () => { await pularAVez(codigo, false); puxar(); }}>
              Consigo hoje, sim
            </button>
          ) : c.puxador === c.sou.nome ? (
            <button className="bt" style={{ flex: "none", marginTop: 8 }}
              onClick={async () => { await pularAVez(codigo); puxar(); }}>
              Hoje não vou poder
            </button>
          ) : null}
        </div>
      )}

      {puxada ? (
        <>
          <button className="card dest"
            onClick={() => r.push(`/rezar/terco?sala=${codigo.toUpperCase()}&seguir=1`)}>
            <div><div className="t">{puxada.por} está puxando — entrar</div>
              <div className="d">sua tela anda no mesmo passo que a dele</div></div>
            <div className="seta">›</div>
          </button>
          <button className="card" onClick={async () => {
            const res = await convidarParaSeguir(codigo, c.nome);
            setCompart(res === "copiado" ? "Convite copiado" : res === "erro" ? "Não deu para copiar" : "");
            setTimeout(() => setCompart(""), 2800);
          }}>
            <div><div className="t">Chamar no WhatsApp</div>
              <div className="d">link que entra direto na reza — serve para quem não tem aviso ligado</div></div>
            <div className="seta">⤴</div>
          </button>
        </>
      ) : (
        <button className="card dest"
          onClick={() => r.push(`/rezar/terco?sala=${codigo.toUpperCase()}&puxar=1`)}>
          <div><div className="t">Puxar o terço em voz</div>
            <div className="d">o grupo é avisado e reza no seu passo</div></div>
          <div className="seta">›</div>
        </button>
      )}

      <button className="card" onClick={() => r.push(`/rezar/terco?sala=${codigo.toUpperCase()}`)}>
        <div><div className="t">Rezar sozinho</div>
          <div className="d">conta para o grupo mesmo fora do horário</div></div>
        <div className="seta">›</div>
      </button>

      <button className="card" onClick={chamar} disabled={chamando}>
        <div><div className="t">{chamando ? "Avisando..." : "Estou entrando"}</div>
          <div className="d">toca o celular do grupo para rezarem junto agora</div></div>
        <div className="seta">📣</div>
      </button>

      <div className="sect">Quem está no grupo</div>
      {c.membros.map((m) => (
        <div className="row" key={m.anon}>
          <span>{m.rezouHoje ? "●" : "○"} {m.nome}{m.nome === c.sou.nome ? " · você" : ""}</span>
          <small>{m.dias} {m.dias === 1 ? "dia" : "dias"}</small>
        </div>
      ))}
      {!!faltam.length && c.rezaHoje && (
        <div className="nota">Ainda hoje: {faltam.map((m) => m.nome).join(", ")}.</div>
      )}

      <div className="sect">Pedidos do grupo</div>
      {!c.pedidos.length && <div className="nota">Nenhum pedido agora. O que for escrito aqui só o grupo vê.</div>}
      {c.pedidos.map((p) => (
        <div className="lit" key={p.id}>
          <h4>{p.nome}{p.meu ? " · seu pedido" : ""}</h4>
          <p>{p.texto}</p>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}>
            <small style={{ color: "var(--dim)", flex: 1 }}>
              {p.rezada === 0 ? "ninguém rezou ainda" : `${p.rezada} ${p.rezada === 1 ? "rezou" : "rezaram"}`}
            </small>
            {p.meu ? (
              <button className="bt" onClick={async () => { await encerrarPedido(codigo, p.id); puxar(); }}>Encerrar</button>
            ) : (
              <button className="bt" disabled={rezados.includes(p.id)} onClick={() => rezei(p.id)}>
                {rezados.includes(p.id) ? "Rezei ✓" : "Rezei por isso"}
              </button>
            )}
          </div>
        </div>
      ))}

      <div className="int">
        <label>Seu pedido</label>
        <input value={pedido} placeholder="pela cirurgia da minha mãe" maxLength={140}
          onChange={(e) => setPedido(e.target.value)} />
      </div>
      <button className="card" onClick={enviarPedido} disabled={enviando || pedido.trim().length < 5}>
        <div><div className="t">{enviando ? "Enviando..." : "Pedir oração ao grupo"}</div>
          <div className="d">aparece com seu nome, só para os {c.membros.length} daqui</div></div>
        <div className="seta">+</div>
      </button>

      {c.painel.some((x) => x.rezas > 0) && (
        <>
          <div className="sect">As últimas semanas</div>
          <PainelSala semanas={c.painel} />
        </>
      )}

      <div className="sect">Quem vai puxar</div>
      {!c.agenda.length && (
        <div className="nota">Ninguém marcou ainda. Marcar avisa o grupo pouco antes da hora.</div>
      )}
      {c.agenda.map((a) => (
        <div className="row" key={a.id}>
          <span>
            {a.nome}{a.meu ? " · você" : ""}
            <small>
              {new Date(a.quando).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })}
              {` às ${a.horaLocal}`}
            </small>
          </span>
          {a.meu && (
            <button className="bt" onClick={async () => { await desmarcarPuxada(codigo, a.id); puxar(); }}>
              Desmarcar
            </button>
          )}
        </div>
      ))}
      <div className="row">
        <div>Vou puxar às<small>o grupo recebe o aviso pouco antes</small></div>
        <input type="time" value={horaAgenda} onChange={(e) => setHoraAgenda(e.target.value)} />
      </div>
      <button className="card" onClick={marcar} disabled={marcando}>
        <div><div className="t">{marcando ? "Marcando..." : "Marcar minha condução"}</div>
          <div className="d">hoje, ou amanhã se a hora já passou</div></div>
        <div className="seta">+</div>
      </button>

      {!!c.conducoes.length && (
        <>
          <div className="sect">Rezas puxadas</div>
          {c.conducoes.map((x) => (
            <div className="row" key={x.quando}>
              <span>
                {x.nome}
                <small>
                  {new Date(x.quando).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
                  {x.minutos ? ` · ${x.minutos} min` : ""}
                </small>
              </span>
              <small>
                {x.seguidores === 0 ? "rezou só" : x.seguidores === 1 ? "+1 seguiu" : `+${x.seguidores} seguiram`}
              </small>
            </div>
          ))}
        </>
      )}

      <div className="sect">Mural do mês</div>
      <button className="card" onClick={mural}>
        <div><div className="t">Compartilhar o mural</div>
          <div className="d">{c.mes.rezas} {c.mes.rezas === 1 ? "reza" : "rezas"} do grupo este mês · leva o código do convite</div></div>
        <div className="seta">⤴</div>
      </button>
      {compart && <div className="nota">{compart}</div>}

      {!editHora ? (
        <button className="card" onClick={() => setEditHora(true)}>
          <div><div className="t">{c.horario ? "Mudar o horário" : "Combinar um horário"}</div>
            <div className="d">quem tem a chave da sala · todos recebem o aviso</div></div>
          <div className="seta">✎</div>
        </button>
      ) : (
        <>
          <div className="sect">Horário combinado</div>
          <div className="int">
            <label>Hora</label>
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
          <div className="int">
            <label>Chave da sala</label>
            <input value={chave} placeholder="cole a chave recebida ao criar"
              onChange={(e) => setChave(e.target.value)} />
          </div>
          <button className="card dest" onClick={salvarHora} disabled={!chave.trim() || !dias}>
            <div><div className="t">Combinar</div>
              <div className="d">o aviso chega na virada da hora, para quem tem o lembrete ligado</div></div>
            <div className="seta">✓</div>
          </button>
          <button className="card" onClick={() => setEditHora(false)}>
            <div><div className="t">Cancelar</div></div><div className="seta">×</div>
          </button>
        </>
      )}

      {aviso && <div className="nota">{aviso}</div>}

      <button className="card" onClick={async () => { if (await sairDoCirculo(codigo)) puxar(); }}>
        <div><div className="t">Sair do grupo</div>
          <div className="d">seu nome e sua contagem saem da sala</div></div>
        <div className="seta">›</div>
      </button>
    </>
  );
}
