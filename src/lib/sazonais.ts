/** Novena de Natal, Via Sacra, Mês de Maria e Finados. */

export type DiaTema = { titulo: string; meditacao: string };

/** Novena de Natal — 16 a 24 de dezembro. */
export const NOVENA_NATAL: DiaTema[] = [
  { titulo: "Ó Sabedoria", meditacao: "Vem ensinar-nos o caminho. Peça luz para uma decisão que você precisa tomar." },
  { titulo: "Ó Adonai", meditacao: "Deus liberta quem está preso. Nomeie aquilo que te prende." },
  { titulo: "Ó Raiz de Jessé", meditacao: "De um toco seco brotou vida. Nada na sua história está seco demais." },
  { titulo: "Ó Chave de Davi", meditacao: "Ele abre o que ninguém fecha. Peça que abra o que está travado." },
  { titulo: "Ó Sol nascente", meditacao: "Luz para quem está na sombra. Reze por alguém que perdeu a esperança." },
  { titulo: "Ó Rei das nações", meditacao: "Ele unifica o que está dividido. Reze pela sua família." },
  { titulo: "Ó Emanuel", meditacao: "Deus conosco. Não um Deus que observa de longe." },
  { titulo: "Véspera", meditacao: "Maria e José chegam cansados. A santidade cabe no cansaço." },
  { titulo: "Noite Santa", meditacao: "Ele nasceu. O silêncio de séculos se rompeu com um choro de criança." },
];

/** Via Sacra — 14 estações. Títulos tradicionais, meditações próprias. */
export const VIA_SACRA: DiaTema[] = [
  { titulo: "Jesus é condenado à morte", meditacao: "O inocente cala. Onde você se defendeu demais hoje?" },
  { titulo: "Jesus toma a cruz", meditacao: "Ele aceita o peso inteiro, não um pedaço." },
  { titulo: "Jesus cai pela primeira vez", meditacao: "Cair não encerra o caminho." },
  { titulo: "Jesus encontra sua Mãe", meditacao: "Nem toda dor se resolve. Algumas só se acompanham." },
  { titulo: "Simão ajuda Jesus a levar a cruz", meditacao: "Ele foi obrigado e acabou abençoado." },
  { titulo: "Verônica enxuga o rosto de Jesus", meditacao: "Um gesto pequeno, no meio da multidão, ficou para sempre." },
  { titulo: "Jesus cai pela segunda vez", meditacao: "A segunda queda cansa mais que a primeira." },
  { titulo: "Jesus consola as mulheres de Jerusalém", meditacao: "No próprio sofrimento, ele olha para o dos outros." },
  { titulo: "Jesus cai pela terceira vez", meditacao: "Quase no fim, ainda cai. Chegar não é não cair." },
  { titulo: "Jesus é despojado das vestes", meditacao: "Perder a dignidade aos olhos dos outros é a dor mais calada." },
  { titulo: "Jesus é pregado na cruz", meditacao: "Braços abertos à força, mas abertos." },
  { titulo: "Jesus morre na cruz", meditacao: "Entregou o espírito. Nada ficou retido." },
  { titulo: "Jesus é descido da cruz", meditacao: "O colo da mãe de novo, trinta anos depois." },
  { titulo: "Jesus é colocado no sepulcro", meditacao: "O silêncio do sábado também faz parte. Espere." },
];

/** Mês de Maria — maio, 31 dias, um traço de Maria por dia. */
export const MES_DE_MARIA: string[] = [
  "Maria escuta antes de responder.",
  "Maria pergunta: como será isso? Dúvida não é falta de fé.",
  "Maria diz sim sem garantias.",
  "Maria atravessa montanhas para servir.",
  "Maria canta: derruba os poderosos, levanta os humildes.",
  "Maria dá à luz onde havia lugar, não onde queria.",
  "Maria guarda tudo no coração.",
  "Maria apresenta o Filho e ouve que uma espada a atravessará.",
  "Maria foge para o Egito. Foi migrante.",
  "Maria procura o Filho por três dias.",
  "Maria volta para Nazaré e vive trinta anos de rotina.",
  "Maria percebe a falta de vinho antes de pedirem.",
  "Maria diz: fazei o que ele vos disser. É sua última fala registrada.",
  "Maria ouve Jesus dizer que a família dele é quem faz a vontade do Pai.",
  "Maria fica de pé junto à cruz.",
  "Maria recebe João como filho.",
  "Maria está com os apóstolos em Pentecostes.",
  "Maria não escreveu uma linha e está em toda igreja do mundo.",
  "Maria é chamada de bem-aventurada por todas as gerações.",
  "Maria é mãe de quem não tem a quem recorrer.",
  "Maria guarda os pedidos que a gente nem sabe formular.",
  "Maria não disputa o lugar do Filho. Aponta.",
  "Maria é discípula antes de ser mãe.",
  "Maria sabe o que é não entender e continuar.",
  "Maria conhece o cansaço da estrada.",
  "Maria é a prova de que Deus conta com gente comum.",
  "Maria intercede sem cobrar.",
  "Maria é refúgio de quem errou.",
  "Maria ensina a esperar sem desistir.",
  "Maria é levada inteira: corpo e história importam a Deus.",
  "Maria é Rainha porque foi serva.",
];

/** Finados — 1 a 8 de novembro, oração pelos falecidos. */
export const FINADOS: DiaTema[] = [
  { titulo: "Pelos seus mortos", meditacao: "Diga em voz alta o nome de quem você quer lembrar hoje." },
  { titulo: "Pelos que ninguém lembra", meditacao: "Há sepulturas que ninguém visita há anos." },
  { titulo: "Pelos que morreram sozinhos", meditacao: "Reze por quem partiu sem ninguém por perto." },
  { titulo: "Pelos que morreram de repente", meditacao: "Sem despedida, sem preparo." },
  { titulo: "Pelos que você magoou", meditacao: "Há conversas que ficaram por terminar." },
  { titulo: "Pelos que te formaram", meditacao: "Professores, avós, padres, vizinhos." },
  { titulo: "Pelas crianças", meditacao: "Pelos filhos que não chegaram a nascer ou a crescer." },
  { titulo: "Pela sua própria morte", meditacao: "Pedir uma boa morte não é mórbido. É realista." },
];
