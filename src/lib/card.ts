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

/** Card do retrospecto do Advento: quantos dias dos 26 foram rezados. */
export async function gerarCardAdvento(rezados: number, total: number): Promise<Blob | null> {
  const L = 1080, A = 1350;
  const c = document.createElement("canvas");
  c.width = L; c.height = A;
  const x = c.getContext("2d");
  if (!x) return null;

  const g = x.createLinearGradient(0, 0, 0, A);
  g.addColorStop(0, "#1a1430"); g.addColorStop(1, "#0b0e13");
  x.fillStyle = g; x.fillRect(0, 0, L, A);

  x.textAlign = "center"; x.textBaseline = "middle";
  x.fillStyle = "#eef1f6"; x.font = "600 56px Georgia, serif";
  x.fillText("Meu Advento", L / 2, 150);

  // as quatro velas da coroa
  const cores = ["#8b6fc4", "#8b6fc4", "#e08aa8", "#8b6fc4"];
  cores.forEach((cor, k) => {
    const cx = L / 2 - 180 + k * 120, base = 420;
    x.fillStyle = cor; x.fillRect(cx - 16, base - 110, 32, 110);
    x.beginPath(); x.ellipse(cx, base - 128, 11, 20, 0, 0, Math.PI * 2);
    x.fillStyle = "#f0c462"; x.fill();
  });

  x.fillStyle = "#d9b26a"; x.font = "700 200px Georgia, serif";
  x.fillText(`${rezados}`, L / 2, 680);
  x.fillStyle = "#8b94a5"; x.font = "400 38px Georgia, serif";
  x.fillText(`de ${total} dias rezados`, L / 2, 810);

  // barra de progresso
  const bw = 620, bx = (L - bw) / 2, by = 900;
  x.fillStyle = "#2a3444"; x.fillRect(bx, by, bw, 14);
  x.fillStyle = "#d9b26a"; x.fillRect(bx, by, Math.max(14, (bw * rezados) / Math.max(total, 1)), 14);

  x.fillStyle = "#eef1f6"; x.font = "400 34px Georgia, serif";
  x.fillText("Feliz Natal", L / 2, 1050);
  x.fillStyle = "#6f7b8d"; x.font = "400 26px system-ui, sans-serif";
  x.fillText("Vem rezar comigo", L / 2, 1180);
  x.fillStyle = "#d9b26a"; x.font = "500 25px system-ui, sans-serif";
  x.fillText(location.host, L / 2, 1232);

  return new Promise((res) => c.toBlob((b) => res(b), "image/png", 0.92));
}

export async function compartilharAdvento(rezados: number, total: number) {
  const b = await gerarCardAdvento(rezados, total);
  if (!b) return "erro" as const;
  const arq = new File([b], "meu-advento.png", { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [arq] })) {
    try {
      await nav.share({ files: [arq], title: "Meu Advento", text: `Rezei ${rezados} dos ${total} dias deste Advento.` });
      return "compartilhado" as const;
    } catch {}
  }
  try {
    const u = URL.createObjectURL(b);
    const a = document.createElement("a");
    a.href = u; a.download = "meu-advento.png";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
    return "baixado" as const;
  } catch { return "erro" as const; }
}

/**
 * Card do fim de uma reza qualquer — não só do streak. É o gatilho de
 * compartilhamento mais barato do app: a pessoa acabou de rezar e está na
 * tela de "fim", que antes não oferecia nada.
 */
export async function gerarCardFim(
  devocao: string, aves: number, streak: number,
): Promise<Blob | null> {
  const L = 1080, A = 1350;
  const c = document.createElement("canvas");
  c.width = L; c.height = A;
  const x = c.getContext("2d");
  if (!x) return null;

  const g = x.createLinearGradient(0, 0, 0, A);
  g.addColorStop(0, "#141922"); g.addColorStop(1, "#0b0e13");
  x.fillStyle = g; x.fillRect(0, 0, L, A);

  x.textAlign = "center"; x.textBaseline = "middle";

  x.fillStyle = "#8b94a5"; x.font = "400 30px system-ui, sans-serif";
  x.fillText("rezei agora", L / 2, 150);

  // nome da devoção, quebrado em até duas linhas
  x.fillStyle = "#eef1f6";
  const titulo = devocao.length > 26 ? 50 : 62;
  x.font = `600 ${titulo}px Georgia, serif`;
  const palavras = devocao.split(" ");
  const linhas: string[] = [];
  let atual = "";
  for (const p of palavras) {
    const teste = atual ? `${atual} ${p}` : p;
    if (x.measureText(teste).width > L - 160 && atual) { linhas.push(atual); atual = p; }
    else atual = teste;
  }
  if (atual) linhas.push(atual);
  linhas.slice(0, 2).forEach((l, k) => x.fillText(l, L / 2, 232 + k * 72));

  // cruz simples de contas
  const cy = linhas.length > 1 ? 560 : 520;
  x.fillStyle = "#d9b26a";
  for (let k = -2; k <= 2; k++) {
    x.beginPath(); x.arc(L / 2, cy + k * 34, 8, 0, Math.PI * 2); x.fill();
  }
  for (let k = -2; k <= 2; k++) {
    if (k === 0) continue;
    x.beginPath(); x.arc(L / 2 + k * 34, cy - 34, 8, 0, Math.PI * 2); x.fill();
  }

  if (aves > 0) {
    x.fillStyle = "#d9b26a"; x.font = "700 180px Georgia, serif";
    x.fillText(String(aves), L / 2, 790);
    x.fillStyle = "#8b94a5"; x.font = "400 34px Georgia, serif";
    x.fillText(aves === 1 ? "Ave-Maria" : "Ave-Marias", L / 2, 900);
  } else {
    x.fillStyle = "#d9b26a"; x.font = "600 54px Georgia, serif";
    x.fillText("Amém", L / 2, 820);
  }

  if (streak > 1) {
    x.fillStyle = "#6f7b8d"; x.font = "400 30px system-ui, sans-serif";
    x.fillText(`${streak} dias seguidos`, L / 2, 1000);
  }

  x.fillStyle = "#6f7b8d"; x.font = "400 27px system-ui, sans-serif";
  x.fillText("Vem rezar comigo", L / 2, 1180);
  x.fillStyle = "#d9b26a"; x.font = "500 25px system-ui, sans-serif";
  x.fillText(location.host, L / 2, 1232);

  return new Promise((res) => c.toBlob((b) => res(b), "image/png", 0.92));
}

export async function compartilharFim(
  devocao: string, aves: number, streak: number,
): Promise<"compartilhado" | "baixado" | "erro"> {
  const b = await gerarCardFim(devocao, aves, streak);
  if (!b) return "erro";
  const arq = new File([b], "reza-diaria.png", { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  const texto = aves > 0
    ? `Acabei de rezar ${devocao} — ${aves} Ave-Marias. Vem comigo!`
    : `Acabei de rezar ${devocao}. Vem comigo!`;
  if (nav.share && nav.canShare?.({ files: [arq] })) {
    try { await nav.share({ files: [arq], title: "Reza Diária", text: texto }); return "compartilhado"; }
    catch { /* cancelou: cai para o download */ }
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

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export type Mural = {
  nome: string;
  codigo: string;
  sequencia: number;
  ref: string;              // AAAA-MM
  rezas: number;
  dias: number;
  placar: { nome: string; dias: number }[];
};

/**
 * Mural do mês do grupo. É o card que faz o grupo convidar gente nova: mostra
 * a sequência, quanto o grupo rezou no mês e o nome de cada um — e traz o
 * código da sala, que é o convite.
 */
export async function gerarMural(m: Mural): Promise<Blob | null> {
  const L = 1080, A = 1350;
  const c = document.createElement("canvas");
  c.width = L; c.height = A;
  const x = c.getContext("2d");
  if (!x) return null;

  const g = x.createLinearGradient(0, 0, 0, A);
  g.addColorStop(0, "#141922"); g.addColorStop(1, "#0b0e13");
  x.fillStyle = g; x.fillRect(0, 0, L, A);

  x.textAlign = "center"; x.textBaseline = "middle";

  const mes = MESES[Math.max(0, Math.min(11, Number(m.ref.slice(5, 7)) - 1))];
  x.fillStyle = "#8b94a5"; x.font = "400 29px system-ui, sans-serif";
  x.fillText(mes, L / 2, 118);

  // nome do grupo, numa linha só
  x.fillStyle = "#eef1f6";
  let t = 58;
  do { x.font = `600 ${t}px Georgia, serif`; t -= 3; }
  while (x.measureText(m.nome).width > L - 140 && t > 30);
  x.fillText(m.nome, L / 2, 178);

  // sequência do grupo
  x.fillStyle = "#d9b26a"; x.font = "700 190px Georgia, serif";
  x.fillText(String(m.sequencia), L / 2, 330);
  x.fillStyle = "#8b94a5"; x.font = "400 32px Georgia, serif";
  x.fillText(m.sequencia === 1 ? "dia seguido do grupo" : "dias seguidos do grupo", L / 2, 448);

  // o mês em dois números
  x.fillStyle = "#6f7b8d"; x.font = "400 28px system-ui, sans-serif";
  x.fillText(`${m.rezas} ${m.rezas === 1 ? "reza" : "rezas"} em ${m.dias} ${m.dias === 1 ? "dia" : "dias"}`, L / 2, 508);

  // placar: quem rezou quantos dias no mês
  const topo = m.placar.slice(0, 6);
  const maior = Math.max(1, ...topo.map((p) => p.dias));
  const bx = 150, bw = L - 300;
  topo.forEach((p, k) => {
    const y = 610 + k * 92;
    x.textAlign = "left";
    x.fillStyle = "#eef1f6"; x.font = "500 31px system-ui, sans-serif";
    x.fillText(p.nome.slice(0, 18), bx, y);
    x.textAlign = "right";
    x.fillStyle = "#8b94a5"; x.font = "400 27px system-ui, sans-serif";
    x.fillText(`${p.dias} ${p.dias === 1 ? "dia" : "dias"}`, bx + bw, y);
    // barra
    x.fillStyle = "#2a3444"; x.fillRect(bx, y + 24, bw, 10);
    x.fillStyle = k === 0 ? "#d9b26a" : "#5d6675";
    x.fillRect(bx, y + 24, Math.max(10, (bw * p.dias) / maior), 10);
  });

  x.textAlign = "center";
  x.fillStyle = "#8b94a5"; x.font = "400 27px system-ui, sans-serif";
  x.fillText("Entre no grupo com o código", L / 2, 1178);
  x.fillStyle = "#d9b26a"; x.font = "700 52px Georgia, serif";
  x.fillText(m.codigo, L / 2, 1235);
  x.fillStyle = "#6f7b8d"; x.font = "500 24px system-ui, sans-serif";
  x.fillText(location.host, L / 2, 1290);

  return new Promise((res) => c.toBlob((b) => res(b), "image/png", 0.92));
}

export async function compartilharMural(m: Mural): Promise<"compartilhado" | "baixado" | "erro"> {
  const b = await gerarMural(m);
  if (!b) return "erro";
  const arq = new File([b], "mural-do-grupo.png", { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  const texto = `${m.nome}: ${m.sequencia} dias seguidos rezando. Entre com o código ${m.codigo}.`;
  if (nav.share && nav.canShare?.({ files: [arq] })) {
    try { await nav.share({ files: [arq], title: m.nome, text: texto }); return "compartilhado"; }
    catch { /* cancelou: cai para o download */ }
  }
  try {
    const u = URL.createObjectURL(b);
    const a = document.createElement("a");
    a.href = u; a.download = "mural-do-grupo.png";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
    return "baixado";
  } catch { return "erro"; }
}
