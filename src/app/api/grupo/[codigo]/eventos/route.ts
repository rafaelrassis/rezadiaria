import { temBanco } from "@/lib/prisma";
import { assinatura, estadoSala } from "@/lib/sala";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/**
 * O plano Hobby corta a função em 60s, então o stream se encerra sozinho antes
 * disso e o EventSource do navegador reconecta. Mesmo assim é 1 requisição por
 * minuto em vez de 6, e a tela passa a atualizar em ~2s em vez de 10s.
 */
export const maxDuration = 60;

const PASSO = 2_000;   // de quanto em quanto o servidor confere o banco
const VIDA = 50_000;   // encerra antes do corte da plataforma

export async function GET(req: Request, ctx: { params: Promise<{ codigo: string }> }) {
  if (!temBanco) return new Response("sem_banco", { status: 503 });
  const { codigo } = await ctx.params;

  const primeiro = await estadoSala(codigo);
  if (!primeiro) return new Response("nao_encontrada", { status: 404 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      let aberto = true;
      const manda = (tipo: string, dado: unknown) => {
        if (!aberto) return;
        try { ctrl.enqueue(enc.encode(`event: ${tipo}\ndata: ${JSON.stringify(dado)}\n\n`)); }
        catch { aberto = false; }
      };

      manda("sala", primeiro);
      let ultima = assinatura(primeiro);
      const fim = Date.now() + VIDA;

      // o abort do cliente (aba fechada, navegação) para o laço na hora
      const parar = () => { aberto = false; };
      req.signal.addEventListener("abort", parar);

      try {
        while (aberto && Date.now() < fim) {
          await new Promise((r) => setTimeout(r, PASSO));
          if (!aberto) break;
          const e = await estadoSala(codigo).catch(() => null);
          if (!e) { manda("fim", { motivo: "nao_encontrada" }); break; }
          const a = assinatura(e);
          if (a !== ultima) { ultima = a; manda("sala", e); }
          else manda("ping", 1); // mantém a conexão viva em proxy intermediário
        }
      } finally {
        req.signal.removeEventListener("abort", parar);
        aberto = false;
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
