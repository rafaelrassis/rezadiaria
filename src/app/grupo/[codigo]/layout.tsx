import type { Metadata } from "next";
import { db, temBanco } from "@/lib/prisma";
import { diaLocal, sequencia } from "@/lib/circulo";

/**
 * O convite viaja no WhatsApp, e lá quem decide se vale abrir é a prévia.
 * O layout existe só para isso: a página da sala é client, e `generateMetadata`
 * precisa rodar no servidor.
 */
export async function generateMetadata(
  { params }: { params: Promise<{ codigo: string }> },
): Promise<Metadata> {
  const { codigo } = await params;
  const alvo = codigo.toUpperCase();
  if (!temBanco) return { title: `Sala ${alvo} · Reza Diária` };

  try {
    const sala = await db().sala.findUnique({
      where: { codigo: alvo },
      include: { membros: true, rezas: { orderBy: { dia: "desc" }, take: 200 } },
    });
    if (!sala) return { title: `Sala ${alvo} · Reza Diária` };

    const nome = sala.nome || (sala.privada ? "Sala do grupo" : `Sala ${alvo}`);
    const n = sala.membros.length;
    const seq = sequencia(
      new Set((sala.rezas as { dia: string }[]).map((r) => r.dia)),
      diaLocal(sala.tzOffset),
    );

    const partes = sala.privada
      ? [
          n === 1 ? "1 pessoa no grupo" : `${n} pessoas no grupo`,
          seq > 0 ? `${seq} ${seq === 1 ? "dia seguido" : "dias seguidos"} rezando` : null,
          sala.horario ? `todo dia às ${sala.horario}` : null,
        ]
      : [sala.intencao || "Rezem o terço juntos, no mesmo passo."];

    const desc = partes.filter(Boolean).join(" · ");
    const titulo = `${nome} · Reza Diária`;
    return {
      title: titulo,
      description: desc,
      openGraph: { title: titulo, description: desc, type: "website" },
      twitter: { card: "summary_large_image", title: titulo, description: desc },
    };
  } catch {
    return { title: `Sala ${alvo} · Reza Diária` };
  }
}

export default function LayoutSala({ children }: { children: React.ReactNode }) {
  return children;
}
