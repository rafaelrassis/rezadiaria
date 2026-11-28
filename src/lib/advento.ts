/** Advento: uma meditação curta por dia, da coroa até a Vigília de Natal. */

export const VELAS = [
  { nome: "Esperança", cor: "#6b4fa0" },
  { nome: "Paz", cor: "#6b4fa0" },
  { nome: "Alegria", cor: "#c86a8a" },
  { nome: "Amor", cor: "#6b4fa0" },
];

export type DiaAdvento = { titulo: string; meditacao: string; proposito: string };

/** 28 posições: cobre o Advento mais longo possível. */
export const ADVENTO: DiaAdvento[] = [
  { titulo: "Acenda a primeira vela", meditacao: "Esperar não é ficar parado. É viver como quem sabe que alguém vem.", proposito: "Escolha hoje uma coisa que você vai preparar para o Natal." },
  { titulo: "Fazer espaço", meditacao: "Não houve lugar na hospedaria. Onde, na sua rotina, não há lugar para Deus?", proposito: "Tire 10 minutos de tela e devolva-os ao silêncio." },
  { titulo: "O deserto", meditacao: "João prega no deserto, não no templo. Deus fala onde está vazio.", proposito: "Fique cinco minutos sem fazer nada, só prestando atenção." },
  { titulo: "Endireitar os caminhos", meditacao: "Preparar o caminho é tirar pedra, não enfeitar a estrada.", proposito: "Resolva hoje uma pendência pequena que você vem adiando." },
  { titulo: "Quem você espera", meditacao: "Esperamos um Deus que vem pequeno. Você reconheceria?", proposito: "Trate bem alguém que não pode te retribuir." },
  { titulo: "Ouvir", meditacao: "Antes de Maria responder, ela escutou. Pressa e escuta não convivem.", proposito: "Deixe alguém terminar de falar hoje sem interromper." },
  { titulo: "A espera que incomoda", meditacao: "A espera revela o que a gente realmente quer.", proposito: "Nomeie, em voz alta, o que você mais espera de Deus neste Natal." },
  { titulo: "Acenda a segunda vela", meditacao: "A paz não é ausência de problema. É saber de quem você é.", proposito: "Faça as pazes com alguém, nem que seja só por dentro." },
  { titulo: "Conversão", meditacao: "Converter-se é virar o rosto, não ficar perfeito.", proposito: "Identifique um hábito pequeno que te afasta e corte-o hoje." },
  { titulo: "Perdoar", meditacao: "O Natal é Deus dando o primeiro passo. Perdoar é imitá-lo.", proposito: "Dê o primeiro passo com quem você está afastado." },
  { titulo: "Os pequenos", meditacao: "O anúncio foi para pastores, não para o palácio.", proposito: "Repare em alguém que normalmente passa invisível para você." },
  { titulo: "Pobreza", meditacao: "Deus nasce sem nada. O que você acha que precisa e não precisa?", proposito: "Separe hoje uma coisa sua para dar." },
  { titulo: "Humildade", meditacao: "Ele desceu. Todo o resto do Evangelho é esse movimento.", proposito: "Faça uma tarefa que ninguém vai ver nem agradecer." },
  { titulo: "Esperança teimosa", meditacao: "Israel esperou séculos. Sua espera é mais curta do que parece.", proposito: "Reze de novo por aquilo que você já desistiu de pedir." },
  { titulo: "Acenda a terceira vela", meditacao: "Alegrai-vos: o Senhor está perto. Alegria não depende de tudo dar certo.", proposito: "Agradeça por três coisas concretas de hoje." },
  { titulo: "Alegria dos outros", meditacao: "Isabel se alegrou com a graça que foi dada a Maria, não a ela.", proposito: "Celebre sinceramente uma boa notícia de outra pessoa." },
  { titulo: "Servir", meditacao: "Maria atravessou as montanhas grávida para ajudar.", proposito: "Ofereça ajuda antes que alguém precise pedir." },
  { titulo: "O sim difícil", meditacao: "Ela disse sim sem entender tudo. Confiar é decidir antes de ter certeza.", proposito: "Tome uma decisão que você vem adiando por medo." },
  { titulo: "José, o silencioso", meditacao: "Ele não disse uma palavra no Evangelho inteiro. Agiu.", proposito: "Faça algo por alguém sem contar a ninguém." },
  { titulo: "Casa arrumada", meditacao: "Preparar a casa é bom. Preparar o coração é o que falta.", proposito: "Reserve 15 minutos hoje só para rezar, sem pressa." },
  { titulo: "O que você vai levar", meditacao: "Os magos levaram o que tinham de melhor. E você?", proposito: "Ofereça a Deus aquilo que você faz melhor." },
  { titulo: "Acenda a quarta vela", meditacao: "Amor não é sentimento bonito. É presença que permanece.", proposito: "Esteja presente de corpo inteiro com alguém hoje." },
  { titulo: "Perto", meditacao: "Falta pouco. Não deixe a correria roubar a chegada.", proposito: "Desacelere uma atividade hoje, de propósito." },
  { titulo: "Reconciliação", meditacao: "Natal com rancor guardado é festa pela metade.", proposito: "Procure a confissão ou peça perdão a quem você magoou." },
  { titulo: "A caminho de Belém", meditacao: "Eles foram porque precisavam, não porque queriam. Deus usa o caminho forçado.", proposito: "Aceite hoje uma obrigação sem reclamar." },
  { titulo: "Véspera", meditacao: "Hoje à noite tudo muda, e a maior parte do mundo não vai perceber.", proposito: "Reze o terço com a família antes da ceia." },
  { titulo: "Noite de Natal", meditacao: "Ele nasceu. Não como ideia, mas como criança que chora e precisa de colo.", proposito: "Agradeça em voz alta, diante de quem estiver com você." },
  { titulo: "Natal", meditacao: "O Verbo se fez carne e habitou entre nós. Tudo começa de novo.", proposito: "Leve o Natal a alguém que vai passar sozinho." },
];

export const diaAdventoDe = (n: number): DiaAdvento => ADVENTO[Math.min(Math.max(n, 1), ADVENTO.length) - 1];
