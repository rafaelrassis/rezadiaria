/**
 * Filtro dos pedidos da corrente de intenções.
 *
 * O texto é mostrado a estranhos durante a oração — inclusive a crianças no
 * modo família — então a régua é alta e o caso duvidoso é recusado. O filtro
 * roda no servidor; o cliente usa o mesmo módulo só para avisar antes de enviar.
 */

export type Veredito = { ok: boolean; motivo?: string };

const URL_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|br|io|me|co)\b)/i;
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const TELEFONE_RE = /(\(?\d{2}\)?\s?)?9?\d{4}[-\s.]?\d{4}/;
const DOC_RE = /\d{3}\.?\d{3}\.?\d{3}-?\d{2}|\d{5}-?\d{3}/; // CPF, CEP
const PIX_RE = /\b(pix|chave pix|doa[çc][ãa]o|dep[óo]sito|transfer[êe]ncia|ag[êe]ncia banc[áa]ria|conta banc[áa]ria)\b/i;
const REPETE_RE = /(.)\1{5,}/;

/** Termos recusados. Lista curta e grosseira de propósito: o resto fica para a denúncia. */
const BLOQUEADOS = [
  "caralho","porra","merda","foda","fodase","puta","viado","viadinho","bicha","traveco",
  "macaco","crioulo","favelado","retardado","mongol","aborto de","vadia","piranha","corno",
  "arrombado","desgraçado","filho da puta","fdp","vsf","vtnc","cu ","buceta","pinto","pau no",
  "matar","morrer queimado","estupro","estuprar","suicídio","me matar","drogas","maconha","cocaína",
];

const semAcento = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function moderar(textoBruto: string): Veredito {
  const texto = textoBruto.trim();
  if (texto.length < 5) return { ok: false, motivo: "Escreva um pedido um pouco maior." };
  if (texto.length > 140) return { ok: false, motivo: "O pedido passou de 140 caracteres." };

  if (URL_RE.test(texto)) return { ok: false, motivo: "Não dá para incluir links." };
  if (EMAIL_RE.test(texto)) return { ok: false, motivo: "Não escreva e-mail: outras pessoas vão ler." };
  if (TELEFONE_RE.test(texto)) return { ok: false, motivo: "Não escreva telefone: outras pessoas vão ler." };
  if (DOC_RE.test(texto)) return { ok: false, motivo: "Não escreva CPF, CEP ou documentos." };
  if (PIX_RE.test(texto)) return { ok: false, motivo: "A corrente é só de oração, não de pedidos de dinheiro." };
  if (REPETE_RE.test(texto)) return { ok: false, motivo: "Tire os caracteres repetidos." };

  const letras = texto.replace(/[^a-zA-ZÀ-ÿ]/g, "");
  if (letras.length > 12 && letras === letras.toUpperCase())
    return { ok: false, motivo: "Escreva sem ser tudo em maiúsculas." };

  const plano = ` ${semAcento(texto).replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ")} `;
  const palavras = new Set(plano.trim().split(" "));
  for (const termo of BLOQUEADOS) {
    const t = semAcento(termo).trim();
    if (!t) continue;
    // Palavra inteira, nunca prefixo: ` cu` casava com "cura" e "cuidado",
    // e um filtro que recusa "pela cura da minha mãe" é pior que não ter filtro.
    const bate = t.includes(" ") ? plano.includes(` ${t} `) : palavras.has(t);
    if (bate) return { ok: false, motivo: "Esse pedido tem palavras que não cabem aqui." };
  }

  // precisa parecer um pedido, não um amontoado de caracteres
  if (!/[aeiouàáâãéêíóôõú]/i.test(texto)) return { ok: false, motivo: "Escreva o pedido em palavras." };

  return { ok: true };
}

/** Quantas denúncias bastam para tirar um pedido de circulação. */
export const LIMITE_DENUNCIAS = 3;
