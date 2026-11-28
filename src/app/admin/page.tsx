"use client";
import { useCallback, useEffect, useState } from "react";

type Item = { id: string; texto: string; denuncias: number; rezada: number; ativa: boolean; revisada: boolean; criadaEm: string };
type Stats = { intencoes: number; denunciadas: number; removidas: number; inscricoes: number; salas: number; rezandoAgora: number };
type Filtro = "denunciadas" | "ativas" | "removidas" | "todas";

const CHAVE = "terco_admin_key";

export default function Admin() {
  const [key, setKey] = useState("");
  const [entrou, setEntrou] = useState(false);
  const [erro, setErro] = useState("");
  const [itens, setItens] = useState<Item[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("denunciadas");
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    try { const k = sessionStorage.getItem(CHAVE); if (k) { setKey(k); setEntrou(true); } } catch {}
  }, []);

  const carregar = useCallback(async (k: string, fl: Filtro) => {
    setCarregando(true); setErro("");
    try {
      const h = { "x-admin-key": k };
      const [ri, rs] = await Promise.all([
        fetch(`/api/admin/intencoes?filtro=${fl}`, { headers: h, cache: "no-store" }),
        fetch("/api/admin/stats", { headers: h, cache: "no-store" }),
      ]);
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

      <div className="vel" style={{ margin: "14px 0 10px", flexWrap: "wrap" }}>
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
