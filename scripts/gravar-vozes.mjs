/**
 * Gera os MP3 de uma voz a partir dos textos das orações, com um TTS local.
 *
 * Por que local e não no build: a Vercel não tem TTS instalado e o build não
 * tem rede liberada, então gerar na nuvem não é opção. Aqui você roda uma vez,
 * ouve, e comita os arquivos — o app passa a funcionar offline com voz de
 * verdade e só cai no TTS do aparelho no que faltar.
 *
 *   node --experimental-strip-types scripts/gravar-vozes.mjs --voz=familia
 *   node --experimental-strip-types scripts/gravar-vozes.mjs --voz=familia --so=ave,pai
 *   node --experimental-strip-types scripts/gravar-vozes.mjs --simular
 *
 * Motores aceitos, nesta ordem: piper (melhor), espeak-ng, say (macOS).
 *   sudo apt install espeak-ng ffmpeg
 *   piper: https://github.com/rhasspy/piper  (modelo pt_BR-faber-medium)
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, existsSync, rmSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { O, DUETO } from "../src/lib/oracoes.ts";
import { GRAVAVEIS } from "../src/lib/audio.ts";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n, d) => {
  const a = process.argv.find((x) => x.startsWith(`--${n}=`));
  return a ? a.slice(n.length + 3) : d;
};
const simular = process.argv.includes("--simular");
const voz = arg("voz", "familia");
const so = arg("so", "");
const vozPiper = arg("piper-modelo", process.env.PIPER_MODELO ?? "");
const vozEspeak = arg("espeak-voz", "pt-br");

const tem = (bin) => spawnSync("which", [bin]).status === 0;

/** Lista de { arquivo, texto } de tudo que precisa ser gerado. */
function plano() {
  const chaves = so ? so.split(",").map((x) => x.trim()).filter(Boolean) : [...GRAVAVEIS];
  const out = [];
  for (const k of chaves) {
    if (!GRAVAVEIS.has(k)) { console.warn(`! "${k}" não está em GRAVAVEIS — ignorado`); continue; }
    const [guia, resp] = DUETO[k] ?? [O[k] ?? "", ""];
    if (guia) out.push({ arquivo: `${k}-guia.mp3`, texto: guia });
    if (resp) out.push({ arquivo: `${k}-resp.mp3`, texto: resp });
  }
  return out;
}

function motor() {
  if (tem("piper") && vozPiper) return "piper";
  if (tem("espeak-ng")) return "espeak-ng";
  if (process.platform === "darwin" && tem("say")) return "say";
  return null;
}

function sintetizar(m, texto, wav) {
  if (m === "piper") {
    execFileSync("piper", ["--model", vozPiper, "--output_file", wav], { input: texto });
  } else if (m === "espeak-ng") {
    execFileSync("espeak-ng", ["-v", vozEspeak, "-s", "145", "-p", "45", "-w", wav, texto]);
  } else {
    const aiff = wav.replace(/\.wav$/, ".aiff");
    execFileSync("say", ["-v", "Luciana", "-o", aiff, texto]);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", aiff, wav]);
    rmSync(aiff, { force: true });
  }
}

const itens = plano();

if (simular) {
  console.log(`Voz "${voz}" — ${itens.length} arquivos em public/audio/${voz}/\n`);
  for (const i of itens) {
    const n = i.texto.length;
    console.log(`  ${i.arquivo.padEnd(20)} ${n.toString().padStart(4)} car.  "${i.texto.slice(0, 54)}${n > 54 ? "…" : ""}"`);
  }
  console.log(`\nMotor disponível: ${motor() ?? "nenhum — instale espeak-ng e ffmpeg"}`);
  process.exit(0);
}

const m = motor();
if (!m) {
  console.error("Nenhum TTS encontrado. Instale um:\n  sudo apt install espeak-ng ffmpeg\nOu use piper com --piper-modelo=pt_BR-faber-medium.onnx");
  process.exit(1);
}
if (!tem("ffmpeg")) { console.error("ffmpeg é necessário para gerar MP3: sudo apt install ffmpeg"); process.exit(1); }

const destino = join(raiz, "public", "audio", voz);
mkdirSync(destino, { recursive: true });
console.log(`Motor: ${m} · voz "${voz}" · ${itens.length} arquivos\n`);

let feitos = 0;
for (const { arquivo, texto } of itens) {
  const mp3 = join(destino, arquivo);
  const wav = join(destino, arquivo.replace(/\.mp3$/, ".wav"));
  try {
    sintetizar(m, texto, wav);
    // mono 64 kbps: a pasta inteira cabe no cache do service worker
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-b:a", "64k", mp3]);
    rmSync(wav, { force: true });
    const kb = Math.round(statSync(mp3).size / 1024);
    console.log(`  ✓ ${arquivo.padEnd(20)} ${kb} kB`);
    feitos++;
  } catch (e) {
    console.error(`  × ${arquivo}: ${e.message?.split("\n")[0] ?? e}`);
  }
}

const temAve = existsSync(join(destino, "ave-guia.mp3"));
console.log(`\n${feitos}/${itens.length} gerados em public/audio/${voz}/`);
console.log(temAve
  ? `A voz "${voz}" já aparece em Ajustes → Voz. Ouça antes de comitar: TTS sintético soa pior que gravação de verdade.`
  : `Falta ave-guia.mp3 — sem ele a voz não aparece na lista de Ajustes.`);
