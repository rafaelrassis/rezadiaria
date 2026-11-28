import { O, DUETO, M, LADAINHA, INVOCACOES, ANGELUS, NOVENAS, Conjunto } from "./oracoes";
import { diaAdventoDe, VELAS } from "./advento";
import { NOVENA_NATAL, VIA_SACRA, MES_DE_MARIA, FINADOS } from "./sazonais";
import { EXAME, ORACOES_NOITE } from "./exame";

export type Devocao =
  | "terco" | "misericordia" | "ladainha" | "angelus" | "novena"
  | "advento" | "novena-natal" | "viasacra" | "maria" | "finados"
  | "noite" | "crianca" | "rosario" | "rosario-completo";

export type Passo = {
  t: string;
  s?: string;
  med?: string;
  x: string;
  n?: number;
  tot?: number;
  dez?: number;
  /** dezena contínua no Rosário inteiro (1..20) */
  dezGlobal?: number;
  /** qual conjunto de mistérios, no Rosário */
  parte?: number;
  guia?: string;
  resp?: string;
  lista?: string[];
};

export type OpcoesMontagem = {
  novenaSlug?: string;
  diaNovena?: number;
  /** dia do Advento (1..28), do Mês de Maria (1..31) ou de Finados (1..8) */
  diaSazonal?: number;
};

export function montar(dev: Devocao, conj: Conjunto, opts: OpcoesMontagem = {}): Passo[] {
  const { novenaSlug, diaNovena = 1, diaSazonal = 1 } = opts;
  const p: Passo[] = [];
  p.push({ t: "Sinal da Cruz", x: "sinal" });

  if (dev === "rosario" || dev === "rosario-completo") {
    // O Rosário completo percorre vários conjuntos de mistérios numa só reza:
    // 15 mistérios (gozosos, dolorosos, gloriosos) ou 20, incluindo os luminosos.
    const ordem: Conjunto[] =
      dev === "rosario"
        ? ["gozosos", "dolorosos", "gloriosos"]
        : ["gozosos", "luminosos", "dolorosos", "gloriosos"];

    p.push({ t: "Creio", x: "credo" });
    p.push({ t: "Pai Nosso", x: "pai" });
    ["pela Fé", "pela Esperança", "pela Caridade"].forEach((s2, k) =>
      p.push({ t: "Ave Maria", s: s2, x: "ave", n: k + 1, tot: 3 })
    );
    p.push({ t: "Glória ao Pai", x: "gloria" });

    let dezGlobal = 0;
    ordem.forEach((c, ci) => {
      p.push({ t: M[c].nome, s: `${ci + 1}ª parte do Rosário`, x: "parte", parte: ci + 1 });
      M[c].lista.forEach(([mist, med], d) => {
        dezGlobal++;
        p.push({ t: `${d + 1}º Mistério`, s: mist, med, x: "misterio", dez: d + 1, dezGlobal, parte: ci + 1 });
        p.push({ t: "Pai Nosso", x: "pai", dez: d + 1, dezGlobal, parte: ci + 1 });
        for (let n = 1; n <= 10; n++)
          p.push({ t: "Ave Maria", x: "ave", n, tot: 10, dez: d + 1, dezGlobal, parte: ci + 1 });
        p.push({ t: "Glória ao Pai", x: "gloria", dez: d + 1, dezGlobal, parte: ci + 1 });
        p.push({ t: "Ó meu Jesus", x: "fatima", dez: d + 1, dezGlobal, parte: ci + 1 });
      });
    });
    p.push({ t: "Salve Rainha", x: "salve" });
  }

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

  if (dev === "crianca") {
    const m = M[conj];
    const [mist, med] = m.lista[Math.floor(Math.random() * m.lista.length)];
    p.push({ t: "Vamos rezar uma dezena", s: mist, med, x: "misterio", dez: 1 });
    p.push({ t: "Pai Nosso", x: "pai", dez: 1 });
    for (let n = 1; n <= 10; n++) p.push({ t: "Ave Maria", x: "ave", n, tot: 10, dez: 1 });
    p.push({ t: "Glória ao Pai", x: "gloria", dez: 1 });
  }

  if (dev === "advento") {
    const d = diaAdventoDe(diaSazonal);
    const semana = Math.min(4, Math.ceil(diaSazonal / 7));
    p.push({ t: d.titulo, s: `${semana}ª semana — vela da ${VELAS[semana - 1].nome}`, med: d.meditacao, x: "temaDia" });
    p.push({ t: "Propósito de hoje", med: d.proposito, x: "proposito" });
    p.push({ t: "Pai Nosso", x: "pai" });
    p.push({ t: "Ave Maria", x: "ave", n: 1, tot: 1 });
    p.push({ t: "Glória ao Pai", x: "gloria" });
  }

  if (dev === "novena-natal") {
    const d = NOVENA_NATAL[Math.min(Math.max(diaSazonal, 1), 9) - 1];
    p.push({ t: d.titulo, s: `${diaSazonal}º dia da Novena de Natal`, med: d.meditacao, x: "temaDia" });
    p.push({ t: "Pai Nosso", x: "pai" });
    for (let n = 1; n <= 3; n++) p.push({ t: "Ave Maria", x: "ave", n, tot: 3 });
    p.push({ t: "Glória ao Pai", x: "gloria" });
  }

  if (dev === "viasacra") {
    VIA_SACRA.forEach((e, k) => {
      p.push({ t: `${k + 1}ª Estação`, s: e.titulo, med: e.meditacao, x: "estacao", dez: k + 1 });
      p.push({ t: "Pai Nosso", x: "pai", dez: k + 1 });
      p.push({ t: "Ave Maria", x: "ave", n: 1, tot: 1, dez: k + 1 });
      p.push({ t: "Glória ao Pai", x: "gloria", dez: k + 1 });
    });
  }

  if (dev === "maria") {
    const i = Math.min(Math.max(diaSazonal, 1), MES_DE_MARIA.length) - 1;
    p.push({ t: `Dia ${i + 1} de maio`, med: MES_DE_MARIA[i], x: "temaDia" });
    p.push({ t: "Pai Nosso", x: "pai" });
    for (let n = 1; n <= 3; n++) p.push({ t: "Ave Maria", x: "ave", n, tot: 3 });
    p.push({ t: "Salve Rainha", x: "salve" });
  }

  if (dev === "finados") {
    const d = FINADOS[Math.min(Math.max(diaSazonal, 1), FINADOS.length) - 1];
    p.push({ t: d.titulo, med: d.meditacao, x: "temaDia" });
    p.push({ t: "Pai Nosso", x: "pai" });
    p.push({ t: "Ave Maria", x: "ave", n: 1, tot: 1 });
    p.push({ t: "Réquiem", s: "Dai-lhes, Senhor, o descanso eterno.", x: "vr",
      guia: "Dai-lhes, Senhor, o descanso eterno.", resp: "E brilhe para eles a luz perpétua. Que descansem em paz. Amém." });
  }

  if (dev === "noite") {
    p.push({ t: "Como foi o seu dia?", med: "Volte ao dia com calma, sem se acusar nem se desculpar. Só olhe.", x: "temaDia" });
    EXAME.forEach((b, k) => p.push({ t: b.tema, x: "exame", lista: b.perguntas, dez: k + 1 }));
    p.push({ t: "Ato de contrição", x: "contricao" });
    p.push({ t: "Pai Nosso", x: "pai" });
    p.push({ t: "Entrega", x: "entrega" });
    p.push({ t: "Santo Anjo", x: "anjo" });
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

const NOMES: Partial<Record<Devocao, string>> = {
  misericordia: "Terço da Misericórdia",
  ladainha: "Ladainha de Nossa Senhora",
  angelus: "Angelus",
  advento: "Advento",
  "novena-natal": "Novena de Natal",
  viasacra: "Via Sacra",
  maria: "Mês de Maria",
  finados: "Oração pelos falecidos",
  noite: "Oração da Noite",
  crianca: "Terço das crianças",
  rosario: "Rosário",
  "rosario-completo": "Rosário completo",
};

export function nomeDevocao(dev: Devocao, conj: Conjunto, novenaSlug?: string): string {
  if (dev === "terco") return M[conj].nome;
  if (dev === "crianca") return "Terço das crianças";
  if (NOMES[dev]) return NOMES[dev]!;
  if (dev === "misericordia") return "Terço da Misericórdia";
  if (dev === "ladainha") return "Ladainha de Nossa Senhora";
  if (dev === "angelus") return "Angelus";
  return NOVENAS.find((n) => n.slug === novenaSlug)?.nome ?? "Novena";
}

/** [parte do guia, parte da resposta] para o modo dueto */
export function partes(p: Passo): [string, string] {
  if (p.x === "vr") return [p.guia ?? p.t, p.resp ?? ""];
  if (p.x === "lad") return [(p.lista ?? []).map((x) => `${x}, rogai por nós.`).join(" "), ""];
  if (p.x === "novenaDia" || p.x === "temaDia" || p.x === "proposito") return [[p.t, p.s, p.med].filter(Boolean).join(". "), ""];
  if (p.x === "estacao") return [`${p.t}. ${p.s ?? ""}. ${p.med ?? ""}`, ""];
  if (p.x === "parte") return [`${p.t}.`, ""];
  if (p.x === "exame") return [`${p.t}. ${(p.lista ?? []).join(" ")}`, ""];
  if (p.x === "contricao") return [ORACOES_NOITE.contricao, ""];
  if (p.x === "entrega") return [ORACOES_NOITE.entrega, ""];
  if (p.x === "anjo") return [ORACOES_NOITE.anjo, ""];
  if (p.x === "misterio") return [`${p.t}. ${p.s ?? ""}`, ""];
  if (DUETO[p.x]) return DUETO[p.x];
  return [O[p.x] ?? p.t, ""];
}

export function textoDe(p: Passo): string | null {
  return O[p.x] ?? null;
}
