# Áudio gravado

Cada **voz** é uma pasta aqui dentro. O app lista as vozes em Ajustes e usa a
escolhida; onde faltar arquivo, ele volta sozinho para o TTS do aparelho.

```
public/audio/
  familia/    ← sua voz, a da sua mãe, a da sua avó
  padre/      ← outra voz
```

Para criar uma voz nova, crie a pasta e acrescente uma entrada em `VOZES`
(`src/lib/audio.ts`).

## Nomes dos arquivos (dentro de cada pasta)

No modo dueto o app toca só o `-guia` e silencia para você responder.
Com o dueto desligado, toca `-guia` e depois `-resp`.

| Arquivo | Conteúdo |
|---|---|
| `ave-guia.mp3` | "Ave Maria, cheia de graça... do vosso ventre, Jesus." |
| `ave-resp.mp3` | "Santa Maria, Mãe de Deus... da nossa morte. Amém." |
| `pai-guia.mp3` | "Pai nosso que estais nos céus... assim na terra como no céu." |
| `pai-resp.mp3` | "O pão nosso de cada dia... livrai-nos do mal. Amém." |
| `gloria-guia.mp3` / `gloria-resp.mp3` | Glória ao Pai |
| `sinal-guia.mp3` | Sinal da Cruz |
| `credo-guia.mp3` | Creio |
| `fatima-guia.mp3` | Ó meu Jesus |
| `salve-guia.mp3` | Salve Rainha |
| `eternoPai-guia.mp3` | Eterno Pai (Misericórdia) |
| `paixao-guia.mp3` / `paixao-resp.mp3` | Pela sua dolorosa Paixão |
| `santoDeus-guia.mp3` / `santoDeus-resp.mp3` | Santo Deus |
| `angelusOra-guia.mp3` | Oração final do Angelus |
| `contricao-guia.mp3` / `entrega-guia.mp3` / `anjo-guia.mp3` | Oração da Noite |

**Prioridade:** grave primeiro `ave-guia.mp3` e `pai-guia.mp3`. Só esses dois
cobrem 59 das 80 etapas do terço.

**Dica:** mono, 64–96 kbps. A pasta inteira fica abaixo de 2 MB e entra no cache
do service worker, funcionando offline.

A voz só aparece na lista de Ajustes se existir `ave-guia.mp3` dentro dela.
