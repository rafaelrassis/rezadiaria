# Áudio gravado

Coloque os MP3 aqui e o app passa a usar a voz real no lugar do TTS do aparelho,
automaticamente. Nenhum código muda. Se um arquivo não existir, aquela oração
continua no TTS — dá para gravar aos poucos.

## Nomes esperados

No modo dueto o app toca só o `-guia` e silencia para você responder.
Com o dueto desligado, toca `-guia` e depois `-resp`.

| Arquivo | Conteúdo |
|---|---|
| `ave-guia.mp3` | "Ave Maria, cheia de graça... do vosso ventre, Jesus." |
| `ave-resp.mp3` | "Santa Maria, Mãe de Deus... da nossa morte. Amém." |
| `pai-guia.mp3` | "Pai nosso que estais nos céus... assim na terra como no céu." |
| `pai-resp.mp3` | "O pão nosso de cada dia... livrai-nos do mal. Amém." |
| `gloria-guia.mp3` | "Glória ao Pai, ao Filho e ao Espírito Santo." |
| `gloria-resp.mp3` | "Como era no princípio, agora e sempre. Amém." |
| `sinal-guia.mp3` | Sinal da Cruz |
| `credo-guia.mp3` | Creio |
| `fatima-guia.mp3` | Ó meu Jesus |
| `salve-guia.mp3` | Salve Rainha |
| `eternoPai-guia.mp3` | Eterno Pai (Misericórdia) |
| `paixao-guia.mp3` / `paixao-resp.mp3` | Pela sua dolorosa Paixão |
| `santoDeus-guia.mp3` / `santoDeus-resp.mp3` | Santo Deus |
| `angelusOra-guia.mp3` | Oração final do Angelus |

**Prioridade:** grave primeiro `ave-guia` e `pai-guia`. Só esses dois já cobrem
quase todo o terço (53 Ave-Marias + 6 Pai-Nossos).

**Dica:** grave em mono, 64–96 kbps. O conjunto inteiro fica abaixo de 2 MB e
entra no cache do service worker para funcionar offline.
