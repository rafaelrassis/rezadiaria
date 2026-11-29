import { describe, expect, it } from "vitest";
import {
  pascoa, inicioAdvento, quartaDeCinzas, pentecostes, tempoDe,
  diaDoAdvento, semanaDoAdvento, diaNovenaNatal,
  ehFinados, ehMesDeMaria, ehSextaDaQuaresma, retrospectoAdvento, mostraRetrospecto, mesmoDia,
} from "../tempos";

const d = (a: number, m: number, x: number) => new Date(a, m - 1, x);
const iso = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;

describe("Páscoa (Meeus/Jones/Butcher)", () => {
  // datas conferidas contra o calendário litúrgico
  const casos: [number, string][] = [
    [2024, "2024-03-31"], [2025, "2025-04-20"], [2026, "2026-04-05"],
    [2027, "2027-03-28"], [2030, "2030-04-21"], [2038, "2038-04-25"],
  ];
  for (const [ano, esperado] of casos) {
    it(`${ano} cai em ${esperado}`, () => expect(iso(pascoa(ano))).toBe(esperado));
  }
  it("é sempre domingo", () => {
    for (let a = 2024; a <= 2060; a++) expect(pascoa(a).getDay(), String(a)).toBe(0);
  });
});

describe("datas derivadas da Páscoa", () => {
  it("Quarta de Cinzas é 46 dias antes e cai numa quarta", () => {
    for (let a = 2024; a <= 2040; a++) expect(quartaDeCinzas(a).getDay(), String(a)).toBe(3);
  });
  it("Cinzas de 2026 é 18/02", () => expect(iso(quartaDeCinzas(2026))).toBe("2026-02-18"));
  it("Pentecostes é 49 dias depois e cai num domingo", () => {
    for (let a = 2024; a <= 2040; a++) expect(pentecostes(a).getDay(), String(a)).toBe(0);
  });
  it("Pentecostes de 2026 é 24/05", () => expect(iso(pentecostes(2026))).toBe("2026-05-24"));
});

describe("Advento", () => {
  it("começa sempre num domingo", () => {
    for (let a = 2024; a <= 2040; a++) expect(inicioAdvento(a).getDay(), String(a)).toBe(0);
  });
  it("2026 começa em 29/11", () => expect(iso(inicioAdvento(2026))).toBe("2026-11-29"));
  it("2025 começa em 30/11", () => expect(iso(inicioAdvento(2025))).toBe("2025-11-30"));
  it("fica entre 27/11 e 03/12", () => {
    for (let a = 2024; a <= 2060; a++) {
      const i = inicioAdvento(a);
      const ok = (i.getMonth() === 10 && i.getDate() >= 27) || (i.getMonth() === 11 && i.getDate() <= 3);
      expect(ok, `${a}: ${iso(i)}`).toBe(true);
    }
  });
  it("tem no máximo 28 dias e termina antes do Natal", () => {
    for (let a = 2024; a <= 2040; a++) {
      const dias = Math.round((d(a, 12, 25).getTime() - inicioAdvento(a).getTime()) / 86400000);
      expect(dias, String(a)).toBeGreaterThanOrEqual(22);
      expect(dias, String(a)).toBeLessThanOrEqual(28);
    }
  });
  it("1º domingo é o dia 1 e a semana 1", () => {
    const i = inicioAdvento(2026);
    expect(diaDoAdvento(i)).toBe(1);
    expect(semanaDoAdvento(i)).toBe(1);
  });
  it("a 4ª semana acende as 4 velas", () => {
    const i = inicioAdvento(2026);
    const d22 = new Date(i.getTime() + 21 * 86400000);
    expect(semanaDoAdvento(d22)).toBe(4);
  });
  it("não existe fora do tempo", () => {
    expect(diaDoAdvento(d(2026, 7, 10))).toBeNull();
    expect(semanaDoAdvento(d(2026, 7, 10))).toBeNull();
  });
});

describe("tempoDe", () => {
  it("1º domingo do Advento já é advento", () => expect(tempoDe(inicioAdvento(2026))).toBe("advento"));
  it("24/12 é advento", () => expect(tempoDe(d(2026, 12, 24))).toBe("advento"));
  it("25/12 é natal", () => expect(tempoDe(d(2026, 12, 25))).toBe("natal"));
  it("06/01 é natal", () => expect(tempoDe(d(2026, 1, 6))).toBe("natal"));
  it("Cinzas é quaresma", () => expect(tempoDe(quartaDeCinzas(2026))).toBe("quaresma"));
  it("sábado santo ainda é quaresma", () => {
    expect(tempoDe(new Date(pascoa(2026).getTime() - 86400000))).toBe("quaresma");
  });
  it("Domingo de Páscoa é páscoa", () => expect(tempoDe(pascoa(2026))).toBe("pascoa"));
  it("Pentecostes é páscoa", () => expect(tempoDe(pentecostes(2026))).toBe("pascoa"));
  it("dia seguinte a Pentecostes é comum", () => {
    expect(tempoDe(new Date(pentecostes(2026).getTime() + 86400000))).toBe("comum");
  });
  it("todo dia do ano cai em algum tempo", () => {
    for (let k = 0; k < 365; k++) {
      const x = new Date(2026, 0, 1 + k);
      expect(["advento", "natal", "quaresma", "pascoa", "comum"]).toContain(tempoDe(x));
    }
  });
});

describe("devoções sazonais", () => {
  it("Novena de Natal vai de 16 a 24/12", () => {
    expect(diaNovenaNatal(d(2026, 12, 15))).toBeNull();
    expect(diaNovenaNatal(d(2026, 12, 16))).toBe(1);
    expect(diaNovenaNatal(d(2026, 12, 24))).toBe(9);
    expect(diaNovenaNatal(d(2026, 12, 25))).toBeNull();
  });
  it("Finados vai de 1 a 8/11", () => {
    expect(ehFinados(d(2026, 11, 1))).toBe(true);
    expect(ehFinados(d(2026, 11, 8))).toBe(true);
    expect(ehFinados(d(2026, 11, 9))).toBe(false);
  });
  it("Mês de Maria é maio", () => {
    expect(ehMesDeMaria(d(2026, 5, 15))).toBe(true);
    expect(ehMesDeMaria(d(2026, 6, 15))).toBe(false);
  });
  it("Via Sacra nas sextas da Quaresma", () => {
    const cinzas = quartaDeCinzas(2026);
    const sexta = new Date(cinzas.getTime() + 2 * 86400000);
    expect(sexta.getDay()).toBe(5);
    expect(ehSextaDaQuaresma(sexta)).toBe(true);
    expect(ehSextaDaQuaresma(d(2026, 8, 7))).toBe(false);
  });
});

describe("retrospecto do Advento", () => {
  it("conta só os dias dentro do Advento", () => {
    const i = inicioAdvento(2026);
    const dentro = iso(new Date(i.getTime() + 3 * 86400000));
    const r = retrospectoAdvento([iso(i), dentro, "2026-01-05", "2027-01-02"], d(2026, 12, 24));
    expect(r.rezados).toBe(2);
    expect(r.total).toBeGreaterThan(20);
  });
  it("em janeiro olha para o Advento do ano anterior", () => {
    const r = retrospectoAdvento([], d(2027, 1, 5));
    expect(r.inicio.getFullYear()).toBe(2026);
  });
  it("aparece de 24/12 até o fim do Natal", () => {
    expect(mostraRetrospecto(d(2026, 12, 23))).toBe(false);
    expect(mostraRetrospecto(d(2026, 12, 24))).toBe(true);
    expect(mostraRetrospecto(d(2027, 1, 13))).toBe(true);
    expect(mostraRetrospecto(d(2027, 1, 14))).toBe(false);
  });
});

it("mesmoDia ignora a hora", () => {
  expect(mesmoDia(new Date(2026, 4, 1, 2), new Date(2026, 4, 1, 23))).toBe(true);
  expect(mesmoDia(new Date(2026, 4, 1), new Date(2026, 4, 2))).toBe(false);
});
