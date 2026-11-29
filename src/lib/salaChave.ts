import { createHash, randomBytes, timingSafeEqual } from "crypto";

/** Chave da sala fixa: guardada em hash, comparada em tempo constante. */
export const novaChaveDaSala = () => randomBytes(12).toString("base64url");
export const hashDaChave = (c: string) => createHash("sha256").update(c).digest("hex");

export function chaveDaSalaConfere(recebida: string | null, hashGuardado: string | null): boolean {
  if (!recebida || !hashGuardado) return false;
  const a = Buffer.from(hashDaChave(recebida));
  const b = Buffer.from(hashGuardado);
  if (a.length !== b.length) return false;
  try { return timingSafeEqual(a, b); } catch { return false; }
}
