import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  COMPRIMENTO,
  codigoValido,
  esqueceTentativa,
  excedeuTentativas,
  identificar,
  normalizarCodigo,
  novoCodigo,
  precisaTrocar,
} from "../codigo";

/** Chave nova por teste: o contador de tentativas é um Map de módulo. */
let n = 0;
const chave = () => `teste-${++n}`;

afterEach(() => vi.useRealTimers());

describe("novoCodigo", () => {
  it("tem o comprimento anunciado", () => {
    expect(novoCodigo()).toHaveLength(COMPRIMENTO);
    expect(COMPRIMENTO).toBe(10);
    expect(novoCodigo(6)).toHaveLength(6);
  });

  it("nunca usa I, O, 0 ou 1 — o código é ditado por telefone", () => {
    const tudo = Array.from({ length: 300 }, () => novoCodigo()).join("");
    expect(tudo).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]+$/);
    for (const c of ["I", "O", "0", "1"]) expect(tudo).not.toContain(c);
  });

  it("não repete: 500 códigos, 500 valores distintos", () => {
    const vistos = new Set(Array.from({ length: 500 }, () => novoCodigo()));
    expect(vistos.size).toBe(500);
  });

  it("usa todo o alfabeto, não um pedaço dele", () => {
    const usados = new Set(Array.from({ length: 500 }, () => novoCodigo()).join(""));
    expect(usados.size).toBe(32);
  });

  it("gera código que o próprio validador aceita", () => {
    for (let k = 0; k < 50; k++) expect(codigoValido(novoCodigo())).toBe(true);
  });
});

describe("codigoValido", () => {
  it("aceita de 6 a 12 — os códigos de 6 criados antes continuam valendo", () => {
    expect(codigoValido("ABC234")).toBe(true);
    expect(codigoValido("ABCDEFGHJK")).toBe(true);
    expect(codigoValido("ABCDEFGHJKLM")).toBe(true);
  });

  it("recusa curto, longo, minúsculo e sujo", () => {
    expect(codigoValido("ABC23")).toBe(false);
    expect(codigoValido("ABCDEFGHJKLMN")).toBe(false);
    expect(codigoValido("abc234")).toBe(false);
    expect(codigoValido("ABC-234")).toBe(false);
    expect(codigoValido("")).toBe(false);
    expect(codigoValido("ABC 234")).toBe(false);
  });
});

describe("normalizarCodigo", () => {
  it("sobe para maiúscula e tira o que a pessoa digitou a mais", () => {
    expect(normalizarCodigo("abc234")).toBe("ABC234");
    expect(normalizarCodigo(" abc-234 ")).toBe("ABC234");
    expect(normalizarCodigo("abc.234/x")).toBe("ABC234X");
  });

  it("corta em 12 em vez de deixar passar um texto enorme", () => {
    expect(normalizarCodigo("A".repeat(200))).toHaveLength(12);
  });

  it("o que ela devolve é o que o validador julga", () => {
    expect(codigoValido(normalizarCodigo("abcdefghjk"))).toBe(true);
    expect(codigoValido(normalizarCodigo("!!!"))).toBe(false);
  });
});

describe("excedeuTentativas", () => {
  it("deixa passar 20 e barra a 21ª", () => {
    const k = chave();
    for (let i = 1; i <= 20; i++) expect(excedeuTentativas(k), `tentativa ${i}`).toBe(false);
    expect(excedeuTentativas(k)).toBe(true);
  });

  it("conta cada chave separado — um IP não barra o outro", () => {
    const a = chave(), b = chave();
    for (let i = 0; i <= 25; i++) excedeuTentativas(a);
    expect(excedeuTentativas(a)).toBe(true);
    expect(excedeuTentativas(b)).toBe(false);
  });

  it("a janela de 10 min expira e a cota volta", () => {
    vi.useFakeTimers();
    const k = chave();
    for (let i = 0; i <= 25; i++) excedeuTentativas(k);
    expect(excedeuTentativas(k)).toBe(true);
    vi.advanceTimersByTime(10 * 60_000 + 1);
    expect(excedeuTentativas(k)).toBe(false);
  });

  it("dentro da janela não perdoa", () => {
    vi.useFakeTimers();
    const k = chave();
    for (let i = 0; i <= 25; i++) excedeuTentativas(k);
    vi.advanceTimersByTime(9 * 60_000);
    expect(excedeuTentativas(k)).toBe(true);
  });

  it("quem acerta não gasta a cota", () => {
    const k = chave();
    for (let i = 0; i < 19; i++) excedeuTentativas(k);
    esqueceTentativa(k);
    for (let i = 1; i <= 20; i++) expect(excedeuTentativas(k), `tentativa ${i}`).toBe(false);
  });
});

describe("identificar", () => {
  const req = (h: Record<string, string>) => new Request("https://x.dev", { headers: h });

  it("pega o primeiro IP do x-forwarded-for", () => {
    expect(identificar(req({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }))).toBe("1.2.3.4");
    expect(identificar(req({ "x-forwarded-for": " 1.2.3.4 " }))).toBe("1.2.3.4");
  });

  it("cai no x-real-ip quando não há forwarded", () => {
    expect(identificar(req({ "x-real-ip": "9.9.9.9" }))).toBe("9.9.9.9");
  });

  it("sem cabeçalho nenhum, devolve um valor — nunca undefined", () => {
    expect(identificar(req({}))).toBe("desconhecido");
    expect(identificar(req({ "x-forwarded-for": "" }))).toBe("desconhecido");
  });
});

describe("precisaTrocar", () => {
  it("marca os códigos curtos, feitos com Math.random antes da correção", () => {
    expect(precisaTrocar("ABC123")).toBe(true);
    expect(precisaTrocar("ABC12345")).toBe(true);
  });

  it("não mexe em código já no comprimento novo", () => {
    expect(precisaTrocar(novoCodigo())).toBe(false);
    expect(precisaTrocar("ABCDEFGHJK")).toBe(false);
  });
});

describe("a cópia da validação na tela de backup", () => {
  // /backup é componente de cliente e não pode importar lib/codigo.ts, que usa
  // o crypto do Node. As duas linhas repetidas lá têm de bater com estas.
  const tela = readFileSync(
    new URL("../../app/backup/page.tsx", import.meta.url), "utf8",
  );

  it("usa o mesmo comprimento do servidor", () => {
    expect(tela).toContain(`const COMPRIMENTO = ${COMPRIMENTO};`);
  });

  it("usa a mesma faixa aceita pelo servidor", () => {
    expect(tela).toContain("/^[A-Z0-9]{6,12}$/");
  });
});
