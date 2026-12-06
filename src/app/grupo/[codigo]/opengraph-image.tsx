import { ImageResponse } from "next/og";
import { db, temBanco } from "@/lib/prisma";
import { diaLocal, sequencia } from "@/lib/circulo";

export const runtime = "nodejs";
export const alt = "Convite para rezar em grupo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Prévia do convite. Mesma paleta do app e do mural, e o código em destaque:
 * no WhatsApp a imagem é o convite, então ela precisa dizer de quem é o grupo,
 * há quantos dias ele reza e como entrar.
 */
export default async function Image({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const alvo = codigo.toUpperCase();

  let nome = `Sala ${alvo}`, linha = "Rezem o terço juntos, no mesmo passo.", seq = 0;
  if (temBanco) {
    try {
      const sala = await db().sala.findUnique({
        where: { codigo: alvo },
        include: { membros: true, rezas: { orderBy: { dia: "desc" }, take: 200 } },
      });
      if (sala) {
        nome = sala.nome || (sala.privada ? "Sala do grupo" : nome);
        seq = sequencia(
          new Set((sala.rezas as { dia: string }[]).map((r) => r.dia)),
          diaLocal(sala.tzOffset),
        );
        const n = sala.membros.length;
        linha = sala.privada
          ? [n === 1 ? "1 pessoa" : `${n} pessoas`, sala.horario ? `todo dia às ${sala.horario}` : null]
              .filter(Boolean).join(" · ")
          : sala.intencao || linha;
      }
    } catch { /* sem banco: a prévia sai genérica, melhor que nenhuma */ }
  }

  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", gap: 10,
        background: "linear-gradient(#141922, #0b0e13)", color: "#eef1f6",
        fontFamily: "sans-serif",
      }}>
        <div style={{ fontSize: 26, color: "#8b94a5", letterSpacing: 2 }}>CONVITE PARA REZAR</div>
        <div style={{ fontSize: 66, fontWeight: 700, maxWidth: 1040, textAlign: "center" }}>{nome}</div>
        {seq > 0 && (
          <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 6 }}>
            <div style={{ fontSize: 96, fontWeight: 700, color: "#d9b26a" }}>{seq}</div>
            <div style={{ fontSize: 30, color: "#8b94a5" }}>
              {seq === 1 ? "dia seguido" : "dias seguidos"}
            </div>
          </div>
        )}
        <div style={{ fontSize: 30, color: "#8b94a5", marginTop: 4 }}>{linha}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 34 }}>
          <div style={{ fontSize: 26, color: "#6f7b8d" }}>código</div>
          <div style={{
            fontSize: 48, fontWeight: 700, color: "#d9b26a",
            border: "3px solid #2a3444", borderRadius: 16, padding: "8px 28px", letterSpacing: 6,
          }}>{alvo}</div>
        </div>
      </div>
    ),
    size,
  );
}
