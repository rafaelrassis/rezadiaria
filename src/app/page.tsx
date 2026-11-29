"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { M, NOVENAS, conjuntoDeHoje, Conjunto } from "@/lib/oracoes";
import { getCfg, setCfg, getHist, streak, getIntencoes, setIntencoes, getFamilia, setFamilia, getPos, getNovena, diaStr, Cfg } from "@/lib/store";
import { nomeDevocao } from "@/lib/passos";
import Sheet from "@/components/Sheet";
import Switch from "@/components/Switch";
import Liturgia from "@/components/Liturgia";
import Notificacao from "@/components/Notificacao";
import Sazonais from "@/components/Sazonais";
import Retrospecto from "@/components/Retrospecto";
import Instalar from "@/components/Instalar";
import Historico from "@/components/Historico";
import InstalarAjustes from "@/components/InstalarAjustes";
import Tour, { PassoTour, esquecerTours, jaViu } from "@/components/Tour";
import Tema from "@/components/Tema";
import { VOZES, vozDisponivel } from "@/lib/audio";
import { compartilharCard } from "@/lib/card";
import { horaDeAgora } from "@/lib/oficio";

const DIAS = ["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];

const PASSOS_INICIO: PassoTour[] = [
  { titulo: "Bem-vindo", texto: "Um passeio rápido de 30 segundos pelo app. Dá para pular a qualquer momento." },
  { alvo: "terco", titulo: "O terço de hoje", texto: "O conjunto de mistérios já vem escolhido pelo dia da semana. É só tocar e começar." },
  { alvo: "mist", titulo: "Trocar os mistérios", texto: "Quer rezar outro conjunto? Toque nas setas para escolher entre gozosos, dolorosos, gloriosos e luminosos." },
  { alvo: "sazonal", titulo: "O tempo litúrgico", texto: "No Advento, na Quaresma, no mês de Maria e em Finados, a devoção do tempo aparece aqui sozinha — e some quando passa." },
  { alvo: "streak", titulo: "Sua sequência", texto: "Cada reza concluída acende um ponto. O número grande são os dias seguidos; o botão ao lado gera uma imagem para compartilhar." },
  { alvo: "caminhada", titulo: "Sua caminhada", texto: "Quantas Ave-Marias você já rezou desde sempre, o que mais reza e qual o próximo marco." },
  { alvo: "noite", titulo: "Antes de dormir", texto: "Um exame de consciência curto, em cinco blocos. Leva cinco minutos." },
  { alvo: "corrente", titulo: "Corrente de intenções", texto: "Peça oração de forma anônima. Seu pedido aparece para um estranho, e o dele aparece na sua terceira dezena." },
  { alvo: "caminhada", titulo: "Guarde a caminhada", texto: "O app não tem conta: tudo mora neste aparelho. Em 'Guardar a caminhada' você cria uma cópia e traz de volta em qualquer celular." },
  { alvo: "ajustes", titulo: "Onde tudo se ajusta", texto: "Áudio guiado, voz, tamanho da letra, tema claro, lembrete diário e instalação do app. Vale abrir." },
];

export default function Menu() {
  const r = useRouter();
  const [pronto, setPronto] = useState(false);
  const [conj, setConj] = useState<Conjunto>("gloriosos");
  const [hist, setHist] = useState<string[]>([]);
  const [int, setInt] = useState<string[]>(["", "", "", "", ""]);
  const [cfg, setC] = useState<Cfg>(getCfg());
  const [shMist, setShMist] = useState(false);
  const [shNov, setShNov] = useState(false);
  const [shCfg, setShCfg] = useState(false);
  const [vozesOk, setVozesOk] = useState<string[]>(["sistema"]);
  const [compart, setCompart] = useState("");
  const [fam, setFam] = useState<string[]>([]);
  const [nomeNovo, setNomeNovo] = useState("");
  const [tour, setTour] = useState(false);
  const pos = pronto ? getPos() : null;

  useEffect(() => {
    const p = getPos();
    setConj((p?.conj as Conjunto) ?? conjuntoDeHoje());
    setHist(getHist());
    setInt(getIntencoes());
    setFam(getFamilia());
    setC(getCfg());
    setPronto(true);
    if (!jaViu("inicio")) setTour(true);
  }, []);

  useEffect(() => {
    // só oferece uma voz gravada se ela tiver de fato os arquivos
    Promise.all(VOZES.map(async (v) => ((await vozDisponivel(v.id)) ? v.id : null)))
      .then((r) => setVozesOk(r.filter(Boolean) as string[]))
      .catch(() => {});
  }, []);

  const salvar = (p: Partial<Cfg>) => { const n = { ...cfg, ...p }; setC(n); setCfg(n); };
  const n = streak(hist), set = new Set(hist);
  const hoje = new Date();

  if (!pronto)
    return (
      <div className="tela scroll">
        <div className="marca">Reza <em>Diária</em></div>
        <div className="hoje">&nbsp;</div>
      </div>
    );

  return (
    <div className="tela scroll">
      <Tema cfg={cfg} />
      <Instalar />

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <div className="marca">Reza <em>Diária</em></div>
          <div className="hoje">Hoje é {DIAS[hoje.getDay()]} — {M[conjuntoDeHoje()].nome}</div>
        </div>
        <button className="ico" data-tour="ajustes" onClick={() => setShCfg(true)} aria-label="ajustes">⚙</button>
      </div>

      <div className="streak" data-tour="streak">
        <div className="n">{n}</div>
        <div style={{ flex: 1 }}>
          <div className="l">
            {n === 1 ? "dia seguido" : "dias seguidos"}
            <br />
            <span>{hist.length} terço{hist.length === 1 ? "" : "s"} no total</span>
          </div>
          <div className="cal">
            {Array.from({ length: 36 }, (_, k) => {
              const d = new Date(); d.setDate(d.getDate() - (35 - k));
              return <i key={k} className={set.has(diaStr(d)) ? "on" : ""} />;
            })}
          </div>
        </div>
        {n > 0 && (
          <button className="ico" title="compartilhar"
            onClick={async () => {
              const r = await compartilharCard(n, hist.length);
              setCompart(r === "baixado" ? "Imagem salva" : r === "erro" ? "Não deu" : "");
              setTimeout(() => setCompart(""), 2500);
            }}>⤴</button>
        )}
      </div>
      {compart && <div className="nota" style={{ marginTop: -4 }}>{compart}</div>}

      {pos && pos.i > 0 && (
        <button className="card dest" onClick={() => r.push(`/rezar/${pos.dev}?retomar=1`)}>
          <div>
            <div className="t">Continuar de onde parou</div>
            <div className="d">{nomeDevocao(pos.dev as never, pos.conj as Conjunto, pos.novena)}</div>
          </div>
          <div className="seta">↻</div>
        </button>
      )}

      <div className="card dest" data-tour="terco" onClick={() => r.push("/rezar/terco")}>
        <div>
          <div className="t">Santo Terço</div>
          <div className="d">{M[conj].nome}</div>
        </div>
        <button className="seta" style={{ background: "none", border: "none" }}
          data-tour="mist" onClick={(e) => { e.stopPropagation(); setShMist(true); }} aria-label="trocar mistérios">⇄</button>
      </div>

      <Retrospecto />

      <div data-tour="sazonal"><Sazonais /></div>

      <button className="card" onClick={() => r.push("/rezar/rosario")}>
        <div><div className="t">Rosário</div><div className="d">Os 15 mistérios de uma vez · 150 Ave-Marias</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" onClick={() => r.push("/rezar/rosario-completo")}>
        <div><div className="t">Rosário completo</div><div className="d">Os 20 mistérios, com os luminosos · 200 Ave-Marias</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" onClick={() => r.push("/rezar/misericordia")}>
        <div><div className="t">Terço da Misericórdia</div><div className="d">Coroinha da Divina Misericórdia</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" onClick={() => r.push("/rezar/ladainha")}>
        <div><div className="t">Ladainha de Nossa Senhora</div><div className="d">Lauretana — 54 invocações</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" onClick={() => r.push("/rezar/angelus")}>
        <div><div className="t">Angelus</div><div className="d">Oração das 6h, 12h e 18h</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" onClick={() => setShNov(true)}>
        <div><div className="t">Novenas</div><div className="d">{NOVENAS.length} novenas de 9 dias</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" onClick={() => r.push("/rezar/oficio")}>
        <div><div className="t">Pequeno Ofício de Nossa Senhora</div>
          <div className="d">{horaDeAgora().nome} — {horaDeAgora().quando} · versão curta</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" onClick={() => r.push("/rezar/coroa-franciscana")}>
        <div><div className="t">Coroa Franciscana</div><div className="d">As sete alegrias de Nossa Senhora · 7 dezenas</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" onClick={() => r.push("/rezar/sao-miguel")}>
        <div><div className="t">Coroa Angélica de São Miguel</div><div className="d">Os nove coros dos anjos</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" onClick={() => r.push("/rezar/enfermos")}>
        <div><div className="t">Terço dos Enfermos</div><div className="d">Cinco curas do Evangelho, por quem está doente</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" data-tour="noite" onClick={() => r.push("/rezar/noite")}>
        <div><div className="t">Oração da Noite</div><div className="d">Exame do dia em 5 minutos, antes de dormir</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" onClick={() => r.push("/rezar/crianca")}>
        <div><div className="t">Terço das crianças</div><div className="d">Uma dezena só, com linguagem simples</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" onClick={() => r.push("/grupo")}>
        <div><div className="t">Rezar em grupo</div><div className="d">Crie uma sala e reze junto por um código</div></div>
        <div className="seta">›</div>
      </button>
      <button className="card" data-tour="corrente" onClick={() => r.push("/intencoes")}>
        <div><div className="t">Corrente de intenções</div><div className="d">Peça oração e reze pelo pedido de um estranho</div></div>
        <div className="seta">›</div>
      </button>

      <button className="card" onClick={() => r.push("/backup")}>
        <div><div className="t">Guardar a caminhada</div><div className="d">cópia do seu histórico, para não perder ao trocar de celular</div></div>
        <div className="seta">›</div>
      </button>

      <div data-tour="caminhada"><Historico diasSeguidos={n} /></div>

      <Liturgia />

      <div className="sect">Intenções por dezena</div>
      {[0, 1, 2, 3, 4].map((k) => (
        <div className="int" key={k}>
          <label>{k + 1}ª dezena</label>
          <input
            value={int[k] ?? ""}
            placeholder="por quem você reza..."
            onChange={(e) => { const v = [...int]; v[k] = e.target.value; setInt(v); setIntencoes(v); }}
          />
        </div>
      ))}

      <Tour id="inicio" aberto={tour} aoFechar={() => setTour(false)} passos={PASSOS_INICIO} />

      <Sheet aberto={shMist} fechar={() => setShMist(false)} titulo="Escolher mistérios">
        {(Object.keys(M) as Conjunto[]).map((k) => (
          <button key={k} className={`opt${k === conj ? " sel" : ""}`}
            onClick={() => { setConj(k); setShMist(false); }}>
            <span>{M[k].nome}</span><small>{M[k].dias}</small>
          </button>
        ))}
        <div className="nota">Por padrão o app já abre o conjunto do dia.</div>
      </Sheet>

      <Sheet aberto={shNov} fechar={() => setShNov(false)} titulo="Novenas">
        {NOVENAS.map((nv) => {
          const e = getNovena(nv.slug);
          return (
            <button key={nv.slug} className="opt" onClick={() => r.push(`/rezar/novena?n=${nv.slug}`)}>
              <span>{nv.nome}</span><small>dia {e.dia} de 9</small>
            </button>
          );
        })}
      </Sheet>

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
          <div>Modo família<small>letra grande, para rezar em voz alta ou na TV</small></div>
          <Switch on={cfg.familia} onToggle={() => salvar({ familia: !cfg.familia })} />
        </div>
        <div className="row">
          <div>Modo contas<small>zona fixa na tela para rezar de olhos fechados</small></div>
          <Switch on={cfg.contas} onToggle={() => salvar({ contas: !cfg.contas })} />
        </div>
        <div className="row">
          <div>Mostrar o texto das orações</div>
          <Switch on={cfg.ler} onToggle={() => salvar({ ler: !cfg.ler })} />
        </div>
        <div className="row">
          <div>Arte nos mistérios<small>uma pintura clássica em cada mistério</small></div>
          <Switch on={cfg.arte} onToggle={() => salvar({ arte: !cfg.arte })} />
        </div>
        <div className="row">
          <div>Terço cantado<small>Ave, ave, ave Maria entre as dezenas</small></div>
          <Switch on={cfg.cantado} onToggle={() => salvar({ cantado: !cfg.cantado })} />
        </div>

        <h3 style={{ marginTop: 14 }}>Rezar em família</h3>
        <div className="row">
          <div>Revezar quem puxa<small>o app mostra de quem é a vez em cada dezena</small></div>
          <Switch on={cfg.revezar} onToggle={() => salvar({ revezar: !cfg.revezar })} />
        </div>
        {fam.map((nome, k) => (
          <div className="row" key={`${nome}-${k}`}>
            <div>{k + 1}ª dezena em diante · {nome}</div>
            <button className="bt" style={{ flex: "none", padding: "7px 12px" }}
              onClick={() => { const v = fam.filter((_, i) => i !== k); setFam(v); setFamilia(v); }}>tirar</button>
          </div>
        ))}
        <div className="int">
          <label>Quem reza junto</label>
          <input value={nomeNovo} placeholder="Vó Maria" maxLength={24}
            onChange={(e) => setNomeNovo(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || !nomeNovo.trim()) return;
              const v = [...fam, nomeNovo.trim()].slice(0, 12);
              setFam(v); setFamilia(v); setNomeNovo("");
            }} />
        </div>
        <div className="nota">
          Digite um nome e aperte Enter. A ordem é a ordem das dezenas, e a lista fica só neste aparelho.
        </div>
        <h3 style={{ marginTop: 14 }}>Aplicativo</h3>
        <InstalarAjustes />
        <div className="row">
          <div>Ver o tutorial de novo<small>mostra o passo a passo das telas</small></div>
          <button className="bt ativo" style={{ flex: "none", padding: "9px 14px" }}
            onClick={() => { esquecerTours(); setShCfg(false); setTour(true); }}>Ver</button>
        </div>

        <h3 style={{ marginTop: 14 }}>Leitura</h3>
        <div className="row">
          <div>Tamanho da letra</div>
          <div className="vel">
            {[[0, "A"], [1, "A+"], [2, "A++"]].map(([v, l]) => (
              <button key={String(v)} className={cfg.fonte === v ? "on" : ""}
                onClick={() => salvar({ fonte: v as number })}>{l}</button>
            ))}
          </div>
        </div>
        <div className="row">
          <div>Tema</div>
          <div className="vel">
            {[["escuro", "Escuro"], ["claro", "Claro"]].map(([v, l]) => (
              <button key={v} className={cfg.tema === v ? "on" : ""}
                onClick={() => salvar({ tema: v })}>{l}</button>
            ))}
          </div>
        </div>

        <h3 style={{ marginTop: 14 }}>Voz</h3>
        {VOZES.filter((v) => vozesOk.includes(v.id)).map((v) => (
          <button key={v.id} className={`opt${cfg.voz === v.id ? " sel" : ""}`} onClick={() => salvar({ voz: v.id })}>
            <span>{v.nome}</span><small>{v.desc}</small>
          </button>
        ))}
        {vozesOk.length === 1 && (
          <div className="nota">Para usar uma voz gravada, coloque os MP3 em public/audio/. Veja o LEIAME de lá.</div>
        )}

        <h3 style={{ marginTop: 14 }}>Mais</h3>
        <div className="row">
          <div>Corrente de intenções<small>mostrar o pedido de um estranho na 3ª dezena</small></div>
          <Switch on={cfg.corrente} onToggle={() => salvar({ corrente: !cfg.corrente })} />
        </div>
        {cfg.corrente && (
          <>
            <div className="row">
              <div>Mostrar no modo família<small>o pedido de um estranho vai para a TV e para a criança ler</small></div>
              <Switch on={cfg.correnteFamilia} onToggle={() => salvar({ correnteFamilia: !cfg.correnteFamilia })} />
            </div>
            {!cfg.correnteFamilia && (
              <div className="nota" style={{ marginTop: -4 }}>
                Com o modo família ligado, o pedido de estranhos fica escondido. Suas intenções por dezena continuam aparecendo.
              </div>
            )}
          </>
        )}
        <Notificacao cfg={cfg} salvar={salvar} />
        <div className="nota">A tela fica acesa enquanto você reza. O áudio usa a voz do próprio aparelho.</div>
      </Sheet>
    </div>
  );
}
