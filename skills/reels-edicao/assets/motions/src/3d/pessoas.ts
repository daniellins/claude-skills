// Pessoas com corpo, esqueleto e movimento captado (Microsoft Rocketbox, MIT; scripts/modelos3d.py baixa).
// O uniforme é pintado na hora com as cores que a cena mandar, sem marca nem patrocinador.
import * as THREE from 'three';
import {staticFile} from 'remotion';
import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';

export type Uniforme = {camisa: string; calcao: string; meias: string; detalhe?: string; listras?: string; numero?: string; corNumero?: string};
/** metros que o corpo anda num ciclo de cada movimento: prende o pé ao chão */
export const PASSADA = {andar: 1.496, trotar: 1.848, correr: 2.357, 'correr-rapido': 3.504} as const;
const MOVIMENTOS = ['correr-rapido', 'correr', 'trotar', 'andar', 'parado', 'agachado', 'comemorar', 'comemorar-2'] as const;
export type Movimento = (typeof MOVIMENTOS)[number];

const vazio = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const carregador = () => { const m = new THREE.LoadingManager(); m.setURLModifier((u) => (/\.(tga|png|jpe?g|bmp|dds)$/i.test(u) ? vazio : u)); return new FBXLoader(m); };   // as texturas do FBX não são usadas
const imagem = (src: string) => new Promise<HTMLImageElement>((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error(`não achei ${src}. Rode scripts/modelos3d.py`)); i.src = staticFile(`3d/${src}`); });
const textura = (i: HTMLImageElement, cor: boolean) => { const t = new THREE.Texture(i); t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; };

const pixels = (i: HTMLImageElement, n: number) => { const k = document.createElement('canvas'); k.width = k.height = n; const c = k.getContext('2d', {willReadFrequently: true})!; c.drawImage(i, 0, 0, n, n); return c.getImageData(0, 0, n, n); };

type Base = {modelo: THREE.Group; corpo: HTMLImageElement; mascara: HTMLImageElement; detalhe: HTMLImageElement; relevoCorpo: THREE.Texture; rosto: THREE.Texture; relevoRosto: THREE.Texture; cabelo?: THREE.Texture};
export type Elenco = {/** pele: 1 mantém, menos escurece. jovem: 0 (adulto) a 1 (proporção de 12 anos) */ criar: (u: Uniforme, tipo?: 'a' | 'b', pele?: number, jovem?: number) => Pessoa};

const vestir = (b: Base, u: Uniforme, pele: number) => {
  const n = 1024, base = pixels(b.corpo, n), m = pixels(b.mascara, n).data, det = pixels(b.detalhe, n).data, d = base.data;
  // tecido de verdade nunca chega à cor pura da tela: devolve no máximo uns 70% da luz e perde um pouco de saturação
  const rgb = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; return c.map((v) => (v * 0.86 + l * 0.14) * 0.76 + 5); };
  const [cam, cal, mei, dt] = [u.camisa, u.calcao, u.meias, u.detalhe ?? u.calcao].map(rgb), lis = u.listras ? rgb(u.listras) : null;
  for (let p = 0; p < n * n; p++) {
    const i = p * 4, x = p % n, a = m[i] / 255, c = m[i + 1] / 255, e = m[i + 2] / 255 * (1 - a), k = 1 - det[i] / 255, f = lis && a && x > 330 && x < 694 && Math.floor((x - 330) / 52) % 2 ? lis : cam;
    const pe = Math.max(0, 1 - a - c - e);
    for (let j = 0; j < 3; j++) { const trama = 0.93 + 0.1 * (((x >> 1) + ((p / n) >> 1)) % 2), pano = (f[j] * a * (1 - c) + cal[j] * c + mei[j] * e) * trama; d[i + j] = pe * d[i + j] * pele + pano * (1 - k) + dt[j] * k * Math.min(1, a + c); }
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
  raiz = new THREE.Group(); ossos: Record<string, THREE.Bone> = {}; private mixer: THREE.AnimationMixer; private acoes: Record<string, THREE.AnimationAction> = {}; private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private v = new THREE.Vector3(); private jovem: number; private passo: Record<string, number> = {};
  constructor(modelo: THREE.Object3D, clipes: Record<string, THREE.AnimationClip>, jovem = 0) {
    this.jovem = jovem; modelo.scale.setScalar(0.01 * (1 - 0.15 * jovem)); this.raiz.add(modelo);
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
    for (const [n, fase, p = 1] of lista) { const a = this.acoes[n], d = a.getClip().duration; a.enabled = true; a.weight += p / soma; a.time = (((fase % 1) + 1) % 1) * d; }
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
  const [clipes, a, b] = await Promise.all([
    Promise.all(movimentos.map(async (m) => { const c = (await fbx(m)).animations[0]; if (!c) throw new Error(`${m}.fbx sem movimento`); c.name = m; return [m, noLugar(c)] as const; })),
    ...(['a', 'b'] as const).map(async (x): Promise<Base> => {
      const p = `atleta-${x}`, [modelo, corpo, mascara, detalhe, rc, ro, rr, cab] = await Promise.all([fbx(p), imagem(`${p}-corpo.jpg`), imagem(`${p}-corpo-mascara.png`), imagem(`${p}-corpo-detalhe.png`),
        imagem(`${p}-corpo-relevo.jpg`), imagem(`${p}-rosto.jpg`), imagem(`${p}-rosto-relevo.jpg`), x === 'b' ? imagem(`${p}-cabelo.png`) : Promise.resolve(null)]);
      return {modelo, corpo, mascara, detalhe, relevoCorpo: textura(rc, false), rosto: textura(ro, true), relevoRosto: textura(rr, false), cabelo: cab ? textura(cab, true) : undefined};
    }),
  ]);
  const mapa = Object.fromEntries(clipes as (readonly [Movimento, THREE.AnimationClip])[]);
  return {criar: (u, tipo = 'a', pele = 1, jovem = 0) => {
    const base = (tipo === 'a' ? a : b) as Base, m = clone(base.modelo), roupa = vestir(base, u, pele);
    m.traverse((o) => {
      const s = o as THREE.SkinnedMesh; if (!s.isMesh) return;
      s.castShadow = s.receiveShadow = true; s.frustumCulled = false;
      const troca = (x: THREE.Material) => {
        if (/opacity|hair/i.test(x.name)) return new THREE.MeshStandardMaterial({map: base.cabelo, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85});
        if (/head/i.test(x.name)) return new THREE.MeshPhysicalMaterial({map: base.rosto, normalMap: base.relevoRosto, color: new THREE.Color().setScalar(pele ** 2.2), roughness: 0.52, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color('#A03A20')});
        return new THREE.MeshPhysicalMaterial({map: roupa, normalMap: base.relevoCorpo, normalScale: new THREE.Vector2(1.9, 1.9), roughness: 0.74, sheen: 0.2, sheenRoughness: 0.5});
      };
      s.material = Array.isArray(s.material) ? s.material.map(troca) : troca(s.material);
    });
    return new Pessoa(m, mapa, jovem);
  }};
};

/** fase da corrida pela distância andada, para o pé não escorregar */
export const fasePor = (distancia: number, m: keyof typeof PASSADA) => distancia / PASSADA[m];
/** distância andada até t por um caminho t => [x, z] */
export const distanciaDe = (f: (t: number) => [number, number], t: number, passos = 60) => { let d = 0, [x, z] = f(0); for (let i = 1; i <= passos; i++) { const [a, b] = f((t * i) / passos); d += Math.hypot(a - x, b - z); x = a; z = b; } return d; };
/** para onde o corpo aponta num caminho (radianos; 0 = +z) */
export const rumoDe = (f: (t: number) => [number, number], t: number, e = 0.09) => { const [a, b] = f(Math.max(0, t - e)), [c, d] = f(t + e); return Math.hypot(c - a, d - b) < 1e-3 ? null : Math.atan2(c - a, d - b); };
