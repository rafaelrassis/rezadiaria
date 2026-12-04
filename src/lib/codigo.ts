import { randomInt } from "crypto";

/** Sem I, O, 0 e 1: o código é ditado por telefone e escrito num papel. */
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Código de resgate do backup.
 *
 * 10 caracteres num alfabeto de 32 são 2^50 combinações — varrer isso por
 * força bruta não é viável. `randomInt` vem do CSPRNG do Node; `Math.random`
 * é xorshift128+ e, com algumas saídas observadas, dá para prever as
 * seguintes. Para uma chave de acesso isso não serve.
 */
export const COMPRIMENTO = 10;

export function novoCodigo(n = COMPRIMENTO): string {
  let s = "";
  for (let k = 0; k < n; k++) s += LETRAS[randomInt(LETRAS.length)];
  return s;
}

/**
 * Aceita de 6 a 12 porque os códigos de 6 criados antes continuam valendo —
 * mas só até serem usados: `precisaTrocar` marca os fracos, e quem resgatar
 * ou regravar um deles recebe um código de 10 no lugar (ver api/backup).
 */
export const normalizarCodigo = (c: string) =>
  c.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
export const codigoValido = (c: string) => /^[A-Z0-9]{6,12}$/.test(c);

/**
 * Código curto, dos gerados com `Math.random()` antes da correção. Fraco por
 * dois motivos ao mesmo tempo: 6 caracteres dão ~1 bilhão de combinações e a
 * sequência é previsível. Não dá para invalidar sem apagar o histórico de
 * quem anotou o código num papel, então a troca acontece no primeiro uso.
 */
export const precisaTrocar = (c: string) => c.length < COMPRIMENTO;

/**
 * Freio contra varredura, guardado na memória da instância.
 * Não é distribuído — em serverless cada instância tem o seu contador, e quem
 * atacar de muitos IPs passa por cima. O que de fato protege é o tamanho do
 * código; isto só encarece a tentativa e evita o caso bobo do laço de shell.
 */
const tentativas = new Map<string, { n: number; desde: number }>();
const JANELA = 10 * 60_000;
const TETO = 20;

export function excedeuTentativas(chave: string): boolean {
  const agora = Date.now();
  const t = tentativas.get(chave);
  if (!t || agora - t.desde > JANELA) {
    tentativas.set(chave, { n: 1, desde: agora });
    if (tentativas.size > 5000) tentativas.clear(); // teto de memória
    return false;
  }
  t.n++;
  return t.n > TETO;
}

/** Só conta erro: quem acerta o próprio código não gasta a cota. */
export const esqueceTentativa = (chave: string) => tentativas.delete(chave);

export const identificar = (req: Request) =>
  req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
  req.headers.get("x-real-ip") ||
  "desconhecido";
