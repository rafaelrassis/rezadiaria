"use client";
import { Cfg, Registro, getCfg, getHist, getIntencoes, getRegistro, setCfg, setIntencoes } from "@/lib/store";

export const VERSAO = 1;

export type Pacote = {
  v: number;
  em: string;
  hist: string[];
  reg: Registro[];
  cfg?: Partial<Cfg>;
  /** só vai no arquivo local; o backup por código nunca leva isto */
  int?: string[];
};

/**
 * O que vale a pena salvar. `hist` e `reg` são o que não dá para redigitar:
 * uma sequência de 200 dias não se refaz. Intenção escrita à mão é texto
 * pessoal, então só entra no arquivo que fica com a pessoa.
 */
export function montarPacote(comIntencoes: boolean): Pacote {
  const c = getCfg();
  return {
    v: VERSAO,
    em: new Date().toISOString(),
    hist: getHist(),
    reg: getRegistro(),
    cfg: { fonte: c.fonte, tema: c.tema, voz: c.voz, vel: c.vel, hora: c.hora, familia: c.familia, ler: c.ler },
    ...(comIntencoes ? { int: getIntencoes() } : {}),
  };
}

const diaValido = (d: unknown) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);

/** Aceita só o que tem a forma certa: o arquivo pode vir editado à mão. */
export function validar(x: unknown): Pacote | null {
  if (!x || typeof x !== "object") return null;
  const p = x as Partial<Pacote>;
  if (typeof p.v !== "number" || p.v > VERSAO) return null;
  if (!Array.isArray(p.hist) || !Array.isArray(p.reg)) return null;
  const hist = p.hist.filter(diaValido);
  const reg = p.reg.filter(
    (r): r is Registro =>
      !!r && typeof r === "object" && diaValido((r as Registro).d) &&
      typeof (r as Registro).dev === "string" && typeof (r as Registro).aves === "number"
  );
  return { v: p.v, em: typeof p.em === "string" ? p.em : "", hist, reg, cfg: p.cfg, int: Array.isArray(p.int) ? p.int : undefined };
}

export type Resultado = { dias: number; rezas: number; novos: number };

/**
 * Junta em vez de substituir: quem restaura num aparelho que já rezou não
 * perde o que fez ali. Dia repetido não conta duas vezes; registro repetido
 * é descartado pela chave data+devoção+Ave-Marias.
 */
export function aplicar(p: Pacote): Resultado {
  const histAtual = getHist();
  const antes = histAtual.length;
  const hist = [...new Set([...histAtual, ...p.hist])].sort();

  const chave = (r: Registro) => `${r.d}|${r.dev}|${r.aves}`;
  const vistos = new Set(getRegistro().map(chave));
  const reg = [...getRegistro()];
  for (const r of p.reg) if (!vistos.has(chave(r))) { vistos.add(chave(r)); reg.push(r); }
  reg.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));

  try {
    localStorage.setItem("terco_hist", JSON.stringify(hist));
    localStorage.setItem("terco_registro", JSON.stringify(reg.slice(-2000)));
  } catch {}

  if (p.cfg) setCfg({ ...getCfg(), ...p.cfg });
  if (p.int?.length) setIntencoes(p.int);

  return { dias: hist.length, rezas: reg.length, novos: hist.length - antes };
}

export function baixarArquivo() {
  const txt = JSON.stringify(montarPacote(true), null, 2);
  const b = new Blob([txt], { type: "application/json" });
  const u = URL.createObjectURL(b);
  const a = document.createElement("a");
  a.href = u;
  a.download = `reza-diaria-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
}

export async function lerArquivo(f: File): Promise<Pacote | null> {
  try { return validar(JSON.parse(await f.text())); } catch { return null; }
}
