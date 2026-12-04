import { describe, expect, it } from "vitest";
import { diaLocal, puxadorDoDia, sequencia } from "../circulo";

describe("diaLocal", () => {
  it("usa o fuso do grupo, não o UTC", () => {
    // 01:30 UTC do dia 5 ainda é dia 4 no Brasil
    const quando = new Date("2026-12-05T01:30:00Z");
    expect(diaLocal(180, quando)).toBe("2026-12-04");
    expect(diaLocal(0, quando)).toBe("2026-12-05");
  });
});

describe("sequencia", () => {
  const hoje = "2026-12-04";

  it("conta os dias seguidos até hoje", () => {
    const dias = new Set(["2026-12-04", "2026-12-03", "2026-12-02"]);
    expect(sequencia(dias, hoje)).toBe(3);
  });

  it("não quebra quando hoje ainda não teve ninguém: o dia não acabou", () => {
    const dias = new Set(["2026-12-03", "2026-12-02"]);
    expect(sequencia(dias, hoje)).toBe(2);
  });

  it("para no primeiro buraco", () => {
    const dias = new Set(["2026-12-04", "2026-12-02", "2026-12-01"]);
    expect(sequencia(dias, hoje)).toBe(1);
  });

  it("é zero sem nenhuma reza", () => {
    expect(sequencia(new Set(), hoje)).toBe(0);
  });

  it("atravessa a virada do mês", () => {
    const dias = new Set(["2026-12-01", "2026-11-30", "2026-11-29"]);
    expect(sequencia(dias, "2026-12-01")).toBe(3);
  });
});

describe("puxadorDoDia", () => {
  const grupo = ["Rafael", "Ana", "Pedro"];

  it("troca de pessoa a cada dia", () => {
    const a = puxadorDoDia(grupo, "2026-12-04");
    const b = puxadorDoDia(grupo, "2026-12-05");
    expect(a).not.toBe(b);
  });

  it("é o mesmo para todo mundo no mesmo dia", () => {
    expect(puxadorDoDia(grupo, "2026-12-04")).toBe(puxadorDoDia([...grupo], "2026-12-04"));
  });

  it("dá a volta na lista em N dias", () => {
    const tres = ["2026-12-04", "2026-12-05", "2026-12-06"].map((d) => puxadorDoDia(grupo, d));
    expect(new Set(tres).size).toBe(3);
    expect(puxadorDoDia(grupo, "2026-12-07")).toBe(puxadorDoDia(grupo, "2026-12-04"));
  });

  it("devolve nulo no grupo vazio", () => {
    expect(puxadorDoDia([], "2026-12-04")).toBeNull();
  });
});
