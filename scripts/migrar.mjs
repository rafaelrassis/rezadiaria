/**
 * Aplica as migrações no build, sem derrubar o deploy quando não dá.
 *
 * Três situações que o `prisma migrate deploy` sozinho não resolve aqui:
 *
 * 1. Deploy sem banco. O app inteiro (terço, novenas, áudio, streak) roda em
 *    localStorage; banco só serve às intenções, salas e backup. Sem
 *    DATABASE_URL o build tem de passar igual, como passava antes.
 *
 * 2. O banco de produção já tem as tabelas, criadas por `db push`. O deploy
 *    numa base não vazia morre com P3005. A migração 0_init é exatamente o
 *    schema que o push criou, então marcá-la como aplicada é a verdade — é o
 *    `baseline` que a documentação da Prisma manda fazer à mão uma vez.
 *
 * 3. Banco fora do ar na hora do build. Aí o certo é avisar e seguir: o
 *    código novo não depende da migração (ela é o estado atual), e falhar o
 *    build deixaria o app no ar velho por causa de um soluço do Neon.
 *    Erro de migração de verdade, esse sim, para o build.
 */
import { spawnSync } from "node:child_process";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("[migrar] sem DATABASE_URL — pulando (o app roda sem banco)");
  process.exit(0);
}

// Pooler do Neon não serve para DDL; DIRECT_URL é a conexão direta.
const env = { ...process.env };
if (process.env.DIRECT_URL) env.DATABASE_URL = process.env.DIRECT_URL;

const prisma = (...args) =>
  spawnSync("npx", ["prisma", ...args], { env, encoding: "utf8", shell: false });

const fala = (r) => `${r.stdout ?? ""}${r.stderr ?? ""}`;
const SEM_REDE = ["P1001", "P1002", "P1017"];

let r = prisma("migrate", "deploy");
let saida = fala(r);

if (r.status !== 0 && saida.includes("P3005")) {
  console.log("[migrar] banco já tem as tabelas do db push — marcando 0_init como aplicada");
  const b = prisma("migrate", "resolve", "--applied", "0_init");
  if (b.status !== 0) {
    console.error(fala(b));
    process.exit(1);
  }
  r = prisma("migrate", "deploy");
  saida = fala(r);
}

console.log(saida.trim());

if (r.status !== 0) {
  if (SEM_REDE.some((c) => saida.includes(c))) {
    console.warn("[migrar] banco inacessível no build — seguindo sem migrar");
    process.exit(0);
  }
  process.exit(r.status ?? 1);
}
