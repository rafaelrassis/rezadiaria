/**
 * Baixa do Wikimedia Commons uma obra por mistério, em domínio público.
 *
 *   node --experimental-strip-types scripts/baixar-arte.mjs --simular
 *   node --experimental-strip-types scripts/baixar-arte.mjs
 *   node --experimental-strip-types scripts/baixar-arte.mjs --conj=gozosos
 *
 * Busca pelo título e pelo autor (não por nome de arquivo fixo, que muda),
 * pega o primeiro resultado e salva como public/arte/<conjunto>-<n>.jpg.
 *
 * CONFIRA cada imagem antes de comitar: a busca pode trazer outra obra de
 * mesmo nome, e a foto de um quadro em domínio público às vezes tem licença
 * própria. O script imprime a página de cada arquivo para você conferir.
 */
import { mkdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { ARTE } from "../src/lib/arte.ts";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n, d) => {
  const a = process.argv.find((x) => x.startsWith(`--${n}=`));
  return a ? a.slice(n.length + 3) : d;
};
const simular = process.argv.includes("--simular");
const sóConj = arg("conj", "");
const LARGURA = Number(arg("largura", "1200"));
const API = "https://commons.wikimedia.org/w/api.php";
const UA = "RezaDiaria/1.0 (https://rezadiaria.vercel.app)";

const temMagick = spawnSync("which", ["magick"]).status === 0;
const temConvert = spawnSync("which", ["convert"]).status === 0;

async function buscar(obra) {
  const u = new URL(API);
  u.search = new URLSearchParams({
    action: "query", format: "json", origin: "*",
    generator: "search", gsrnamespace: "6", gsrlimit: "1",
    gsrsearch: `${obra.titulo} ${obra.autor} filetype:bitmap`,
    prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: String(LARGURA),
  }).toString();

  const r = await fetch(u, { headers: { "user-agent": UA } });
  if (!r.ok) throw new Error(`busca HTTP ${r.status}`);
  const j = await r.json();
  const pag = Object.values(j?.query?.pages ?? {})[0];
  const info = pag?.imageinfo?.[0];
  if (!info) return null;
  return {
    url: info.thumburl ?? info.url,
    pagina: info.descriptionurl,
    licenca: info.extmetadata?.LicenseShortName?.value ?? "?",
  };
}

const conjuntos = Object.keys(ARTE).filter((c) => !sóConj || c === sóConj);
const destino = join(raiz, "public", "arte");
if (!simular) mkdirSync(destino, { recursive: true });

let ok = 0, falhas = 0;
for (const conj of conjuntos) {
  for (const [k, obra] of ARTE[conj].entries()) {
    const nome = `${conj}-${k + 1}.jpg`;
    try {
      const achado = await buscar(obra);
      if (!achado) { console.log(`  ? ${nome.padEnd(20)} nada encontrado para "${obra.titulo}"`); falhas++; continue; }
      if (simular) {
        console.log(`  · ${nome.padEnd(20)} ${obra.titulo} — ${obra.autor}\n      licença: ${achado.licenca}\n      ${achado.pagina}`);
        ok++; continue;
      }
      const res = await fetch(achado.url, { headers: { "user-agent": UA } });
      if (!res.ok) throw new Error(`download HTTP ${res.status}`);
      const arq = join(destino, nome);
      writeFileSync(arq, Buffer.from(await res.arrayBuffer()));
      // reencoda para caber no celular; sem ImageMagick, fica o original
      if (temMagick || temConvert) {
        const bin = temMagick ? "magick" : "convert";
        execFileSync(bin, [arq, "-resize", `${LARGURA}x>`, "-quality", "82", "-strip", arq]);
      }
      console.log(`  ✓ ${nome.padEnd(20)} ${Math.round(statSync(arq).size / 1024)} kB · ${achado.licenca}\n      ${achado.pagina}`);
      ok++;
    } catch (e) {
      console.error(`  × ${nome.padEnd(20)} ${e.message}`);
      falhas++;
    }
    await new Promise((r) => setTimeout(r, 300)); // educado com a API
  }
}

console.log(`\n${ok} ok · ${falhas} falha(s)`);
if (!simular && ok) {
  console.log("Abra cada página acima e confira a licença antes de comitar.");
  if (!temMagick && !temConvert) console.log("Sem ImageMagick: as imagens ficaram no tamanho original. sudo apt install imagemagick");
}
