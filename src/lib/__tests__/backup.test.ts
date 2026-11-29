import { describe, expect, it } from "vitest";
import { validar, VERSAO } from "../backup";

const bom = {
  v: VERSAO, em: "2026-11-29T12:00:00.000Z",
  hist: ["2026-11-27", "2026-11-28"],
  reg: [{ d: "2026-11-28", dev: "terco", aves: 53 }],
};

describe("validar o pacote de backup", () => {
  it("aceita um pacote bem formado", () => {
    const p = validar(bom);
    expect(p?.hist).toHaveLength(2);
    expect(p?.reg).toHaveLength(1);
  });
  it("recusa versão do futuro", () => expect(validar({ ...bom, v: VERSAO + 1 })).toBeNull());
  it("recusa lixo", () => {
    expect(validar(null)).toBeNull();
    expect(validar("x")).toBeNull();
    expect(validar({})).toBeNull();
    expect(validar({ v: 1, hist: "nao-e-lista", reg: [] })).toBeNull();
  });
  it("descarta data malformada em vez de aceitar o pacote todo", () => {
    const p = validar({ ...bom, hist: ["2026-11-28", "ontem", "", "2026-13-99x"] });
    expect(p?.hist).toEqual(["2026-11-28"]);
  });
  it("descarta registro sem os campos certos", () => {
    const p = validar({ ...bom, reg: [{ d: "2026-11-28", dev: "terco", aves: 53 }, { d: "x" }, null, { d: "2026-11-28", dev: "terco" }] });
    expect(p?.reg).toHaveLength(1);
  });
  it("não exige intenções", () => expect(validar(bom)?.int).toBeUndefined());
});
