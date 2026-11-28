import { O, DUETO, M, LADAINHA, INVOCACOES, ANGELUS, NOVENAS, Conjunto } from "./oracoes";

export type Devocao = "terco" | "misericordia" | "ladainha" | "angelus" | "novena";

export type Passo = {
  t: string;
  s?: string;
  med?: string;
  x: string;
  n?: number;
  tot?: number;
  dez?: number;
  guia?: string;
  resp?: string;
  lista?: string[];
};

export function montar(dev: Devocao, conj: Conjunto, novenaSlug?: string, diaNovena = 1): Passo[] {
  const p: Passo[] = [];
  p.push({ t: "Sinal da Cruz", x: "sinal" });

  if (dev === "terco") {
    const m = M[conj];
    p.push({ t: "Creio", x: "credo" });
    p.push({ t: "Pai Nosso", x: "pai" });
    ["pela Fé", "pela Esperança", "pela Caridade"].forEach((s, k) =>
      p.push({ t: "Ave Maria", s, x: "ave", n: k + 1, tot: 3 })
    );
    p.push({ t: "Glória ao Pai", x: "gloria" });
    m.lista.forEach(([mist, med], d) => {
      p.push({ t: `${d + 1}º Mistério`, s: mist, med, x: "misterio", dez: d + 1 });
      p.push({ t: "Pai Nosso", x: "pai", dez: d + 1 });
      for (let n = 1; n <= 10; n++) p.push({ t: "Ave Maria", x: "ave", n, tot: 10, dez: d + 1 });
      p.push({ t: "Glória ao Pai", x: "gloria", dez: d + 1 });
      p.push({ t: "Ó meu Jesus", x: "fatima", dez: d + 1 });
    });
    p.push({ t: "Salve Rainha", x: "salve" });
  }

  if (dev === "misericordia") {
    p.push({ t: "Pai Nosso", x: "pai" });
    p.push({ t: "Ave Maria", x: "ave", n: 1, tot: 1 });
    p.push({ t: "Creio", x: "credo" });
    for (let d = 1; d <= 5; d++) {
      p.push({ t: "Eterno Pai", x: "eternoPai", dez: d });
      for (let n = 1; n <= 10; n++) p.push({ t: "Pela sua Paixão", x: "paixao", n, tot: 10, dez: d });
    }
    for (let k = 1; k <= 3; k++) p.push({ t: "Santo Deus", x: "santoDeus", n: k, tot: 3 });
  }

  if (dev === "ladainha") {
    LADAINHA.forEach(([g, r]) => p.push({ t: g, s: r, x: "vr", guia: g, resp: r }));
    for (let k = 0; k < INVOCACOES.length; k += 6)
      p.push({ t: "Rogai por nós", x: "lad", lista: INVOCACOES.slice(k, k + 6) });
    for (let k = 1; k <= 3; k++)
      p.push({ t: "Cordeiro de Deus", s: "que tirais o pecado do mundo, tende piedade de nós.", x: "vr",
        guia: "Cordeiro de Deus, que tirais o pecado do mundo,", resp: "tende piedade de nós.", n: k, tot: 3 });
    p.push({ t: "Rogai por nós, santa Mãe de Deus", s: "Para que sejamos dignos das promessas de Cristo.",
      x: "vr", guia: "Rogai por nós, santa Mãe de Deus.", resp: "Para que sejamos dignos das promessas de Cristo." });
  }

  if (dev === "angelus") {
    ANGELUS.forEach(([g, r]) => {
      p.push({ t: g, s: r, x: "vr", guia: g, resp: r });
      p.push({ t: "Ave Maria", x: "ave", n: 1, tot: 1 });
    });
    p.push({ t: "Rogai por nós, santa Mãe de Deus", s: "Para que sejamos dignos das promessas de Cristo.",
      x: "vr", guia: "Rogai por nós, santa Mãe de Deus.", resp: "Para que sejamos dignos das promessas de Cristo." });
    p.push({ t: "Oremos", x: "angelusOra" });
  }

  if (dev === "novena") {
    const nv = NOVENAS.find((n) => n.slug === novenaSlug) ?? NOVENAS[0];
    const dia = Math.min(Math.max(diaNovena, 1), nv.dias.length);
    p.push({ t: `${dia}º dia`, s: nv.nome, med: nv.dias[dia - 1], x: "novenaDia" });
    p.push({ t: "Pai Nosso", x: "pai" });
    for (let n = 1; n <= 3; n++) p.push({ t: "Ave Maria", x: "ave", n, tot: 3 });
    p.push({ t: "Glória ao Pai", x: "gloria" });
  }

  p.push({ t: "Sinal da Cruz", x: "sinal" });
  p.push({ t: "Concluído", x: "fim" });
  return p;
}

export function nomeDevocao(dev: Devocao, conj: Conjunto, novenaSlug?: string): string {
  if (dev === "terco") return M[conj].nome;
  if (dev === "misericordia") return "Terço da Misericórdia";
  if (dev === "ladainha") return "Ladainha de Nossa Senhora";
  if (dev === "angelus") return "Angelus";
  return NOVENAS.find((n) => n.slug === novenaSlug)?.nome ?? "Novena";
}

/** [parte do guia, parte da resposta] para o modo dueto */
export function partes(p: Passo): [string, string] {
  if (p.x === "vr") return [p.guia ?? p.t, p.resp ?? ""];
  if (p.x === "lad") return [(p.lista ?? []).map((x) => `${x}, rogai por nós.`).join(" "), ""];
  if (p.x === "novenaDia") return [p.med ?? p.t, ""];
  if (p.x === "misterio") return [`${p.t}. ${p.s ?? ""}`, ""];
  if (DUETO[p.x]) return DUETO[p.x];
  return [O[p.x] ?? p.t, ""];
}

export function textoDe(p: Passo): string | null {
  return O[p.x] ?? null;
}
