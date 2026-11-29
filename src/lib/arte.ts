import type { Conjunto } from "./oracoes";

export type Obra = { autor: string; titulo: string };

/**
 * Uma obra por mistério, na ordem de `M[conj].lista`.
 * Todas são anteriores a 1900 e de autor morto há mais de um século, então
 * estão em domínio público — mas confira a licença de cada arquivo no
 * Wikimedia Commons antes de comitar: a foto da obra pode ter licença própria.
 *
 * O arquivo esperado é `/arte/<conjunto>-<n>.jpg` (n de 1 a 5). Onde faltar,
 * a tela simplesmente não mostra imagem — nada quebra.
 */
export const ARTE: Record<Conjunto, Obra[]> = {
  gozosos: [
    { autor: "Fra Angelico", titulo: "Anunciação" },
    { autor: "Domenico Ghirlandaio", titulo: "Visitação" },
    { autor: "Gerard van Honthorst", titulo: "Adoração dos pastores" },
    { autor: "Giovanni Bellini", titulo: "Apresentação de Jesus no Templo" },
    { autor: "Albrecht Dürer", titulo: "Jesus entre os doutores" },
  ],
  dolorosos: [
    { autor: "Andrea Mantegna", titulo: "A agonia no jardim" },
    { autor: "Piero della Francesca", titulo: "A flagelação de Cristo" },
    { autor: "Ticiano", titulo: "Coroação de espinhos" },
    { autor: "El Greco", titulo: "Cristo carregando a cruz" },
    { autor: "Diego Velázquez", titulo: "Cristo crucificado" },
  ],
  gloriosos: [
    { autor: "Piero della Francesca", titulo: "A Ressurreição" },
    { autor: "Rembrandt", titulo: "A Ascensão de Cristo" },
    { autor: "El Greco", titulo: "Pentecostes" },
    { autor: "Ticiano", titulo: "Assunção da Virgem" },
    { autor: "Diego Velázquez", titulo: "Coroação da Virgem" },
  ],
  luminosos: [
    { autor: "Piero della Francesca", titulo: "O batismo de Cristo" },
    { autor: "Paolo Veronese", titulo: "As bodas de Caná" },
    { autor: "Carl Bloch", titulo: "O sermão da montanha" },
    { autor: "Rafael Sanzio", titulo: "A Transfiguração" },
    { autor: "Juan de Juanes", titulo: "A Última Ceia" },
  ],
};

export const arquivoDaArte = (conj: Conjunto, dez: number) => `/arte/${conj}-${dez}.jpg`;
export const obraDe = (conj: Conjunto, dez: number): Obra | null => ARTE[conj]?.[dez - 1] ?? null;
