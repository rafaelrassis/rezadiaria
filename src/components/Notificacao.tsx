"use client";
import { useEffect, useState } from "react";
import { horaCheia, horaPreferida } from "@/lib/store";
import type { Cfg } from "@/lib/store";
import Switch from "./Switch";

const b64 = (s: string) => {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

export default function Notificacao({ cfg, salvar }: { cfg: Cfg; salvar: (p: Partial<Cfg>) => void }) {
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [suportado, setSuportado] = useState(true);
  const [sugestao, setSugestao] = useState<{ hora: number; n: number; total: number } | null>(null);

  useEffect(() => {
    setSuportado("serviceWorker" in navigator && "PushManager" in window && "Notification" in window);
    setSugestao(horaPreferida());
  }, []);

  const ligar = async () => {
    setOcupado(true); setErro(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setErro("Permissão negada nas configurações do aparelho."); return; }

      const rc = await fetch("/api/push/chave").then((r) => r.json()) as { chave: string | null };
      if (!rc.chave) { setErro("Servidor sem chave VAPID configurada."); return; }

      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: b64(rc.chave) as unknown as BufferSource,
      });
      const j = sub.toJSON() as { endpoint?: string; keys?: { p256dh: string; auth: string } };
      const r = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          subscription: { endpoint: j.endpoint, keys: j.keys },
          hora: cfg.hora,
          angelus: cfg.angelus,
          tzOffset: new Date().getTimezoneOffset(),
        }),
      });
      if (!r.ok) { setErro("Não foi possível salvar no servidor."); return; }
      salvar({ notif: true });
    } catch {
      setErro("Falhou ao ativar. Tente de novo.");
    } finally { setOcupado(false); }
  };

  const desligar = async () => {
    setOcupado(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        }).catch(() => {});
        await sub.unsubscribe().catch(() => {});
      }
    } catch {}
    salvar({ notif: false });
    setOcupado(false);
  };

  if (!suportado)
    return <div className="nota">Notificação diária precisa do app instalado na tela de início (Adicionar à Tela de Início).</div>;

  return (
    <>
      <div className="row">
        <div>
          Lembrete diário
          <small>{ocupado ? "aguarde..." : "uma notificação no horário escolhido"}</small>
        </div>
        <Switch on={cfg.notif} onToggle={() => (cfg.notif ? desligar() : ligar())} />
      </div>
      <div className="row">
        <div>Horário do lembrete</div>
        <input
          type="time"
          value={cfg.hora}
          onChange={(e) => {
            salvar({ hora: e.target.value });
            if (cfg.notif) ligar();
          }}
        />
      </div>
      {sugestao && horaCheia(sugestao.hora) !== cfg.hora && (
        <button className="card" onClick={() => { salvar({ hora: horaCheia(sugestao.hora) }); if (cfg.notif) ligar(); }}>
          <div>
            <div className="t">Usar {sugestao.hora}h</div>
            <div className="d">é a hora em que você costuma rezar ({sugestao.n} das últimas {sugestao.total})</div>
          </div>
          <div className="seta">›</div>
        </button>
      )}
      <div className="row">
        <div>Angelus<small>lembrete às 6h, 12h e 18h, além do diário</small></div>
        <Switch on={cfg.angelus} onToggle={() => { salvar({ angelus: !cfg.angelus }); if (cfg.notif) setTimeout(ligar, 0); }} />
      </div>
      {erro && <div className="nota" style={{ color: "#d98a6a" }}>{erro}</div>}
    </>
  );
}
