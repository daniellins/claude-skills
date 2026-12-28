// Pessoas com corpo, esqueleto e movimento captado (Microsoft Rocketbox, MIT; scripts/modelos3d.py baixa).
// O uniforme é pintado na hora com as cores que a cena mandar, sem marca nem patrocinador.
import * as THREE from 'three';
import {random, staticFile} from 'remotion';
import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {tema} from '../tema';
import {CAPTADOS, Captado, Trajeto, carregarCaptado, ehCaptado, noTrajeto, nomeCurto} from './captado';
import {peleViva, soltar, tecido} from './premium';

export type Uniforme = {camisa: string; calcao: string; meias: string; detalhe?: string; listras?: string; numero?: string; corNumero?: string};
/** metros que o corpo anda num ciclo de cada movimento: prende o pé ao chão */
export const PASSADA = {andar: 1.496, trotar: 1.848, correr: 2.357, 'correr-rapido': 3.504} as const;
const MOVIMENTOS = ['correr-rapido', 'correr', 'trotar', 'andar', 'parado', 'agachado', 'comemorar', 'comemorar-2'] as const;
export type Movimento = (typeof MOVIMENTOS)[number] | Captado;
/** adulto: o rosto do próprio atleta. menino-a e menino-b: rostos juvenis, com expressão */
export type Rosto = 'adulto' | 'menino-a' | 'menino-b';
/** de 0 a 1 cada. esforco: testa franzida e dentes cerrados. foco: olhar firme. alegria: sorriso aberto. grito: boca aberta. susto: olhos arregalados */
export type Expressao = {esforco?: number; foco?: number; alegria?: number; grito?: number; susto?: number; piscar?: number};
const FACE: Record<keyof Expressao, Record<string, number>> = {
  esforco: {BrowDownLeft: 0.85, BrowDownRight: 0.85, EyeSquintLeft: 0.6, EyeSquintRight: 0.6, NoseSneerLeft: 0.45, NoseSneerRight: 0.45, MouthStretchLeft: 0.5, MouthStretchRight: 0.5, JawOpen: 0.16, MouthUpperUpLeft: 0.3, MouthUpperUpRight: 0.3},
  foco: {BrowDownLeft: 0.6, BrowDownRight: 0.6, EyeSquintLeft: 0.3, EyeSquintRight: 0.3, MouthPressLeft: 0.35, MouthPressRight: 0.35, JawOpen: 0.05},
  alegria: {MouthSmileLeft: 1.7, MouthSmileRight: 1.7, CheekSquintLeft: 1, CheekSquintRight: 1, EyeSquintLeft: 0.6, EyeSquintRight: 0.6, JawOpen: 0.3, BrowOuterUpLeft: 0.35, BrowOuterUpRight: 0.35, MouthUpperUpLeft: 0.3, MouthUpperUpRight: 0.3},
  grito: {JawOpen: 0.85, MouthLowerDownLeft: 0.4, MouthLowerDownRight: 0.4, MouthUpperUpLeft: 0.4, MouthUpperUpRight: 0.4, BrowInnerUp: 0.3, CheekSquintLeft: 0.4, CheekSquintRight: 0.4},
  susto: {EyeWideLeft: 0.9, EyeWideRight: 0.9, BrowInnerUp: 0.9, BrowOuterUpLeft: 0.6, BrowOuterUpRight: 0.6, JawOpen: 0.25},
  piscar: {EyeBlinkLeft: 1, EyeBlinkRight: 1},
};
const FORMAS = [...new Set(Object.values(FACE).flatMap((x) => Object.keys(x)))];

const vazio = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const carregador = () => { const m = new THREE.LoadingManager(); m.setURLModifier((u) => (/\.(tga|png|jpe?g|bmp|dds)$/i.test(u) ? vazio : u)); return new FBXLoader(m); };   // as texturas do FBX não são usadas
const imagem = (src: string) => new Promise<HTMLImageElement>((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error(`não achei ${src}. Rode scripts/modelos3d.py`)); i.src = staticFile(`3d/${src}`); });
const textura = (i: HTMLImageElement, cor: boolean) => { const t = new THREE.Texture(i); t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; };

const pixels = (i: HTMLImageElement, n: number) => { const k = document.createElement('canvas'); k.width = k.height = n; const c = k.getContext('2d', {willReadFrequently: true})!; c.drawImage(i, 0, 0, n, n); return c.getImageData(0, 0, n, n); };

type Cara = {geo: THREE.BufferGeometry; img: HTMLImageElement; relevo: THREE.Texture; dic: Record<string, number>};
type Base = {modelo: THREE.Group; corpo: HTMLImageElement; mascara: HTMLImageElement; detalhe: HTMLImageElement; relevoCorpo: THREE.Texture; rosto: THREE.Texture; relevoRosto: THREE.Texture; cabelo?: THREE.Texture};
export type Elenco = {/** pele: 1 mantém, menos escurece. jovem: 0 (adulto) a 1 (proporção de 12 anos). Sem `rosto`, jovem acima de 0,5 ganha rosto juvenil. cabelo: cor, só nos juvenis */
  criar: (u: Uniforme, tipo?: 'a' | 'b', pele?: number, jovem?: number, o?: {rosto?: Rosto; cabelo?: string; /** pessoa pequena ao fundo: poupa as mechas */ semMechas?: boolean}) => Pessoa; /** todos os que foram criados */ todos: Pessoa[]};

/** cor média de um pedaço da imagem, em 0 a 255 */
const media = (d: Uint8ClampedArray, n: number, x0: number, x1: number, y0: number, y1: number) => { const s = [0, 0, 0]; let q = 0; for (let y = Math.floor(y0 * n); y < y1 * n; y += 3) for (let x = Math.floor(x0 * n); x < x1 * n; x += 3) { const i = (y * n + x) * 4; for (let j = 0; j < 3; j++) s[j] += d[i + j]; q++; } return s.map((v) => v / q); };
/** pele do pescoço de cada rosto juvenil: a do corpo é levada até ela, para não aparecer emenda na gola */
const pescoco = (c: Cara) => { const n = 256; return media(pixels(c.img, n).data, n, 0.42, 0.58, 0.55, 0.62); };
/** o cabelo está pintado no mapa do rosto: troca a cor do que é escuro fora dos olhos e da boca */
const pintarCabelo = (c: Cara, cor: string) => {
  const n = 1024, im = pixels(c.img, n), d = im.data, h = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
  for (let y = 0; y < n * 0.5; y++) for (let x = 0; x < n; x++) { if (x > n * 0.34 && x < n * 0.66 && y > n * 0.2) continue; const i = (y * n + x) * 4, l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2], k = Math.min(1, Math.max(0, (105 - l) / 45)); for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * (1 - k) + Math.min(255, h[j] * (l / 38)) * k; }
  const t = document.createElement('canvas'); t.width = t.height = n; t.getContext('2d')!.putImageData(im, 0, 0); const q = new THREE.CanvasTexture(t); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; return q;
};
/** onde o mapa do rosto é cabelo (0 a 1): escuro e fora dos olhos e da boca */
const ehCabelo = (d: Uint8ClampedArray, n: number, u: number, v: number) => { const x = Math.min(n - 1, Math.max(0, Math.floor(u * n))), y = Math.min(n - 1, Math.max(0, Math.floor((1 - v) * n))); if (y > n * 0.49 || (x > n * 0.34 && x < n * 0.66 && y > n * 0.2)) return 0; const i = (y * n + x) * 4; return Math.min(1, Math.max(0, (100 - (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2])) / 40)); };
/** aspereza do rosto: cabelo fosco, pele média, olho molhado */
const asperezaDoRosto = (c: Cara) => { const n = 512, d = pixels(c.img, n).data, t = document.createElement('canvas'); t.width = t.height = n; const g = t.getContext('2d')!, im = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, h = ehCabelo(d, n, (x + 0.5) / n, 1 - (y + 0.5) / n), olho = Math.hypot(x / n - 0.262, y / n - 0.93) < 0.08; im.data[i] = im.data[i + 1] = im.data[i + 2] = olho ? 28 : 140 + 110 * h; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const q = new THREE.CanvasTexture(t); q.colorSpace = THREE.NoColorSpace; return q; };
/** Mechas curtas plantadas no couro cabeludo, penteadas do redemoinho para fora: tira a cabeça do aspecto de capacete. Ficam presas ao osso da cabeça */
const mechas = (c: Cara, dePe: THREE.Matrix4, inversa: THREE.Matrix4, cor: string, n: number) => {
  // a malha vem deitada; dePe a levanta, que é como o osso a espera
  const p = c.geo.attributes.position.clone().applyMatrix4(dePe), uv = c.geo.attributes.uv, N = c.geo.attributes.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(dePe)), m = 512, d = pixels(c.img, m).data, tri: number[] = [], soma: number[] = []; let area = 0, topo = -1e9;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), X = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) { const u = (uv.getX(i) + uv.getX(i + 1) + uv.getX(i + 2)) / 3, v = (uv.getY(i) + uv.getY(i + 1) + uv.getY(i + 2)) / 3; if (ehCabelo(d, m, u, v) < 0.7) continue; A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2); topo = Math.max(topo, A.y); area += X.copy(B).sub(A).cross(C.clone().sub(A)).length(); tri.push(i); soma.push(area); }
  const redemoinho = new THREE.Vector3(1.2, topo - 0.6, -4.5), pos: number[] = [], nor: number[] = [], cr: number[] = [], base = new THREE.Color(cor), q = new THREE.Vector3(), no = new THREE.Vector3(), dir = new THREE.Vector3(), lado = new THREE.Vector3(), nm = new THREE.Matrix3().setFromMatrix4(inversa);
  for (let k = 0; k < n; k++) {
    const s = (a: string, x = 0, y = 1) => x + (y - x) * random(`mecha${a}${k}`), alvo = s('t') * area; let lo = 0, hi = soma.length - 1; while (lo < hi) { const z = (lo + hi) >> 1; if (soma[z] < alvo) lo = z + 1; else hi = z; }
    const i = tri[lo]; let a = s('a'), b = s('b'); if (a + b > 1) { a = 1 - a; b = 1 - b; } const e = 1 - a - b;
    q.set(0, 0, 0).addScaledVector(A.fromBufferAttribute(p, i), e).addScaledVector(B.fromBufferAttribute(p, i + 1), a).addScaledVector(C.fromBufferAttribute(p, i + 2), b); no.set(0, 0, 0).addScaledVector(A.fromBufferAttribute(N, i), e).addScaledVector(B.fromBufferAttribute(N, i + 1), a).addScaledVector(C.fromBufferAttribute(N, i + 2), b).normalize();
    dir.copy(q).sub(redemoinho).add(X.set(s('x', -1.6, 1.6), s('y', -1, 1), s('z', -1.2, 1.6))); if (q.y < topo - 7) dir.y -= 6; dir.addScaledVector(no, -dir.dot(no)).normalize(); lado.crossVectors(no, dir).normalize();
    const alto = Math.min(1, Math.max(0, (q.y - (topo - 11)) / 9)), len = (1.1 + 2.5 * alto) * s('l', 0.7, 1.25), larg = s('w', 0.05, 0.12), ergue = 0.25 + 0.55 * alto * s('e'), tom = s('c', 0.55, 1.6), pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 3; j++) { const f = j / 3; pts.push(q.clone().addScaledVector(dir, len * f).addScaledVector(no, -0.12 + ergue * Math.sin(f * 2.3) - 0.028 * len * len * f * f)); }
    const poe = (v: THREE.Vector3, z: number, f: number) => { const o = v.clone().addScaledVector(lado, z).applyMatrix4(inversa); pos.push(o.x, o.y, o.z); const r = no.clone().addScaledVector(lado, z * 5).addScaledVector(dir, 0.35 * f).applyMatrix3(nm).normalize(); nor.push(r.x, r.y, r.z); const t = tom * (0.45 + 0.75 * f); cr.push(base.r * t, base.g * t, base.b * t); };
    for (let j = 0; j < 3; j++) { const f0 = j / 3, f1 = (j + 1) / 3, w0 = larg * (1 - f0 * f0), w1 = larg * (1 - f1 * f1); poe(pts[j], -w0, f0); poe(pts[j], w0, f0); poe(pts[j + 1], w1, f1); if (j < 2) { poe(pts[j], -w0, f0); poe(pts[j + 1], w1, f1); poe(pts[j + 1], -w1, f1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cr, 3));
  const x = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, side: THREE.DoubleSide, roughness: 0.62})); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; return x;
};
/** Tira a cabeça do corpo juvenil e a deixa pronta para o esqueleto do atleta: na Rocketbox, a criança é o mesmo esqueleto em escala 0,79 */
const cabeca = (m: THREE.Group, atleta: THREE.Group, img: HTMLImageElement, relevo: THREE.Texture): Cara => {
  const pele = (g: THREE.Object3D) => { let s!: THREE.SkinnedMesh; g.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) s = o as THREE.SkinnedMesh; }); return s; }, s = pele(m), a = pele(atleta), g = s.geometry, mats = [s.material].flat() as THREE.Material[];
  const idx: number[] = []; for (const q of g.groups) if (/head/i.test(mats[q.materialIndex ?? 0].name)) for (let i = 0; i < q.count; i++) idx.push(q.start + i);
  const alt = (o: THREE.SkinnedMesh) => new THREE.Matrix4().copy(o.skeleton.boneInverses[o.skeleton.bones.findIndex((b) => nomeCurto(b.name) === 'Neck')]).invert().elements[13], k = alt(a) / alt(s);
  const para = s.skeleton.bones.map((b) => Math.max(0, a.skeleton.bones.findIndex((x) => nomeCurto(x.name) === nomeCurto(b.name)))), fora = new THREE.BufferGeometry();
  const pega = (at: THREE.BufferAttribute, f: (v: number) => number = (v) => v) => { const n = at.itemSize, r = new Float32Array(idx.length * n); idx.forEach((v, i) => { for (let j = 0; j < n; j++) r[i * n + j] = f(at.array[v * n + j]); }); return new THREE.Float32BufferAttribute(r, n); };
  const at = g.attributes as Record<string, THREE.BufferAttribute>;
  fora.setAttribute('position', pega(at.position, (v) => v * k)); fora.setAttribute('normal', pega(at.normal)); fora.setAttribute('uv', pega(at.uv)); fora.setAttribute('skinWeight', pega(at.skinWeight));
  const si = pega(at.skinIndex); fora.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Uint16Array.from(si.array as Float32Array, (v) => para[v]), 4));
  const dic: Record<string, number> = {}, todas = s.morphTargetDictionary ?? {}; fora.morphAttributes.position = []; fora.morphTargetsRelative = true;
  for (const f of FORMAS) { const n = Object.keys(todas).find((x) => new RegExp(`AK_\\d+_${f}$`).test(x)); if (n === undefined) continue; dic[f] = fora.morphAttributes.position.length; fora.morphAttributes.position.push(pega(g.morphAttributes.position[todas[n]] as THREE.BufferAttribute, (v) => v * k)); }
  return {geo: fora, img, relevo, dic};
};

const vestir = (b: Base, u: Uniforme, pele: number, tom?: number[]) => {
  const n = 1024, base = pixels(b.corpo, n), m = pixels(b.mascara, n).data, det = pixels(b.detalhe, n).data, d = base.data, tinge = [pele, pele, pele];
  if (tom) { const s = [0, 0, 0]; let q = 0; for (let i = 0; i < d.length; i += 52) { const l = d[i] + d[i + 1] + d[i + 2]; if (m[i] + m[i + 1] + m[i + 2] < 8 && l > 240 && d[i] - d[i + 2] > 25) { for (let j = 0; j < 3; j++) s[j] += d[i + j]; q++; } } for (let j = 0; j < 3; j++) tinge[j] = (pele * tom[j]) / (s[j] / q); }
  // tecido de verdade nunca chega à cor pura da tela: devolve no máximo uns 70% da luz e perde um pouco de saturação
  const rgb = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; return c.map((v) => (v * 0.86 + l * 0.14) * 0.76 + 5); };
  const [cam, cal, mei, dt] = [u.camisa, u.calcao, u.meias, u.detalhe ?? u.calcao].map(rgb), lis = u.listras ? rgb(u.listras) : null;
  for (let p = 0; p < n * n; p++) {
    const i = p * 4, x = p % n, a = m[i] / 255, c = m[i + 1] / 255, e = m[i + 2] / 255 * (1 - a), k = 1 - det[i] / 255, f = lis && a && x > 330 && x < 694 && Math.floor((x - 330) / 52) % 2 ? lis : cam;
    const pe = Math.max(0, 1 - a - c - e), carne = d[i] - d[i + 2] > 18;
    for (let j = 0; j < 3; j++) { const trama = 0.93 + 0.1 * (((x >> 1) + ((p / n) >> 1)) % 2), pano = (f[j] * a * (1 - c) + cal[j] * c + mei[j] * e) * trama; d[i + j] = pe * d[i + j] * (carne ? tinge[j] : 1) + pano * (1 - k) + dt[j] * k * Math.min(1, a + c); }
  }
  const tela = document.createElement('canvas'); tela.width = tela.height = n; const g = tela.getContext('2d')!; g.putImageData(base, 0, 0);
  if (u.numero) {   // costas: no mapa, o número fica de cabeça para baixo
    g.save(); g.translate(512, 292); g.rotate(Math.PI); g.fillStyle = u.corNumero ?? u.calcao; g.font = '900 172px Marca, Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(u.numero, 0, 0); g.restore();
    g.save(); g.translate(512, 640); g.fillStyle = u.corNumero ?? u.calcao; g.font = '900 74px Marca, Inter, sans-serif'; g.textAlign = 'center'; g.fillText(u.numero, 0, 0); g.restore();
  }
  const t = new THREE.CanvasTexture(tela); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
};

const CICLO = new WeakMap<THREE.AnimationClip, number>();   // em que ponto de cada clipe o pé esquerdo está à frente

export class Pessoa {
  raiz = new THREE.Group(); ossos: Record<string, THREE.Bone> = {}; private mixer: THREE.AnimationMixer; private acoes: Record<string, THREE.AnimationAction> = {}; private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private v = new THREE.Vector3(); private jovem: number; private passo: Record<string, number> = {}; private trajetos: Record<string, Trajeto>; private contato: Record<string, [number, number]> = {}; cara?: THREE.SkinnedMesh; malhas: THREE.SkinnedMesh[] = [];
  constructor(modelo: THREE.Object3D, clipes: Record<string, THREE.AnimationClip>, jovem = 0, trajetos: Record<string, Trajeto> = {}) {
    this.jovem = jovem; this.trajetos = trajetos; modelo.scale.setScalar(0.01 * (1 - 0.15 * jovem)); this.raiz.add(modelo);
    modelo.traverse((o) => { if ((o as THREE.Bone).isBone) this.ossos[o.name.replace(/^Bip01_?/, '').replace(/_/g, ' ') || 'raiz'] = o as THREE.Bone; });
    this.mixer = new THREE.AnimationMixer(modelo);
    // sombra de contato: escurece o chão sob cada pé e some quando ele sobe
    for (const l of ['L', 'R']) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {k: {value: 1}}, vertexShader: 'varying vec2 v; void main(){ v = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 v; uniform float k; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, k * 0.72 * pow(max(0.0, 1.0 - length(v) * 2.0), 1.7)); }'}));
      o.frustumCulled = false; o.renderOrder = 5; const pe = this.ossos[`${l} Foot`], ponta = this.ossos[`${l} Toe0`], a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), um = new THREE.Vector3(1, 1, 1);
      o.onBeforeRender = () => { a.setFromMatrixPosition(pe.matrixWorld); if (ponta) { b.setFromMatrixPosition(ponta.matrixWorld); a.lerp(b, 0.5); } o.material.uniforms.k.value = Math.max(0, 1 - Math.max(0, a.y - 0.05) / 0.34); a.y = 0.042; o.matrixWorld.compose(a, q, um); };
      this.raiz.add(o);
    }
    for (const [n, c] of Object.entries(clipes)) { const a = this.mixer.clipAction(c); a.play(); a.weight = 0; a.enabled = true; this.acoes[n] = a; }
    // acerta o passo entre andar, trotar e correr: sem isso, a mistura de dois movimentos fora de fase junta as pernas e o corpo desliza
    for (const n of Object.keys(PASSADA)) {
      const c = clipes[n]; if (!c) continue;
      if (!CICLO.has(c)) { let s = 0, k = 0; for (let i = 0; i < 24; i++) { this.pose([[n as Movimento, i / 24]]); const d = this.onde('L Foot').z - this.onde('R Foot').z, a = (i / 24) * Math.PI * 2; s += d * Math.sin(a); k += d * Math.cos(a); } CICLO.set(c, Math.atan2(s, k) / (Math.PI * 2)); }
      this.passo[n] = CICLO.get(c)!;
    }
  }
  /** mistura de movimentos: [['correr', fase de 0 a 1, peso], ...]. A fase dá a volta sozinha. */
  pose(lista: [Movimento, number, number?][]) {
    for (const a of Object.values(this.acoes)) a.weight = 0;
    const soma = lista.reduce((s, x) => s + (x[2] ?? 1), 0) || 1;
    for (const [n, fase, p = 1] of lista) { const a = this.acoes[n]; if (!a) throw new Error(`falta '${n}' na lista de carregarElenco (a torcida usa 'parado', 'comemorar' e 'comemorar-2')`); const d = a.getClip().duration; a.enabled = true; a.weight += p / soma; a.time = (((fase % 1) + 1) % 1) * d; }
    this.mixer.update(0);
    if (this.jovem) { const j = this.jovem; this.ossos.Head.scale.setScalar(1 + 0.15 * j); for (const l of ['L', 'R']) { this.ossos[`${l} Clavicle`].scale.setScalar(1 - 0.09 * j); this.ossos[`${l} Hand`].scale.setScalar(1 + 0.05 * j); } }
  }
  /** troca só os braços pelos de outro movimento: correr com os braços da comemoração, por exemplo. Chame depois de pose ou seguir */
  bracos(n: Movimento, fase: number, peso = 1) {
    if (peso <= 0) return;
    const nomes = ['L', 'R'].flatMap((l) => ['Clavicle', 'UpperArm', 'Forearm', 'Hand'].map((x) => `${l} ${x}`)), guarda = Object.values(this.ossos).map((b) => [b, b.quaternion.clone(), b.position.clone()] as const);
    const r = this.raiz.position.clone(); this.pose([[n, fase]]); const alvo = nomes.map((x) => this.ossos[x].quaternion.clone());
    for (const [b, q, p] of guarda) { b.quaternion.copy(q); b.position.copy(p); } this.raiz.position.copy(r); nomes.forEach((x, i) => this.ossos[x].quaternion.slerp(alvo[i], peso));
  }
  /** metros por cm do esqueleto, já com o tamanho que a cena deu à pessoa */
  private get escala() { return 0.01 * (1 - 0.15 * this.jovem) * this.raiz.scale.x; }
  /** por onde o corpo passa num golpe captado. dt: segundos a partir da marca (negativo: antes). `onde`: ponto que o pé ou a mão alcança na marca */
  caminho(n: Captado, dt: number, onde: [number, number], rumo: number): [number, number] {
    if (!this.contato[n]) {   // onde fica o pé (ou a mão), em relação ao corpo, no instante da marca
      const g = Object.values(this.ossos).map((b) => [b, b.quaternion.clone(), b.position.clone()] as const), p = this.raiz.position.clone(), r = this.raiz.rotation.clone(), pai = this.raiz.parent, e = this.raiz.scale.x; pai?.remove(this.raiz);
      this.em(0, 0, 0); this.raiz.scale.setScalar(1); this.pose([[n, this.trajetos[n].marca / this.trajetos[n].duracao]]); const o = this.onde(CAPTADOS[n].osso); this.contato[n] = CAPTADOS[n].osso !== 'Pelvis' ? [o.x, o.z] : [0, 0];
      for (const [b, q, v] of g) { b.quaternion.copy(q); b.position.copy(v); } this.raiz.position.copy(p); this.raiz.rotation.copy(r); this.raiz.scale.setScalar(e); pai?.add(this.raiz);
    }
    const [a, b] = noTrajeto(this.trajetos[n], dt), k = this.escala, e = this.raiz.scale.x, x = a * k - this.contato[n][0] * e, z = b * k - this.contato[n][1] * e, c = Math.cos(rumo), s = Math.sin(rumo);
    return [onde[0] + x * c + z * s, onde[1] - x * s + z * c];
  }
  /** Golpe captado de gente de verdade (chute, arremesso, marcação, freada) por cima do que a pessoa já fazia. Chame depois de `seguir`.
   *  `peso` de 0 a 1 faz a passagem. Devolve onde o corpo ficou */
  golpe(n: Captado, dt: number, onde: [number, number], rumo: number, peso = 1): [number, number] {
    const [x, z] = this.caminho(n, dt, onde, rumo); if (peso <= 0) return [x, z];
    const antes = Object.values(this.ossos).map((b) => [b, b.quaternion.clone(), b.position.clone()] as const), r = this.raiz, p = r.position.clone(), q = r.quaternion.clone(), j = this.trajetos[n];
    this.pose([[n, Math.min(0.9999, Math.max(0, (dt + j.marca) / j.duracao))]]);
    if (peso < 1) for (const [b, a, v] of antes) { b.quaternion.slerp(a, 1 - peso); b.position.lerp(v, 1 - peso); }
    this.em(x, z, rumo); if (peso < 1) { const f = r.quaternion.clone(); r.position.lerp(p, 1 - peso); r.quaternion.copy(f.slerp(q, 1 - peso)); }
    return [x, z];
  }
  /** expressão do rosto juvenil. O rosto adulto não tem expressão: nele, não faz nada */
  expressao(o: Expressao) {
    const c = this.cara; if (!c?.morphTargetInfluences) return; const dic = c.userData.dic as Record<string, number>, v = c.morphTargetInfluences.fill(0);
    for (const [k, forca] of Object.entries(o) as [keyof Expressao, number][]) for (const [f, p] of Object.entries(FACE[k])) if (f in dic) v[dic[f]] = Math.min(Math.max(1, p), v[dic[f]] + p * forca);
  }
  /** duração do movimento em segundos: fase = t / duracao('parado') */
  duracao(n: Movimento) { return this.acoes[n].getClip().duration; }
  em(x: number, z: number, rumo: number, y = 0) { this.raiz.position.set(x, y, z); this.raiz.rotation.set(0, rumo, 0); }
  /** gira um osso por cima do movimento, em torno de um eixo do corpo (x: lado, y: cima, z: frente), em radianos.
   *  Ossos: 'L Thigh', 'R Calf', 'L Foot', 'L UpperArm', 'R Forearm', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'Pelvis' */
  girar(osso: string, eixo: [number, number, number], ang: number) {
    const b = this.ossos[osso]; if (!b || !ang) return;
    this.raiz.updateWorldMatrix(true, false); b.updateWorldMatrix(true, false);
    this.v.set(...eixo).applyQuaternion(this.raiz.getWorldQuaternion(this.q)).applyQuaternion(b.parent!.getWorldQuaternion(this.q2).invert()).normalize();
    b.quaternion.premultiply(this.q.setFromAxisAngle(this.v, ang));
  }
  /** Anda ou corre por um caminho t => [x, z]. Escolhe o movimento pela velocidade, prende o pé ao chão e inclina na curva.
   *  Devolve a velocidade (m/s) e a fase (0: pé esquerdo à frente; 0,5: pé direito à frente). `inicio` muda o pé de saída; `rumo` fixa para onde o corpo olha */
  seguir(f: (t: number) => [number, number], t: number, o: {inicio?: number; rumo?: number; parado?: Movimento} = {}) {
    const e = 0.08, n = Math.max(12, Math.ceil(t * 40)), vel = (s: number) => { const [a, b] = f(Math.max(0, s - e)), [c, d] = f(s + e); return Math.hypot(c - a, d - b) / (s + e - Math.max(0, s - e)); };
    const passada = (v: number) => (v < 2.4 ? 1.496 + (0.352 * Math.max(0, v - 1.4)) : v < 3.07 ? 1.848 + ((v - 2.4) / 0.67) * 0.509 : 2.357 + Math.min(1.4, (v - 3.07) / 2.77) * 1.147);
    let fase = o.inicio ?? 0; for (let i = 0; i < n; i++) { const v0 = vel(((i + 0.5) * t) / n); fase += (v0 * t) / n / passada(v0) / (1 - 0.15 * this.jovem); }
    const v = vel(t), [x, z] = f(t), k = (a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
    const anda = k(0.25, 1), corre = k(2, 3), rapido = k(3.6, 5.4);
    this.pose([[o.parado ?? 'parado', t / this.duracao(o.parado ?? 'parado') + (o.inicio ?? 0), 1 - anda], ['andar', fase + (this.passo.andar ?? 0), anda * (1 - corre)], ['correr', fase + (this.passo.correr ?? 0), corre * (1 - rapido)], ['correr-rapido', fase + (this.passo['correr-rapido'] ?? 0), rapido]]);
    const r = (s: number) => rumoDe(f, s) ?? o.rumo ?? 0, rumo = o.rumo ?? r(t); let g = r(t + 0.1) - r(Math.max(0, t - 0.1)); g = Math.atan2(Math.sin(g), Math.cos(g));
    this.em(x, z, rumo); this.raiz.rotation.order = 'YXZ'; if (o.rumo === undefined) this.raiz.rotation.z = -Math.max(-0.3, Math.min(0.3, g * 0.035 * v));
    return {v, fase: ((fase % 1) + 1) % 1};
  }
  /** onde está um osso, no mundo */
  onde(osso: string) { const v = new THREE.Vector3(), b = this.ossos[osso]; b.updateWorldMatrix(true, false); return v.setFromMatrixPosition(b.matrixWorld); }
}

/** tira o avanço embutido nas corridas: quem leva o corpo pelo campo é a cena */
const noLugar = (c: THREE.AnimationClip) => {
  for (const k of c.tracks) if (k.name === 'Bip01.position') { const n = k.times.length, z = k.values[(n - 1) * 3 + 2]; for (let i = 0; i < n; i++) k.values[i * 3 + 2] -= (z * k.times[i]) / c.duration; }
  return c;
};

/** carrega corpos e movimentos uma vez; `criar` faz quantas pessoas a cena precisar */
export const carregarElenco = async (movimentos: readonly Movimento[] = MOVIMENTOS): Promise<Elenco> => {
  const l = carregador(), fbx = (n: string) => l.loadAsync(staticFile(`3d/${n}.fbx`));
  const normais = movimentos.filter((m) => !ehCaptado(m)), captados = movimentos.filter(ehCaptado);
  const [clipes, a, b, ...jovens] = await Promise.all([
    Promise.all(normais.map(async (m) => { const c = (await fbx(m)).animations[0]; if (!c) throw new Error(`${m}.fbx sem movimento`); c.name = m; return [m, noLugar(c)] as const; })),
    ...(['a', 'b'] as const).map(async (x): Promise<Base> => {
      const p = `atleta-${x}`, [modelo, corpo, mascara, detalhe, rc, ro, rr, cab] = await Promise.all([fbx(p), imagem(`${p}-corpo.jpg`), imagem(`${p}-corpo-mascara.png`), imagem(`${p}-corpo-detalhe.png`),
        imagem(`${p}-corpo-relevo.jpg`), imagem(`${p}-rosto.jpg`), imagem(`${p}-rosto-relevo.jpg`), x === 'b' ? imagem(`${p}-cabelo.png`) : Promise.resolve(null)]);
      return {modelo, corpo, mascara, detalhe, relevoCorpo: textura(rc, false), rosto: textura(ro, true), relevoRosto: textura(rr, false), cabelo: cab ? textura(cab, true) : undefined};
    }),
    ...(['a', 'b'] as const).map(async (x) => { const p = `rosto-menino-${x}`; return Promise.all([fbx(p), imagem(`${p}.jpg`), imagem(`${p}-relevo.jpg`)] as const); }),
  ]);
  const mapa = Object.fromEntries(clipes as (readonly [Movimento, THREE.AnimationClip])[]), trajetos: Record<string, Trajeto> = {}, atleta = (a as Base).modelo, todos: Pessoa[] = [];
  const partes = jovens as unknown as [THREE.Group, HTMLImageElement, HTMLImageElement][], caras: Record<string, Cara> = {};
  // a ordem dos ossos muda de um atleta para o outro: cada par de rosto e corpo tem a sua malha
  const caraDe = (r: Rosto, tipo: 'a' | 'b') => (caras[r + tipo] ??= (() => { const [m, i, rel] = partes[r === 'menino-a' ? 0 : 1]; return cabeca(m, ((tipo === 'a' ? a : b) as Base).modelo, i, textura(rel, false)); })());
  for (const n of captados) { const c = await carregarCaptado(n, atleta); mapa[n] = c.clipe; trajetos[n] = c.trajeto; }
  const lisa = new Map<Cara, THREE.Texture>(), aspera = new Map<Cara, THREE.Texture>();
  return {todos, criar: (u, tipo = 'a', pele = 1, jovem = 0, extra = {}) => {
    const rosto = extra.rosto ?? (jovem > 0.5 ? (`menino-${tipo}` as Rosto) : 'adulto'), cara = rosto === 'adulto' ? null : caraDe(rosto, tipo), premium = tema.animacao === '3d-premium';
    const base = (tipo === 'a' ? a : b) as Base, m = clone(base.modelo), roupa = vestir(base, u, pele, cara ? pescoco(cara) : undefined); let corpo!: THREE.SkinnedMesh; const peles: THREE.SkinnedMesh[] = [];
    m.traverse((o) => {
      const s = o as THREE.SkinnedMesh; if (!s.isMesh) return; corpo = s; peles.push(s);
      if (cara) {   // fica só o corpo: a cabeça vem do rosto juvenil
        const g = s.geometry.clone(), mt = [s.material].flat() as THREE.Material[]; g.groups = g.groups.filter((q) => !/head|opacity|hair/i.test(mt[q.materialIndex ?? 0].name)); s.geometry = g;
      }
      if (premium) soltar(s.geometry, base.mascara);
      s.castShadow = s.receiveShadow = true; s.frustumCulled = false;
      const troca = (x: THREE.Material) => {
        if (/opacity|hair/i.test(x.name)) return new THREE.MeshStandardMaterial({map: base.cabelo, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85});
        if (/head/i.test(x.name)) return peleViva({map: base.rosto, normalMap: base.relevoRosto, color: new THREE.Color().setScalar(pele ** 2.2), roughness: 0.52, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color('#A03A20')});
        const t = new THREE.MeshPhysicalMaterial({map: roupa, normalMap: base.relevoCorpo, normalScale: new THREE.Vector2(1.9, 1.9), roughness: 0.74, sheen: 0.2, sheenRoughness: 0.5}); return premium ? tecido(t, s) : t;
      };
      s.material = Array.isArray(s.material) ? s.material.map(troca) : troca(s.material);
    });
    const p = new Pessoa(m, mapa, jovem, trajetos); p.malhas = peles; todos.push(p);
    if (cara) {
      if (!lisa.has(cara)) lisa.set(cara, textura(cara.img, true));
      const c = new THREE.SkinnedMesh(cara.geo, peleViva({map: extra.cabelo ? pintarCabelo(cara, extra.cabelo) : lisa.get(cara), normalMap: cara.relevo, color: new THREE.Color().setScalar(pele ** 2.2), roughness: 1, roughnessMap: aspera.get(cara) ?? aspera.set(cara, asperezaDoRosto(cara)).get(cara), sheen: 0.2, sheenRoughness: 0.6, sheenColor: new THREE.Color('#A03A20')}));
      c.bind(corpo.skeleton, corpo.bindMatrix); c.castShadow = c.receiveShadow = true; c.frustumCulled = false; c.userData.dic = cara.dic; c.morphTargetInfluences = new Array(Object.keys(cara.dic).length).fill(0); corpo.parent!.add(c); p.cara = c;
      if (rosto === 'menino-a' && !extra.semMechas) { const i = corpo.skeleton.bones.findIndex((x) => nomeCurto(x.name) === 'Head'); corpo.skeleton.bones[i].add(mechas(cara, corpo.bindMatrix, corpo.skeleton.boneInverses[i], extra.cabelo ?? '#2A1C14', premium ? 5200 : 3000)); }
    }
    return p;
  }};
};

/** fase da corrida pela distância andada, para o pé não escorregar */
export const fasePor = (distancia: number, m: keyof typeof PASSADA) => distancia / PASSADA[m];
/** distância andada até t por um caminho t => [x, z] */
export const distanciaDe = (f: (t: number) => [number, number], t: number, passos = 60) => { let d = 0, [x, z] = f(0); for (let i = 1; i <= passos; i++) { const [a, b] = f((t * i) / passos); d += Math.hypot(a - x, b - z); x = a; z = b; } return d; };
/** para onde o corpo aponta num caminho (radianos; 0 = +z) */
export const rumoDe = (f: (t: number) => [number, number], t: number, e = 0.09) => { const [a, b] = f(Math.max(0, t - e)), [c, d] = f(t + e); return Math.hypot(c - a, d - b) < 1e-3 ? null : Math.atan2(c - a, d - b); };
