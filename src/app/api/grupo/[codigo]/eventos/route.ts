import { temBanco } from "@/lib/prisma";
import { assinatura, estadoSala } from "@/lib/sala";
import { CANAL, urlParaEscuta } from "@/lib/escuta";
import type { Client } from "pg";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/**
 * O plano Hobby corta a função em 60s, então o stream se encerra sozinho antes
 * disso e o EventSource do navegador reconecta.
 */
export const maxDuration = 60;

/** Com LISTEN só sobra a conferência de segurança; sem ele, o laço curto. */
const PASSO_OUVINDO = 15_000;
const PASSO_LACO = 2_000;
/** Teto de leituras disparadas por NOTIFY: sala cheia manda muito aviso. */
const DEBOUNCE = 1_500;
const VIDA = 50_000;

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function GET(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return new Response("sem_banco", { status: 503 });
  const { codigo } = await ctx.params;
  const alvo = codigo.toUpperCase();

  const primeiro = await estadoSala(alvo);
  if (!primeiro) return new Response("nao_encontrada", { status: 404 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      let aberto = true;
      let conferindo = false;
      let ultimaConferida = Date.now();
      let agendada: ReturnType<typeof setTimeout> | null = null;
      let ultima = assinatura(primeiro);
      let cliente: Client | null = null;

      const manda = (tipo: string, dado: unknown) => {
        if (!aberto) return;
        try { ctrl.enqueue(enc.encode(`event: ${tipo}\ndata: ${JSON.stringify(dado)}\n\n`)); }
        catch { aberto = false; }
      };

      const conferir = async () => {
        if (!aberto || conferindo) return;
        conferindo = true;
        ultimaConferida = Date.now();
        try {
          const e = await estadoSala(alvo);
          if (!e) { manda("fim", { motivo: "nao_encontrada" }); aberto = false; return; }
          const a = assinatura(e);
          if (a !== ultima) { ultima = a; manda("sala", e); }
        } catch { /* falha pontual: a próxima volta resolve */ }
        finally { conferindo = false; }
      };

      /** Cada aviso vira no máximo uma leitura a cada DEBOUNCE. */
      const aoAvisar = () => {
        if (!aberto || agendada) return;
        const falta = DEBOUNCE - (Date.now() - ultimaConferida);
        if (falta <= 0) { void conferir(); return; }
        agendada = setTimeout(() => { agendada = null; void conferir(); }, falta);
      };

      manda("sala", primeiro);

      // LISTEN: a tela muda no instante do ping em vez de esperar o laço
      const url = urlParaEscuta();
      if (url) {
        try {
          const { Client: PgClient } = await import("pg");
          const c = new PgClient({ connectionString: url, connectionTimeoutMillis: 5000 });
          c.on("error", () => { /* queda da conexão: o laço de segurança segura */ });
          c.on("notification", (n) => { if ((n.payload ?? "").toUpperCase() === alvo) aoAvisar(); });
          await c.connect();
          await c.query(`LISTEN ${CANAL}`);
          cliente = c;
        } catch { cliente = null; }
      }

      // mesmo ouvindo, é preciso reconferir: presença expira pelo relógio,
      // sem ninguém escrever nada e, portanto, sem NOTIFY nenhum
      const passo = cliente ? PASSO_OUVINDO : PASSO_LACO;
      const fim = Date.now() + VIDA;
      const parar = () => { aberto = false; };
      req.signal.addEventListener("abort", parar);

      try {
        while (aberto && Date.now() < fim) {
          await espera(Math.max(250, Math.min(passo, fim - Date.now())));
          if (!aberto) break;
          await conferir();
          if (aberto) manda("ping", 1);
        }
      } finally {
        req.signal.removeEventListener("abort", parar);
        aberto = false;
        if (agendada) clearTimeout(agendada);
        try { await cliente?.end(); } catch {}
        try { ctrl.close(); } catch {}
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
