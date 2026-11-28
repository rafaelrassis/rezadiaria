import { timingSafeEqual } from "crypto";

/** Compara em tempo constante, para a chave não vazar pelo tempo de resposta. */
export function chaveConfere(recebida: string | null): boolean {
  const esperada = process.env.ADMIN_SECRET;
  if (!esperada || !recebida) return false;
  const a = Buffer.from(recebida);
  const b = Buffer.from(esperada);
  if (a.length !== b.length) return false;
  try { return timingSafeEqual(a, b); } catch { return false; }
}

export const SEM_CHAVE = () => !process.env.ADMIN_SECRET;
