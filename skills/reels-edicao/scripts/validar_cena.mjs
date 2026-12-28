#!/usr/bin/env node
// Valida cenas 2.5D para Remotion.
// Uso: node scripts/validate_scene.mjs <arquivo-ou-pasta> [...]
//
// ERROS (quebram o render ou o determinismo):
//   CSS animation/transition/@keyframes, classes animate-* do Tailwind,
//   setTimeout/setInterval/requestAnimationFrame, Math.random, Date.now,
//   performance.now, useFrame do react-three-fiber.
// AVISOS (qualidade):
//   <img>/<video>/<audio> HTML puro (use Img/OffthreadVideo/Audio do Remotion),
//   background-image com url() (não espera carregar), cena com < 3 DepthLayer,
//   uso de top/left/width/height animados por frame (prefira transform).
import fs from "node:fs";
import path from "node:path";

const RULES = [
  { level: "erro", re: /\banimation\s*:/, msg: "CSS animation não é guiada pelo frame (use useCurrentFrame + interpolate/spring)" },
  { level: "erro", re: /\banimation(Name|Duration|Delay|IterationCount|TimingFunction)\s*:/, msg: "propriedade de CSS animation" },
  { level: "erro", re: /\btransition\s*:/, msg: "CSS transition não renderiza no Remotion" },
  { level: "erro", re: /@keyframes/, msg: "@keyframes não renderiza no Remotion" },
  { level: "erro", re: /className=["'`][^"'`]*\banimate-[a-z]/, msg: "classe animate-* do Tailwind" },
  { level: "erro", re: /\bset(Timeout|Interval)\s*\(/, msg: "timer dirige animação por tempo real, não por frame" },
  { level: "erro", re: /\brequestAnimationFrame\s*\(/, msg: "requestAnimationFrame dirige animação por tempo real" },
  { level: "erro", re: /\bMath\.random\s*\(/, msg: "Math.random não é determinístico (use random(seed) do remotion)" },
  { level: "erro", re: /\bDate\.now\s*\(|\bnew Date\s*\(\s*\)/, msg: "relógio real muda entre frames/renders" },
  { level: "erro", re: /\bperformance\.now\s*\(/, msg: "relógio real muda entre frames/renders" },
  { level: "erro", re: /\buseFrame\s*\(/, msg: "useFrame do react-three-fiber é proibido (use useCurrentFrame)" },
  { level: "aviso", re: /<img[\s>]/, msg: "use <Img> do remotion (espera a imagem carregar)" },
  { level: "aviso", re: /<video[\s>]/, msg: "use <OffthreadVideo> ou <Video> do remotion" },
  { level: "aviso", re: /<audio[\s>]/, msg: "use <Audio> do remotion" },
  { level: "aviso", re: /backgroundImage\s*:\s*[`"']?\s*url\(/, msg: "background-image com url() não espera carregar (risco de frame vazio); use <Img>" },
  { level: "aviso", re: /\b(top|left|width|height)\s*:\s*interpolate\(/, msg: "animar layout é mais lento e treme; prefira transform" },
];

const exts = new Set([".tsx", ".ts", ".jsx", ".js", ".css"]);

const collect = (p) => {
  const st = fs.statSync(p);
  if (st.isFile()) return exts.has(path.extname(p)) ? [p] : [];
  return fs
    .readdirSync(p)
    .filter((n) => n !== "node_modules" && !n.startsWith("."))
    .flatMap((n) => collect(path.join(p, n)));
};

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log("Uso: node validate_scene.mjs <arquivo-ou-pasta> [...]");
  process.exit(2);
}

let errors = 0;
let warnings = 0;
for (const file of args.flatMap(collect)) {
  const src = fs.readFileSync(file, "utf8");
  const lines = src.split("\n");
  const findings = [];
  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("*") || trimmed.startsWith("/*")) return;
    for (const r of RULES) {
      if (r.re.test(line)) findings.push({ ...r, line: i + 1, text: trimmed.slice(0, 100) });
    }
  });
  // No topo do arquivo a marca ainda não carregou: `tema` ali devolve a cor padrão, não a da pessoa.
  lines.forEach((line, i) => {
    if (/^(export\s+)?(const|let|var)\s[^=]+=(?!.*=>).*\btema\.\w/.test(line))
      findings.push({ level: "erro", line: i + 1, msg: "`tema` lido no topo do arquivo pega a cor padrão, não a da marca: leia dentro do componente", text: line.trim().slice(0, 100) });
  });
  // Cena com Stage25D deve ter pelo menos 3 camadas de profundidade.
  const stages = (src.match(/<Stage25D\b/g) || []).length;
  const layers = (src.match(/<DepthLayer\b/g) || []).length;
  if (stages > 0 && layers < 3 * stages) {
    findings.push({
      level: "aviso",
      line: 0,
      msg: `${stages} Stage25D com só ${layers} DepthLayer (mínimo 3 por cena para ler como profundidade)`,
      text: "",
    });
  }
  // Cena com cara de primeira versão: vale para a cena da peça, não para as peças do kit. Ver references/qualidade.md
  if (/export default/.test(src) && !/@kit\/3d|Canvas/.test(src)) {
    const conta = (re) => (src.match(re) || []).length;
    const pergunta = (msg) => findings.push({ level: "aviso", line: 0, msg, text: "" });
    const midia = /<(Img|OffthreadVideo|Video|Lottie|Recorte)\b|mundo\.Recorte/.test(src);
    const formas = conta(/<(path|circle|ellipse|polygon|line|rect)\b/g) + 6 * conta(/<(Celular|Icone)\b/g);
    if (!midia && formas < 8) pergunta(`só ${formas} formas desenhadas: é escolha, ou o objeto ainda está em rascunho?`);
    if (!/<(\w+\.)?(Mundo|Camera|CameraMotionBlur)\b|Stage25D|scale\(\$\{|scale:/.test(src)) pergunta("a câmera não se move e nada se aproxima: é escolha?");
    if (new Set(src.match(/\b\w+Em\b(?=\??\s*[:=,}])/g) || []).size < 1) pergunta("nenhum momento preso à fala (propriedade ...Em): a cena reage a alguma palavra?");
  }
  if (findings.length === 0) continue;
  console.log(`\n${file}`);
  for (const f of findings) {
    const tag = f.level === "erro" ? "ERRO " : "AVISO";
    console.log(`  ${tag} ${f.line ? `l.${f.line}` : ""}  ${f.msg}${f.text ? `\n         ${f.text}` : ""}`);
    if (f.level === "erro") errors++;
    else warnings++;
  }
}
console.log(`\n${errors} erro(s), ${warnings} aviso(s).`);
process.exit(errors > 0 ? 1 : 0);
