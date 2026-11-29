import { O, DUETO, M, LADAINHA, INVOCACOES, ANGELUS, NOVENAS, Conjunto } from "./oracoes";
import { diaAdventoDe, VELAS } from "./advento";
import { NOVENA_NATAL, VIA_SACRA, MES_DE_MARIA, FINADOS } from "./sazonais";
import { EXAME, ORACOES_NOITE } from "./exame";
import { ALEGRIAS, COROS_ANGELICOS, CURAS, INVOCACAO_ENFERMOS, PATRONOS_MIGUEL } from "./devocoes";
import { horaDeAgora, horaPorSlug } from "./oficio";

export type Devocao =
  | "terco" | "misericordia" | "ladainha" | "angelus" | "novena"
  | "advento" | "novena-natal" | "viasacra" | "maria" | "finados"
  | "noite" | "crianca" | "rosario" | "rosario-completo"
  | "sao-miguel" | "coroa-franciscana" | "enfermos" | "oficio";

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
  /** conjunto deste mistério, para a arte saber qual obra mostrar */
  conj?: Conjunto;
  guia?: string;
  resp?: string;
  lista?: string[];
};

export type OpcoesMontagem = {
  novenaSlug?: string;
  /** hora do Pequeno Ofício; sem ela, a do relógio */
  horaOficio?: string;
  /** insere a Ave Maria cantada entre as dezenas */
  cantado?: boolean;
  diaNovena?: number;
  /** dia do Advento (1..28), do Mês de Maria (1..31) ou de Finados (1..8) */
  diaSazonal?: number;
};

export function montar(dev: Devocao, conj: Conjunto, opts: OpcoesMontagem = {}): Passo[] {
  const { novenaSlug, diaNovena = 1, diaSazonal = 1, horaOficio, cantado = false } = opts;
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
        p.push({ t: `${d + 1}º Mistério`, s: mist, med, x: "misterio", dez: d + 1, dezGlobal, parte: ci + 1, conj: c });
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
      p.push({ t: `${d + 1}º Mistério`, s: mist, med, x: "misterio", dez: d + 1, conj });
      p.push({ t: "Pai Nosso", x: "pai", dez: d + 1 });
      for (let n = 1; n <= 10; n++) p.push({ t: "Ave Maria", x: "ave", n, tot: 10, dez: d + 1 });
      p.push({ t: "Glória ao Pai", x: "gloria", dez: d + 1 });
      p.push({ t: "Ó meu Jesus", x: "fatima", dez: d + 1 });
      // o canto entra entre as dezenas, nunca depois da última
      if (cantado && d < m.lista.length - 1)
        p.push({ t: "Ave, ave, ave Maria", s: "cantado", x: "canto", dez: d + 1 });
    });
    p.push({ t: "Salve Rainha", x: "salve" });
  }

  if (dev === "crianca") {
    const m = M[conj];
    const sorteado = Math.floor(Math.random() * m.lista.length);
    const [mist, med] = m.lista[sorteado];
    p.push({ t: "Vamos rezar uma dezena", s: mist, med, x: "misterio", dez: 1, conj, n: sorteado + 1 });
    p.push({ t: "Pai Nosso", x: "pai", dez: 1 });
    for (let n = 1; n <= 10; n++) p.push({ t: "Ave Maria", x: "ave", n, tot: 10, dez: 1 });
    p.push({ t: "Glória ao Pai", x: "gloria", dez: 1 });
  }

  if (dev === "advento") {
    const d = diaAdventoDe(diaSazonal);
    // o Math.max importa: dia 0 ou negativo dava semana -0 e VELAS[-1] undefined
    const semana = Math.min(4, Math.max(1, Math.ceil(diaSazonal / 7)));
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

  if (dev === "sao-miguel") {
    p.push({ t: "Ó Deus, vinde em meu auxílio", s: "Senhor, apressai-vos em socorrer-me.", x: "vr",
      guia: "Ó Deus, vinde em meu auxílio.", resp: "Senhor, apressai-vos em socorrer-me." });
    p.push({ t: "Glória ao Pai", x: "gloria" });
    COROS_ANGELICOS.forEach((c, k) => {
      p.push({ t: `${k + 1}º Coro — ${c.coro}`, s: `Por intercessão de São Miguel e do coro dos ${c.coro},`,
        med: c.graca, x: "temaDia", dez: k + 1 });
      p.push({ t: "Pai Nosso", x: "pai", dez: k + 1 });
      for (let n = 1; n <= 3; n++) p.push({ t: "Ave Maria", x: "ave", n, tot: 3, dez: k + 1 });
    });
    PATRONOS_MIGUEL.forEach((s2) => p.push({ t: "Pai Nosso", s: s2, x: "pai" }));
    p.push({ t: "São Miguel Arcanjo", s: "defendei-nos no combate.", x: "vr",
      guia: "São Miguel Arcanjo, defendei-nos no combate,", resp: "sede o nosso refúgio contra as maldades e ciladas do demônio." });
  }

  if (dev === "coroa-franciscana") {
    p.push({ t: "Pai Nosso", x: "pai" });
    ALEGRIAS.forEach(([alegria, med], d) => {
      p.push({ t: `${d + 1}ª Alegria`, s: alegria, med, x: "misterio", dez: d + 1 });
      p.push({ t: "Pai Nosso", x: "pai", dez: d + 1 });
      for (let n = 1; n <= 10; n++) p.push({ t: "Ave Maria", x: "ave", n, tot: 10, dez: d + 1 });
      p.push({ t: "Glória ao Pai", x: "gloria", dez: d + 1 });
    });
    // duas Ave-Marias fecham 72, os anos de vida de Maria pela tradição
    for (let n = 1; n <= 2; n++) p.push({ t: "Ave Maria", s: "pelos 72 anos de Nossa Senhora", x: "ave", n, tot: 2 });
    p.push({ t: "Pai Nosso", s: "pelas intenções do Papa", x: "pai" });
    p.push({ t: "Ave Maria", s: "pelas intenções do Papa", x: "ave", n: 1, tot: 1 });
    p.push({ t: "Salve Rainha", x: "salve" });
  }

  if (dev === "enfermos") {
    p.push({ t: "Creio", x: "credo" });
    CURAS.forEach(([cura, med], d) => {
      p.push({ t: `${d + 1}ª Dezena`, s: cura, med, x: "misterio", dez: d + 1 });
      p.push({ t: "Pai Nosso", x: "pai", dez: d + 1 });
      for (let n = 1; n <= 10; n++) p.push({ t: "Ave Maria", x: "ave", n, tot: 10, dez: d + 1 });
      p.push({ t: "Glória ao Pai", x: "gloria", dez: d + 1 });
      p.push({ t: "Jesus, médico divino", s: INVOCACAO_ENFERMOS[1], x: "vr",
        guia: INVOCACAO_ENFERMOS[0], resp: INVOCACAO_ENFERMOS[1], dez: d + 1 });
    });
    p.push({ t: "Salve Rainha", x: "salve" });
  }

  if (dev === "oficio") {
    const h = horaPorSlug(horaOficio) ?? horaDeAgora();
    p.push({ t: "Ó Deus, vinde em meu auxílio", s: "Senhor, apressai-vos em socorrer-me.", x: "vr",
      guia: "Ó Deus, vinde em meu auxílio.", resp: "Senhor, apressai-vos em socorrer-me." });
    p.push({ t: "Glória ao Pai", x: "gloria" });
    p.push({ t: h.nome, s: h.quando, med: h.hino, x: "temaDia" });
    p.push({ t: "Antífona", s: h.antifona, x: "vr", guia: h.antifona, resp: "" });
    p.push({ t: "Ave Maria", x: "ave", n: 1, tot: 1 });
    p.push({ t: "Oremos", med: h.oracao, x: "temaDia" });
    p.push({ t: "Salve Rainha", x: "salve" });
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
  "sao-miguel": "Coroa Angélica de São Miguel",
  "coroa-franciscana": "Coroa Franciscana",
  enfermos: "Terço dos Enfermos",
  oficio: "Pequeno Ofício de Nossa Senhora",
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
  if (p.x === "canto") return ["Ave, ave, ave Maria.", ""];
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
