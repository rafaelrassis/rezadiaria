/**
 * Pequeno Ofício de Nossa Senhora, em versão curta.
 *
 * O Ofício tradicional traz hino, salmos, antífona, capítulo e oração em cada
 * hora. Aqui cabe uma versão breve, de dois a três minutos, pensada para quem
 * reza no ônibus: uma estrofe, a antífona e a oração própria da hora.
 *
 * Os textos são adaptação devocional em linguagem corrente, não a tradução
 * litúrgica oficial. Para o Ofício completo, use um devocionário impresso.
 */

export type Hora = {
  slug: string;
  nome: string;
  /** hora local em que esta parte do dia começa */
  desde: number;
  quando: string;
  hino: string;
  antifona: string;
  oracao: string;
};

export const HORAS: Hora[] = [
  {
    slug: "matinas", nome: "Matinas", desde: 0, quando: "de madrugada",
    hino: "Antes que o dia comece, a noite já é de Deus. Quem vela com Maria aprende a esperar sem pressa.",
    antifona: "Bendita sois vós entre as mulheres.",
    oracao: "Senhor, abri os meus lábios antes que o mundo os ocupe. Que a primeira palavra do meu dia seja vossa.",
  },
  {
    slug: "laudes", nome: "Laudes", desde: 6, quando: "ao amanhecer",
    hino: "A luz volta sem que ninguém a mereça. Assim é a misericórdia: chega de novo todo dia.",
    antifona: "Aurora que anuncia o sol, rogai por nós.",
    oracao: "Deus, que fazeis nascer o dia, fazei nascer em mim a alegria de recomeçar. Por Maria, que acolheu o vosso Filho ao raiar dos tempos.",
  },
  {
    slug: "prima", nome: "Prima", desde: 8, quando: "no começo do trabalho",
    hino: "O trabalho começa. Nada do que eu fizer hoje é pequeno demais para ser oferecido.",
    antifona: "Fazei tudo o que Ele vos disser.",
    oracao: "Senhor, abençoai as minhas mãos e o que elas farão hoje. Que eu trabalhe sem ansiedade e sem desprezo.",
  },
  {
    slug: "terca", nome: "Terça", desde: 9, quando: "meio da manhã",
    hino: "No meio da manhã o fervor já esfriou. Também isso Maria conhece: o dia comum, sem anjo nenhum aparecendo.",
    antifona: "Eis a serva do Senhor.",
    oracao: "Espírito Santo, vinde onde eu já me cansei. Dai-me constância no que não tem brilho.",
  },
  {
    slug: "sexta", nome: "Sexta", desde: 12, quando: "ao meio-dia",
    hino: "Ao meio-dia a cruz foi erguida, e ela ficou de pé. Ficar é também uma forma de rezar.",
    antifona: "Junto à cruz estava sua Mãe.",
    oracao: "Senhor, no meio do dia e no meio do peso, dai-me a firmeza de quem não foge. Que eu fique onde devo ficar.",
  },
  {
    slug: "noa", nome: "Noa", desde: 15, quando: "meio da tarde",
    hino: "Foi nesta hora que tudo se consumou. O fim de uma tarde pode guardar a maior das entregas.",
    antifona: "Eis aí a tua Mãe.",
    oracao: "Jesus, que nesta hora entregastes o espírito, recebei o cansaço desta tarde como oferta. Dai-me um coração entregue.",
  },
  {
    slug: "vesperas", nome: "Vésperas", desde: 18, quando: "ao entardecer",
    hino: "A tarde cai e Maria canta: o Poderoso fez em mim maravilhas. Também em mim, se eu souber olhar.",
    antifona: "A minha alma engrandece o Senhor.",
    oracao: "Deus, obrigado pelo que hoje foi bom e pelo que não entendi. Que eu saiba ver, como Maria, a grandeza escondida nas coisas pequenas.",
  },
  {
    slug: "completas", nome: "Completas", desde: 21, quando: "antes de dormir",
    hino: "O dia acabou e não ficou perfeito. Está bem: quem o guarda agora não sou eu.",
    antifona: "Sob a vossa proteção nos acolhemos, Santa Mãe de Deus.",
    oracao: "Senhor, dai-me uma noite tranquila e um fim sereno. Guardai os que amo enquanto eu durmo. Que Maria vele comigo.",
  },
];

/** A hora do Ofício que corresponde ao momento do dia. */
export function horaDeAgora(agora = new Date()): Hora {
  const h = agora.getHours();
  let escolhida = HORAS[0];
  for (const x of HORAS) if (h >= x.desde) escolhida = x;
  return escolhida;
}

export const horaPorSlug = (slug?: string) => HORAS.find((h) => h.slug === slug) ?? null;
