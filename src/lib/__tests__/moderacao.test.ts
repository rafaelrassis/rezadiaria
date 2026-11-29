import { describe, expect, it } from "vitest";
import { moderar, LIMITE_DENUNCIAS } from "../moderacao";

/**
 * O texto de um estranho aparece na tela de quem reza, inclusive de crianças.
 * Os dois lados importam: recusar o abuso e NÃO recusar o pedido sincero.
 * Um filtro que recusa "pela cura da minha mãe" é pior que não ter filtro.
 */

const LEGITIMOS = [
  "pela saúde da minha mãe",
  "pela cura da minha mãe",
  "pelo cuidado dos meus filhos",
  "pela conversão do meu marido",
  "para meu filho achar emprego",
  "pela alma do meu pai, que faleceu ontem",
  "pelas provas da faculdade esta semana",
  "pela paz na minha família",
  "pelo meu neto que vai nascer",
  "obrigado por tudo, só isso",
];

describe("pedidos legítimos — precisam passar", () => {
  for (const t of LEGITIMOS) {
    it(`aceita: ${t}`, () => {
      expect(moderar(t), t).toMatchObject({ ok: true });
    });
  }
});

describe("dados pessoais", () => {
  it("recusa link", () => expect(moderar("reze por mim https://x.com/eu").ok).toBe(false));
  it("recusa domínio sem protocolo", () => expect(moderar("me chama no insta.com la").ok).toBe(false));
  it("recusa e-mail", () => expect(moderar("me escreve em joao@gmail.com").ok).toBe(false));
  it("recusa telefone", () => expect(moderar("meu zap 11 98765-4321 reze").ok).toBe(false));
  it("recusa CPF", () => expect(moderar("meu cpf 123.456.789-00 ajuda").ok).toBe(false));
  it("recusa CEP", () => expect(moderar("moro no cep 01310-100 reze").ok).toBe(false));
});

describe("dinheiro", () => {
  it("recusa pix", () => expect(moderar("manda um pix pra mim por favor").ok).toBe(false));
  it("recusa doação", () => expect(moderar("preciso de uma doação urgente").ok).toBe(false));
  it("recusa conta bancária", () => expect(moderar("deposita na minha conta bancária").ok).toBe(false));
  it("aceita conta de hospital", () => expect(moderar("pela conta do hospital do meu pai").ok).toBe(true));
});

describe("forma do texto", () => {
  it("recusa curto demais", () => expect(moderar("oi").ok).toBe(false));
  it("recusa longo demais", () => expect(moderar("a".repeat(141)).ok).toBe(false));
  it("recusa caracteres repetidos", () => expect(moderar("rezeeeeeeeeem por mim").ok).toBe(false));
  it("recusa tudo em maiúsculas", () => expect(moderar("REZEM MUITO POR MIM AGORA").ok).toBe(false));
  it("aceita sigla curta em maiúsculas", () => expect(moderar("pela paz no RS, por favor").ok).toBe(true));
  it("recusa texto sem vogal", () => expect(moderar("xkpt vhzq").ok).toBe(false));
  it("corta espaços nas pontas", () => expect(moderar("   pela minha família   ").ok).toBe(true));
});

describe("ofensas", () => {
  it("recusa termo ofensivo", () => expect(moderar("vai tomar no cu seu viado").ok).toBe(false));
  it("recusa com acento disfarçado", () => expect(moderar("que mérda de vida essa aqui").ok).toBe(false));
  it("recusa ameaça", () => expect(moderar("quero matar o meu vizinho logo").ok).toBe(false));
  it("não recusa por prefixo de palavra limpa", () => {
    // "cu" é termo bloqueado; "cura", "cuidado" e "culpa" não podem cair com ele
    expect(moderar("pela cura, pelo cuidado e pela culpa que carrego").ok).toBe(true);
  });
});

it("três denúncias tiram o pedido de circulação", () => {
  expect(LIMITE_DENUNCIAS).toBe(3);
});
