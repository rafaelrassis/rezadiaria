"use client";

/** Desenha o card de streak num canvas e devolve o PNG. */
export async function gerarCard(streak: number, total: number, titulo = "Reza Diária"): Promise<Blob | null> {
  const L = 1080, A = 1350;
  const c = document.createElement("canvas");
  c.width = L; c.height = A;
  const x = c.getContext("2d");
  if (!x) return null;

  // fundo
  const g = x.createLinearGradient(0, 0, 0, A);
  g.addColorStop(0, "#141922");
  g.addColorStop(1, "#0b0e13");
  x.fillStyle = g; x.fillRect(0, 0, L, A);

  // coroa de contas
  const cx = L / 2, cy = 470, R = 250;
  x.strokeStyle = "#2a3444"; x.lineWidth = 3;
  x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
  for (let k = 0; k < 20; k++) {
    const a = (k / 20) * Math.PI * 2 - Math.PI / 2;
    x.beginPath();
    x.arc(cx + R * Math.cos(a), cy + R * Math.sin(a), 9, 0, Math.PI * 2);
    x.fillStyle = "#d9b26a"; x.fill();
  }

  // número
  x.fillStyle = "#d9b26a";
  x.textAlign = "center"; x.textBaseline = "middle";
  x.font = "700 230px Georgia, serif";
  x.fillText(String(streak), cx, cy - 10);
  x.font = "500 34px Georgia, serif";
  x.fillStyle = "#8b94a5";
  x.fillText(streak === 1 ? "dia seguido" : "dias seguidos", cx, cy + 128);

  // textos
  x.fillStyle = "#eef1f6";
  x.font = "600 58px Georgia, serif";
  x.fillText(titulo, cx, 160);
  x.font = "400 30px system-ui, sans-serif";
  x.fillStyle = "#8b94a5";
  x.fillText(`${total} ${total === 1 ? "oração" : "orações"} no total`, cx, 830);

  x.font = "400 27px system-ui, sans-serif";
  x.fillStyle = "#6f7b8d";
  x.fillText("Vem rezar comigo", cx, 1180);
  x.font = "500 25px system-ui, sans-serif";
  x.fillStyle = "#d9b26a";
  x.fillText(location.host, cx, 1232);

  return new Promise((res) => c.toBlob((b) => res(b), "image/png", 0.92));
}

/** Compartilha o card; se o aparelho não permitir, baixa o arquivo. */
export async function compartilharCard(streak: number, total: number): Promise<"compartilhado" | "baixado" | "erro"> {
  const b = await gerarCard(streak, total);
  if (!b) return "erro";
  const arq = new File([b], "reza-diaria.png", { type: "image/png" });

  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [arq] })) {
    try {
      await nav.share({ files: [arq], title: "Reza Diária", text: `${streak} dias seguidos rezando. Vem comigo!` });
      return "compartilhado";
    } catch { /* usuário cancelou ou bloqueado: cai para o download */ }
  }
  try {
    const u = URL.createObjectURL(b);
    const a = document.createElement("a");
    a.href = u; a.download = "reza-diaria.png";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
    return "baixado";
  } catch { return "erro"; }
}
