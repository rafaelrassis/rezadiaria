"use client";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { M, O, conjuntoDeHoje, Conjunto, NOVENAS } from "@/lib/oracoes";
import { diaDoAdvento, diaNovenaNatal } from "@/lib/tempos";
import { sortearIntencao, denunciarIntencao, IntencaoPublica } from "@/lib/grupoClient";
import { Devocao, Passo, montar, nomeDevocao, partes } from "@/lib/passos";
import { getCfg, setCfg, getIntencoes, getPos, setPos, marcarHoje, avancarNovena, getNovena, mostraCorrente, getFamilia, quemPuxa, getHist, streak, Cfg } from "@/lib/store";
import { compartilharFim } from "@/lib/card";
import { useWakeLock } from "@/hooks/useWakeLock";
import { useReprodutor } from "@/hooks/useAudio";
import Sheet from "@/components/Sheet";
import Rosario, { posicaoNoRosario } from "@/components/Rosario";
import Arte from "@/components/Arte";
import Tema from "@/components/Tema";
import Tour, { PassoTour, jaViu } from "@/components/Tour";
import { LEGENDA_CLIQUE, LEGENDA_TATO, destravarSom, marcaDoPasso, sinalizar, temVibracao } from "@/lib/tato";
import Switch from "@/components/Switch";
import {
  pingGrupo, sairDaSala, registrarReza, sortearPedidoDaSala, PedidoDaSala,
  mandarPasso, encerrarPuxada, ouvirPuxada, convidarParaSeguir,
  lerCirculo, entrarNoCirculo, lerNome,
} from "@/lib/grupoClient";

const DEVS: Devocao[] = [
  "terco", "misericordia", "ladainha", "angelus", "novena",
  "advento", "novena-natal", "viasacra", "maria", "finados", "noite", "crianca",
  "rosario", "rosario-completo", "sao-miguel", "coroa-franciscana", "enfermos", "oficio",
];

const PASSOS_REZO: PassoTour[] = [
  { alvo: "palco", titulo: "Toque para avançar", texto: "Cada toque na tela passa para a próxima oração. O número grande mostra em qual Ave-Maria você está." },
  { alvo: "rosario", titulo: "Ou arraste pelas contas", texto: "Passe o dedo de conta em conta, como num rosário de verdade. A conta da vez fica acesa, e cada tipo vibra diferente — dá para rezar sem olhar." },
  { alvo: "ler", titulo: "O texto da oração", texto: "Não lembra as palavras? Ligue o Ler e o texto completo aparece na tela." },
  { alvo: "prog", titulo: "Onde você está", texto: "A barra mostra o quanto falta. Se sair no meio, o app volta exatamente daqui." },
  { alvo: "cfg-rezo", titulo: "Áudio guiado", texto: "Aqui você liga a voz que reza com você: ela diz a primeira parte e silencia na sua. Também ajusta letra grande, tema e vibração." },
];

/** devoções que seguem a estrutura de contas do rosário */
const COM_ROSARIO = new Set<Devocao>(["terco", "rosario", "rosario-completo", "misericordia", "crianca", "coroa-franciscana", "enfermos"]);

export default function Rezar({ params }: { params: Promise<{ dev: string }> }) {
  const { dev: devParam } = use(params);
  const dev = (DEVS.includes(devParam as Devocao) ? devParam : "terco") as Devocao;
  const qs = useSearchParams();
  const r = useRouter();

  const novenaSlug = qs.get("n") ?? NOVENAS[0].slug;
  const sala = qs.get("sala");
  const retomar = qs.get("retomar") === "1";
  /** terço puxado em voz: um conduz, os outros seguem o passo dele */
  const puxando = !!sala && qs.get("puxar") === "1";
  const seguindo = !!sala && qs.get("seguir") === "1";

  const [pronto, setPronto] = useState(false);
  const [conj, setConj] = useState<Conjunto>("gloriosos");
  const [cfg, setC] = useState<Cfg>(getCfg());
  const [i, setI] = useState(0);
  const [pausado, setPausado] = useState(true);
  const [shCfg, setShCfg] = useState(false);
  const [tour, setTour] = useState(false);
  const [int, setInt] = useState<string[]>([]);
  const [familia, setFam] = useState<string[]>([]);
  const diaNov = useRef(1);
  const diaSaz = useRef(1);
  const [corrente, setCorrente] = useState<IntencaoPublica | null>(null);
  // pedido do próprio grupo: tem nome e vem antes da corrente de estranhos
  const [pedidoSala, setPedidoSala] = useState<PedidoDaSala | null>(null);
  const buscouPedidoSala = useRef(false);
  const [fim, setFim] = useState<{ aves: number; dias: number } | null>(null);
  const [compart, setCompart] = useState("");
  const [denunciada, setDenunciada] = useState(false);
  const buscouCorrente = useRef(false);
  const [puxador, setPuxador] = useState<string | null>(null);
  const [perdeuPuxada, setPerdeuPuxada] = useState(false);
  /** o puxador pediu que só o aparelho dele fale (grupo na mesma sala) */
  /** quem chegou pelo link do WhatsApp e ainda não é do grupo */
  const [faltaEntrar, setFaltaEntrar] = useState(false);
  const [nomeNovo, setNomeNovo] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [mudoPedido, setMudoPedido] = useState(false);
  const [soEuFalo, setSoEuFalo] = useState(false);
  const [falarMesmo, setFalarMesmo] = useState(false);

  useEffect(() => {
    const p = getPos();
    setConj((p?.conj as Conjunto) ?? conjuntoDeHoje());
    diaNov.current = getNovena(novenaSlug).dia;
    const q = Number(qs.get("dia"));
    diaSaz.current =
      Number.isFinite(q) && q > 0 ? q
      : dev === "advento" ? (diaDoAdvento() ?? 1)
      : dev === "novena-natal" ? (diaNovenaNatal() ?? 1)
      : dev === "maria" ? new Date().getDate()
      : dev === "finados" ? new Date().getDate()
      : 1;
    setC(getCfg());
    setInt(getIntencoes());
    setFam(getFamilia());
    setPronto(true);
    if (!jaViu("rezo")) setTour(true);
  }, [novenaSlug]);

  const passos = useMemo<Passo[]>(
    () =>
      pronto
        ? montar(dev, conj, {
            novenaSlug, diaNovena: diaNov.current, diaSazonal: diaSaz.current,
            horaOficio: qs.get("hora") ?? undefined, cantado: cfg.cantado,
          })
        : [],
    [pronto, dev, conj, novenaSlug, cfg.cantado, qs]
  );

  useEffect(() => {
    if (!pronto || !passos.length) return;
    const p = getPos();
    if (retomar && !seguindo && p && p.dev === dev) setI(Math.min(p.i, passos.length - 1));
  }, [pronto, passos.length, retomar, dev, seguindo]);

  const iRef = useRef(0); iRef.current = i;
  const passosRef = useRef<Passo[]>([]); passosRef.current = passos;

  const { tocar, cancelar } = useReprodutor({
    partesDoPasso: () => partes(passosRef.current[iRef.current]),
    chaveDoPasso: () => passosRef.current[iRef.current]?.x ?? "",
    fim: () => iRef.current >= passosRef.current.length - 1,
    // quem segue não avança sozinho: espera o passo do puxador
    avancar: () => { if (!seguindo) setI((v) => Math.min(v + 1, passosRef.current.length - 1)); },
    dueto: cfg.dueto,
    vel: cfg.vel,
    voz: cfg.voz,
  });

  // o puxador publica o passo em que está; o primeiro envio chama o grupo
  const primeiroPasso = useRef(true);
  useEffect(() => {
    if (!puxando || !sala || !pronto) return;
    const avisar = primeiroPasso.current;
    primeiroPasso.current = false;
    mandarPasso(sala, i, avisar, soEuFalo).then((res) => {
      if (res === "ocupada") setPerdeuPuxada(true);
    });
  }, [puxando, sala, pronto, i, soEuFalo]);

  // ao sair da tela, a condução termina em vez de esperar o relógio
  useEffect(() => {
    if (!puxando || !sala) return;
    const fechar = () => { void encerrarPuxada(sala); };
    window.addEventListener("pagehide", fechar);
    return () => { window.removeEventListener("pagehide", fechar); fechar(); };
  }, [puxando, sala]);

  // o link ?seguir=1 circula no WhatsApp, então ele chega a quem não é do
  // grupo. A tela acompanha de qualquer jeito, mas sem entrar a reza não conta
  // para a sequência nem aparece para os outros: vale pedir o nome aqui.
  useEffect(() => {
    if (!seguindo || !sala) return;
    setNomeNovo(lerNome(sala));
    lerCirculo(sala).then((c) => { if (c?.privada) setFaltaEntrar(!c.sou.membro); }).catch(() => {});
  }, [seguindo, sala]);

  // quem segue pega o passo do puxador pelo mesmo SSE da sala
  useEffect(() => {
    if (!seguindo || !sala) return;
    return ouvirPuxada(sala, (p) => {
      setPuxador(p?.por ?? null);
      setMudoPedido(p?.mudo === true);
      if (!p) return;
      setI(Math.min(p.passo, Math.max(0, passosRef.current.length - 1)));
    });
  }, [seguindo, sala]);

  useWakeLock(pronto);

  // áudio: começa/para conforme o estado
  const calado = seguindo && mudoPedido && !falarMesmo;

  useEffect(() => {
    if (!pronto) return;
    if (cfg.audio && !pausado && !calado) tocar();
    else cancelar();
  }, [cfg.audio, pausado, pronto, calado, tocar, cancelar]);

  useEffect(() => { if (cfg.audio && pronto) setPausado(false); }, [cfg.audio, pronto]);
  useEffect(() => () => { cancelar(); }, [cancelar]);

  const p = passos[i];
  const iAnterior = useRef(-1);

  useEffect(() => {
    if (!p || iAnterior.current === i) return;
    const primeiro = iAnterior.current === -1;
    iAnterior.current = i;
    if (!primeiro) sinalizar(marcaDoPasso(p), { tato: cfg.tato, clique: cfg.clique });
  }, [i, p, cfg.tato, cfg.clique]);

  // persistência + conclusão + ping da sala
  useEffect(() => {
    if (!p) return;
    setPos({ dev, conj, i, novena: novenaSlug, dia: diaNov.current });
    if (p.x === "fim") {
      const aves = passosRef.current.filter((x) => x.x === "ave" || x.x === "paixao").length;
      marcarHoje(dev, aves);
      if (dev === "novena") avancarNovena(novenaSlug);
      cancelar();
      // o dia conta para o grupo mesmo fora do horário combinado: é o que
      // sustenta a sequência da sala quando alguém reza sozinho mais tarde
      if (sala) void registrarReza(sala);
      // os números do card saem daqui, depois de marcarHoje contar o dia de hoje
      setFim({ aves, dias: streak(getHist()) });
    }
  }, [i, p, dev, conj, novenaSlug, cancelar, sala]);

  useEffect(() => {
    if (!sala || !p || p.x === "fim") return;
    pingGrupo(sala, i, passos.length);
    const t = setInterval(() => pingGrupo(sala, iRef.current, passosRef.current.length), 20000);
    return () => clearInterval(t);
  }, [sala, p, i, passos.length]);

  // sai da sala ao fechar ou ao terminar, para o contador cair na hora
  useEffect(() => {
    if (!sala) return;
    const sair = () => sairDaSala(sala);
    // pagehide cobre o fechar da aba e o iOS mandando o app para segundo plano
    window.addEventListener("pagehide", sair);
    return () => { window.removeEventListener("pagehide", sair); sair(); };
  }, [sala]);

  const podeCorrente = mostraCorrente(cfg);

  // o pedido do grupo entra na 2ª dezena e a corrente de estranhos na 3ª: são
  // dois pedidos por terço, cada um no seu lugar, sem competir pela tela
  useEffect(() => {
    if (!sala || buscouPedidoSala.current) return;
    if (dev !== "terco" || !p || p.dez !== 2) return;
    buscouPedidoSala.current = true;
    sortearPedidoDaSala(sala).then(setPedidoSala).catch(() => {});
  }, [sala, dev, p]);

  useEffect(() => {
    if (!podeCorrente || buscouCorrente.current) return;
    if (dev !== "terco" || !p || p.dez !== 3) return;
    buscouCorrente.current = true;
    sortearIntencao().then(setCorrente).catch(() => {});
  }, [podeCorrente, dev, p]);

  const avancar = useCallback(() => {
    setI((v) => (v >= passosRef.current.length - 1 ? v : v + 1));
  }, []);

  /** arrastar o dedo até uma conta adiante avança o quanto for preciso */
  const irParaConta = useCallback((alvo: number) => {
    setI((v) => {
      let j = v;
      // no máximo uma dezena de passos por gesto, para não disparar longe
      for (let k = 0; k < 14 && j < passosRef.current.length - 1; k++) {
        if (posicaoNoRosario(passosRef.current[j]) >= alvo) break;
        j++;
      }
      return j;
    });
  }, []);

  const clique = () => {
    destravarSom();
    if (cfg.audio) { setPausado((v) => !v); return; }
    // quem segue não controla o passo — o toque avançaria à frente do grupo
    if (seguindo) return;
    avancar();
  };
  const salvar = (x: Partial<Cfg>) => { const n = { ...cfg, ...x }; setC(n); setCfg(n); };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowRight") { e.preventDefault(); clique(); }
      if (e.key === "ArrowLeft") { cancelar(); setI((v) => Math.max(0, v - 1)); }
      if (e.key === "Escape") r.push("/");
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  if (!pronto || !p)
    return (
      <div className="tela">
        <header><span className="ico">‹</span><div className="mid"><div className="conjunto">&nbsp;</div><div className="dezena" /></div></header>
        <main className="palco"><div className="titulo">Sinal da Cruz</div></main>
        <div className="prog"><i style={{ width: "0%" }} /></div>
      </div>
    );

  const temConta = (p.tot ?? 0) > 1;
  const intencao = p.dez ? int[p.dez - 1] : "";
  const texto = p.x === "lad"
    ? (p.lista ?? []).map((x) => `${x} — <b>rogai por nós.</b>`).join("<br>")
    : p.x === "exame"
    ? (p.lista ?? []).map((x) => `${x}`).join("<br><br>")
    : cfg.ler && O[p.x] ? O[p.x] : "";

  return (
    <div className="tela">
      <Tema cfg={cfg} />
      <header>
        <button className="ico" onClick={() => { cancelar(); r.push("/"); }} aria-label="voltar">‹</button>
        <div className="mid">
          <div className="conjunto">{nomeDevocao(dev, conj, novenaSlug)}</div>
          <div className="dezena">
            {p.dezGlobal
              ? `Dezena ${p.dezGlobal} de ${dev === "rosario-completo" ? 20 : 15}`
              : p.dez
              ? `${dev === "sao-miguel" ? "Coro" : "Dezena"} ${p.dez} de ${
                  dev === "viasacra" ? 14 : dev === "sao-miguel" ? 9 : dev === "coroa-franciscana" ? 7 : 5
                }`
              : dev === "novena"
              ? `Dia ${diaNov.current} de 9`
              : ""}
            {sala ? ` · sala ${sala}` : ""}
            {puxando ? " · você puxa" : seguindo ? (puxador ? ` · segue ${puxador}` : " · esperando") : ""}
          </div>
        </div>
        <button className="ico" data-tour="cfg-rezo" onClick={() => setShCfg(true)} aria-label="ajustes">⚙</button>
      </header>

      <main className="palco" data-tour="palco" onClick={clique}>
        <div className="titulo">{p.t}</div>
        {p.s && <div className="sub">{p.s}</div>}
        {p.med && (!cfg.ler || ["temaDia", "proposito", "estacao", "novenaDia"].includes(p.x)) && (
          <div className="medit">{p.med}</div>
        )}
        {cfg.arte && p.x === "misterio" && p.conj && (
          <Arte conj={p.conj} dez={dev === "crianca" ? (p.n ?? 1) : (p.dez ?? 1)} />
        )}
        {cfg.revezar && p.dez && quemPuxa(familia, p.dez) && (
          <div className="puxa">puxa <b>{quemPuxa(familia, p.dez)}</b></div>
        )}
        {intencao && <div className="intencao">por {intencao}</div>}
        {perdeuPuxada && (
          <div className="intencao" style={{ borderStyle: "dashed", marginTop: 14 }}>
            Alguém do grupo já estava puxando. Você está rezando no seu próprio passo.
          </div>
        )}
        {faltaEntrar && (
          <div className="intencao" style={{ borderStyle: "dashed", marginTop: 14 }}
            onClick={(e) => e.stopPropagation()}>
            Você está acompanhando como visita. Entre no grupo para a sua reza contar.
            <div className="int" style={{ marginTop: 10 }}>
              <input value={nomeNovo} placeholder="seu nome" maxLength={40}
                onChange={(e) => setNomeNovo(e.target.value)} />
            </div>
            <button className="bt" style={{ flex: "none" }}
              disabled={entrando || nomeNovo.trim().length < 2}
              onClick={async () => {
                setEntrando(true);
                const res = await entrarNoCirculo(sala!, nomeNovo.trim());
                setEntrando(false);
                if (res.ok) setFaltaEntrar(false);
              }}>
              {entrando ? "Entrando..." : "Entrar no grupo"}
            </button>
          </div>
        )}
        {calado && (
          <div className="intencao" style={{ borderStyle: "dashed", marginTop: 14 }}>
            {puxador ?? "O puxador"} está rezando em voz alta — este aparelho acompanha calado.{" "}
            <button className="bt" style={{ flex: "none", marginTop: 8 }}
              onClick={(e) => { e.stopPropagation(); destravarSom(); setFalarMesmo(true); }}>
              Falar mesmo assim
            </button>
          </div>
        )}
        {seguindo && !puxador && (
          <div className="intencao" style={{ borderStyle: "dashed", marginTop: 14 }}>
            Esperando o puxador começar. A tela anda junto com ele.
          </div>
        )}
        {pedidoSala && p.dez === 2 && (
          <div className="intencao" style={{ borderStyle: "dashed", marginTop: 14 }}>
            {pedidoSala.nome} pediu: {pedidoSala.texto}
          </div>
        )}
        {corrente && podeCorrente && p.dez === 3 && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14 }}>
            <div className="intencao" style={{ borderStyle: "dashed", marginTop: 0 }}>
              alguém pediu: {corrente.texto}
            </div>
            <button
              className="ico"
              title="denunciar este pedido"
              style={{ fontSize: 14, opacity: denunciada ? 0.4 : 1 }}
              onClick={async (e) => {
                e.stopPropagation();
                if (denunciada) return;
                setDenunciada(true);
                await denunciarIntencao(corrente.id);
                setCorrente(null);
              }}
            >
              ⚑
            </button>
          </div>
        )}
        {temConta && <div className="conta">{p.n}</div>}
        {cfg.rosario && COM_ROSARIO.has(dev) ? (
          <div style={{ marginTop: 14 }} data-tour="rosario">
            <Rosario passo={p} compacto={temConta} onConta={cfg.arrastar ? (n) => { destravarSom(); irParaConta(n); } : undefined} />
          </div>
        ) : (
          temConta && (
            <div className="contas">
              {Array.from({ length: p.tot ?? 0 }, (_, k) => {
                const n = k + 1;
                return <div key={k} className={`b${n < (p.n ?? 0) ? " on" : n === p.n ? " now" : ""}`} />;
              })}
            </div>
          )
        )}
        {texto && <div className="texto" dangerouslySetInnerHTML={{ __html: texto }} />}
        {p.x === "fim" && fim && (
          <div style={{ marginTop: 18, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <button
              className="bt ativo"
              style={{ flex: "none", padding: "11px 20px" }}
              onClick={async (e) => {
                e.stopPropagation();
                const r = await compartilharFim(nomeDevocao(dev, conj, novenaSlug), fim.aves, fim.dias);
                setCompart(r === "baixado" ? "Imagem salva" : r === "erro" ? "Não deu" : "");
                setTimeout(() => setCompart(""), 2500);
              }}
            >
              ⤴ Compartilhar esta reza
            </button>
            {compart && <div className="toque">{compart}</div>}
          </div>
        )}
        <div className="toque">
          {p.x === "fim"
            ? ""
            : cfg.audio
            ? pausado ? "toque para retomar" : "tocando — toque para pausar"
            : cfg.rosario && cfg.arrastar && COM_ROSARIO.has(dev)
            ? "arraste pelas contas ou toque na tela"
            : "toque para continuar"}
        </div>
        {cfg.contas && p.x !== "fim" && <div className="zona">zona de toque</div>}
      </main>

      <div className="prog" data-tour="prog"><i style={{ width: `${(i / (passos.length - 1)) * 100}%` }} /></div>

      <footer>
        <button className="bt" onClick={() => { cancelar(); setI((v) => Math.max(0, v - 1)); }}>← Voltar</button>
        <button className={`bt${cfg.ler ? " ativo" : ""}`} data-tour="ler" onClick={() => salvar({ ler: !cfg.ler })}>Ler</button>
        <button className="bt" onClick={() => { cancelar(); avancar(); }}>Pular →</button>
      </footer>

      <Tour id="rezo" aberto={tour} aoFechar={() => setTour(false)} passos={PASSOS_REZO} />

      <Sheet aberto={shCfg} fechar={() => setShCfg(false)} titulo="Ajustes">
        <div className="row">
          <div>Áudio guiado<small>a voz reza junto com você</small></div>
          <Switch on={cfg.audio} onToggle={() => salvar({ audio: !cfg.audio })} />
        </div>
        <div className="row">
          <div>Modo dueto<small>a voz reza a 1ª parte e silencia na sua</small></div>
          <Switch on={cfg.dueto} onToggle={() => salvar({ dueto: !cfg.dueto })} />
        </div>
        <div className="row">
          <div>Velocidade</div>
          <div className="vel">
            {[["0.78", "Lenta"], ["0.92", "Normal"], ["1.1", "Rápida"]].map(([v, l]) => (
              <button key={v} className={cfg.vel === parseFloat(v) ? "on" : ""}
                onClick={() => salvar({ vel: parseFloat(v) })}>{l}</button>
            ))}
          </div>
        </div>
        <div className="row">
          <div>Modo família<small>letra grande, para a TV ou em voz alta</small></div>
          <Switch on={cfg.familia} onToggle={() => salvar({ familia: !cfg.familia })} />
        </div>
        {cfg.familia && cfg.corrente && (
          <div className="row">
            <div>Pedido de estranhos<small>no modo família fica escondido, a menos que você queira</small></div>
            <Switch on={cfg.correnteFamilia} onToggle={() => salvar({ correnteFamilia: !cfg.correnteFamilia })} />
          </div>
        )}
        {puxando && (
          <>
            <div className="row">
              <div>Só este aparelho fala<small>para o grupo na mesma sala: os outros acompanham calados</small></div>
              <Switch on={soEuFalo} onToggle={() => setSoEuFalo((v) => !v)} />
            </div>
            <button className="card" onClick={async () => {
              const res = await convidarParaSeguir(sala!);
              setCompart(res === "copiado" ? "Convite copiado" : res === "erro" ? "Não deu" : "");
              setTimeout(() => setCompart(""), 2500);
            }}>
              <div><div className="t">Chamar no WhatsApp</div>
                <div className="d">link que já entra seguindo a sua reza</div></div>
              <div className="seta">⤴</div>
            </button>
          </>
        )}
        <div className="row">
          <div>Terço cantado<small>Ave, ave, ave Maria entre as dezenas</small></div>
          <Switch on={cfg.cantado} onToggle={() => salvar({ cantado: !cfg.cantado })} />
        </div>
        {familia.length > 0 && (
          <div className="row">
            <div>Revezar quem puxa<small>{familia.join(", ")}</small></div>
            <Switch on={cfg.revezar} onToggle={() => salvar({ revezar: !cfg.revezar })} />
          </div>
        )}
        <div className="row">
          <div>Arte nos mistérios<small>uma pintura clássica em cada mistério</small></div>
          <Switch on={cfg.arte} onToggle={() => salvar({ arte: !cfg.arte })} />
        </div>
        <div className="row">
          <div>Mostrar o rosário<small>desenho das contas em vez das bolinhas</small></div>
          <Switch on={cfg.rosario} onToggle={() => salvar({ rosario: !cfg.rosario })} />
        </div>
        <div className="row">
          <div>Rezar arrastando<small>passe o dedo pelas contas, como num rosário</small></div>
          <Switch on={cfg.arrastar} onToggle={() => salvar({ arrastar: !cfg.arrastar })} />
        </div>
        <div className="row">
          <div>Vibração tátil<small>{LEGENDA_TATO}</small></div>
          <Switch on={cfg.tato} onToggle={() => salvar({ tato: !cfg.tato })} />
        </div>
        <div className="row">
          <div>Clique sonoro<small>{LEGENDA_CLIQUE}</small></div>
          <Switch on={cfg.clique} onToggle={() => { destravarSom(); salvar({ clique: !cfg.clique }); }} />
        </div>
        <div className="row">
          <div>Modo contas<small>zona fixa de toque</small></div>
          <Switch on={cfg.contas} onToggle={() => salvar({ contas: !cfg.contas })} />
        </div>
        {dev === "terco" && (
          <>
            <h3 style={{ marginTop: 14 }}>Mistérios</h3>
            {(Object.keys(M) as Conjunto[]).map((k) => (
              <button key={k} className={`opt${k === conj ? " sel" : ""}`}
                onClick={() => { cancelar(); setConj(k); setI(0); setShCfg(false); }}>
                <span>{M[k].nome}</span><small>{M[k].dias}</small>
              </button>
            ))}
          </>
        )}
      </Sheet>
    </div>
  );
}
