/** Exame de consciência e oração da noite. */

export type BlocoExame = { tema: string; perguntas: string[] };

export const EXAME: BlocoExame[] = [
  { tema: "Deus", perguntas: [
    "Dei a Deus algum tempo de verdade hoje, ou só sobras?",
    "Pedi algo e agradeci alguma coisa?",
    "Coloquei alguma coisa no lugar dele — trabalho, celular, aprovação?" ]},
  { tema: "Os outros", perguntas: [
    "Fui duro com alguém que não merecia?",
    "Falei de alguém pelas costas?",
    "Alguém precisou de mim e eu fingi não ver?" ]},
  { tema: "A casa", perguntas: [
    "Tratei minha família melhor ou pior que os estranhos?",
    "Estive presente de corpo inteiro com quem mora comigo?" ]},
  { tema: "O trabalho", perguntas: [
    "Fiz bem feito o que me cabia?",
    "Fui honesto no que ninguém ia conferir?" ]},
  { tema: "Você mesmo", perguntas: [
    "Cuidei do meu corpo e do meu descanso?",
    "Fui mais duro comigo do que Deus seria?",
    "O que eu faria diferente se o dia recomeçasse agora?" ]},
];

export const ORACOES_NOITE = {
  entrega: "Senhor, entrego-vos este dia: o que fiz bem e o que estraguei. Guardai meu sono e os meus. Que amanhã eu comece de novo, sem carregar o peso de hoje. Amém.",
  contricao: "Meu Deus, pesa-me ter-vos ofendido. Tenho propósito firme de me emendar com a vossa graça. Amém.",
  anjo: "Santo Anjo do Senhor, meu zeloso guardador, se a ti me confiou a piedade divina, sempre me rege, guarda, governa e ilumina. Amém.",
};
