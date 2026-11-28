/** Calendário litúrgico: datas móveis e o tempo em que estamos hoje. */

export type Tempo = "advento" | "natal" | "quaresma" | "pascoa" | "comum";

const dia = 86400000;
const soData = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const mesmoDia = (a: Date, b: Date) => soData(a).getTime() === soData(b).getTime();

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher). */
export function pascoa(ano: number): Date {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const diaMes = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, diaMes);
}

/** 1º domingo do Advento: 4 domingos antes do Natal. */
export function inicioAdvento(ano: number): Date {
  const natal = new Date(ano, 11, 25);
  // domingo anterior (ou o próprio, se o Natal cair num domingo)
  const d = new Date(natal);
  d.setDate(d.getDate() - (natal.getDay() === 0 ? 7 : natal.getDay()));
  d.setDate(d.getDate() - 21); // mais 3 domingos
  return soData(d);
}

export const quartaDeCinzas = (ano: number) => new Date(pascoa(ano).getTime() - 46 * dia);
export const pentecostes = (ano: number) => new Date(pascoa(ano).getTime() + 49 * dia);

export function tempoDe(hoje = new Date()): Tempo {
  const h = soData(hoje), ano = h.getFullYear();
  const adv = inicioAdvento(ano);
  const natal25 = new Date(ano, 11, 25);
  if (h >= adv && h < natal25) return "advento";
  // Natal vai de 25/12 ao Batismo do Senhor (aprox. 2ª semana de janeiro)
  if (h >= natal25 || h <= new Date(ano, 0, 13)) return "natal";
  const cinzas = quartaDeCinzas(ano), pas = pascoa(ano), pent = pentecostes(ano);
  if (h >= soData(cinzas) && h < soData(pas)) return "quaresma";
  if (h >= soData(pas) && h <= soData(pent)) return "pascoa";
  return "comum";
}

/** Dia do Advento (1 = 1º domingo). null fora do tempo. */
export function diaDoAdvento(hoje = new Date()): number | null {
  if (tempoDe(hoje) !== "advento") return null;
  const h = soData(hoje);
  const adv = inicioAdvento(h.getFullYear());
  const n = Math.round((h.getTime() - adv.getTime()) / dia) + 1;
  return n >= 1 && n <= 28 ? n : null;
}

/** Semana do Advento (1 a 4) — define quantas velas estão acesas. */
export function semanaDoAdvento(hoje = new Date()): number | null {
  const d = diaDoAdvento(hoje);
  return d === null ? null : Math.min(4, Math.ceil(d / 7));
}

/** Dia da Novena de Natal (16 a 24/12). null fora. */
export function diaNovenaNatal(hoje = new Date()): number | null {
  const h = soData(hoje);
  if (h.getMonth() !== 11) return null;
  const d = h.getDate();
  return d >= 16 && d <= 24 ? d - 15 : null;
}

export const ehFinados = (hoje = new Date()) =>
  hoje.getMonth() === 10 && hoje.getDate() >= 1 && hoje.getDate() <= 8;

export const ehMesDeMaria = (hoje = new Date()) => hoje.getMonth() === 4;

export const ehSextaDaQuaresma = (hoje = new Date()) =>
  tempoDe(hoje) === "quaresma" && hoje.getDay() === 5;

/** Quantos dias do Advento a pessoa rezou, para o retrospecto de 24/12. */
export function retrospectoAdvento(hist: string[], hoje = new Date()) {
  const ano = hoje.getMonth() === 0 ? hoje.getFullYear() - 1 : hoje.getFullYear();
  const ini = inicioAdvento(ano);
  const fim = new Date(ano, 11, 25);
  const total = Math.round((fim.getTime() - ini.getTime()) / dia);
  const dentro = hist.filter((d) => {
    const [a, m, x] = d.split("-").map(Number);
    const data = new Date(a, m - 1, x);
    return data >= ini && data < fim;
  });
  return { rezados: dentro.length, total, inicio: ini, fim };
}

/** O retrospecto aparece do dia 24/12 ao fim do tempo do Natal. */
export function mostraRetrospecto(hoje = new Date()) {
  const m = hoje.getMonth(), d = hoje.getDate();
  return (m === 11 && d >= 24) || (m === 0 && d <= 13);
}
