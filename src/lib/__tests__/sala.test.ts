import { describe, expect, it } from "vitest";
import { assinatura, puxadaAtiva, type EstadoSala } from "../sala";

describe("puxadaAtiva", () => {
  const agora = new Date("2026-12-06T13:00:00Z").getTime();

  it("vale enquanto o puxador manda passo", () => {
    const em = new Date(agora - 20_000);
    expect(puxadaAtiva(em, "Rafael", 7, agora)).toEqual({ por: "Rafael", passo: 7 });
  });

  it("expira quando ele para de mandar", () => {
    const em = new Date(agora - 200_000);
    expect(puxadaAtiva(em, "Rafael", 7, agora)).toBeNull();
  });

  it("é nula sem condução", () => {
    expect(puxadaAtiva(null, null, null, agora)).toBeNull();
    expect(puxadaAtiva(new Date(agora), null, 3, agora)).toBeNull();
  });

  it("trata passo ausente como zero", () => {
    expect(puxadaAtiva(new Date(agora), "Ana", null, agora)).toEqual({ por: "Ana", passo: 0 });
  });
});

describe("assinatura", () => {
  const base: EstadoSala = {
    codigo: "ABCDE", nome: null, intencao: null, fixa: false,
    rezando: 2, avemarias: 10, progresso: 20,
    privada: true, horario: "20:00", dias: "0123456",
    membros: 3, rezaramHoje: 1, pedidos: 0, puxada: null,
  };

  it("muda quando o passo da condução anda", () => {
    const a = assinatura({ ...base, puxada: { por: "Rafael", passo: 4 } });
    const b = assinatura({ ...base, puxada: { por: "Rafael", passo: 5 } });
    expect(a).not.toBe(b);
  });

  it("muda quando a condução começa ou termina", () => {
    expect(assinatura(base)).not.toBe(assinatura({ ...base, puxada: { por: "Ana", passo: 0 } }));
  });

  it("não muda sem mudança nenhuma", () => {
    expect(assinatura(base)).toBe(assinatura({ ...base }));
  });
});
