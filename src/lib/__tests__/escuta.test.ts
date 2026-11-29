import { afterEach, describe, expect, it } from "vitest";
import { urlParaEscuta } from "../escuta";

const POOLED = "postgresql://u:s@ep-x-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require";
const DIRETA = "postgresql://u:s@ep-x.sa-east-1.aws.neon.tech/neondb?sslmode=require";

const limpar = () => {
  delete process.env.DATABASE_URL;
  delete process.env.DATABASE_URL_UNPOOLED;
  delete process.env.DIRECT_URL;
};
afterEach(limpar);

describe("urlParaEscuta", () => {
  it("prefere DATABASE_URL_UNPOOLED", () => {
    process.env.DATABASE_URL = POOLED;
    process.env.DATABASE_URL_UNPOOLED = DIRETA;
    expect(urlParaEscuta()).toBe(DIRETA);
  });
  it("aceita DIRECT_URL como alternativa", () => {
    process.env.DATABASE_URL = POOLED;
    process.env.DIRECT_URL = DIRETA;
    expect(urlParaEscuta()).toBe(DIRETA);
  });
  it("recusa a URL do pooler do Neon", () => {
    process.env.DATABASE_URL = POOLED;
    expect(urlParaEscuta()).toBeNull();
  });
  it("recusa URL com pgbouncer=true", () => {
    process.env.DATABASE_URL = `${DIRETA}&pgbouncer=true`;
    expect(urlParaEscuta()).toBeNull();
  });
  it("aceita DATABASE_URL direta", () => {
    process.env.DATABASE_URL = DIRETA;
    expect(urlParaEscuta()).toBe(DIRETA);
  });
  it("sem banco nenhum devolve null", () => {
    limpar();
    expect(urlParaEscuta()).toBeNull();
  });
});
