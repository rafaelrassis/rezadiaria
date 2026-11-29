import { describe, expect, it } from "vitest";
import { Devocao, montar, nomeDevocao, partes } from "../passos";
import { marcaDoPasso } from "../tato";
import { M, NOVENAS, Conjunto } from "../oracoes";
import { GRAVAVEIS } from "../audio";
import { HORAS, horaDeAgora } from "../oficio";
import { quemPuxa } from "../store";

const TODAS: Devocao[] = [
  "terco", "misericordia", "ladainha", "angelus", "novena",
  "advento", "novena-natal", "viasacra", "maria", "finados",
  "noite", "crianca", "rosario", "rosario-completo",
  "sao-miguel", "coroa-franciscana", "enfermos", "oficio",
];

/** Tipos de passo que o app sabe desenhar e narrar. */
const X_CONHECIDOS = new Set([
  "sinal", "credo", "pai", "ave", "gloria", "fatima", "salve", "eternoPai",
  "paixao", "santoDeus", "angelusOra", "contricao", "entrega", "anjo",
  "misterio", "estacao", "parte", "temaDia", "proposito", "novenaDia",
  "exame", "lad", "vr", "canto", "fim",
]);

const monta = (d: Devocao, c: Conjunto = "gozosos") =>
  montar(d, c, { novenaSlug: NOVENAS[0].slug, diaNovena: 1, diaSazonal: 1 });

const conta = (d: Devocao, x: string, c: Conjunto = "gozosos") =>
  monta(d, c).filter((p) => p.x === x).length;

describe("toda devoção monta uma reza inteira", () => {
  for (const d of TODAS) {
    it(`${d}: começa no Sinal da Cruz e termina em fim`, () => {
      const p = monta(d);
      expect(p.length, d).toBeGreaterThan(3);
      expect(p[0].x).toBe("sinal");
      expect(p[p.length - 2].x).toBe("sinal");
      expect(p[p.length - 1].x).toBe("fim");
      // "fim" só no último: a tela trata esse passo como conclusão
      expect(p.filter((s) => s.x === "fim")).toHaveLength(1);
    });

    it(`${d}: todo passo tem tipo conhecido e título`, () => {
      for (const s of monta(d)) {
        expect(X_CONHECIDOS.has(s.x), `${d}: x="${s.x}"`).toBe(true);
        expect(s.t.length, `${d}: título vazio em "${s.x}"`).toBeGreaterThan(0);
      }
    });

    it(`${d}: nenhum passo avança em silêncio`, () => {
      for (const s of monta(d)) expect(marcaDoPasso(s), `${d}: ${s.x}`).not.toBe("nada");
    });

    it(`${d}: o dueto sempre tem o que falar`, () => {
      for (const s of monta(d)) {
        if (s.x === "fim") continue;
        const [guia] = partes(s);
        expect(guia.trim().length, `${d}: guia vazio em "${s.x}" (${s.t})`).toBeGreaterThan(0);
      }
    });

    it(`${d}: contador de contas é coerente`, () => {
      for (const s of monta(d)) {
        if (s.tot === undefined) continue;
        expect(s.n, `${d}: ${s.x} sem n`).toBeDefined();
        expect(s.n!).toBeGreaterThanOrEqual(1);
        expect(s.n!, `${d}: n ${s.n} > tot ${s.tot}`).toBeLessThanOrEqual(s.tot);
      }
    });

    it(`${d}: tem nome`, () => expect(nomeDevocao(d, "gozosos", NOVENAS[0].slug).length).toBeGreaterThan(2));
  }
});

describe("contagens que definem cada devoção", () => {
  it("terço: 53 Ave-Marias (3 iniciais + 5 dezenas)", () => expect(conta("terco", "ave")).toBe(53));
  it("terço: 5 mistérios, 6 Pai-Nossos, 6 Glórias", () => {
    expect(conta("terco", "misterio")).toBe(5);
    expect(conta("terco", "pai")).toBe(6);
    // 1 depois das três Ave-Marias iniciais + 1 por dezena
    expect(conta("terco", "gloria")).toBe(6);
    expect(conta("terco", "fatima")).toBe(5);
  });
  it("rosário: 15 mistérios e 153 Ave-Marias", () => {
    expect(conta("rosario", "misterio")).toBe(15);
    expect(conta("rosario", "ave")).toBe(153);
  });
  it("rosário completo: 20 mistérios e 203 Ave-Marias", () => {
    expect(conta("rosario-completo", "misterio")).toBe(20);
    expect(conta("rosario-completo", "ave")).toBe(203);
  });
  it("misericórdia: 50 contas da Paixão e 3 Santo Deus", () => {
    expect(conta("misericordia", "paixao")).toBe(50);
    expect(conta("misericordia", "eternoPai")).toBe(5);
    expect(conta("misericordia", "santoDeus")).toBe(3);
  });
  it("Coroa Franciscana: 7 alegrias e 72 Ave-Marias", () => {
    expect(conta("coroa-franciscana", "misterio")).toBe(7);
    expect(conta("coroa-franciscana", "ave")).toBe(73); // 70 + 2 + 1 pelo Papa
  });
  it("São Miguel: 9 coros, 9 + 4 Pai-Nossos e 27 Ave-Marias", () => {
    expect(conta("sao-miguel", "temaDia")).toBe(9);
    expect(conta("sao-miguel", "pai")).toBe(13);
    expect(conta("sao-miguel", "ave")).toBe(27);
  });
  it("Enfermos: 5 dezenas e 50 Ave-Marias", () => {
    expect(conta("enfermos", "misterio")).toBe(5);
    expect(conta("enfermos", "ave")).toBe(50);
  });
  it("Via Sacra: 14 estações", () => expect(conta("viasacra", "estacao")).toBe(14));
  it("Terço das crianças: uma dezena só", () => expect(conta("crianca", "ave")).toBe(10));
});

describe("mistérios e arte", () => {
  for (const c of Object.keys(M) as Conjunto[]) {
    it(`${c}: 5 mistérios, numerados de 1 a 5, com conjunto marcado`, () => {
      const ms = montar("terco", c).filter((p) => p.x === "misterio");
      expect(ms).toHaveLength(5);
      expect(ms.map((m) => m.dez)).toEqual([1, 2, 3, 4, 5]);
      for (const m of ms) {
        expect(m.conj, `${c}: mistério sem conjunto`).toBe(c);
        expect(m.med?.length ?? 0, `${c}: mistério sem meditação`).toBeGreaterThan(10);
      }
    });
  }
  it("o rosário marca o conjunto certo em cada parte", () => {
    const ms = montar("rosario-completo", "gozosos").filter((p) => p.x === "misterio");
    expect(ms.slice(0, 5).every((m) => m.conj === "gozosos")).toBe(true);
    expect(ms.slice(5, 10).every((m) => m.conj === "luminosos")).toBe(true);
    expect(ms.slice(15, 20).every((m) => m.conj === "gloriosos")).toBe(true);
  });
});

describe("áudio gravado", () => {
  it("toda chave gravável aparece em alguma devoção", () => {
    const usadas = new Set(TODAS.flatMap((d) => monta(d).map((p) => p.x)));
    for (const k of GRAVAVEIS) expect(usadas.has(k), `"${k}" está em GRAVAVEIS mas ninguém reza`).toBe(true);
  });
});

describe("limites das devoções com dia", () => {
  it("novena não passa do 9º dia nem fica abaixo do 1º", () => {
    for (const dia of [-5, 0, 1, 9, 50]) {
      const p = montar("novena", "gozosos", { novenaSlug: NOVENAS[0].slug, diaNovena: dia });
      expect(p.some((x) => x.x === "novenaDia"), String(dia)).toBe(true);
    }
  });
  it("devoções sazonais aguentam dia fora da faixa", () => {
    for (const d of ["advento", "novena-natal", "maria", "finados"] as Devocao[])
      for (const dia of [-1, 0, 1, 99]) {
        const p = montar(d, "gozosos", { diaSazonal: dia });
        expect(p.length, `${d} dia ${dia}`).toBeGreaterThan(3);
      }
  });
  it("slug de novena desconhecido cai na primeira", () => {
    const p = montar("novena", "gozosos", { novenaSlug: "nao-existe", diaNovena: 1 });
    expect(p.some((x) => x.x === "novenaDia")).toBe(true);
  });
});

describe("Pequeno Ofício, terço cantado e revezamento", () => {
  it("o Ofício monta em qualquer hora do dia", () => {
    for (const h of HORAS) {
      const p = montar("oficio", "gozosos", { horaOficio: h.slug });
      expect(p.some((x) => x.t === h.nome), h.slug).toBe(true);
      expect(p[p.length - 1].x).toBe("fim");
    }
  });
  it("hora desconhecida cai na hora do relógio", () => {
    const p = montar("oficio", "gozosos", { horaOficio: "nao-existe" });
    expect(p.length).toBeGreaterThan(5);
  });
  it("horaDeAgora cobre as 24 horas", () => {
    for (let h = 0; h < 24; h++) {
      const d = new Date(2026, 0, 1, h, 30);
      expect(horaDeAgora(d), String(h)).toBeTruthy();
    }
  });
  it("o canto entra entre as dezenas, nunca depois da última", () => {
    const sem = montar("terco", "gozosos", { cantado: false }).filter((p) => p.x === "canto");
    const com = montar("terco", "gozosos", { cantado: true });
    expect(sem).toHaveLength(0);
    expect(com.filter((p) => p.x === "canto")).toHaveLength(4);
    // o último passo cantado vem antes da Salve Rainha
    const iCanto = com.map((p, k) => (p.x === "canto" ? k : -1)).filter((k) => k >= 0).pop()!;
    expect(com.findIndex((p) => p.x === "salve")).toBeGreaterThan(iCanto);
  });
  it("o canto não deixa passo mudo nem dueto vazio", () => {
    for (const p of montar("terco", "gozosos", { cantado: true })) {
      expect(marcaDoPasso(p)).not.toBe("nada");
      if (p.x !== "fim") expect(partes(p)[0].trim().length).toBeGreaterThan(0);
    }
  });
  it("o revezamento dá a volta na lista", () => {
    const nomes = ["Ana", "Bento", "Clara"];
    expect([1, 2, 3, 4, 5].map((d) => quemPuxa(nomes, d))).toEqual(["Ana", "Bento", "Clara", "Ana", "Bento"]);
  });
  it("sem ninguém na lista, não há quem puxe", () => expect(quemPuxa([], 1)).toBeNull());
});
