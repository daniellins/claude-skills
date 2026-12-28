// Peças básicas das cenas 3D: ruído com semente, texturas feitas por código, ambiente, luz e chaves de movimento.
import * as THREE from 'three';
import type {Painel} from './premium';
import {random} from 'remotion';

/** número entre a e b, sempre igual para a mesma semente */
export const sorte = (semente: string, a = 0, b = 1) => a + (b - a) * random(semente);

/** ruído suave que se repete sem emenda (0 a 1). `u` e `v` de 0 a 1; `celas` = tamanho da malha */
export const ruidoDe = (semente: string, celas = 8, oitavas = 4) => {
  const camadas = Array.from({length: oitavas}, (_, o) => { const n = celas * 2 ** o; return {n, g: Float32Array.from({length: n * n}, (_, i) => random(`${semente}${o}-${i}`))}; });
  const s = (x: number) => x * x * (3 - 2 * x);
  return (u: number, v: number) => {
    let soma = 0, peso = 0, a = 1;
    for (const {n, g} of camadas) {
      const x = (((u % 1) + 1) % 1) * n, y = (((v % 1) + 1) % 1) * n, i = Math.floor(x) % n, j = Math.floor(y) % n, fx = s(x - Math.floor(x)), fy = s(y - Math.floor(y)), i1 = (i + 1) % n, j1 = (j + 1) % n;
      const p = g[j * n + i] * (1 - fx) + g[j * n + i1] * fx, q = g[j1 * n + i] * (1 - fx) + g[j1 * n + i1] * fx;
      soma += a * (p * (1 - fy) + q * fy); peso += a; a *= 0.5;
    }
    return soma / peso;
  };
};

/** textura a partir de uma função (u, v) => [r, g, b] em 0 a 1 */
export const texturaDe = (lado: number, f: (u: number, v: number) => [number, number, number], cor = true, repetir = 1, alto = lado) => {
  const d = new Uint8Array(lado * alto * 4);
  for (let y = 0; y < alto; y++) for (let x = 0; x < lado; x++) { const c = f((x + 0.5) / lado, (y + 0.5) / alto), i = (y * lado + x) * 4; d[i] = c[0] * 255; d[i + 1] = c[1] * 255; d[i + 2] = c[2] * 255; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, lado, alto, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repetir, repetir); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
  t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
};
/** relevo (normal map) a partir de uma função de altura */
export const relevoDe = (lado: number, altura: (u: number, v: number) => number, forca = 2, repetir = 1) => {
  const e = 1 / lado;
  return texturaDe(lado, (u, v) => { const dx = (altura(u - e, v) - altura(u + e, v)) * forca, dy = (altura(u, v - e) - altura(u, v + e)) * forca, m = Math.hypot(dx, dy, 1); return [dx / m / 2 + 0.5, dy / m / 2 + 0.5, 1 / m / 2 + 0.5]; }, false, repetir);
};
/** material com sujeira e brilho desigual: nenhuma superfície real tem uma cor só */
export const materialGasto = (o: {cor: string; aspereza?: number; metal?: number; variacao?: number; relevo?: number; repetir?: number; semente?: string; celas?: number}) => {
  const {cor, aspereza = 0.6, metal = 0, variacao = 0.12, relevo = 0.6, repetir = 1, semente = 'gasto', celas = 6} = o, r = ruidoDe(semente, celas, 5), c = new THREE.Color(cor).convertLinearToSRGB();
  return new THREE.MeshPhysicalMaterial({metalness: metal, roughness: 1, normalScale: new THREE.Vector2(relevo, relevo),
    map: texturaDe(512, (u, v) => { const k = 1 + (r(u, v) - 0.5) * 2 * variacao; return [Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k)]; }, true, repetir),
    roughnessMap: texturaDe(512, (u, v) => { const a = Math.min(1, Math.max(0.04, aspereza + (r(v + 0.3, u) - 0.5) * 0.5)); return [a, a, a]; }, false, repetir),
    normalMap: relevoDe(512, r, 6, repetir)});
};
/** textura desenhada em canvas 2D, para letras, listras e marcas */
export const pintar = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => {
  const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d')!);
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

/** Ambiente que ilumina e aparece nos reflexos: um céu em degradê e painéis de luz. Substitui um HDRI, sem baixar nada. `soReflexo`: a cena já tem uma luz no lugar deste painel */
export const ambiente = (renderer: THREE.WebGLRenderer, o: {alto: string; horizonte: string; chao: string; paineis?: {pos: [number, number, number]; w: number; h: number; cor?: string; forca: number; soReflexo?: boolean}[]}) => {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(100, 32, 24), p = g.attributes.position, cs: number[] = [], [a, b, c] = [o.alto, o.horizonte, o.chao].map((x) => new THREE.Color(x));
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 100, k = y > 0 ? b.clone().lerp(a, Math.min(1, y * 1.6)) : b.clone().lerp(c, Math.min(1, -y * 5)); cs.push(k.r, k.g, k.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));
  const paineis: Painel[] = [];
  for (const q of o.paineis ?? []) { const m = new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.h), new THREE.MeshBasicMaterial({color: new THREE.Color(q.cor ?? '#FFFFFF').multiplyScalar(q.forca), side: THREE.DoubleSide})); m.position.set(...q.pos); m.lookAt(0, 0, 0); s.add(m);
    if (!q.soReflexo) { const d = m.position.length(); m.updateMatrixWorld(); paineis.push({centro: m.position.clone(), lado: new THREE.Vector3().setFromMatrixColumn(m.matrixWorld, 0).multiplyScalar(q.w), alto: new THREE.Vector3().setFromMatrixColumn(m.matrixWorld, 1).multiplyScalar(q.h), cor: m.material.color.clone(), angulo: 4 * Math.atan((q.w * q.h) / (2 * d * Math.sqrt(4 * d * d + q.w * q.w + q.h * q.h)))}); } }
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.01, 0.1, 200).texture; pm.dispose(); t.userData = {ceu: [a, b, c], paineis}; return t;
};

/** luz com sombra. `area` = metros cobertos em volta do alvo (quanto menor, mais nítida); `tamanho` = tamanho da fonte (quanto maior, mais suave) */
export const luzComSombra = (o: {pos: [number, number, number]; alvo?: [number, number, number]; forca: number; cor?: string; area?: number; tamanho?: number; mapa?: number}) => {
  const l = new THREE.DirectionalLight(o.cor ?? '#FFFFFF', o.forca), a = (o.area ?? 10) / 2, d = new THREE.Vector3(...o.pos).distanceTo(new THREE.Vector3(...(o.alvo ?? [0, 0, 0])));
  l.position.set(...o.pos); l.target.position.set(...(o.alvo ?? [0, 0, 0])); l.castShadow = true; l.userData.tamanho = o.tamanho ?? 0.5; l.userData.desvio = l.position.clone().sub(l.target.position);
  l.shadow.mapSize.set(o.mapa ?? 2048, o.mapa ?? 2048); Object.assign(l.shadow.camera, {left: -a, right: a, top: a, bottom: -a, near: 0.5, far: d + a * 3}); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02;
  return l;
};
/** leva a luz e a área da sombra para perto da ação */
export const seguirCom = (l: THREE.DirectionalLight, x: number, y: number, z: number) => { l.target.position.set(x, y, z); l.position.copy(l.target.position).add(l.userData.desvio as THREE.Vector3); l.target.updateMatrixWorld(); };

export const suave = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** quanto já passou (0 a 1) de algo que começa em `a` e dura `d` segundos */
export const passo = (t: number, a: number, d: number, f: (x: number) => number = suave) => f(Math.min(1, Math.max(0, (t - a) / d)));
/** Valores no tempo: [[t, ...valores], ...], com curva sem quinas (Hermite). A velocidade não salta de uma chave para outra. */
export const chaves = (t: number, k: number[][]): number[] => {
  if (t <= k[0][0]) return k[0].slice(1);
  if (t >= k[k.length - 1][0]) return k[k.length - 1].slice(1);
  const i = k.findIndex((x) => x[0] > t) - 1, a = k[i], b = k[i + 1], d = b[0] - a[0], s = (t - a[0]) / d;
  const inc = (j: number, c: number) => { const p = k[j - 1], q = k[j + 1]; if (!p || !q) return 0; const e = (k[j][c] - p[c]) / (k[j][0] - p[0]), f = (q[c] - k[j][c]) / (q[0] - k[j][0]); return e * f <= 0 ? 0 : (2 * e * f) / (e + f); };
  return a.slice(1).map((_, c0) => { const c = c0 + 1, m0 = inc(i, c) * d, m1 = inc(i + 1, c) * d, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * a[c] + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * b[c] + (s3 - s2) * m1; });
};
/** tremor leve de câmera na mão */
export const naMao = (t: number, forca = 1): [number, number, number] => [0.6 * Math.sin(t * 1.7) + 0.4 * Math.sin(t * 3.1 + 1), 0.6 * Math.sin(t * 2.1 + 2) + 0.4 * Math.sin(t * 4.3), 0.7 * Math.sin(t * 1.3 + 4)].map((x) => x * 0.02 * forca) as [number, number, number];
