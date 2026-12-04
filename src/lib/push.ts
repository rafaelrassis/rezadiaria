"use client";

/**
 * Inscrição de push do aparelho, num lugar só.
 *
 * Saiu de dentro do componente de ajustes porque agora há dois pontos que
 * pedem a permissão: o lembrete diário e o aviso do horário da sala do grupo.
 */

const b64 = (s: string) => {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

export const pushSuportado = () =>
  typeof navigator !== "undefined"
  && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** Endpoint já inscrito neste aparelho, se houver. */
export async function endpointAtual(): Promise<string | null> {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    return sub?.endpoint ?? null;
  } catch { return null; }
}

export type ResultadoPush =
  | { ok: true; endpoint: string }
  | { ok: false; erro: "sem_suporte" | "negada" | "sem_vapid" | "servidor" | "erro" };

/**
 * Pede a permissão, inscreve no push e guarda no servidor. Devolve o endpoint,
 * que é o que liga este aparelho a um membro de sala.
 */
export async function ativarPush(hora = "20:00", angelus = false): Promise<ResultadoPush> {
  if (!pushSuportado()) return { ok: false, erro: "sem_suporte" };
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return { ok: false, erro: "negada" };

    const rc = (await fetch("/api/push/chave").then((r) => r.json())) as { chave: string | null };
    if (!rc.chave) return { ok: false, erro: "sem_vapid" };

    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: b64(rc.chave) as unknown as BufferSource,
    });
    const j = sub.toJSON() as { endpoint?: string; keys?: { p256dh: string; auth: string } };
    const r = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        subscription: { endpoint: j.endpoint, keys: j.keys },
        hora, angelus, tzOffset: new Date().getTimezoneOffset(),
      }),
    });
    if (!r.ok) return { ok: false, erro: "servidor" };
    return { ok: true, endpoint: j.endpoint! };
  } catch { return { ok: false, erro: "erro" }; }
}

export async function desativarPush(): Promise<void> {
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return;
    await fetch("/api/push/subscribe", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ endpoint: sub.endpoint }),
    }).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  } catch {}
}

export const mensagemPush = (e: Exclude<ResultadoPush, { ok: true }>["erro"]) =>
  e === "sem_suporte" ? "Para receber avisos, instale o app na tela de início."
  : e === "negada" ? "Permissão negada nas configurações do aparelho."
  : e === "sem_vapid" ? "Servidor sem chave VAPID configurada."
  : e === "servidor" ? "Não foi possível salvar no servidor."
  : "Falhou ao ativar. Tente de novo.";
