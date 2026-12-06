import { describe, expect, it } from "vitest";
import {
  diaLocal, duracaoEmMinutos, mesDoGrupo, painelSemanal, puxadorDoDia, segundaDe, sequencia,
} from "../circulo";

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
  const grupo = [{ anon: "a", nome: "Rafael" }, { anon: "b", nome: "Ana" }, { anon: "c", nome: "Pedro" }];
  const nome = (d: string, pularam?: Set<string>) => puxadorDoDia(grupo, d, pularam)?.nome;

  it("troca de pessoa a cada dia", () => {
    expect(nome("2026-12-04")).not.toBe(nome("2026-12-05"));
  });

  it("é o mesmo para todo mundo no mesmo dia", () => {
    expect(nome("2026-12-04")).toBe(puxadorDoDia([...grupo], "2026-12-04")?.nome);
  });

  it("dá a volta na lista em N dias", () => {
    const tres = ["2026-12-04", "2026-12-05", "2026-12-06"].map((d) => nome(d));
    expect(new Set(tres).size).toBe(3);
    expect(nome("2026-12-07")).toBe(nome("2026-12-04"));
  });

  it("passa a vez para o próximo da ordem quando alguém pula", () => {
    const dono = puxadorDoDia(grupo, "2026-12-04")!;
    const outro = puxadorDoDia(grupo, "2026-12-04", new Set([dono.anon]))!;
    expect(outro.anon).not.toBe(dono.anon);
    // e é o vizinho na rotação, não um sorteio
    const i = grupo.findIndex((m) => m.anon === dono.anon);
    expect(outro.anon).toBe(grupo[(i + 1) % grupo.length].anon);
  });

  it("pula dois seguidos", () => {
    const d = "2026-12-04";
    const um = puxadorDoDia(grupo, d)!;
    const i = grupo.findIndex((m) => m.anon === um.anon);
    const dois = grupo[(i + 1) % grupo.length];
    expect(puxadorDoDia(grupo, d, new Set([um.anon, dois.anon]))?.anon)
      .toBe(grupo[(i + 2) % grupo.length].anon);
  });

  it("se todos pularam, mantém o dono da vez em vez de ninguém", () => {
    const d = "2026-12-04";
    const todos = new Set(grupo.map((m) => m.anon));
    expect(puxadorDoDia(grupo, d, todos)?.anon).toBe(puxadorDoDia(grupo, d)?.anon);
  });

  it("devolve nulo no grupo vazio", () => {
    expect(puxadorDoDia([], "2026-12-04")).toBeNull();
  });
});

describe("mesDoGrupo", () => {
  const membros = [
    { anon: "a", nome: "Rafael" },
    { anon: "b", nome: "Ana" },
    { anon: "c", nome: "Pedro" },
  ];
  const rezas = [
    { anon: "a", dia: "2026-12-01" },
    { anon: "a", dia: "2026-12-02" },
    { anon: "b", dia: "2026-12-02" },
    { anon: "a", dia: "2026-11-30" }, // mês anterior: fica fora
  ];

  it("soma só as rezas do mês pedido", () => {
    const m = mesDoGrupo(rezas, membros, "2026-12");
    expect(m.rezas).toBe(3);
    expect(m.dias).toBe(2);
  });

  it("ordena o placar do maior para o menor", () => {
    const m = mesDoGrupo(rezas, membros, "2026-12");
    expect(m.placar.map((p) => p.nome)).toEqual(["Rafael", "Ana", "Pedro"]);
    expect(m.placar[0].dias).toBe(2);
  });

  it("inclui quem não rezou, com zero", () => {
    const m = mesDoGrupo(rezas, membros, "2026-12");
    expect(m.placar.find((p) => p.nome === "Pedro")?.dias).toBe(0);
  });

  it("desempata por nome", () => {
    const m = mesDoGrupo([{ anon: "b", dia: "2026-12-01" }, { anon: "c", dia: "2026-12-01" }], membros, "2026-12");
    expect(m.placar.slice(0, 2).map((p) => p.nome)).toEqual(["Ana", "Pedro"]);
  });

  it("devolve mês vazio sem reza nenhuma", () => {
    const m = mesDoGrupo([], membros, "2026-12");
    expect(m).toMatchObject({ rezas: 0, dias: 0 });
    expect(m.placar.every((p) => p.dias === 0)).toBe(true);
  });
});

describe("duracaoEmMinutos", () => {
  const inicio = new Date("2026-12-06T13:00:00Z");

  it("arredonda para minutos", () => {
    expect(duracaoEmMinutos(inicio, new Date("2026-12-06T13:18:40Z"))).toBe(19);
  });

  it("nunca dá zero numa condução que aconteceu", () => {
    expect(duracaoEmMinutos(inicio, new Date("2026-12-06T13:00:20Z"))).toBe(1);
  });

  it("é zero quando a condução não fechou", () => {
    expect(duracaoEmMinutos(inicio, null)).toBe(0);
  });
});

describe("segundaDe", () => {
  it("leva qualquer dia para a segunda da semana", () => {
    expect(segundaDe("2026-12-06")).toBe("2026-11-30"); // domingo → segunda anterior
    expect(segundaDe("2026-11-30")).toBe("2026-11-30"); // segunda → ela mesma
    expect(segundaDe("2026-12-05")).toBe("2026-11-30"); // sábado
  });

  it("atravessa a virada do mês", () => {
    expect(segundaDe("2026-12-01")).toBe("2026-11-30");
  });
});

describe("painelSemanal", () => {
  const hoje = "2026-12-06"; // domingo; a semana começou em 30/11

  it("devolve sempre o número de semanas pedido, da mais antiga à mais nova", () => {
    const p = painelSemanal([], [], hoje, 8);
    expect(p).toHaveLength(8);
    expect(p[7].inicio).toBe("2026-11-30");
    expect(p[0].inicio).toBe("2026-10-12");
  });

  it("conta rezas e dias distintos por semana", () => {
    const p = painelSemanal(
      [{ dia: "2026-12-01" }, { dia: "2026-12-01" }, { dia: "2026-12-03" }],
      [], hoje, 8,
    );
    expect(p[7]).toMatchObject({ rezas: 3, dias: 2 });
  });

  it("marca as semanas com terço puxado", () => {
    const p = painelSemanal(
      [{ dia: "2026-12-02" }],
      [{ quando: "2026-12-02T23:10:00.000Z" }, { quando: "2026-12-04T23:10:00.000Z" }],
      hoje, 8,
    );
    expect(p[7].conducoes).toBe(2);
  });

  it("ignora o que cai fora da janela", () => {
    const p = painelSemanal([{ dia: "2026-01-05" }], [], hoje, 8);
    expect(p.every((s) => s.rezas === 0)).toBe(true);
  });

  it("separa semanas vizinhas", () => {
    const p = painelSemanal([{ dia: "2026-11-29" }, { dia: "2026-11-30" }], [], hoje, 8);
    expect(p[6].rezas).toBe(1);
    expect(p[7].rezas).toBe(1);
  });
});
