import { describe, expect, it } from "vitest";
import { assinatura, puxadaAtiva, type EstadoSala } from "../sala";

describe("puxadaAtiva", () => {
  const agora = new Date("2026-12-06T13:00:00Z").getTime();
  const rafael = { anon: "a1", por: "Rafael", passo: 7 };

  it("vale enquanto o puxador manda passo", () => {
    expect(puxadaAtiva(new Date(agora - 20_000), rafael, agora))
      .toEqual({ por: "Rafael", anon: "a1", passo: 7, mudo: false });
  });

  it("expira quando ele para de mandar", () => {
    expect(puxadaAtiva(new Date(agora - 200_000), rafael, agora)).toBeNull();
  });

  it("é nula sem condução", () => {
    expect(puxadaAtiva(null, rafael, agora)).toBeNull();
  });

  it("exige o anon, não o nome: é ele que identifica o puxador", () => {
    expect(puxadaAtiva(new Date(agora), { anon: null, por: "Rafael", passo: 3 }, agora)).toBeNull();
    expect(puxadaAtiva(new Date(agora), { anon: "a1", por: null, passo: 3 }, agora))
      .toMatchObject({ anon: "a1", por: "alguém" });
  });

  it("carrega o pedido de silêncio", () => {
    expect(puxadaAtiva(new Date(agora), { ...rafael, mudo: true }, agora)?.mudo).toBe(true);
  });

  it("trata passo ausente como zero", () => {
    expect(puxadaAtiva(new Date(agora), { anon: "a2", por: "Ana", passo: null }, agora)?.passo).toBe(0);
  });
});

describe("assinatura", () => {
  const base: EstadoSala = {
    codigo: "ABCDE", nome: null, intencao: null, fixa: false,
    rezando: 2, avemarias: 10, progresso: 20,
    privada: true, horario: "20:00", dias: "0123456",
    membros: 3, rezaramHoje: 1, pedidos: 0, puxada: null,
  };
  const puxada = { por: "Rafael", anon: "a1", passo: 4, mudo: false };

  it("muda quando o passo da condução anda", () => {
    expect(assinatura({ ...base, puxada })).not.toBe(
      assinatura({ ...base, puxada: { ...puxada, passo: 5 } }));
  });

  it("muda quando a condução começa ou termina", () => {
    expect(assinatura(base)).not.toBe(assinatura({ ...base, puxada }));
  });

  it("muda quando o puxador pede silêncio", () => {
    expect(assinatura({ ...base, puxada })).not.toBe(
      assinatura({ ...base, puxada: { ...puxada, mudo: true } }));
  });

  it("não muda sem mudança nenhuma", () => {
    expect(assinatura(base)).toBe(assinatura({ ...base }));
  });

  it("distingue dois puxadores de mesmo nome", () => {
    expect(assinatura({ ...base, puxada })).not.toBe(
      assinatura({ ...base, puxada: { ...puxada, anon: "a2" } }));
  });
});
