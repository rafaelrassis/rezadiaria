/**
 * Devoções que não seguem a estrutura dos mistérios do terço.
 * Ficam fora de oracoes.ts para aquele arquivo continuar sendo só o texto
 * das orações comuns, que é o que o áudio gravado cobre.
 */

/** Coroa Angélica de São Miguel: 9 coros, cada um com Pai Nosso e 3 Ave-Marias. */
export const COROS_ANGELICOS: { coro: string; graca: string }[] = [
  { coro: "Serafins", graca: "que o Senhor nos torne dignos de receber no coração o fogo da sua perfeita caridade." },
  { coro: "Querubins", graca: "que o Senhor nos conceda deixar o caminho do pecado e seguir o da perfeição cristã." },
  { coro: "Tronos", graca: "que o Senhor infunda em nosso coração o espírito de verdadeira e sincera humildade." },
  { coro: "Dominações", graca: "que o Senhor nos dê domínio sobre os sentidos e corrija as nossas paixões desordenadas." },
  { coro: "Potestades", graca: "que o Senhor guarde a nossa alma das ciladas e tentações do demônio." },
  { coro: "Virtudes", graca: "que o Senhor não permita que caiamos em tentação e nos livre do mal." },
  { coro: "Principados", graca: "que o Senhor encha a nossa alma do espírito de verdadeira e sincera obediência." },
  { coro: "Arcanjos", graca: "que o Senhor nos conceda a perseverança na fé e nas boas obras." },
  { coro: "Anjos", graca: "que o Senhor nos faça guardar pelos anjos nesta vida e conduzir à glória eterna." },
];

/** Os quatro Pai-Nossos que fecham a Coroa Angélica. */
export const PATRONOS_MIGUEL = [
  "por São Miguel Arcanjo",
  "por São Gabriel Arcanjo",
  "por São Rafael Arcanjo",
  "pelo seu Anjo da Guarda",
];

/**
 * Coroa Franciscana — as sete alegrias de Nossa Senhora, em sete dezenas.
 * No fim, duas Ave-Marias completam 72, os anos de vida de Maria pela tradição.
 */
export const ALEGRIAS: [string, string][] = [
  ["A Anunciação", "O anjo chega e ela diz sim sem entender tudo. A alegria começa antes das respostas."],
  ["A Visitação", "Grávida, atravessa a montanha para servir a prima. A alegria que ela carrega não fica parada."],
  ["O Nascimento de Jesus", "Numa estrebaria, sem nada pronto. A alegria não esperou as condições ideais."],
  ["A Adoração dos Magos", "Gente de longe, de outra fé, se ajoelha diante do filho. O que era dela vira do mundo."],
  ["O Encontro no Templo", "Três dias procurando, e Ele estava na casa do Pai. A alegria vem depois do susto."],
  ["A aparição de Jesus ressuscitado", "A tradição diz que Ele apareceu primeiro à mãe. A alegria que desfaz a sexta-feira."],
  ["A Assunção e Coroação", "Levada em corpo e alma, coroada Rainha. O fim que Deus guarda para quem confiou."],
];

/** Terço dos Enfermos: cinco curas do Evangelho, uma por dezena. */
export const CURAS: [string, string][] = [
  ["O paralítico descido pelo telhado", "Os amigos abriram o teto para chegar a Jesus. Quem está doente precisa de gente que não desiste."],
  ["A mulher que tocou o manto", "Doze anos doente, gastou tudo com médicos. Tocou de longe e foi curada. A fé chega onde a força acabou."],
  ["O cego Bartimeu", "Gritou mais alto quando mandaram calar. Jesus parou. Insista no seu pedido."],
  ["O leproso que voltou para agradecer", "Dez foram curados, um voltou. A cura inteira é a que termina em gratidão."],
  ["A filha de Jairo", "Diante da morte, Jesus disse que ela dormia. O que para nós é fim, para Ele é sono."],
];

export const INVOCACAO_ENFERMOS: [string, string] = [
  "Jesus, médico divino, curai os nossos enfermos.",
  "E dai-lhes a paz que só o Senhor pode dar.",
];
