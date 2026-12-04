import { describe, expect, it } from "vitest";
import { mesAnterior } from "../avisoSala";

describe("mesAnterior", () => {
  it("volta um mês", () => {
    expect(mesAnterior("2026-12-01")).toBe("2026-11");
  });

  it("atravessa a virada do ano", () => {
    expect(mesAnterior("2027-01-01")).toBe("2026-12");
  });

  it("mantém dois dígitos no mês", () => {
    expect(mesAnterior("2026-11-01")).toBe("2026-10");
    expect(mesAnterior("2026-02-01")).toBe("2026-01");
  });
});
