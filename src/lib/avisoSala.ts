import webpush from "web-push";
import { db } from "@/lib/prisma";
import { diaLocal, puxadorDoDia } from "@/lib/circulo";

/**
 * Aviso do horário combinado das salas de círculo.
 *
 * O cron roda de hora em hora, então o aviso sai na virada da hora marcada —
 * não no minuto exato. Preferi isso a um cron por minuto: o grupo combina
 * "20h", e o lembrete chega às 20h.
 *
 * As chaves do push moram em `Inscricao` (o membro só guarda o endpoint),
 * então quem não ativou o lembrete do app não recebe o aviso da sala.
 */
type Insc = { id: string; endpoint: string; p256dh: string; auth: string };

/**
 * Manda um push para uma lista de endpoints, desativando os que morreram.
 * Vive aqui porque três coisas mandam push de sala: o horário combinado, o
 * "estou entrando" e o mural de fim de mês.
 */
export type Aviso = {
  title: string;
  body: string;
  url: string;
  /// agrupa a notificação: sem tag própria, o aviso da sala substituiria o
  /// lembrete diário (e vice-versa), porque o sw usava uma tag fixa
  tag?: string;
  /// fica na tela até a pessoa tocar, e vibra mais forte: o convite para rezar
  /// junto perde o sentido se for visto meia hora depois
  urgente?: boolean;
};

async function mandar(
  inscricoes: Insc[], corpo: Aviso,
): Promise<{ enviados: number; removidos: number }> {
  let enviados = 0, removidos = 0;
  for (const ins of inscricoes) {
    try {
      await webpush.sendNotification(
        { endpoint: ins.endpoint, keys: { p256dh: ins.p256dh, auth: ins.auth } },
        JSON.stringify(corpo),
      );
      enviados++;
    } catch (e) {
      const st = (e as { statusCode?: number }).statusCode;
      if (st === 404 || st === 410) {
        await db().inscricao.update({ where: { id: ins.id }, data: { ativa: false } }).catch(() => {});
        await db().membro.updateMany({ where: { endpoint: ins.endpoint }, data: { endpoint: null } }).catch(() => {});
        removidos++;
      }
    }
  }
  return { enviados, removidos };
}

/** Inscrições ativas de um membro só. */
export async function inscricoesDoMembro(salaId: string, anon: string): Promise<Insc[]> {
  const m = await db().membro.findUnique({
    where: { salaId_anon: { salaId, anon } }, select: { endpoint: true },
  });
  if (!m?.endpoint) return [];
  return db().inscricao.findMany({ where: { endpoint: m.endpoint, ativa: true } });
}

/** Inscrições ativas dos membros de uma sala, menos as de quem pediu. */
export async function inscricoesDaSala(salaId: string, exceto?: string): Promise<Insc[]> {
  const membros: { anon: string; endpoint: string | null }[] =
    await db().membro.findMany({ where: { salaId, endpoint: { not: null } } });
  const alvos = membros.filter((m) => m.anon !== exceto).map((m) => m.endpoint!).filter(Boolean);
  if (!alvos.length) return [];
  return db().inscricao.findMany({ where: { endpoint: { in: alvos }, ativa: true } });
}

/** Configura o VAPID; devolve false se o deploy não tem as chaves. */
export function vapidPronto(): boolean {
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:contato@example.com", pub, priv);
  return true;
}

/**
 * "Estou entrando": alguém abre a sala fora do horário e chama o grupo. É o
 * que resolve o problema de ninguém querer entrar primeiro.
 */
export async function chamarGrupo(
  salaId: string, codigo: string, nomeSala: string | null, quem: string, anon: string,
  tipo: "entrando" | "puxando" = "entrando",
): Promise<{ ok: boolean; motivo?: "cedo" | "ninguem"; enviados?: number }> {
  const sala = await db().sala.findUnique({ where: { id: salaId }, select: { chamadoEm: true } });
  // uma chamada a cada 10 minutos por sala: o toque não pode virar spam
  if (sala?.chamadoEm && Date.now() - sala.chamadoEm.getTime() < 10 * 60_000)
    return { ok: false, motivo: "cedo" };

  const inscricoes = await inscricoesDaSala(salaId, anon);
  if (!inscricoes.length) return { ok: false, motivo: "ninguem" };

  const { enviados } = await mandar(inscricoes, tipo === "puxando"
    ? {
        title: `${quem} está puxando o terço`,
        body: "Entre agora e reze no mesmo passo que o grupo.",
        url: `/rezar/terco?sala=${codigo}&seguir=1`,
        tag: `puxada-${codigo}`,
        urgente: true,
      }
    : {
        title: `${quem} está entrando`,
        body: nomeSala ? `Vem rezar com o ${nomeSala} agora.` : "Vem rezar agora.",
        url: `/grupo/${codigo}`,
        tag: `chamada-${codigo}`,
        urgente: true,
      });
  await db().sala.update({ where: { id: salaId }, data: { chamadoEm: new Date() } }).catch(() => {});
  return { ok: true, enviados };
}

export async function avisarHorarios(agora = new Date()) {
  const salas = await db().sala.findMany({
    where: { privada: true, horario: { not: null } },
    include: { membros: { where: { endpoint: { not: null } } } },
  });

  let enviados = 0, salasAvisadas = 0, removidos = 0;

  for (const sala of salas) {
    const [h] = (sala.horario ?? "").split(":").map(Number);
    const local = new Date(agora.getTime() - sala.tzOffset * 60000);
    if (local.getUTCHours() !== h) continue;
    if (!sala.dias.includes(String(local.getUTCDay()))) continue;

    // um aviso por dia por sala, na data local do grupo
    const dia = local.toISOString().slice(0, 10);
    const jaFoi = sala.avisadaEm
      && new Date(sala.avisadaEm.getTime() - sala.tzOffset * 60000).toISOString().slice(0, 10) === dia;
    if (jaFoi) continue;

    type MembroPush = { id: string; endpoint: string | null };
    const membros: MembroPush[] = sala.membros;
    const endpoints = membros.map((m) => m.endpoint).filter((e): e is string => !!e);
    if (!endpoints.length) continue;

    const inscricoes: Insc[] = await db().inscricao.findMany({
      where: { endpoint: { in: endpoints }, ativa: true },
    });
    if (!inscricoes.length) continue;

    const nome = sala.nome || "Seu grupo";
    const corpo = sala.intencao
      ? `${membros.length} no grupo · ${sala.intencao}`
      : "Entrem na sala e rezem juntos.";

    const r = await mandar(inscricoes, {
      title: `${nome} reza agora`, body: corpo, url: `/grupo/${sala.codigo}`,
      tag: `horario-${sala.codigo}`, urgente: true,
    });
    enviados += r.enviados; removidos += r.removidos;

    if (r.enviados) {
      await db().sala.update({ where: { id: sala.id }, data: { avisadaEm: agora } }).catch(() => {});
      salasAvisadas++;
    }
  }

  return { enviados, salas: salasAvisadas, removidos };
}

/** Mês anterior ao dia local, em AAAA-MM. */
export function mesAnterior(dia: string): string {
  const [a, m] = dia.split("-").map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
}

/** Hora local em que o mural do mês sai. Cedo demais ninguém vê; tarde, esquece. */
const HORA_MURAL = 10;
/**
 * Até que dia do mês o mural ainda pode sair. Era só o dia 1º, e uma falha do
 * cron naquela hora custava o mural do mês inteiro — a trava `muralEm` já
 * garante um só envio, então esperar três dias não duplica nada.
 */
const ULTIMO_DIA_MURAL = 3;

/**
 * No primeiro dia do mês, o grupo recebe o mural do mês que fechou — com o
 * número já pronto e o link que abre a imagem para compartilhar. Sem isso o
 * mural dependia de alguém lembrar de tocar no botão.
 */
export async function avisarMurais(agora = new Date()) {
  const salas = await db().sala.findMany({
    where: { privada: true },
    include: { membros: { where: { endpoint: { not: null } } } },
  });

  let enviados = 0, salasAvisadas = 0, removidos = 0;
  for (const sala of salas) {
    const local = new Date(agora.getTime() - sala.tzOffset * 60000);
    if (local.getUTCDate() > ULTIMO_DIA_MURAL || local.getUTCHours() !== HORA_MURAL) continue;

    const dia = local.toISOString().slice(0, 10);
    const ref = mesAnterior(dia);
    // um mural por mês por sala
    if (sala.muralEm && mesAnterior(new Date(sala.muralEm.getTime() - sala.tzOffset * 60000).toISOString().slice(0, 10)) === ref) continue;

    const rezas = await db().rezaSala.count({ where: { salaId: sala.id, dia: { startsWith: ref } } });
    if (!rezas) continue; // mês sem nenhuma reza não vira mural

    const inscricoes = await inscricoesDaSala(sala.id);
    if (!inscricoes.length) continue;

    const r = await mandar(inscricoes, {
      title: `O mural do ${sala.nome || "grupo"} está pronto`,
      body: `${rezas} ${rezas === 1 ? "reza" : "rezas"} no mês que passou. Toque para ver e compartilhar.`,
      url: `/grupo/${sala.codigo}?mural=1`,
      tag: `mural-${sala.codigo}`,
    });
    enviados += r.enviados; removidos += r.removidos;
    if (r.enviados) {
      await db().sala.update({ where: { id: sala.id }, data: { muralEm: agora } }).catch(() => {});
      salasAvisadas++;
    }
  }
  return { enviados, salas: salasAvisadas, removidos };
}

/* -------------------------------------------------- conduções agendadas */

/**
 * Quanto antes da hora o aviso sai, e quanto depois ele ainda vale.
 *
 * O cron roda de 15 em 15 minutos e os disparos do GitHub Actions atrasam —
 * por isso a janela é larga de um lado e tolerante do outro: melhor um aviso
 * cinco minutos atrasado do que nenhum.
 */
const ANTES_MIN = 20;
const DEPOIS_MIN = 5;

/**
 * Texto do aviso de uma condução marcada. Pura porque o cron atrasa: o mesmo
 * aviso pode sair antes ou depois da hora, e a frase tem de continuar certa.
 */
export function textoDaAgenda(quando: Date, agora: Date, horaLocal: string): string {
  const faltam = Math.round((quando.getTime() - agora.getTime()) / 60000);
  if (faltam > 1) return `Começa em ${faltam} min, às ${horaLocal}.`;
  if (faltam >= 0) return "Começa agora.";
  return `Começou às ${horaLocal}.`;
}

/** Avisa o grupo das conduções que estão para começar. */
export async function avisarAgendas(agora = new Date()) {
  type Row = {
    id: string; anon: string; nome: string; quando: Date; horaLocal: string; auto: boolean;
    sala: { id: string; codigo: string; nome: string | null };
  };
  const agendas: Row[] = await db().agenda.findMany({
    where: {
      avisadoEm: null,
      quando: {
        gte: new Date(agora.getTime() - DEPOIS_MIN * 60000),
        lte: new Date(agora.getTime() + ANTES_MIN * 60000),
      },
    },
    include: { sala: { select: { id: true, codigo: true, nome: true } } },
    take: 50,
  });

  let enviados = 0, avisadas = 0, removidos = 0;
  for (const a of agendas) {
    // a marcação automática avisa só o puxador ("é sua vez"); o grupo já
    // recebe o aviso do horário combinado na hora cheia, e dois pushes para a
    // mesma reza é barulho
    const inscricoes = a.auto
      ? await inscricoesDoMembro(a.sala.id, a.anon)
      : await inscricoesDaSala(a.sala.id);
    // marca antes de desistir: sem inscrição, o aviso não vai sair nunca
    await db().agenda.update({ where: { id: a.id }, data: { avisadoEm: agora } }).catch(() => {});
    avisadas++;
    if (!inscricoes.length) continue;

    const r = await mandar(inscricoes, a.auto
      ? {
          title: "Hoje é sua vez de puxar",
          body: `${textoDaAgenda(a.quando, agora, a.horaLocal)} O grupo segue o seu passo.`,
          url: `/rezar/terco?sala=${a.sala.codigo}&puxar=1`,
          tag: `agenda-${a.sala.codigo}`,
          urgente: true,
        }
      : {
          title: `${a.nome} vai puxar o terço`,
          body: textoDaAgenda(a.quando, agora, a.horaLocal),
          url: `/grupo/${a.sala.codigo}`,
          tag: `agenda-${a.sala.codigo}`,
          urgente: true,
        });
    enviados += r.enviados; removidos += r.removidos;
  }
  return { enviados, agendas: avisadas, removidos };
}

/* ------------------------------------------------------ resumo semanal */

/** Domingo à noite, na hora local do grupo: a semana fechou. */
const DIA_SEMANA = 0;
const HORA_SEMANA = 19;

/**
 * Resumo da semana da sala. Mesma máquina do mural, recorte menor: é o que
 * mantém o grupo olhando para o que ele fez sem esperar o fim do mês.
 */
export async function avisarSemanas(agora = new Date()) {
  const salas = await db().sala.findMany({
    where: { privada: true },
    include: { membros: { where: { endpoint: { not: null } } } },
  });

  let enviados = 0, salasAvisadas = 0, removidos = 0;
  for (const sala of salas) {
    const local = new Date(agora.getTime() - sala.tzOffset * 60000);
    if (local.getUTCDay() !== DIA_SEMANA || local.getUTCHours() !== HORA_SEMANA) continue;
    // um resumo por semana, com folga para o atraso do cron
    if (sala.semanaEm && agora.getTime() - sala.semanaEm.getTime() < 6 * 86400000) continue;

    const desde = new Date(local.getTime() - 6 * 86400000).toISOString().slice(0, 10);
    const rezas: { dia: string; anon: string }[] = await db().rezaSala.findMany({
      where: { salaId: sala.id, dia: { gte: desde } },
      select: { dia: true, anon: true },
    });
    if (!rezas.length) continue;

    const puxadas: { nome: string }[] = await db().puxada.findMany({
      where: { salaId: sala.id, inicioEm: { gte: new Date(agora.getTime() - 7 * 86400000) } },
      select: { nome: true },
    });

    const dias = new Set(rezas.map((r) => r.dia)).size;
    const gente = new Set(rezas.map((r) => r.anon)).size;
    const quemPuxou = [...new Set(puxadas.map((p) => p.nome))];

    const partes = [
      `${dias} ${dias === 1 ? "dia" : "dias"} de reza`,
      `${gente} ${gente === 1 ? "pessoa" : "pessoas"}`,
      quemPuxou.length ? `puxaram: ${quemPuxou.slice(0, 3).join(", ")}` : null,
    ].filter(Boolean);

    const inscricoes = await inscricoesDaSala(sala.id);
    if (!inscricoes.length) continue;

    const r = await mandar(inscricoes, {
      title: `A semana do ${sala.nome || "grupo"}`,
      body: partes.join(" · "),
      url: `/grupo/${sala.codigo}`,
      tag: `semana-${sala.codigo}`,
    });
    enviados += r.enviados; removidos += r.removidos;
    if (r.enviados) {
      await db().sala.update({ where: { id: sala.id }, data: { semanaEm: agora } }).catch(() => {});
      salasAvisadas++;
    }
  }
  return { enviados, salas: salasAvisadas, removidos };
}

/* ------------------------------------------- marcação do puxador da vez */

/**
 * Cria a marcação do puxador do dia nas salas com horário combinado.
 *
 * A rotação já dizia quem puxa hoje, mas isso só aparecia para quem abrisse a
 * sala. Agora o dia dele vira uma marcação de verdade e ele recebe o aviso —
 * é a diferença entre "está na sua vez" e ninguém puxar.
 *
 * `auto: true` faz o aviso ir só para ele; o grupo continua recebendo o aviso
 * do horário combinado na hora cheia.
 */
export async function marcarPuxadorDoDia(agora = new Date()) {
  const salas = await db().sala.findMany({
    where: { privada: true, horario: { not: null } },
    include: { membros: { orderBy: { entrouEm: "asc" } } },
  });

  let criadas = 0;
  for (const sala of salas) {
    if (sala.membros.length < 2) continue; // sozinho não há vez de ninguém
    const hoje = diaLocal(sala.tzOffset, agora);
    if (!sala.dias.includes(String(new Date(`${hoje}T12:00:00Z`).getUTCDay()))) continue;

    const [h, m] = (sala.horario ?? "").split(":").map(Number);
    // o instante combinado de hoje, de volta em UTC
    const quando = new Date(Date.parse(`${hoje}T00:00:00Z`) + (h * 60 + m + sala.tzOffset) * 60000);
    // antes da janela de aviso não faz sentido criar; depois da hora, já passou
    const falta = quando.getTime() - agora.getTime();
    if (falta > 90 * 60000 || falta < -5 * 60000) continue;

    // alguém já marcou (na mão ou automático) perto dessa hora
    const perto = await db().agenda.findFirst({
      where: {
        salaId: sala.id,
        quando: { gte: new Date(quando.getTime() - 30 * 60000), lte: new Date(quando.getTime() + 30 * 60000) },
      },
    });
    if (perto) continue;

    type M = { anon: string; nome: string; entrouEm: Date };
    const pulos: { anon: string }[] = await db().pulo.findMany({
      where: { salaId: sala.id, dia: hoje }, select: { anon: true },
    });
    const puxa = puxadorDoDia<M>(sala.membros as M[], hoje, new Set(pulos.map((p) => p.anon)));
    if (!puxa) continue;

    await db().agenda.create({
      data: {
        salaId: sala.id, anon: puxa.anon, nome: puxa.nome,
        quando, horaLocal: sala.horario!, auto: true,
      },
    }).catch(() => {});
    criadas++;
  }
  return { criadas };
}
