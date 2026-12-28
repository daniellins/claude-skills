// Renderiza várias cenas com um pacote só. Quem chama é scripts/motion.py:
//   node render.mjs pedido.json
// pedido = {kit, publico, entrada, trabalho, navegador?, gl?, cenas: [{id, props, saida, modo: "opaco"|"alfa"|"verde", quadro?, estilo?}]}
// kit é a pasta com node_modules (~/.reels-kit/motions); o código das cenas fica na skill e na pasta da peça.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const p = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const req = createRequire(path.join(p.kit, 'package.json'));
const importar = async (n) => { const m = await import(pathToFileURL(req.resolve(n)).href); return m.default?.bundle || m.default?.renderMedia ? m.default : m; };
const {bundle} = await importar('@remotion/bundler');
const {selectComposition, renderMedia, renderStill, ensureBrowser} = await importar('@remotion/renderer');

const aqui = path.dirname(fileURLToPath(import.meta.url));
const chromiumOptions = {gl: p.gl ?? (process.platform === 'linux' ? 'swangle' : 'angle')};
// navegador próprio do Remotion; se ele não baixar (rede fechada), o que motion.py achou no computador
let nav = {browserExecutable: p.navegador ?? null, chromeMode: p.modoNavegador ?? 'headless-shell'};
if (!p.navegador) await ensureBrowser({logLevel: 'error'});

const serveUrl = await bundle({
  entryPoint: p.entrada, publicDir: p.publico, rootDir: aqui, outDir: path.join(p.trabalho, 'pacote'), enableCaching: false, ignoreRegisterRootWarning: true,
  webpackOverride: (c) => ({...c, resolve: {...c.resolve, modules: [path.join(p.kit, 'node_modules'), 'node_modules'],
    alias: {...(c.resolve?.alias ?? {}), '@kit$': path.join(aqui, 'src', 'kit.ts'), '@kit': path.join(aqui, 'src')}}}),
});
const medidas = new Set();
for (const c of p.cenas) {
  const inicio = Date.now(), comum = {serveUrl, inputProps: c.props, chromiumOptions, logLevel: 'error', timeoutInMilliseconds: 180000, ...nav,
    onBrowserLog: (l) => { if (l.text.startsWith('{"medida3d"') && !medidas.has(c.saida)) { medidas.add(c.saida); console.log(l.text); } }};
  const composition = await selectComposition({...comum, id: c.id});
  if (c.quadro !== undefined) {
    await renderStill({...comum, composition, output: c.saida, frame: Math.min(c.quadro, composition.durationInFrames - 1), imageFormat: 'png'});
  } else {
    const alfa = c.modo === 'alfa';
    await renderMedia({...comum, composition, outputLocation: c.saida, overwrite: true, imageFormat: alfa ? 'png' : 'jpeg', jpegQuality: 95, colorSpace: 'bt709',
      ...(alfa ? {codec: 'prores', proResProfile: '4444', pixelFormat: 'yuva444p10le'} : {codec: 'h264', crf: c.modo === 'verde' ? 12 : 16, pixelFormat: 'yuv420p'})});
  }
  console.log(JSON.stringify({pronta: c.saida, quadros: composition.durationInFrames, segundos: (Date.now() - inicio) / 1000, estilo: c.quadro === undefined ? c.estilo : undefined}));
}
process.exit(0);
