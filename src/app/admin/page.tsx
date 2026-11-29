"use client";
import { useCallback, useEffect, useState } from "react";

type Item = { id: string; texto: string; denuncias: number; rezada: number; ativa: boolean; revisada: boolean; criadaEm: string };
type Stats = { intencoes: number; denunciadas: number; removidas: number; inscricoes: number; salas: number; rezandoAgora: number };
type Filtro = "denunciadas" | "ativas" | "removidas" | "todas";
type SalaFixa = { codigo: string; nome: string | null; intencao: string | null; atualizadaEm: string | null };

const CHAVE = "terco_admin_key";

export default function Admin() {
  const [key, setKey] = useState("");
  const [entrou, setEntrou] = useState(false);
  const [erro, setErro] = useState("");
  const [itens, setItens] = useState<Item[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("denunciadas");
  const [carregando, setCarregando] = useState(false);
  const [salas, setSalas] = useState<SalaFixa[]>([]);
  const [novaChave, setNovaChave] = useState<{ codigo: string; chave: string } | null>(null);

  useEffect(() => {
    try { const k = sessionStorage.getItem(CHAVE); if (k) { setKey(k); setEntrou(true); } } catch {}
  }, []);

  const carregar = useCallback(async (k: string, fl: Filtro) => {
    setCarregando(true); setErro("");
    try {
      const h = { "x-admin-key": k };
      const [ri, rs, rsa] = await Promise.all([
        fetch(`/api/admin/intencoes?filtro=${fl}`, { headers: h, cache: "no-store" }),
        fetch("/api/admin/stats", { headers: h, cache: "no-store" }),
        fetch("/api/admin/salas", { headers: h, cache: "no-store" }),
      ]);
      if (rsa.ok) setSalas(((await rsa.json()) as { salas: SalaFixa[] }).salas ?? []);
      if (ri.status === 401) { setErro("Chave incorreta."); setEntrou(false); try { sessionStorage.removeItem(CHAVE); } catch {} return; }
      if (ri.status === 503) { setErro("Servidor sem ADMIN_SECRET ou sem banco configurado."); return; }
      setItens(((await ri.json()) as { itens: Item[] }).itens ?? []);
      if (rs.ok) setStats((await rs.json()) as Stats);
      setEntrou(true);
      try { sessionStorage.setItem(CHAVE, k); } catch {}
    } catch { setErro("Falha ao carregar."); }
    finally { setCarregando(false); }
  }, []);

  useEffect(() => { if (entrou && key) carregar(key, filtro); }, [entrou, key, filtro, carregar]);

  const rotacionar = async (codigo: string) => {
    if (!confirm(`Gerar uma chave nova para a sala ${codigo}? A chave atual para de valer na hora.`)) return;
    const r = await fetch("/api/admin/salas", {
      method: "POST",
      headers: { "content-type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ codigo }),
    });
    if (!r.ok) { setErro("Não deu para gerar a chave."); return; }
    setNovaChave((await r.json()) as { codigo: string; chave: string });
  };

  const agir = async (id: string, acao: "aprovar" | "remover" | "restaurar") => {
    await fetch("/api/admin/intencoes", {
      method: "POST",
      headers: { "content-type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ id, acao }),
    });
    carregar(key, filtro);
  };

  if (!entrou)
    return (
      <div className="tela scroll">
        <div className="marca" style={{ fontSize: 28 }}>Admin</div>
        <div className="hoje">Moderação da corrente de intenções</div>
        <div className="int">
          <label>Chave (ADMIN_SECRET)</label>
          <input type="password" value={key} onChange={(e) => setKey(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && key) carregar(key, filtro); }} />
        </div>
        <button className="card dest" disabled={!key} style={{ opacity: key ? 1 : 0.45 }}
          onClick={() => carregar(key, filtro)}>
          <div><div className="t">Entrar</div></div><div className="seta">›</div>
        </button>
        {erro && <div className="nota" style={{ color: "#d98a6a" }}>{erro}</div>}
      </div>
    );

  return (
    <div className="tela scroll">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div className="marca" style={{ fontSize: 26 }}>Admin</div>
        <button className="ico" onClick={() => { try { sessionStorage.removeItem(CHAVE); } catch {}; setEntrou(false); setKey(""); }}>sair</button>
      </div>

      {stats && (
        <div className="lit" style={{ marginTop: 14 }}>
          <h4>Agora</h4>
          {([
            ["Pedidos ativos", stats.intencoes],
            ["Denunciados sem revisar", stats.denunciadas],
            ["Removidos", stats.removidas],
            ["Aparelhos com lembrete", stats.inscricoes],
            ["Salas criadas", stats.salas],
            ["Rezando neste minuto", stats.rezandoAgora],
          ] as [string, number][]).map(([l, v]) => (
            <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", fontSize: 14 }}>
              <span>{l}</span><span style={{ color: "var(--gold)" }}>{v}</span>
            </div>
          ))}
        </div>
      )}

      {!!salas.length && (
        <>
          <div className="sect">Salas fixas de paróquia</div>
          {novaChave && (
            <div className="lit" style={{ borderColor: "var(--gold)" }}>
              <h4>Chave nova de {novaChave.codigo}</h4>
              <p style={{ wordBreak: "break-all", fontFamily: "monospace" }}>{novaChave.chave}</p>
              <div className="ref">Aparece só agora. Mande para o responsável e feche. A anterior já não vale.</div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button className="bt ativo" onClick={() => navigator.clipboard?.writeText(novaChave.chave).catch(() => {})}>Copiar</button>
                <button className="bt" onClick={() => setNovaChave(null)}>Fechar</button>
              </div>
            </div>
          )}
          {salas.map((sl) => (
            <div className="lit" key={sl.codigo}>
              <p style={{ fontSize: 17 }}>{sl.nome || "(sem nome)"} · <span style={{ color: "var(--gold)" }}>{sl.codigo}</span></p>
              <div className="ref">
                {sl.intencao ? `"${sl.intencao}"` : "sem intenção do dia"}
                {sl.atualizadaEm ? ` · trocada em ${new Date(sl.atualizadaEm).toLocaleDateString("pt-BR")}` : ""}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button className="bt" onClick={() => rotacionar(sl.codigo)}>Gerar chave nova</button>
              </div>
            </div>
          ))}
        </>
      )}

      <div className="sect">Corrente de intenções</div>
      <div className="vel" style={{ margin: "4px 0 10px", flexWrap: "wrap" }}>
        {(["denunciadas", "ativas", "removidas", "todas"] as Filtro[]).map((fl) => (
          <button key={fl} className={filtro === fl ? "on" : ""} onClick={() => setFiltro(fl)}>{fl}</button>
        ))}
      </div>

      {carregando && <div className="nota">Carregando...</div>}
      {erro && <div className="nota" style={{ color: "#d98a6a" }}>{erro}</div>}
      {!carregando && !itens.length && <div className="nota">Nada aqui.</div>}

      {itens.map((i) => (
        <div className="lit" key={i.id}>
          <p style={{ fontSize: 17 }}>{i.texto}</p>
          <div className="ref">
            {new Date(i.criadaEm).toLocaleDateString("pt-BR")} · rezada {i.rezada}× ·
            {i.denuncias > 0 ? ` ${i.denuncias} denúncia(s) ·` : ""}
            {i.ativa ? " ativa" : " removida"}{i.revisada ? " · revisada" : ""}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            {!i.revisada && <button className="bt ativo" onClick={() => agir(i.id, "aprovar")}>Aprovar</button>}
            {i.ativa && <button className="bt" onClick={() => agir(i.id, "remover")}>Remover</button>}
            {!i.ativa && <button className="bt" onClick={() => agir(i.id, "restaurar")}>Restaurar</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
