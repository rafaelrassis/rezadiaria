"use client";
import { useEffect, useState } from "react";
import { horaCheia, horaPreferida } from "@/lib/store";
import type { Cfg } from "@/lib/store";
import Switch from "./Switch";
import { ativarPush, desativarPush, mensagemPush, pushSuportado } from "@/lib/push";

export default function Notificacao({ cfg, salvar }: { cfg: Cfg; salvar: (p: Partial<Cfg>) => void }) {
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [suportado, setSuportado] = useState(true);
  const [sugestao, setSugestao] = useState<{ hora: number; n: number; total: number } | null>(null);

  useEffect(() => {
    setSuportado(pushSuportado());
    setSugestao(horaPreferida());
  }, []);

  const ligar = async () => {
    setOcupado(true); setErro(null);
    const res = await ativarPush(cfg.hora, cfg.angelus);
    setOcupado(false);
    if (!res.ok) { setErro(mensagemPush(res.erro)); return; }
    salvar({ notif: true });
  };

  const desligar = async () => {
    setOcupado(true);
    await desativarPush();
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
