export const O: Record<string, string> = {
  sinal: "Em nome do Pai, e do Filho, e do Espírito Santo. Amém.",
  credo: "Creio em Deus Pai todo-poderoso, criador do céu e da terra. E em Jesus Cristo, seu único Filho, nosso Senhor, que foi concebido pelo poder do Espírito Santo; nasceu da Virgem Maria; padeceu sob Pôncio Pilatos, foi crucificado, morto e sepultado; desceu à mansão dos mortos; ressuscitou no terceiro dia; subiu aos céus; está sentado à direita de Deus Pai todo-poderoso, donde há de vir a julgar os vivos e os mortos. Creio no Espírito Santo; na santa Igreja Católica; na comunhão dos santos; na remissão dos pecados; na ressurreição da carne; na vida eterna. Amém.",
  pai: "Pai nosso que estais nos céus, santificado seja o vosso nome; venha a nós o vosso reino; seja feita a vossa vontade, assim na terra como no céu. O pão nosso de cada dia nos dai hoje; perdoai-nos as nossas ofensas, assim como nós perdoamos a quem nos tem ofendido; e não nos deixeis cair em tentação, mas livrai-nos do mal. Amém.",
  ave: "Ave Maria, cheia de graça, o Senhor é convosco. Bendita sois vós entre as mulheres e bendito é o fruto do vosso ventre, Jesus. Santa Maria, Mãe de Deus, rogai por nós, pecadores, agora e na hora da nossa morte. Amém.",
  gloria: "Glória ao Pai, ao Filho e ao Espírito Santo. Como era no princípio, agora e sempre. Amém.",
  fatima: "Ó meu Jesus, perdoai-nos e livrai-nos do fogo do inferno; levai as almas todas para o céu, principalmente as mais necessitadas da vossa misericórdia. Amém.",
  salve: "Salve, Rainha, Mãe de misericórdia, vida, doçura e esperança nossa, salve! A vós clamamos, degredados filhos de Eva. A vós suspiramos, gemendo e chorando neste vale de lágrimas. Eia, pois, advogada nossa, esses vossos olhos misericordiosos a nós volvei. E depois deste desterro, mostrai-nos Jesus Cristo, bendito fruto do vosso ventre. Ó clemente, ó piedosa, ó doce sempre Virgem Maria.",
  eternoPai: "Eterno Pai, eu vos ofereço o Corpo e Sangue, a Alma e a Divindade de vosso diletíssimo Filho, Nosso Senhor Jesus Cristo, como propiciação dos nossos pecados e dos pecados do mundo inteiro.",
  paixao: "Pela sua dolorosa Paixão, tende misericórdia de nós e do mundo inteiro.",
  santoDeus: "Santo Deus, Santo Forte, Santo Imortal, tende piedade de nós e do mundo inteiro.",
  contricao: "Meu Deus, pesa-me ter-vos ofendido. Tenho propósito firme de me emendar com a vossa graça. Amém.",
  entrega: "Senhor, entrego-vos este dia: o que fiz bem e o que estraguei. Guardai meu sono e os meus. Que amanhã eu comece de novo, sem carregar o peso de hoje. Amém.",
  anjo: "Santo Anjo do Senhor, meu zeloso guardador, se a ti me confiou a piedade divina, sempre me rege, guarda, governa e ilumina. Amém.",
  angelusOra: "Infundi, Senhor, a vossa graça em nossas almas, para que nós, que conhecemos pela voz do Anjo a encarnação de vosso Filho Jesus Cristo, cheguemos, por sua paixão e cruz, à glória da ressurreição. Por Cristo, nosso Senhor. Amém.",
};

/** Partição guia / resposta usada no modo dueto */
export const DUETO: Record<string, [string, string]> = {
  pai: [
    "Pai nosso que estais nos céus, santificado seja o vosso nome; venha a nós o vosso reino; seja feita a vossa vontade, assim na terra como no céu.",
    "O pão nosso de cada dia nos dai hoje; perdoai-nos as nossas ofensas, assim como nós perdoamos a quem nos tem ofendido; e não nos deixeis cair em tentação, mas livrai-nos do mal. Amém.",
  ],
  ave: [
    "Ave Maria, cheia de graça, o Senhor é convosco. Bendita sois vós entre as mulheres e bendito é o fruto do vosso ventre, Jesus.",
    "Santa Maria, Mãe de Deus, rogai por nós, pecadores, agora e na hora da nossa morte. Amém.",
  ],
  gloria: ["Glória ao Pai, ao Filho e ao Espírito Santo.", "Como era no princípio, agora e sempre. Amém."],
  eternoPai: [O.eternoPai, ""],
  paixao: ["Pela sua dolorosa Paixão,", "tende misericórdia de nós e do mundo inteiro."],
  santoDeus: ["Santo Deus, Santo Forte, Santo Imortal,", "tende piedade de nós e do mundo inteiro."],
};

export type Conjunto = "gozosos" | "dolorosos" | "gloriosos" | "luminosos";

export const M: Record<Conjunto, { nome: string; dias: string; lista: [string, string][] }> = {
  gozosos: { nome: "Mistérios Gozosos", dias: "segunda e sábado", lista: [
    ["A Anunciação do Anjo a Nossa Senhora", "Maria diz sim sem entender tudo. Peça a graça de confiar antes de compreender."],
    ["A Visitação de Nossa Senhora a Santa Isabel", "Ela atravessa as montanhas para servir. Quem precisa da sua presença hoje?"],
    ["O Nascimento de Jesus em Belém", "Deus escolhe nascer pobre e pequeno. O que você despreza por ser pequeno?"],
    ["A Apresentação do Menino Jesus no Templo", "Oferecer o que mais se ama. O que falta entregar nas mãos de Deus?"],
    ["O Encontro de Jesus no Templo", "Três dias procurando. Onde você deixou de buscar Jesus?"]]},
  dolorosos: { nome: "Mistérios Dolorosos", dias: "terça e sexta", lista: [
    ["A Agonia de Jesus no Horto", "Ele suou sangue de medo e disse sim. Seu medo não te desqualifica."],
    ["A Flagelação de Jesus atado à coluna", "Cada golpe em silêncio. Peça força para as dores que você carrega calado."],
    ["A Coroação de espinhos", "Zombaram do Rei. Peça a graça de não precisar da aprovação de ninguém."],
    ["Jesus carrega a cruz até o Calvário", "Caiu três vezes e levantou. Levantar importa mais que não cair."],
    ["A Crucificação e Morte de Jesus", "Perdoou antes de morrer. Há alguém que você ainda precisa perdoar?"]]},
  gloriosos: { nome: "Mistérios Gloriosos", dias: "quarta e domingo", lista: [
    ["A Ressurreição de Jesus", "O túmulo vazio diz que nada está perdido de vez."],
    ["A Ascensão de Jesus ao Céu", "Ele sobe, mas não vai embora. Peça fé para o que não se vê."],
    ["A Vinda do Espírito Santo", "Medrosos trancados viraram testemunhas corajosas. Peça esse fogo."],
    ["A Assunção de Nossa Senhora", "Maria é levada inteira. Seu corpo e sua história também importam a Deus."],
    ["A Coroação de Nossa Senhora", "A serva se torna Rainha. Quem se abaixa, Deus levanta."]]},
  luminosos: { nome: "Mistérios Luminosos", dias: "quinta", lista: [
    ["O Batismo de Jesus no Jordão", "O Pai diz: és meu filho amado. Ouça isso sobre você."],
    ["As bodas de Caná", "Maria percebe a falta antes de pedirem. Ela já sabe do que você precisa."],
    ["O Anúncio do Reino de Deus", "Converter-se é mudar de direção, não ficar perfeito."],
    ["A Transfiguração de Jesus", "Um instante de luz para aguentar a descida. Guarde suas horas de graça."],
    ["A Instituição da Eucaristia", "Ele se faz pão para não te deixar sozinho."]]},
};

export const PORDIA: Conjunto[] = ["gloriosos","gozosos","dolorosos","gloriosos","luminosos","dolorosos","gozosos"];
export const conjuntoDeHoje = (d = new Date()): Conjunto => PORDIA[d.getDay()];

export const LADAINHA: [string, string][] = [
  ["Senhor, tende piedade de nós.", "Senhor, tende piedade de nós."],
  ["Jesus Cristo, tende piedade de nós.", "Jesus Cristo, tende piedade de nós."],
  ["Jesus Cristo, ouvi-nos.", "Jesus Cristo, ouvi-nos."],
  ["Jesus Cristo, atendei-nos.", "Jesus Cristo, atendei-nos."],
  ["Deus Pai dos céus,", "tende piedade de nós."],
  ["Deus Filho, Redentor do mundo,", "tende piedade de nós."],
  ["Deus Espírito Santo,", "tende piedade de nós."],
  ["Santíssima Trindade, que sois um só Deus,", "tende piedade de nós."],
];

export const INVOCACOES = ["Santa Maria","Santa Mãe de Deus","Santa Virgem das virgens","Mãe de Cristo","Mãe da Igreja","Mãe da misericórdia","Mãe da divina graça","Mãe da esperança","Mãe puríssima","Mãe castíssima","Mãe sempre virgem","Mãe imaculada","Mãe amável","Mãe admirável","Mãe do bom conselho","Mãe do Criador","Mãe do Salvador","Virgem prudentíssima","Virgem venerável","Virgem louvável","Virgem poderosa","Virgem clemente","Virgem fiel","Espelho de justiça","Sede da sabedoria","Causa da nossa alegria","Vaso espiritual","Vaso honorífico","Vaso insigne de devoção","Rosa mística","Torre de Davi","Torre de marfim","Casa de ouro","Arca da aliança","Porta do céu","Estrela da manhã","Saúde dos enfermos","Refúgio dos pecadores","Consoladora dos migrantes","Consoladora dos aflitos","Auxílio dos cristãos","Rainha dos anjos","Rainha dos patriarcas","Rainha dos profetas","Rainha dos apóstolos","Rainha dos mártires","Rainha dos confessores","Rainha das virgens","Rainha de todos os santos","Rainha concebida sem pecado original","Rainha elevada ao céu","Rainha do santíssimo rosário","Rainha da família","Rainha da paz"];

export const ANGELUS: [string, string][] = [
  ["O Anjo do Senhor anunciou a Maria.", "E ela concebeu do Espírito Santo."],
  ["Eis aqui a escrava do Senhor.", "Faça-se em mim segundo a vossa palavra."],
  ["E o Verbo se fez carne.", "E habitou entre nós."],
];

export type Novena = { slug: string; nome: string; dias: string[] };
export const NOVENAS: Novena[] = [
  { slug: "nsa-aparecida", nome: "Novena a Nossa Senhora Aparecida", dias: [
    "Mãe Aparecida, apareceste nas águas a pescadores que nada tinham pescado. Apresento a ti o que em mim está vazio.",
    "Fostes encontrada em pedaços e reunida com cuidado. Reúne o que em minha vida está partido.",
    "Pequena imagem, grande fé. Ensina-me a não desprezar o que começa pequeno.",
    "Padroeira do Brasil, intercede por este povo e por minha cidade.",
    "Mãe dos negros e dos pobres, ensina-me a enxergar quem ninguém vê.",
    "Senhora da Conceição, guarda em mim a esperança quando tudo parece perdido.",
    "Mãe que acolhe sem perguntar, acolhe hoje minha intenção mais difícil.",
    "Rainha e Padroeira, ensina-me a servir onde estou.",
    "Mãe Aparecida, obrigado. Que eu saiba reconhecer as graças já recebidas." ]},
  { slug: "sagrado-coracao", nome: "Novena ao Sagrado Coração de Jesus", dias: [
    "Coração de Jesus, ensina-me a confiar em alguém de novo.",
    "Coração manso e humilde, cura minha pressa e minha dureza.",
    "Coração aberto na cruz, não escondas de mim o que preciso ver.",
    "Coração ferido pela indiferença, perdoa minha frieza.",
    "Coração paciente, dá-me paciência com quem convive comigo.",
    "Coração fiel, sustenta o que prometi e não consigo cumprir.",
    "Coração que acolhe pecadores, acolhe-me como estou.",
    "Coração misericordioso, dá-me misericórdia com quem me falhou.",
    "Coração de Jesus, em vós confio. Faço hoje este ato de entrega." ]},
  { slug: "sao-jose", nome: "Novena a São José", dias: [
    "São José, homem justo e silencioso, ensina-me a agir sem aparecer.",
    "Guardião da Sagrada Família, protege minha casa.",
    "Trabalhador de Nazaré, abençoa meu trabalho e meu sustento.",
    "Que acolheste o plano de Deus num sonho, ajuda-me a decidir sem certeza total.",
    "Pai adotivo de Jesus, ensina-me a cuidar de quem não é meu por obrigação.",
    "Que fugiste para o Egito, protege os que precisam partir.",
    "Patrono dos trabalhadores, dá-me dignidade no que faço.",
    "Padroeiro da boa morte, prepara-me para o fim sem medo.",
    "São José, rogai por mim e pela minha família." ]},
];
