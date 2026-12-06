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
 *
 * `pularam` são os que passaram a vez hoje. A vez segue para o próximo da
 * ordem em vez de ficar na mão de quem avisou que não pode — sem isso um
 * "hoje não dá" trava a reza do grupo.
 */
export function puxadorDoDia<T extends { anon?: string }>(
  membros: T[], hoje: string, pularam: Set<string> = new Set(),
): T | null {
  if (!membros.length) return null;
  const dias = Math.floor(new Date(`${hoje}T00:00:00Z`).getTime() / DIA);
  for (let k = 0; k < membros.length; k++) {
    const m = membros[(dias + k) % membros.length];
    if (!m.anon || !pularam.has(m.anon)) return m;
  }
  // todos passaram a vez: a rotação volta ao normal, melhor que ninguém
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

/** Uma semana no painel: começo (segunda) e o que o grupo fez nela. */
export type SemanaDoPainel = {
  inicio: string;    // YYYY-MM-DD da segunda
  dias: number;      // dias com reza de alguém
  rezas: number;     // rezas somadas
  conducoes: number; // terços puxados em voz
};

/** Segunda-feira da semana de um dia YYYY-MM-DD. */
export function segundaDe(dia: string): string {
  const d = new Date(`${dia}T00:00:00Z`);
  // getUTCDay: 0 é domingo, e a semana do grupo começa na segunda
  const recuo = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - recuo * 86400000).toISOString().slice(0, 10);
}

/**
 * Últimas `quantas` semanas, da mais antiga para a mais nova. Pura: é o que o
 * painel desenha, e o dado já existia sem ninguém conseguir ver junto.
 */
export function painelSemanal(
  rezas: { dia: string }[],
  conducoes: { quando: string }[],
  hoje: string,
  quantas = 8,
): SemanaDoPainel[] {
  const base = segundaDe(hoje);
  const semanas: SemanaDoPainel[] = [];
  for (let k = quantas - 1; k >= 0; k--) {
    const inicio = new Date(Date.parse(`${base}T00:00:00Z`) - k * 7 * 86400000).toISOString().slice(0, 10);
    semanas.push({ inicio, dias: 0, rezas: 0, conducoes: 0 });
  }
  const porInicio = new Map(semanas.map((s) => [s.inicio, s]));
  const diasVistos = new Map<string, Set<string>>();

  for (const r of rezas) {
    const s = porInicio.get(segundaDe(r.dia));
    if (!s) continue;
    s.rezas++;
    const vistos = diasVistos.get(s.inicio) ?? new Set<string>();
    vistos.add(r.dia);
    diasVistos.set(s.inicio, vistos);
  }
  for (const c of conducoes) {
    const s = porInicio.get(segundaDe(c.quando.slice(0, 10)));
    if (s) s.conducoes++;
  }
  for (const s of semanas) s.dias = diasVistos.get(s.inicio)?.size ?? 0;
  return semanas;
}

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
  sou: { membro: boolean; nome: string | null; aviso: boolean; pulouHoje: boolean };
  pedidos: PedidoPublico[];
  mes: MesDoGrupo;
  /// últimas conduções encerradas: é o que diz se a reza junto pegou
  conducoes: ConducaoPublica[];
  /// próximas conduções marcadas
  agenda: AgendaPublica[];
  /// últimas oito semanas, para o painel
  painel: SemanaDoPainel[];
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
      // o painel olha oito semanas, então a leitura das conduções vai além
      // das cinco que a lista mostra
      puxadas: { orderBy: { inicioEm: "desc" }, take: 120 },
      agendas: { where: { quando: { gte: new Date(Date.now() - 3600_000) } }, orderBy: { quando: "asc" }, take: 5 },
      pulos: { orderBy: { dia: "desc" }, take: 30 },
    },
  });
  if (!sala) return null;

  const rezas: RezaRow[] = sala.rezas;
  const membros: MembroRow[] = sala.membros;
  const pedidos: PedidoRow[] = sala.pedidos;
  const puxadas: PuxadaRow[] = sala.puxadas;
  const agendas: AgendaRow[] = sala.agendas;

  const hoje = diaLocal(sala.tzOffset);

  // o painel precisa de oito semanas inteiras, e a leitura de cima é limitada
  // (grupo grande estoura 400 linhas em dois meses): janela própria, por data
  const inicioPainel = segundaDe(
    new Date(Date.parse(`${hoje}T00:00:00Z`) - 7 * 7 * 86400000).toISOString().slice(0, 10),
  );
  const rezasPainel: { dia: string }[] = await db().rezaSala.findMany({
    where: { salaId: sala.id, dia: { gte: inicioPainel } },
    select: { dia: true },
  });
  const dias = new Set<string>(rezas.map((r) => r.dia));
  const hojeDe = new Set<string>(rezas.filter((r) => r.dia === hoje).map((r) => r.anon));
  const porPessoa = new Map<string, number>();
  for (const r of rezas) porPessoa.set(r.anon, (porPessoa.get(r.anon) ?? 0) + 1);

  const eu = membros.find((m) => m.anon === anon) ?? null;
  const pularam = new Set<string>(
    (sala.pulos as { anon: string; dia: string }[]).filter((x) => x.dia === hoje).map((x) => x.anon),
  );
  const puxa = puxadorDoDia<MembroRow>(membros, hoje, pularam);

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
    sou: {
      membro: !!eu, nome: eu?.nome ?? null, aviso: !!eu?.endpoint,
      pulouHoje: !!eu && pularam.has(eu.anon),
    },
    pedidos: pedidos.map((p) => ({
      id: p.id,
      nome: p.nome,
      texto: p.texto,
      rezada: p.rezada,
      meu: p.anon === anon,
    })),
    mes,
    painel: painelSemanal(
      rezasPainel,
      puxadas.map((x) => ({ quando: x.inicioEm.toISOString() })),
      hoje,
    ),
    conducoes: puxadas.filter((x) => x.fimEm).slice(0, 5).map((x) => ({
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
