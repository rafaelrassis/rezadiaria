import { describe, expect, it } from "vitest";
import { mesAnterior, textoDaAgenda } from "../avisoSala";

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

describe("textoDaAgenda", () => {
  const hora = "20:00";
  const quando = new Date("2026-12-06T23:00:00Z"); // 20h em Brasília

  it("conta os minutos que faltam", () => {
    expect(textoDaAgenda(quando, new Date("2026-12-06T22:45:00Z"), hora))
      .toBe("Começa em 15 min, às 20:00.");
  });

  it("diz que é agora na virada", () => {
    expect(textoDaAgenda(quando, new Date("2026-12-06T23:00:00Z"), hora)).toBe("Começa agora.");
  });

  it("não promete futuro quando o cron atrasou", () => {
    expect(textoDaAgenda(quando, new Date("2026-12-06T23:04:00Z"), hora)).toBe("Começou às 20:00.");
  });
});
