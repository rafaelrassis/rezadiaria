# Reza Diária

App de oração (PWA): contador de Ave-Marias, mistérios do dia,
meditações, áudio guiado em dueto, streak, intenções por dezena e terço em grupo.

**Stack:** Next.js 16 (App Router) · TypeScript · Prisma · PostgreSQL · Web Push

## O que tem

| Recurso | Precisa de banco? |
|---|---|
| Santo Terço com os 4 conjuntos de mistérios (escolha automática pelo dia) | não |
| **Rosário** — 15 mistérios de uma vez (150 Ave-Marias) | não |
| **Rosário completo** — 20 mistérios, com os luminosos (200 Ave-Marias) | não |
| **Rosário desenhado** na tela, com a conta da vez acesa | não |
| **Rezar arrastando o dedo** pelas contas, como num rosário de verdade | não |
| **Vibração tátil** diferente por tipo de conta — dá para rezar sem olhar | não |
| **Clique sonoro** com o mesmo ritmo, para iPhone (que não vibra) | não |
| **Convite de instalação** no topo da tela, com passo a passo no iOS | não |
| **Tamanho da letra** em 3 níveis e **tema claro**, para rezar no sol | não |
| **Sua caminhada**: Ave-Marias de sempre, devoções mais rezadas, próximo marco | não |
| Terço da Misericórdia, Ladainha Lauretana (54 invocações), Angelus | não |
| 3 novenas de 9 dias, com o dia avançando sozinho | não |
| Contador de 1 a 10 com as contas visuais + vibração | não |
| Meditação curta em cada um dos 20 mistérios | não |
| **Áudio guiado em dueto** — a voz reza a 1ª parte e silencia na sua | não |
| Wake Lock (a tela não apaga rezando) | não |
| Streak + calendário de 36 dias | não |
| Intenções por dezena (aparecem na tela ao rezar) | não |
| Modo família (letra grande) e modo contas (zona fixa de toque) | não |
| Instalável offline (PWA) | não |
| **Advento** — 26 dias com meditação, propósito e a vela da semana | não |
| **Novena de Natal** (16 a 24/12) | não |
| **Via Sacra** (14 estações, na Quaresma) | não |
| **Mês de Maria** (maio) e **Finados** (1 a 8/11) | não |
| **Oração da Noite** com exame de consciência | não |
| **Terço das crianças** (uma dezena, linguagem simples) | não |
| **Coroa Franciscana** — as sete alegrias de Maria, 7 dezenas | não |
| **Coroa Angélica de São Miguel** — os nove coros dos anjos | não |
| **Terço dos Enfermos** — cinco curas do Evangelho | não |
| **Arte sacra** nos 20 mistérios (obras em domínio público) | não |
| **A sua hora** — a que horas você costuma rezar, e o lembrete sugere | não |
| **Backup em arquivo** (JSON, com as suas intenções) | não |
| **Seletor de voz** — voz do aparelho ou pastas de MP3 gravados | não |
| **Card de streak** compartilhável (PNG gerado no canvas) | não |
| **Card no fim de cada reza** — devoção, Ave-Marias e sequência | não |
| **Retrospecto do Advento** em 24/12, com card das quatro velas | não |
| Evangelho do dia | não (API pública) |
| **Corrente de intenções** — pedido anônimo rezado por outra pessoa, com filtro e denúncia | sim |
| **Lembrete diário por notificação** | sim |
| **Angelus** às 6h, 12h e 18h, opcional | sim |
| **Cópia do histórico por código de 10 letras** | sim |
| **"Rezaram pelo seu pedido"** — o retorno de quem pediu oração | sim |
| **Rezar em grupo** (sala por código, quem está rezando agora, em tempo real por SSE) | sim |
| **Sala fixa de paróquia** — código permanente e intenção do dia trocada por chave | sim |
| **Sala do grupo** (família, círculo) — convite por link, membros com nome, horário combinado com aviso, sequência do grupo, pedidos internos e puxador da vez | sim |
| **Mural do mês do grupo** — imagem com a sequência, o placar do mês e o código do convite, e push no dia 1º com ela pronta | sim |
| **"Estou entrando"** — toca o celular do grupo para rezarem juntos agora | sim |
| **Terço puxado em voz** — um conduz e a tela de todos anda no mesmo passo, com silêncio opcional nos outros aparelhos | sim |
| **Histórico de conduções** — quem puxou, por quantos minutos, quantos seguiram | sim |
| **Condução agendada** — "vou puxar às 20h", com aviso ao grupo pouco antes | sim |
| **Resumo semanal da sala** — domingo à noite, o que o grupo rezou na semana | sim |
| **Vez do puxador marcada sozinha** — a rotação cria a condução do dia e avisa quem puxa | sim |
| **Painel da sala** — oito semanas de reza do grupo em barras | sim |
| **Pular a vez** — "hoje não vou poder" passa a condução para o próximo da rotação | sim |
| **Convite da condução por link** — chama no WhatsApp quem não tem aviso ligado | sim |
| **Prévia do convite** — o link da sala no WhatsApp mostra nome, sequência e código | sim |
| **Pedido do grupo dentro da reza** — aparece na 2ª dezena, com o nome de quem pediu | sim |

Sem `DATABASE_URL` o app roda inteiro; só grupo e lembrete respondem `503`.

## Rodando

```bash
npm install
cp .env.example .env     # opcional: só para grupo + lembrete
npm run dev              # http://localhost:3000
```

### Para habilitar grupo e lembrete diário

```bash
npm run vapid            # gera VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / CRON_SECRET
# cole no .env, junto com a DATABASE_URL
npm run db:deploy        # aplica as migrações (cria as tabelas)
```

Na Vercel: adicione as mesmas variáveis em Settings → Environment Variables.

**Cron no plano Hobby (grátis):** a Vercel só permite cron 1x/dia no Hobby, então o
`vercel.json` dispara `/api/cron/notify?todos=1` às 20h de Brasília — todo mundo recebe
no mesmo horário.

Para respeitar o horário que cada um escolheu, o `.github/workflows/lembrete.yml`
chama a rota de hora em hora pelo GitHub Actions (grátis em repo público). Basta criar
dois secrets no repo:

```bash
gh secret set CRON_SECRET --body "o-mesmo-do-.env"
gh secret set APP_URL --body "https://seu-app.vercel.app"
```

Com o Actions ligado, você pode remover o bloco `crons` do `vercel.json`.

## Estrutura

```
src/lib/oracoes.ts    textos das orações, mistérios, meditações, novenas
src/lib/tempos.ts     calendário litúrgico (Páscoa, Advento, Quaresma) — testado
src/lib/sala.ts       estado público da sala, compartilhado por GET, SSE e PATCH
src/lib/salaChave.ts  chave da sala fixa (sha256 + timingSafeEqual)
src/lib/escuta.ts     pg_notify e a escolha da URL que aceita LISTEN
src/lib/limpeza.ts    faxina de presenças e pedidos vencidos
src/lib/backup.ts     pacote do histórico, validação e junção na restauração
src/lib/devocoes.ts   São Miguel, Coroa Franciscana e Terço dos Enfermos
src/lib/arte.ts       a obra de cada mistério
scripts/baixar-arte.mjs   busca as obras no Wikimedia Commons
src/lib/__tests__/    81 testes (vitest): moderação, calendário, escuta e backup
src/lib/advento.ts    26 dias do Advento + velas da coroa
src/lib/sazonais.ts   Novena de Natal, Via Sacra, Mês de Maria, Finados
src/lib/exame.ts      exame de consciência e orações da noite
src/lib/card.ts       cards em PNG (streak e retrospecto do Advento)
src/components/Rosario.tsx  rosário em SVG: 55 contas na coroa + pendente
src/lib/tato.ts       padrões de vibração por tipo de conta
src/lib/audio.ts      vozes gravadas com fallback para o TTS
src/lib/passos.ts     monta a sequência de cada devoção + partição do dueto
src/lib/store.ts      localStorage (streak, intenções, config, posição)
src/hooks/useAudio.ts reprodutor dueto com speechSynthesis
src/hooks/useWakeLock.ts
src/app/rezar/[dev]/  tela de oração
src/app/grupo/        salas (comuns, fixas de paróquia e de grupo)
src/lib/circulo.ts    sala de grupo: sequência, puxador do dia, membros
src/lib/avisoSala.ts  push do horário combinado de cada grupo
src/lib/push.ts       inscrição de push (lembrete diário e aviso da sala)
scripts/gravar-vozes.mjs  gera os MP3 de uma voz com TTS local
src/app/api/          liturgia, push, cron, grupo
public/sw.js          service worker (offline + push)
```

## A sala do grupo

A sala comum é um encontro: entra quem tem o código, ninguém tem nome, a presença
expira em 60 segundos. A **sala do grupo** é a mesma sala com três coisas a mais,
porque um círculo de família não é uma sala de estranhos:

- **Membros com nome.** Quem abre o link de convite escolhe como quer aparecer. O
  nome mora no aparelho e na sala — continua sem conta e sem senha.
- **Horário combinado.** O grupo marca a hora e os dias da semana. Na virada da hora
  todo mundo com o lembrete ligado recebe o aviso da sala (`src/lib/avisoSala.ts`,
  dentro do cron que já rodava de hora em hora). As chaves do push ficam em
  `Inscricao`; o membro só guarda o `endpoint`.
- **Reza assíncrona.** Quem não entrou às 20h reza depois e **o dia conta igual** para
  a sequência do grupo (`RezaSala`, uma linha por pessoa por dia). Foi a decisão mais
  importante: uma sala que só conta a reza simultânea morre na primeira semana em que
  alguém perde o horário.

Em cima disso, duas coisas que fazem o grupo voltar mais que o horário:

- **Pedidos do grupo** — pedido com nome, visível só aos membros, com "rezei por isso"
  somando para quem pediu. Passa pelo mesmo filtro de moderação da corrente: tem
  criança rezando junto.
- **Puxador da vez** — rotação diária determinística pela ordem de entrada
  (`puxadorDoDia`). Ninguém organiza, e cada um tem o seu dia.
- **Mural do mês** — imagem com a sequência, o placar de quem rezou quantos dias e o
  código da sala. É o convite saindo do grupo: quem recebe o mural no WhatsApp já tem
  o código para entrar.

Três coisas fecham o ciclo do grupo:

- **"Estou entrando"** — um toque avisa o celular de todo mundo que alguém abriu a sala
  agora. Resolve o impasse de ninguém querer entrar primeiro. A sala segura uma chamada
  a cada 10 minutos (`chamadoEm`), senão o botão vira spam.
- **O pedido do grupo entra na reza** — na **2ª dezena** aparece o pedido de outro
  membro, com nome; a corrente de estranhos continua na 3ª. São dois pedidos por terço,
  cada um no seu lugar. O sorteio devolve o pedido **menos rezado**, para a atenção se
  espalhar em vez de ficar toda no mais recente.
- **Mural automático no começo do mês** — o push abre a sala em `?mural=1` e a imagem
  sai sem mais nenhum toque. Vale do dia 1º ao 3º: a trava `muralEm` já garante um
  envio só, então aceitar três dias faz uma falha do cron não custar o mês. Mês sem
  reza nenhuma não gera mural.

### Terço puxado em voz

O grupo rezava em paralelo: cada um no seu ritmo, na mesma meia hora. Agora um **puxa**
e os outros **seguem** — a tela de todo mundo anda no mesmo passo.

- O aparelho do puxador manda o passo a cada mudança (`POST .../puxada`). O mesmo POST
  é o batimento: sem ele por 3 minutos a condução expira e cada um volta ao seu ritmo.
  Nada de sala travada porque alguém fechou o app no meio.
- Quem segue recebe o passo pelo **SSE que a sala já tinha** (LISTEN/NOTIFY, ~1,5s de
  atraso) e tem o avanço automático desligado: o reprodutor lê o passo atual e espera.
  O toque na tela também não avança — avançaria à frente do grupo.
- Dois puxadores ao mesmo tempo seriam um empurra-empurra de passo, então o segundo
  recebe 409 e reza no próprio ritmo, com aviso na tela. A condução é identificada pelo
  `anon`, não pelo nome: dois membros do grupo podem se chamar igual, e pelo nome um
  roubaria o controle do outro.
- **"Só este aparelho fala"** — para o grupo reunido na mesma sala, onde vários celulares
  lendo em voz viram eco. O puxador liga o pedido de silêncio, ele viaja no mesmo estado
  da condução, e quem segue acompanha calado — com um botão para falar mesmo assim.
- Cada condução fica registrada (`Puxada`): quem puxou, até que passo foi, quantos
  minutos durou e o pico de gente rezando junto. Conduções que morreram sem encerrar
  (o app fechou) são fechadas pela limpeza horária, no instante do último passo que
  receberam — o estado da sala já expira em 3 min, isto é só o registro.
- O primeiro passo dispara o push que chama o grupo, reaproveitando a trava de 10
  minutos do "estou entrando".

### O aviso tem de chegar na hora

Um convite para rezar agora que é visto meia hora depois não serve para nada.
Então os avisos de sala (`urgente`) ficam na tela até a pessoa tocar
(`requireInteraction`), vibram num padrão mais longo e trazem um botão **Entrar**.
Cada tipo de aviso tem a **sua** tag (`puxada-<codigo>`, `horario-<codigo>`,
`agenda-<codigo>`…): o service worker usava uma tag fixa, então o aviso da sala
substituía o lembrete diário na bandeja e um sobre o outro saía calado. Som próprio
o web push não permite — vibração e permanência na tela é o que há.

**Condução agendada.** "Vou puxar às 20h" cria uma marcação da pessoa (`Agenda`),
e o grupo recebe o aviso pouco antes. O cliente manda o instante em UTC, porque é ele
que sabe o fuso. Duas conduções a menos de 30 min uma da outra na mesma sala são
recusadas, e cada um marca no máximo três.

**Pular a vez.** "Hoje não vou poder" grava um `Pulo` do dia e a rotação segue para o
**próximo da ordem** — não um sorteio, o vizinho. A marcação automática de quem pulou é
apagada, e a do novo puxador nasce na rodada seguinte. Se todos pularem, a vez volta
para o dono original: melhor ele do que ninguém. Dá para voltar atrás no mesmo dia.

**A vez do puxador se marca sozinha.** A rotação já dizia quem puxa hoje, mas isso só
aparecia para quem abrisse a sala. Agora, nas salas com horário combinado, a vez dele
vira uma marcação de verdade (`auto: true`) e **só ele** recebe o aviso ("hoje é sua vez
de puxar"), com o link que já abre conduzindo. O grupo continua recebendo o aviso do
horário na hora cheia — dois pushes para a mesma reza seria barulho.

Por causa disso o cron passou de **1x por hora para 4x** (`5,20,35,50 * * * *`): com
uma hora de passo não existe "aviso pouco antes". Rodar 4x mais não duplica nada —
cada aviso já tinha a sua trava (`enviadaEm` por dia, `avisadaEm` por dia, `semanaEm`
por semana, `muralEm` por mês, `avisadoEm` por marcação). A janela é larga de um lado
e tolerante do outro (20 min antes, 5 min depois) porque o GitHub Actions atrasa; o
texto do aviso se ajusta (`textoDaAgenda`) em vez de prometer um futuro que já passou.

> **O cron é um ponto único de falha, e já falhou em silêncio.** O workflow dependia
> dos secrets `APP_URL` e `CRON_SECRET`; sem o primeiro, o `curl` recebia
> `"/api/cron/notify"`, saía com código 3 e a run falhava sem dizer por quê — e o
> GitHub foi rareando os disparos agendados de um workflow que só falhava. Resultado:
> nenhum push saiu pelo cron. Hoje o job confere os secrets antes e diz o que falta.
> Confira em **Actions → lembrete** se as runs estão verdes; uma fileira de vermelho ali
> significa que **nenhuma** notificação do app está sendo entregue.

**Catch-up oportunista.** O plano grátis da Vercel só tem cron 1x/dia, e o GitHub
Actions atrasa quando quer — um aviso de "começa em 15 min" que sai 40 min depois não
serve. Então **qualquer tela aberta empurra o relógio**: se as rotinas não rodam há
mais de 20 min, elas rodam ali (`catchUp`, em `src/lib/rotinas.ts`). Dois caminhos
chegam nele: a leitura da sala, e o **pulso** (`/api/pulso`) que todo aparelho com o
app aberto manda — este último porque a sala é a tela menos visitada e a home é onde
está o tráfego. O cliente só pulsa de dez em dez minutos por aparelho.

A rodada é **reivindicada numa consulta só** (`INSERT ... ON CONFLICT ... DO UPDATE
WHERE em < limite RETURNING`): era ler-e-depois-escrever, e com o pulso de todo
aparelho batendo no mesmo endpoint dois acessos simultâneos liam o marco velho e
rodavam os dois. Quem perde a corrida não recebe linha de volta e desiste.
O marco fica numa linha de `Execucao` e é reivindicado antes do trabalho, para dois
acessos simultâneos não dispararem a rodada duas vezes. Isto **não substitui** o cron:
se ninguém abrir o app, nada roda. Cobre o atraso, que é o caso comum.

**Resumo semanal.** Domingo às 19h locais, o grupo recebe quantos dias rezou, quanta
gente e quem puxou. Mesma máquina do mural, recorte menor — semana sem reza não
gera aviso.

### Convidar para a condução por link

O push só chega a quem ligou o aviso, e num grupo novo isso é quase ninguém. Então o
puxador tem, na sala e dentro da própria reza, um **"Chamar no WhatsApp"**: um link
`?sala=<codigo>&seguir=1` que abre já seguindo o passo dele. É o caminho que não
depende de permissão de notificação nenhuma.

Esse link circula, então ele chega a quem não é do grupo. A tela acompanha de qualquer
jeito — mas a reza de uma visita não contaria para a sequência nem apareceria para os
outros. Por isso a própria tela de reza pede o nome ali, em um toque, e a pessoa entra
no grupo sem sair do terço.

### O painel da sala

Oito semanas em barras: a altura é quantos dias da semana alguém do grupo rezou (a
linha pontilhada é a semana inteira), e o ponto dourado marca as semanas com terço
puxado em voz. SVG escrito à mão — o app não carrega biblioteca de gráfico para
desenhar oito retângulos, e assim o desenho herda a paleta do tema.

A janela do painel é consultada por data, separada da leitura que alimenta a sequência
e o mural: num grupo grande, dois meses de reza passam das 400 linhas daquela leitura e
as semanas mais antigas sumiriam do gráfico.

### A prévia do convite

O link da sala no WhatsApp aparecia sem nada. Agora `generateMetadata` (em
`grupo/[codigo]/layout.tsx`, porque a página é client) e `opengraph-image.tsx` montam
a prévia com o nome do grupo, a sequência, o horário e o código em destaque — a imagem
*é* o convite. `metadataBase` sai do host da Vercel.

A permissão de notificação é pedida **na própria tela do convite**, antes de entrar,
porque é ali que o aviso do horário faz sentido — quem entra sem ela não receberia
nada, e a sala viraria um grupo silencioso. Quem já é membro e está sem aviso vê um
botão para ligar depois.

O horário se muda com a **chave** da sala, a mesma mecânica da sala de paróquia: só o
hash fica guardado, e a chave aparece uma única vez, na criação.

## Rezar sem olhar

Com "Rezar arrastando" e "Vibração tátil" ligados, o aparelho guia a reza pelo tato:

| Conta | Vibração |
|---|---|
| Ave-Maria | 1 toque curto |
| Pai-Nosso e demais orações | 2 toques |
| Glória / fim da dezena | 3 toques |
| Anúncio do mistério | 1 toque longo |
| Fim da reza | 2 curtos e 1 longo |

Nenhum passo avança em silêncio — `marcaDoPasso` devolve 2 toques para qualquer
tipo que não conheça, então uma devoção nova nunca fica muda por esquecimento.

O iPhone ignora `navigator.vibrate`, então o mesmo ritmo sai em cliques curtos
pelo Web Audio (um "toc" de conta de madeira). O app liga isso sozinho em
aparelho que não vibra; dá para alternar em Ajustes. O iOS só libera áudio
dentro de um gesto, então `destravarSom()` é chamado no primeiro toque.

## Acessibilidade

O público do app tende a ser mais velho, então isso não é detalhe:

- **Tamanho da letra** em três níveis (Ajustes → Leitura), que cresce título,
  contador, meditações e os cards da tela inicial
- **Tema claro** para quem reza de dia ou enxerga mal no escuro
- **Modo família** com letra enorme, para rezar em voz alta ou projetar na TV
- **Rezar sem olhar** pelo tato ou pelo som, descrito acima

## Marcos e histórico

Cada reza concluída grava uma linha em `terco_registro` (data, devoção,
Ave-Marias). Dali saem o total de Ave-Marias de sempre, as devoções mais
rezadas e o próximo marco: 7, 30, 54 (a novena de 54 dias), 100 e 365 dias
seguidos; 1.000, 5.000, 10.000 e 54.000 Ave-Marias. Guarda as últimas 2.000
linhas, o bastante para anos.

## Guardar a caminhada

O app não tem conta, então streak, registro e marcos moram no `localStorage` —
trocar de celular ou limpar o navegador apagava tudo. `/backup` resolve de dois jeitos:

- **Código de 10 letras** (precisa de banco): sobe dias rezados, registro e ajustes. Códigos antigos de 6 continuam resgatáveis, e são trocados por um de 10 no primeiro uso.
  **Intenção escrita à mão não sobe.** É texto pessoal sobre gente doente e gente que
  morreu; isso fica no aparelho. Quem quiser levar tudo usa o arquivo.
- **Arquivo JSON** (sem banco, offline): leva tudo, intenções incluídas, e fica com a
  pessoa.

Restaurar **junta, não substitui**: quem resgata num aparelho que já rezou não perde
o que fez ali. Dia repetido não conta duas vezes e registro repetido cai pela chave
`data|devoção|Ave-Marias`. O pacote passa por `validar()` antes de ser aplicado, porque
um JSON editado à mão não pode corromper o histórico — campo torto é descartado, item
por item, em vez de derrubar o pacote inteiro.

## A corrente e o modo família

O modo família põe a tela na TV, com letra enorme, e muitas vezes é a criança que lê em
voz alta. O pedido de um estranho não entra aí por padrão: com `familia` ligado a corrente
fica escondida, a menos que a pessoa ligue **"Mostrar no modo família"** em Ajustes. A
regra mora num lugar só, `mostraCorrente(cfg)` em `src/lib/store.ts`, usada pela busca e
pela renderização — ligar o modo família no meio da reza esconde o pedido que já tinha
sido sorteado. As intenções por dezena, que são da própria pessoa, continuam aparecendo.

## Como a sala fica em tempo real

Cada escrita na sala (ping de quem reza, troca da intenção) dispara um `pg_notify`, e o
stream de eventos fica em `LISTEN` numa conexão direta. A tela muda no instante do ping,
sem ninguém consultar o banco à toa.

Três detalhes que decidem se isso funciona:

1. **O pooler não aceita `LISTEN`.** O PgBouncer do Neon roda em transaction mode. Por
   isso `urlParaEscuta()` só devolve `DATABASE_URL_UNPOOLED` / `DIRECT_URL`, ou uma
   `DATABASE_URL` que não seja de pooler. Sem nenhuma delas, o SSE volta ao laço de 2s —
   o recurso degrada, não quebra. `NOTIFY` continua saindo pelo pooler normalmente,
   porque vai dentro da transação que já estava sendo escrita.
2. **Presença expira pelo relógio.** Quando alguém fecha o app, ninguém escreve nada e
   nenhum `NOTIFY` sai, mas o número de pessoas rezando muda assim que passam os 60s.
   Por isso o laço continua existindo, só que a cada 15s em vez de 2s.
3. **Sala cheia manda aviso demais.** Dez pessoas rezando são dez pings por ciclo. Cada
   aviso vira no máximo uma leitura a cada 1,5s (`DEBOUNCE`), então o teto é o mesmo do
   laço antigo e o caso comum — sala parada — custa quase nada.

## A sua hora

Cada reza concluída grava a hora local em `Registro.h`. Com cinco rezas e pelo menos
40% delas na mesma hora, `horaPreferida()` responde — e aí "Sua caminhada" mostra o
horário e o lembrete oferece usá-lo, em vez de a pessoa escolher no chute. Sem lastro,
não responde nada: metade das rezas espalhadas não é padrão.

## Arte sacra

Uma obra por mistério, em `src/lib/arte.ts` — todas anteriores a 1900, de autor morto
há mais de um século. As imagens **não estão no repo**: `npm run arte` busca cada uma no
Wikimedia Commons pelo título e pelo autor (não por nome de arquivo, que muda), redimensiona
com ImageMagick e salva em `public/arte/<conjunto>-<n>.jpg`. `--simular` lista o que seria
baixado, com a licença e a página de cada arquivo.

**Confira antes de comitar.** A busca pode trazer outra obra de mesmo nome, e a
fotografia de um quadro em domínio público às vezes tem licença própria. Sem arquivo
nenhum, `Arte.tsx` some sozinha e a tela fica como era.

## Faxina

`Presenca` ganha uma linha por pessoa por sala e nada apagava nada. A limpeza roda junto
do cron do lembrete, antes da checagem do VAPID (para rodar mesmo num deploy sem push):
apaga presença vista há mais de 1 dia (a janela é de 60s) e pedido com mais de 90 dias (a
corrente só sorteia os últimos 30). As denúncias saem junto, por `onDelete: Cascade`.
Para disparar na mão: `GET /api/cron/limpar` com o mesmo `CRON_SECRET`.

## Moderação da corrente de intenções

O texto de um estranho aparece na tela de quem está rezando, inclusive de
crianças no modo família, então o pedido passa por três camadas:

1. **Filtro automático** (`src/lib/moderacao.ts`), rodado no servidor e também
   no cliente para avisar antes de enviar: recusa links, e-mail, telefone, CPF
   ou CEP, pedido de dinheiro ou PIX, caixa alta, caracteres repetidos, texto
   curto demais e uma lista de termos ofensivos, com acentos normalizados para
   que `MÉRDA` não passe.
2. **Limite de volume**: três pedidos por pessoa por dia, e os pedidos expiram
   em 30 dias.
3. **Denúncia**: quem recebe o pedido tem um botão ⚑ ao lado dele. Uma denúncia
   por pessoa; com três, o pedido sai de circulação sozinho. Um pedido com
   `revisada = true` (conferido por um humano) não cai por denúncia.

`npm test` cobre o filtro com 32 testes, entre eles **10 pedidos legítimos que precisam
passar** — um filtro que recusa "pela saúde da minha mãe" é pior que não ter filtro.

Foi esse teste que pegou um bug real: o termo bloqueado `cu` era comparado por
prefixo (`plano.includes(" cu")`), então **"pela cura da minha mãe" e "pelo cuidado dos
meus filhos" eram recusados**. Agora termo de uma palavra bate por palavra inteira e
termo com espaço bate por trecho. No mesmo passo, `conta` e `banco` saíram do filtro de
dinheiro (recusavam "pela conta do hospital"); ficaram `conta bancária` e `agência
bancária`.

### Tela de moderação

`/admin` lista os pedidos denunciados, ativos ou removidos, com três ações:

- **Aprovar** — volta a circular e fica imune a novas denúncias (`revisada`)
- **Remover** — sai de circulação
- **Restaurar** — volta a circular e zera as denúncias

Lista também as **salas fixas de paróquia**, com a intenção do dia e quando foi trocada.
Como só o hash da chave fica guardado, perder a chave não tem volta pelo caminho normal —
o botão **"Gerar chave nova"** é a única recuperação. A chave nova aparece uma vez só e a
anterior para de valer na mesma hora.

Mostra também os números do momento: pedidos ativos, denunciados sem revisar,
aparelhos com lembrete ligado, salas criadas e quantas pessoas estão rezando
neste minuto.

A autenticação é por `ADMIN_SECRET` no header `x-admin-key`, comparado em tempo
constante (`timingSafeEqual`). **Sem essa variável, `/admin` e `/api/admin`
ficam desligados** e respondem 503 — um deploy esquecido não expõe nada.
`robots.txt` bloqueia `/admin` e `/api/`.

## O convite de instalação

`beforeinstallprompt` dispara **antes** do React hidratar. Um listener dentro de
`useEffect` chega tarde, o evento se perde e o convite nunca aparece — foi
exatamente o que aconteceu no primeiro deploy. Por isso o evento é capturado
por um script inline no `<head>` (`layout.tsx`), que o guarda em `window.__bip`
e avisa a página por um evento próprio.

Quando mesmo assim não houver evento (Firefox, Samsung Internet, um Chrome que
já instalou o app antes), o card continua aparecendo com o passo a passo manual
em vez de sumir calado. No iPhone ele já nasce assim, porque o Safari não
oferece instalação programática.

"Agora não" esconde o card, mas **não fecha a porta**: a mesma instalação fica
em Ajustes → Aplicativo, que ignora o dispensado e mostra "App instalado ✓"
quando já estiver. A lógica mora em `src/hooks/useInstalar.ts`, usada pelo card
e por Ajustes.

## Tutorial

Dois tours com destaque (spotlight): um na tela inicial, com 9 passos, e um na
tela de oração, com 5. Abrem sozinhos na primeira visita de cada tela e ficam
guardados em `terco_tour_inicio` e `terco_tour_rezo`. Para rever:
Ajustes → Aplicativo → "Ver o tutorial de novo".

O recorte é um `box-shadow: 0 0 0 9999px` sobre o retângulo do alvo, então não
há máscara nem canvas; o balão vai abaixo ou acima conforme couber na tela.
Antes de começar, o tour descarta os passos cujo alvo não existe — os cards
sazonais, por exemplo, só aparecem no tempo certo, e o passo sobre eles some
junto, sem buraco na contagem.

Alvos são marcados com `data-tour="..."`. Setas, Enter e Esc funcionam.

## Decisões e limitações conhecidas

- **Áudio**: por padrão usa a voz do aparelho (`speechSynthesis`). No Android soa bem;
  no iOS a voz pt-BR é mais pobre. Para voz real, basta colocar MP3 em `public/audio/`
  com os nomes listados em `public/audio/LEIAME.md` — o app passa a usar o arquivo
  sozinho e volta ao TTS no que faltar. Gravar só `ave-guia.mp3` e `pai-guia.mp3`
  já cobre quase todo o terço.

  Para não gravar os 19 arquivos na mão, `npm run vozes -- --voz=familia` sintetiza todos
  a partir dos próprios textos de `oracoes.ts` com um TTS **local** (piper, espeak-ng ou
  `say` no macOS) e grava em `public/audio/familia/`. Use `--simular` para ver o plano sem
  gerar nada. Gerar no build da Vercel não é opção: lá não há TTS instalado nem rede
  liberada para baixar um. O resultado é sintético — serve de ponto de partida, não
  substitui gravar de verdade.
- **Fontes**: carregadas via `<link>` do Google Fonts em vez de `next/font`, para o
  build não depender de rede. Para offline perfeito, faça self-host com `next/font/local`.
- **Prisma lazy**: o client é criado sob demanda (`db()`), nunca na carga do módulo,
  para que um deploy sem banco não derrube o app.
- **Grupo**: presença anônima (id aleatório no aparelho), janela de 60s. A tela da sala
  acompanha por **SSE** (`/api/grupo/[codigo]/eventos`). O plano Hobby corta a função em
  60s, então o stream se encerra sozinho aos 50s e o `EventSource` reconecta — 1 requisição
  por minuto em vez de 6. Depois de duas falhas seguidas o cliente cai para o polling de
  10s de antes, então navegador sem `EventSource` ou proxy que corta o stream continuam
  funcionando.
- **Evangelho do dia**: vem de uma API pública de liturgia e mostra apenas um trecho
  curto com a referência, em cache de 1h.
- `npm audit` acusa 4 vulnerabilidades **high** em dependências do CLI do Prisma
  (`effect`, `deepmerge-ts`), sem correção publicada ainda. São `devDependencies`,
  não entram no bundle de produção.

## Próximos passos sugeridos

1. Gravar os MP3 de `public/audio/` com voz de verdade (maior ganho de todos — a
   estrutura e o `npm run vozes` já estão prontos)
2. **Espanhol**: o app é quase todo texto em `oracoes.ts`; é o maior salto de
   alcance por esforço que existe aqui
3. Freio de tentativas no banco: hoje é um `Map` na memória da instância e, em
   serverless, cada lambda tem o seu contador
4. Gravador de voz dentro do app, para a pessoa gravar a voz da mãe ou da avó sem
   passar por ffmpeg e commit
5. `/api/liturgia` como feed público (JSON + ICS) para paróquias e outros apps
