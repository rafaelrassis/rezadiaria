import { db } from "@/lib/prisma";

/** Dia local em YYYY-MM-DD, deslocado pelo fuso do grupo (minutos). */
export function diaLocal(tzOffset = 180, quando = new Date()): string {
  return new Date(quando.getTime() - tzOffset * 60000).toISOString().slice(0, 10);
}

const DIA = 86400000;
const anterior = (dia: string, n = 1) =>
  new Date(new Date(`${dia}T00:00:00Z`).getTime() - n * DIA).toISOString().slice(0, 10);

/**
 * Dias seguidos em que alguém do grupo rezou. Conta o dia inteiro, não o
 * horário: é o que permite a reza assíncrona sem matar a sequência do grupo.
 * Se hoje ainda não teve ninguém, a conta começa de ontem — o dia não acabou.
 */
export function sequencia(dias: Set<string>, hoje: string): number {
  let d = dias.has(hoje) ? hoje : anterior(hoje);
  let n = 0;
  while (dias.has(d)) { n++; d = anterior(d); }
  return n;
}

/**
 * Quem puxa a reza hoje. Rotação pela ordem de entrada, trocando a cada dia:
 * dá um compromisso de nome a cada um sem precisar de ninguém organizando.
 */
export function puxadorDoDia<T>(membros: T[], hoje: string): T | null {
  if (!membros.length) return null;
  const dias = Math.floor(new Date(`${hoje}T00:00:00Z`).getTime() / DIA);
  return membros[dias % membros.length];
}

export type MembroPublico = {
  nome: string;
  anon: string;
  rezouHoje: boolean;
  dias: number;
};

export type PedidoPublico = {
  id: string;
  nome: string;
  texto: string;
  rezada: number;
  meu: boolean;
};

export type MesDoGrupo = {
  /// AAAA-MM do mês corrente no fuso do grupo
  ref: string;
  /// quantas rezas o grupo somou no mês
  rezas: number;
  /// dias distintos em que alguém do grupo rezou
  dias: number;
  /// ranking do mês, do maior para o menor
  placar: { nome: string; dias: number }[];
};

/**
 * Recorte do mês para o mural. Função pura e exportada porque é a conta que
 * vira imagem — e a única que compara as pessoas entre si.
 */
export function mesDoGrupo(
  rezas: { anon: string; dia: string }[],
  membros: { anon: string; nome: string }[],
  ref: string,
): MesDoGrupo {
  const doMes = rezas.filter((r) => r.dia.startsWith(ref));
  const porPessoa = new Map<string, number>();
  for (const r of doMes) porPessoa.set(r.anon, (porPessoa.get(r.anon) ?? 0) + 1);
  return {
    ref,
    rezas: doMes.length,
    dias: new Set(doMes.map((r) => r.dia)).size,
    placar: membros
      .map((m) => ({ nome: m.nome, dias: porPessoa.get(m.anon) ?? 0 }))
      .sort((a, b) => b.dias - a.dias || a.nome.localeCompare(b.nome)),
  };
}

/** Uma condução já encerrada, como a sala mostra. */
export type ConducaoPublica = {
  nome: string;
  quando: string;      // ISO do começo
  minutos: number;     // duração arredondada
  passos: number;
  seguidores: number;
};

/** Minutos entre começo e fim, no mínimo 1 — condução de segundos não existe. */
export function duracaoEmMinutos(inicio: Date, fim: Date | null): number {
  if (!fim) return 0;
  return Math.max(1, Math.round((fim.getTime() - inicio.getTime()) / 60000));
}

/** Uma condução marcada que ainda vai acontecer. */
export type AgendaPublica = {
  id: string;
  nome: string;
  quando: string;   // ISO
  horaLocal: string;
  meu: boolean;
};

export type Circulo = {
  codigo: string;
  nome: string | null;
  privada: boolean;
  horario: string | null;
  dias: string;
  tzOffset: number;
  hoje: string;
  rezaHoje: boolean;
  sequencia: number;
  rezaramHoje: number;
  membros: MembroPublico[];
  puxador: string | null;
  sou: { membro: boolean; nome: string | null; aviso: boolean };
  pedidos: PedidoPublico[];
  mes: MesDoGrupo;
  /// últimas conduções encerradas: é o que diz se a reza junto pegou
  conducoes: ConducaoPublica[];
  /// próximas conduções marcadas
  agenda: AgendaPublica[];
};

/**
 * Linhas como vêm do banco. Declaradas à mão, como em `sala.ts`: o build da
 * Vercel gera o client da Prisma, mas o tipo explícito deixa o módulo
 * conferível sem ele e documenta o que de fato é lido.
 */
type RezaRow = { anon: string; dia: string };
type MembroRow = { anon: string; nome: string; entrouEm: Date; endpoint: string | null };
type PedidoRow = { id: string; anon: string; nome: string; texto: string; rezada: number };
type PuxadaRow = { nome: string; inicioEm: Date; fimEm: Date | null; passos: number; seguidores: number };
type AgendaRow = { id: string; anon: string; nome: string; quando: Date; horaLocal: string };

/** Tudo o que a tela da sala privada precisa, numa leitura. */
export async function circulo(codigo: string, anon: string): Promise<Circulo | null> {
  const sala = await db().sala.findUnique({
    where: { codigo: codigo.toUpperCase() },
    include: {
      membros: { orderBy: { entrouEm: "asc" } },
      rezas: { orderBy: { dia: "desc" }, take: 400 },
      pedidos: { where: { ativa: true }, orderBy: { criadaEm: "desc" }, take: 20 },
      puxadas: { where: { fimEm: { not: null } }, orderBy: { inicioEm: "desc" }, take: 5 },
      agendas: { where: { quando: { gte: new Date(Date.now() - 3600_000) } }, orderBy: { quando: "asc" }, take: 5 },
    },
  });
  if (!sala) return null;

  const rezas: RezaRow[] = sala.rezas;
  const membros: MembroRow[] = sala.membros;
  const pedidos: PedidoRow[] = sala.pedidos;
  const puxadas: PuxadaRow[] = sala.puxadas;
  const agendas: AgendaRow[] = sala.agendas;

  const hoje = diaLocal(sala.tzOffset);
  const dias = new Set<string>(rezas.map((r) => r.dia));
  const hojeDe = new Set<string>(rezas.filter((r) => r.dia === hoje).map((r) => r.anon));
  const porPessoa = new Map<string, number>();
  for (const r of rezas) porPessoa.set(r.anon, (porPessoa.get(r.anon) ?? 0) + 1);

  const eu = membros.find((m) => m.anon === anon) ?? null;
  const puxa = puxadorDoDia<MembroRow>(membros, hoje);

  // o mês corrente alimenta o mural: é o recorte que cabe numa imagem
  const mes = mesDoGrupo(rezas, membros, hoje.slice(0, 7));

  return {
    codigo: sala.codigo,
    nome: sala.nome,
    privada: sala.privada,
    horario: sala.horario,
    dias: sala.dias,
    tzOffset: sala.tzOffset,
    hoje,
    rezaHoje: sala.dias.includes(String(new Date(`${hoje}T12:00:00Z`).getUTCDay())),
    sequencia: sequencia(dias, hoje),
    rezaramHoje: hojeDe.size,
    membros: membros.map((m) => ({
      nome: m.nome,
      anon: m.anon,
      rezouHoje: hojeDe.has(m.anon),
      dias: porPessoa.get(m.anon) ?? 0,
    })),
    puxador: puxa?.nome ?? null,
    sou: { membro: !!eu, nome: eu?.nome ?? null, aviso: !!eu?.endpoint },
    pedidos: pedidos.map((p) => ({
      id: p.id,
      nome: p.nome,
      texto: p.texto,
      rezada: p.rezada,
      meu: p.anon === anon,
    })),
    mes,
    conducoes: puxadas.map((x) => ({
      nome: x.nome,
      quando: x.inicioEm.toISOString(),
      minutos: duracaoEmMinutos(x.inicioEm, x.fimEm),
      passos: x.passos,
      seguidores: x.seguidores,
    })),
    agenda: agendas.map((x) => ({
      id: x.id,
      nome: x.nome,
      quando: x.quando.toISOString(),
      horaLocal: x.horaLocal,
      meu: x.anon === anon,
    })),
  };
}
