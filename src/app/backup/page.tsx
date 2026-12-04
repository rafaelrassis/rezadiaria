"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { anonId } from "@/lib/grupoClient";
import { aplicar, baixarArquivo, lerArquivo, montarPacote, validar, Pacote } from "@/lib/backup";
import { getHist, getRegistro } from "@/lib/store";

/**
 * Repetido aqui de propósito: `lib/codigo.ts` importa `crypto` do Node e não
 * pode entrar no bundle do navegador. São duas linhas; o teste
 * `codigo.test.ts` garante que os números continuam iguais aos do servidor.
 */
const COMPRIMENTO = 10;
const codigoValido = (c: string) => /^[A-Z0-9]{6,12}$/.test(c);

const GUARDADO = "terco_backup_codigo";

export default function Backup() {
  const r = useRouter();
  const arquivo = useRef<HTMLInputElement>(null);
  const [pronto, setPronto] = useState(false);
  const [dias, setDias] = useState(0);
  const [rezas, setRezas] = useState(0);
  const [codigo, setCodigo] = useState("");
  const [digitado, setDigitado] = useState("");
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const recontar = () => { setDias(getHist().length); setRezas(getRegistro().length); };

  useEffect(() => {
    recontar();
    try { setCodigo(localStorage.getItem(GUARDADO) ?? ""); } catch {}
    setPronto(true);
  }, []);

  const enviar = async () => {
    setOcupado(true); setErro(""); setAviso("");
    try {
      const res = await fetch("/api/backup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // sem intenções de propósito: texto pessoal não sai do aparelho
        body: JSON.stringify({ dados: montarPacote(false), anon: anonId(), codigo: codigo || undefined }),
      });
      if (!res.ok) {
        setErro(res.status === 503 ? "O servidor está sem banco configurado." : "Não deu para salvar agora.");
        return;
      }
      const j = (await res.json()) as { codigo: string; trocado?: boolean };
      setCodigo(j.codigo);
      try { localStorage.setItem(GUARDADO, j.codigo); } catch {}
      setAviso(j.trocado ? "Cópia salva — e o seu código mudou. Anote o novo." : "Cópia salva.");
    } catch { setErro("Não deu para salvar agora."); }
    finally { setOcupado(false); setTimeout(() => setAviso(""), 3000); }
  };

  const resgatar = async () => {
    const c = digitado.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!codigoValido(c)) return;
    setOcupado(true); setErro(""); setAviso("");
    try {
      const res = await fetch(`/api/backup/${c}`, { cache: "no-store" });
      if (!res.ok) {
        setErro(
          res.status === 404 ? "Código não encontrado."
          : res.status === 429 ? "Muitas tentativas. Espere alguns minutos."
          : "Não deu para resgatar agora."
        );
        return;
      }
      const j = (await res.json()) as { dados: unknown; codigo?: string; trocado?: boolean };
      const p = validar(j.dados);
      if (!p) { setErro("A cópia veio num formato que não reconheço."); return; }
      const out = aplicar(p);
      recontar();
      const atual = j.codigo ?? c;
      setCodigo(atual);
      try { localStorage.setItem(GUARDADO, atual); } catch {}
      const trouxe = out.novos > 0 ? `Pronto: ${out.novos} dia(s) a mais no seu histórico.` : "Pronto: já estava tudo aqui.";
      setAviso(j.trocado ? `${trouxe} O seu código mudou para ${atual} — anote o novo, o antigo não vale mais.` : trouxe);
    } catch { setErro("Não deu para resgatar agora."); }
    finally { setOcupado(false); }
  };

  const importar = async (f: File) => {
    setErro(""); setAviso("");
    const p: Pacote | null = await lerArquivo(f);
    if (!p) { setErro("Esse arquivo não parece um backup do Reza Diária."); return; }
    const out = aplicar(p);
    recontar();
    setAviso(out.novos > 0 ? `Pronto: ${out.novos} dia(s) a mais no seu histórico.` : "Pronto: já estava tudo aqui.");
  };

  if (!pronto) return <div className="tela scroll"><div className="marca">Backup</div></div>;

  return (
    <div className="tela scroll">
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <button className="ico" onClick={() => r.push("/")} aria-label="voltar">‹</button>
        <div className="marca" style={{ fontSize: 26 }}>Guardar a <em>caminhada</em></div>
      </div>

      <div className="lit">
        <h4>Por que isto existe</h4>
        <p>
          O app não tem conta. Tudo o que você rezou mora neste aparelho — trocar de
          celular ou limpar os dados do navegador apaga a sua sequência. Guarde uma
          cópia e ela volta em qualquer aparelho.
        </p>
      </div>

      <div className="streak" style={{ flexDirection: "column", alignItems: "stretch" }}>
        <div className="grupo-n">{dias}</div>
        <div style={{ textAlign: "center", fontSize: 12, color: "var(--dim)", marginTop: 4 }}>
          {dias === 1 ? "dia rezado" : "dias rezados"} · {rezas} {rezas === 1 ? "reza" : "rezas"} no registro
        </div>
      </div>

      <div className="sect">Cópia com código</div>
      {codigo ? (
        <>
          <div className="codigo">{codigo}</div>
          <div className="nota" style={{ marginTop: -6 }}>
            Anote este código. Com ele você traz o histórico de volta em qualquer aparelho.
          </div>
        </>
      ) : (
        <div className="nota">Você ainda não tem uma cópia no servidor.</div>
      )}
      <button className="card dest" onClick={enviar} disabled={ocupado || dias === 0}
        style={{ opacity: dias === 0 ? 0.45 : 1 }}>
        <div>
          <div className="t">{ocupado ? "Salvando..." : codigo ? "Atualizar a cópia" : "Criar a cópia"}</div>
          <div className="d">{codigo ? "regrava no mesmo código" : `você recebe um código de ${COMPRIMENTO} letras`}</div>
        </div>
        <div className="seta">↑</div>
      </button>

      <div className="sect">Trazer de volta</div>
      <div className="int">
        <label>Código da cópia</label>
        <input value={digitado} placeholder="ABCD23XKLM" maxLength={12} autoCapitalize="characters"
          autoComplete="off" spellCheck={false} inputMode="text"
          onChange={(e) => setDigitado(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
      </div>
      <button className="card" onClick={resgatar} disabled={ocupado || !codigoValido(digitado)}
        style={{ opacity: codigoValido(digitado) ? 1 : 0.45 }}>
        <div><div className="t">Resgatar</div><div className="d">junta com o que já existe aqui, não apaga nada</div></div>
        <div className="seta">↓</div>
      </button>

      <div className="sect">Arquivo no seu aparelho</div>
      <button className="card" onClick={baixarArquivo} disabled={dias === 0} style={{ opacity: dias === 0 ? 0.45 : 1 }}>
        <div><div className="t">Baixar arquivo</div><div className="d">leva também as suas intenções por dezena</div></div>
        <div className="seta">⤓</div>
      </button>
      <button className="card" onClick={() => arquivo.current?.click()}>
        <div><div className="t">Abrir um arquivo</div><div className="d">restaura de um backup que você baixou</div></div>
        <div className="seta">⤒</div>
      </button>
      <input ref={arquivo} type="file" accept="application/json,.json" style={{ display: "none" }}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) importar(f); e.target.value = ""; }} />

      {aviso && <div className="nota">{aviso}</div>}
      {erro && <div className="nota" style={{ color: "#d98a6a" }}>{erro}</div>}
      <div className="nota">
        A cópia com código leva os dias rezados, o registro e os ajustes. As suas intenções
        escritas à mão ficam só no aparelho e no arquivo que você baixa — texto pessoal não
        sobe para o servidor.
      </div>
    </div>
  );
}
