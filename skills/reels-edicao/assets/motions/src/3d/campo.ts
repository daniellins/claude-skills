// Cenário pronto: campo de futebol à noite. Gramado com lâminas, linhas, traves com rede que cede, refletores, arquibancada e bola.
// Medidas em metros. x: largura; z: comprimento, com o gol atacado em z negativo; y: altura.
import * as THREE from 'three';
import {ambiente, luzComSombra, pintar, relevoDe, ruidoDe, sorte, texturaDe} from './base';
import type {Elenco, Movimento} from './pessoas';
import {ehPremium} from './premium';

export type OpcoesCampo = {largura?: number; comprimento?: number; destaque: string; placa?: string; semente?: string;
  /** retângulo com lâminas de grama de verdade, perto da câmera: [xMin, xMax, zMin, zMax] */ grama?: [number, number, number, number]; tufos?: number;
  /** centro da ação, para a sombra */ acao?: [number, number]; area?: number; torcida?: number; elenco?: Elenco;
  /** fileira de lâmpadas na cobertura; desligue quando ela cruzar o texto da tela */ lampadas?: boolean};
const GOL = {l: 7.32, a: 2.44};

const verde = (x: number, z: number, r: (u: number, v: number) => number): [number, number, number] => {
  const faixa = Math.floor((z + 500) / 5.5) % 2 ? 1 : 0.8, m = 0.7 + 0.62 * r(x / 60, z / 60);
  return [0.074 * faixa * m, 0.128 * faixa * m, 0.036 * faixa * m];
};
/** há linha branca neste ponto? */
export const temLinha = (x: number, z: number, L: number, C: number) => {
  const e = 0.06, ax = Math.abs(x), az = Math.abs(z), p = C / 2 - az, perto = (a: number, b: number) => Math.abs(a - b) < e;
  if (ax > L / 2 + e || az > C / 2 + e) return false;
  if (perto(ax, L / 2) || perto(az, C / 2) || az < e || Math.abs(Math.hypot(x, z) - 9.15) < e || Math.hypot(x, z) < 0.13) return true;
  if ((perto(ax, 20.16) && p < 16.5) || (perto(p, 16.5) && ax < 20.16) || (perto(ax, 9.16) && p < 5.5) || (perto(p, 5.5) && ax < 9.16)) return true;
  return Math.hypot(x, p - 11) < 0.13 || (Math.abs(Math.hypot(x, p - 11) - 9.15) < e && p > 16.5);
};

const gramado = (g: THREE.Group, o: OpcoesCampo, L: number, C: number, s: string) => {
  const r = ruidoDe(s + 'grama', 6, 5), fino = ruidoDe(s + 'fino', 32, 3), w = 1536, h = 2304, W = L + 12, H = C + 12;
  const cor = texturaDe(w, (u, v) => { const x = (u - 0.5) * W, z = (0.5 - v) * H; const c = verde(x, z, r), k = 0.8 + 0.4 * fino(x / 3, z / 3); return [c[0] * k, c[1] * k, c[2] * k].map((y) => Math.pow(y, 1 / 2.2)) as [number, number, number]; }, true, 1, h);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({map: cor, normalMap: relevoDe(256, ruidoDe(s + 'rel', 24, 3), 5, 40), normalScale: new THREE.Vector2(0.8, 0.8)}));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; g.add(chao);
  // linhas em malha própria: ficam nítidas de perto
  const tinta = new THREE.MeshLambertMaterial({color: '#B9BEB6', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  const faixa = (x: number, z: number, a: number, b: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(a, b), tinta); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.004, z); m.receiveShadow = true; g.add(m); };
  const arco = (z: number, r0: number, ini = 0, ang = Math.PI * 2) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0 - 0.06, r0 + 0.06, 128, 1, ini, ang), tinta); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.004, z); m.receiveShadow = true; g.add(m); };
  for (const k of [-1, 1]) {
    faixa((k * L) / 2, 0, 0.12, C); faixa(0, (k * C) / 2, L, 0.12); faixa(0, k * (C / 2 - 16.5), 40.44, 0.12); faixa(0, k * (C / 2 - 5.5), 18.44, 0.12);
    for (const j of [-1, 1]) { faixa(j * 20.16, k * (C / 2 - 8.25), 0.12, 16.5); faixa(j * 9.16, k * (C / 2 - 2.75), 0.12, 5.5); }
    arco(k * (C / 2 - 11), 9.15, k < 0 ? -Math.PI / 2 - 0.92 : Math.PI / 2 - 0.92, 1.84); const p = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), tinta); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.004, k * (C / 2 - 11)); g.add(p);
  }
  faixa(0, 0, L, 0.12); arco(0, 9.15); const p = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24), tinta); p.rotation.x = -Math.PI / 2; p.position.y = 0.004; g.add(p);
  // lâminas: cada tufo tem 7 triângulos finos, repetidos por instância
  if (!o.grama) return;
  const premium = ehPremium(), ab = premium ? 2.2 : 0, x0 = o.grama[0] - ab, x1 = o.grama[1] + ab, z0 = o.grama[2] - ab, z1 = o.grama[3] + ab, area = (x1 - x0) * (z1 - z0), cheia = (o.grama[1] - o.grama[0]) * (o.grama[3] - o.grama[2]), n = Math.round((o.tufos ?? 90000) * (premium ? Math.min(2.6, (1.35 * area) / cheia) : 1)), v: number[] = [], nm: number[] = [], cl: number[] = [];
  for (let i = 0; i < 7; i++) {
    const a = sorte(`${s}l${i}`, 0, 6.283), d = sorte(`${s}d${i}`, 0, 0.034), x = Math.cos(a * 3) * d, z = Math.sin(a * 3) * d, al = sorte(`${s}a${i}`, 0.022, 0.042), lg = 0.0028, t = 0.016;
    v.push(x - Math.cos(a) * lg, 0, z - Math.sin(a) * lg, x + Math.cos(a) * lg, 0, z + Math.sin(a) * lg, x - Math.sin(a) * t, al, z + Math.cos(a) * t);
    for (let j = 0; j < 3; j++) nm.push(-Math.sin(a) * 0.22, 1, Math.cos(a) * 0.22);
    cl.push(0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 2.3, 2.2, 1.9);   // base escura, ponta clara: é o que dá volume
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nm, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
  // no premium, a folha tem orvalho: brilha contra a luz dos refletores
  const folha = premium ? new THREE.MeshPhysicalMaterial({vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, specularIntensity: 0.16, specularColor: new THREE.Color('#B9D68A'), envMapIntensity: 0.35}) : new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide}), m = new THREE.InstancedMesh(geo, folha, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), cima = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const x = sorte(`${s}x${i}`, x0, x1), z = sorte(`${s}z${i}`, z0, z1), borda = Math.min(1, Math.min(x - x0, x1 - x, z - z0, z1 - z) / 1.6), k = Math.max(0.05, borda) * sorte(`${s}k${i}`, 0.65, 1.15);
    q.setFromAxisAngle(cima, sorte(`${s}g${i}`, 0, 6.283)); M.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1.25, k, 1.25)); m.setMatrixAt(i, M);
    const f = verde(x, z, r), w0 = sorte(`${s}c${i}`, 0.85, 1.5); if (temLinha(x, z, L, C)) c.setRGB(0.6 * w0, 0.62 * w0, 0.58 * w0); else c.setRGB(f[0] * w0 * 1.15, f[1] * w0, f[2] * w0); m.setColorAt(i, c);
  }
  m.receiveShadow = true; m.frustumCulled = false; g.add(m);
  if (!premium || !o.elenco) return;
  // a grama deita e abre debaixo de cada pé que está no chão
  const PES = 24, pes = Array.from({length: PES}, () => new THREE.Vector3(0, 9, 0)), el = o.elenco;
  folha.onBeforeCompile = (x) => { x.uniforms.pes = {value: pes};
    x.vertexShader = `uniform vec3 pes[${PES}];\n` + x.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); vec3 raizTufo = instanceMatrix[3].xyz;
      for (int i = 0; i < ${PES}; i++) { vec2 d = raizTufo.xz - pes[i].xz; float r = length(d), k = (1.0 - smoothstep(0.045, 0.15, r)) * (1.0 - smoothstep(0.05, 0.13, pes[i].y)); mvPosition.xz += normalize(d + 0.0001) * mvPosition.y * 1.1 * k; mvPosition.y *= 1.0 - 0.82 * k; }
      mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`); };
  const pa = new THREE.Vector3();
  m.onBeforeRender = () => { let i = 0; for (const p of el.todos) { if (!p.raiz.parent || !p.raiz.visible) continue; for (const l of ['L', 'R']) { if (i + 1 >= PES) break; pes[i].setFromMatrixPosition(p.ossos[`${l} Foot`].matrixWorld); pa.setFromMatrixPosition(p.ossos[`${l} Toe0`].matrixWorld); const y = Math.min(pes[i].y - 0.06, pa.y); pes[i].lerp(pa, 0.25).setY(y); pes[i + 1].copy(pa).setY(y); i += 2; } } for (; i < PES; i++) pes[i].set(0, 9, 0); };
};

/** trave com rede. `bater(ponto, dt)`: dt = segundos desde que a bola tocou a rede naquele ponto */
export const trave = (s = 'rede') => {
  const g = new THREE.Group(), ferro = new THREE.MeshPhysicalMaterial({color: '#E8EAEA', roughness: 0.32, clearcoat: 0.5}), {l, a} = GOL;
  const tubo = (x: number, y: number, z: number, x1: number, y1: number, z1: number, r = 0.06) => { const p = new THREE.Vector3(x, y, z), q = new THREE.Vector3(x1, y1, z1), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, p.distanceTo(q), 20), ferro); m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize()); m.castShadow = m.receiveShadow = true; g.add(m); };
  for (const k of [-1, 1]) { tubo((k * l) / 2, 0, 0, (k * l) / 2, a, 0); tubo((k * l) / 2, a, 0, (k * l) / 2, a, -0.9, 0.025); tubo((k * l) / 2, a, -0.9, (k * l) / 2, 0, -2, 0.025); }
  tubo(-l / 2 - 0.06, a, 0, l / 2 + 0.06, a, 0); tubo(-l / 2, 0.03, -2, l / 2, 0.03, -2, 0.025);
  const malha = pintar(128, 128, (c) => { c.strokeStyle = '#FFFFFF'; c.lineWidth = 9; c.strokeRect(0, 0, 128, 128); }); malha.wrapS = malha.wrapT = THREE.RepeatWrapping; malha.anisotropy = 16;
  const pano = (f: (u: number, v: number) => [number, number, number], nu: number, nv: number, ru: number, rv: number) => {
    const geo = new THREE.PlaneGeometry(1, 1, nu, nv), t = malha.clone(); t.repeat.set(ru, rv); t.needsUpdate = true; const uv = geo.attributes.uv, p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(uv.getX(i), uv.getY(i)));
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: '#DDE2E0', roughness: 0.8, alphaTest: 0.02}));
    m.frustumCulled = false; g.add(m); return {m, base: Float32Array.from(p.array as Float32Array)};
  };
  const cai = (u: number, v: number) => 0.09 * Math.sin(u * 19 + 1) * Math.sin(v * 3.1), panos = [
    pano((u, v) => [(u - 0.5) * l, v * a, -2 + 1.1 * v - 0.16 * Math.sin(v * 3.14) - cai(u, v)], 72, 28, l / 0.13, a / 0.12),
    pano((u, v) => [(u - 0.5) * l, a - 0.07 * Math.sin(v * 3.14) * (1 + 0.6 * Math.sin(u * 23)), -0.9 * v], 72, 8, l / 0.13, 7),
    ...[-1, 1].map((k) => pano((u, v) => [(k * l) / 2, v * a, -u * (2 - 1.1 * v)], 10, 14, 13, a / 0.12))];
  const bater = (q: THREE.Vector3 | null, dt: number) => {
    const forca = !q || dt < 0 ? 0 : 0.62 * Math.min(1, dt / 0.09) * (dt < 0.09 ? 1 : 0.35 + 0.65 * Math.exp(-(dt - 0.09) * 2.6) * Math.cos((dt - 0.09) * 5));
    for (const {m, base} of panos) { const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2]; let d = 0; if (forca && q) { const r2 = ((x - q.x) ** 2 + (y - q.y) ** 2) / 0.55; d = forca * Math.exp(-r2) + (z < -0.3 ? 0.03 * Math.exp(-dt * 1.8) * Math.sin(dt * 24 - Math.sqrt(r2) * 5) : 0); } p.setZ(i, z - d * (y > 0.03 ? 1 : 0)); }
      p.needsUpdate = true; }
    return forca;   // quanto o pano cedeu, em metros
  };
  g.name = s; return {grupo: g, bater};
};

/** bola de gomos: 12 pentágonos e 20 hexágonos, com costura */
export const bola = (raio = 0.108, escuro = '#15181B', claro = '#D4D6D2') => {
  const f = (1 + Math.sqrt(5)) / 2, V = (l: number[][]) => l.map((x) => new THREE.Vector3(...(x as [number, number, number])).normalize());
  const pent = V([-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [[0, a, b * f], [a, b * f, 0], [b * f, 0, a]]))), hexa = V([...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => [a, b, c]))), ...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [[0, a / f, b * f], [a / f, b * f, 0], [b * f, 0, a / f]]))]);
  const [e, k] = [escuro, claro].map((x) => { const c = new THREE.Color(x).convertLinearToSRGB(); return [c.r, c.g, c.b]; }), d = new THREE.Vector3(), r = ruidoDe('couro', 10, 4);
  const gomo = (u: number, v: number) => { const a = u * 6.28319, b = v * Math.PI; d.set(-Math.cos(a) * Math.sin(b), -Math.cos(b), Math.sin(a) * Math.sin(b)); let m1 = -1, m2 = -1, p = false; const ver = (c: number, q: boolean) => { if (c > m1) { m2 = m1; m1 = c; p = q; } else if (c > m2) m2 = c; }; for (const x of pent) ver(Math.acos(Math.min(1, x.dot(d))) * -1 - 0.032, true); for (const x of hexa) ver(-Math.acos(Math.min(1, x.dot(d))), false); return {p, borda: Math.min(1, (m1 - m2) / 0.035)}; };
  const mapa = texturaDe(1024, (u, v) => { const g = gomo(u, v), c = g.p ? e : k, s = (0.35 + 0.65 * g.borda) * (0.86 + 0.24 * r(u, v)); return [Math.min(1, c[0] * s), Math.min(1, c[1] * s), Math.min(1, c[2] * s)]; }, true, 1, 512);
  const m = new THREE.Mesh(new THREE.SphereGeometry(raio, 48, 32), new THREE.MeshPhysicalMaterial({map: mapa, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.3})); m.castShadow = m.receiveShadow = true; return m;
};
/** põe a bola num ponto e a faz rolar conforme a distância andada */
export const rolar = (m: THREE.Mesh, p: [number, number, number], dir: [number, number], distancia: number, raio = 0.108) => { m.position.set(p[0], p[1], p[2]); const n = Math.hypot(...dir) || 1; m.quaternion.setFromAxisAngle(new THREE.Vector3(dir[1] / n, 0, -dir[0] / n), distancia / raio); };

/** torcida: as próprias pessoas do elenco viram figurinhas, repetidas por instância. Longe da câmera, ninguém nota */
const torcida = (g: THREE.Group, renderer: THREE.WebGLRenderer, elenco: Elenco, lugares: [number, number, number, number][], s: string) => {
  const N = 16, lado = 256, rt = new THREE.WebGLRenderTarget(lado * 8, lado * 4, {samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter}), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.75, 0.75, 2.4, -0.05, 0.1, 10); cam.position.set(0, 0, 5); cam.updateMatrixWorld();
  sc.add(new THREE.HemisphereLight('#DDE8FF', '#334', 1.6)); const l = new THREE.DirectionalLight('#FFF', 2.2); l.position.set(1, 3, 4); sc.add(l);
  const cores = ['#C9CED2', '#2A2F36', '#6B7280', '#8C2F2F', '#23456B', '#D8CDB4', '#3E5C46', '#B58A3A'], mv: Movimento[] = ['parado', 'comemorar', 'comemorar-2', 'parado'], sombra = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
  const gente = [0, 1, 2, 3].map((i) => elenco.criar({camisa: cores[i * 2 % 8], calcao: cores[(i * 3 + 1) % 8], meias: cores[(i * 3 + 1) % 8]}, i % 2 ? 'b' : 'a', [1, 1, 0.62, 0.72][i]));
  renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.autoClear = false;
  for (let i = 0; i < N * 2; i++) { const p = gente[(i % N) % 4]; sc.add(p.raiz); p.em(0, 0, sorte(`${s}r${i % N}`, -0.7, 0.7)); p.pose([[mv[Math.floor((i % N) / 4) % 4], sorte(`${s}f${i % N}`) + (i >= N ? 0.12 : 0)]]); rt.viewport.set((i % 8) * lado, Math.floor(i / 8) * lado, lado, lado); renderer.setRenderTarget(rt); renderer.render(sc, cam); sc.remove(p.raiz); }
  renderer.autoClear = true; renderer.setRenderTarget(null); renderer.shadowMap.enabled = sombra;
  const geo = new THREE.PlaneGeometry(1.5, 2.45).translate(0, 1.18, 0), cel = new Float32Array(lugares.length * 2), mat = new THREE.MeshBasicMaterial({map: rt.texture, alphaTest: 0.45, side: THREE.DoubleSide});
  const u = {tempo: {value: 0}, festa: {value: 0}};
  mat.onBeforeCompile = (x) => { Object.assign(x.uniforms, u);
    x.vertexShader = 'attribute vec2 cel; uniform float tempo, festa;\n' + x.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n float q = floor(mod(tempo * (2.0 + cel.y) + cel.y * 9.0, 2.0)); vMapUv = (vec2(mod(cel.x, 8.0), floor(cel.x / 8.0) + 2.0 * q) + uv) / vec2(8.0, 4.0);').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += (0.03 + 0.22 * festa) * abs(sin(tempo * (4.0 + 3.0 * cel.y) + cel.y * 40.0));'); };
  const m = new THREE.InstancedMesh(geo, mat, lugares.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), cima = new THREE.Vector3(0, 1, 0);
  lugares.forEach(([x, y, z, rumo], i) => { q.setFromAxisAngle(cima, rumo + sorte(`${s}u${i}`, -0.3, 0.3)); const k = sorte(`${s}h${i}`, 0.82, 1.02); M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(k, k, k)); m.setMatrixAt(i, M); cel[i * 2] = Math.floor(sorte(`${s}v${i}`, 0, N - 0.01)); cel[i * 2 + 1] = sorte(`${s}w${i}`); const b = sorte(`${s}b${i}`, 0.1, 0.3); c.setRGB(b * sorte(`${s}1${i}`, 0.8, 1.2), b, b * sorte(`${s}2${i}`, 0.8, 1.25)); m.setColorAt(i, c); });
  geo.setAttribute('cel', new THREE.InstancedBufferAttribute(cel, 2)); m.frustumCulled = false; g.add(m); return u;
};

export const campo = (renderer: THREE.WebGLRenderer, o: OpcoesCampo) => {
  const L = o.largura ?? 56, C = o.comprimento ?? 86, s = o.semente ?? 'campo', cena = new THREE.Scene(), g = new THREE.Group(); cena.add(g);
  const torres = [[-L / 2 - 13, -C / 2 - 2], [L / 2 + 13, -C / 2 - 2], [-L / 2 - 13, C / 2 + 2], [L / 2 + 13, C / 2 + 2]] as const, alt = 21;
  cena.environment = ambiente(renderer, {alto: '#05080C', horizonte: '#1A2624', chao: '#16240F', paineis: torres.map(([x, z]) => ({pos: [x, alt, z] as [number, number, number], w: 13, h: 9, cor: '#F2F7FF', forca: 34, soReflexo: true}))}); cena.environmentIntensity = 0.42;
  cena.fog = new THREE.FogExp2('#0A1211', 0.0062);
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({side: THREE.BackSide, fog: false, depthWrite: false, vertexShader: 'varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float y; void main(){ vec3 a = vec3(0.022, 0.040, 0.040), b = vec3(0.0025, 0.0045, 0.0075); gl_FragColor = vec4(mix(a, b, pow(clamp(y * 2.2, 0.0, 1.0), 0.6)), 1.0); }'})); g.add(ceu);
  const fora = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({color: '#151B14', roughness: 1})); fora.rotation.x = -Math.PI / 2; fora.position.y = -0.03; g.add(fora);
  gramado(g, o, L, C, s);
  const gols = [-1, 1].map((k) => { const t = trave(`${s}${k}`); t.grupo.position.z = (k * C) / 2; if (k > 0) t.grupo.rotation.y = Math.PI; g.add(t.grupo); return t; });
  // arquibancadas em degraus nos quatro lados e placas em volta do campo
  const cimento = new THREE.MeshStandardMaterial({color: '#23282B', roughness: 0.95}), lugares: [number, number, number, number][] = [];
  const lados = [[0, -C / 2 - 9, L + 26, 0], [0, C / 2 + 9, L + 26, Math.PI], [-L / 2 - 8, 0, C + 8, Math.PI / 2], [L / 2 + 8, 0, C + 8, -Math.PI / 2]] as const, FIL = 11;
  for (const [x, z, comp, rumo] of lados) {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = rumo; g.add(b);
    for (let i = 0; i < FIL; i++) { const h = 1 + i * 0.46, d = new THREE.Mesh(new THREE.BoxGeometry(comp, h, 0.8), cimento); d.position.set(0, h / 2, -i * 0.8); b.add(d);
      for (let j = 0; j < comp / 0.62; j++) if (sorte(`${s}t${x}${z}${i}-${j}`) < 0.86) { const px = -comp / 2 + j * 0.62 + sorte(`${s}j${i}${j}`, -0.12, 0.12), c = Math.cos(rumo), n = Math.sin(rumo), pz = -i * 0.8; lugares.push([x + px * c + pz * n, h, z - px * n + pz * c, rumo]); } }
    // cobertura com uma fileira de lâmpadas pequenas: longe, elas viram pontos de luz desfocados
    const te = new THREE.Mesh(new THREE.BoxGeometry(comp, 0.25, 7), cimento); te.position.set(0, 9.4, -FIL * 0.8 + 2.4); te.rotation.x = 0.1; b.add(te);
    const nl = Math.floor(comp / 3.4), lp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({color: new THREE.Color('#FFF3DC').multiplyScalar(7), fog: false}), nl), LM = new THREE.Matrix4(); for (let i = 0; i < nl; i++) lp.setMatrixAt(i, LM.makeTranslation((i - (nl - 1) / 2) * 3.4, 8.85, -FIL * 0.8 + 5.7)); if (o.lampadas !== false) b.add(lp);
    const w = comp - 16, tx = pintar(2048, 64, (c) => { c.fillStyle = '#050807'; c.fillRect(0, 0, 2048, 64); c.fillStyle = o.destaque; c.font = '900 46px Marca, Inter, sans-serif'; c.textBaseline = 'middle'; const p = o.placa ?? 'FINAL', a = c.measureText(p).width + 190; for (let q = 40; q < 2048 - a + 150; q += a) { c.fillText(p, q, 35); c.fillRect(q + a - 125, 26, 60, 12); } });
    const pl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.85, 0.12), new THREE.MeshStandardMaterial({color: '#050505', roughness: 0.4, emissive: '#FFFFFF', emissiveMap: tx, emissiveIntensity: 0.85})); pl.position.set(0, 0.43, 4.4); b.add(pl);
  }
  const max = Math.round((o.torcida ?? 2600) * (ehPremium() ? 1.5 : 1)), uso = lugares.map((l, i) => [sorte(`${s}o${i}`), l] as const).sort((a, b) => a[0] - b[0]).slice(0, max).map((x) => x[1]);
  const gente = o.elenco && max > 0 ? torcida(g, renderer, o.elenco, uso, s) : null;
  // torres de luz: lâmpadas que estouram no brilho e um feixe falso no ar
  const [ax, az] = o.acao ?? [0, 0], luzes: THREE.DirectionalLight[] = [], ferro = new THREE.MeshStandardMaterial({color: '#2B3033', roughness: 0.6, metalness: 0.7});
  torres.forEach(([x, z], i) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, alt, 12), ferro); p.position.set(x, alt / 2, z); g.add(p);
    const b = new THREE.Group(); b.position.set(x, alt, z); b.lookAt(0, 0, z * 0.35); g.add(b); const q = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.4, 0.25), ferro); q.position.z = -0.2; b.add(q);
    const la = new THREE.InstancedMesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshBasicMaterial({color: new THREE.Color('#EAF3FF').multiplyScalar(22), fog: false}), 15), M = new THREE.Matrix4(); for (let k = 0; k < 15; k++) la.setMatrixAt(k, M.makeTranslation(((k % 5) - 2) * 1.02, (Math.floor(k / 5) - 1) * 1.05, 0)); b.add(la);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(2, 15, 46, 40, 1, true).translate(0, -23, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {}, vertexShader: 'varying vec3 n, e; varying float k; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); e = normalize(-p.xyz); k = uv.y; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying vec3 n, e; varying float k; void main(){ float f = pow(abs(dot(normalize(n), normalize(e))), 2.2); gl_FragColor = vec4(vec3(0.75, 0.9, 1.0) * f * pow(k, 2.6) * 0.055, 1.0); }'})); if (!ehPremium()) b.add(cone);
    const dir = new THREE.Vector3(x - ax, alt, z - az), l = luzComSombra({pos: [x, alt, z], alvo: [ax, 0, az], forca: [1.9, 1.3, 4.6, 1.2][i] * Math.min(1.3, 46 / dir.length()), cor: ['#E6F0FF', '#FFF6E8', '#F3F7FF', '#EAF2FF'][i], area: o.area ?? 16, tamanho: 1.6, mapa: 2048}); cena.add(l, l.target); luzes.push(l);
  });
  if (!ehPremium()) cena.add(new THREE.HemisphereLight('#8FA7B5', '#22361A', 0.16));
  // o que o gramado iluminado devolve para cima: verde embaixo do queixo, do braço e da barra da camisa
  const rebate = new THREE.Color(0, 0, 0); for (const l of luzes) { const k = (l.intensity * alt) / (l.userData.desvio as THREE.Vector3).length() / Math.PI; rebate.r += 0.07 * k * l.color.r; rebate.g += 0.12 * k * l.color.g; rebate.b += 0.034 * k * l.color.b; }
  const ar = {densidade: 0.011, luzes: torres.map(([x, z], i) => ({pos: new THREE.Vector3(x, alt, z), cor: new THREE.Color('#DCEBFF').multiplyScalar([1, 0.8, 1.6, 0.8][i] * 9)}))};
  return {cena, rebate, ar, grupo: g, luzes, gols, golZ: -C / 2, largura: L, comprimento: C, medidaGol: GOL,
    /** movimento da torcida: `festa` de 0 a 1 */ torcida: (t: number, festa = 0) => { if (gente) { gente.tempo.value = t; gente.festa.value = festa; } }};
};

/** partículas que voam e caem: grama arrancada, papel picado, poeira. dt = segundos desde a explosão */
export const estilhacos = (o: {n: number; cores: string[]; tamanho: number; semente: string; origem: [number, number, number]; espalhar: [number, number, number]; forca: [number, number, number]; gravidade?: number; arrasto?: number}) => {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(o.tamanho, o.tamanho * 0.6), new THREE.MeshStandardMaterial({side: THREE.DoubleSide, roughness: 0.7}), o.n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), z = new THREE.Vector3(), um = new THREE.Vector3(), s = (k: string, i: number, a: number, b: number) => sorte(`${o.semente}${k}${i}`, a, b);
  const d = Array.from({length: o.n}, (_, i) => ({p: [0, 1, 2].map((j) => o.origem[j] + s('p' + j, i, -1, 1) * o.espalhar[j]), v: [s('v0', i, -1, 1) * o.forca[0], s('v1', i, 0.35, 1) * o.forca[1], s('v2', i, -1, 1) * o.forca[2]], g: [s('g0', i, -9, 9), s('g1', i, -9, 9), s('g2', i, 0, 6)]}));
  for (let i = 0; i < o.n; i++) m.setColorAt(i, c.set(o.cores[i % o.cores.length])); m.frustumCulled = false; m.castShadow = true;
  return {malha: m, em: (dt: number) => { m.visible = dt > 0; if (dt <= 0) return; const a = o.arrasto ?? 0.4, k = (1 - Math.exp(-a * dt)) / a, G = o.gravidade ?? 9.8;
    d.forEach((x, i) => { const y = x.p[1] + x.v[1] * k - (G * (dt - k)) / a; z.set(x.p[0] + x.v[0] * k, Math.max(0.01, y), x.p[2] + x.v[2] * k); const gi = y > 0.01 ? dt : 0.6; q.setFromEuler(e.set(x.g[0] * gi, x.g[1] * gi, x.g[2])); M.compose(z, q, um.set(1, 1, 1)); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; }};
};

/** rastro de luz que segue um ponto: f(t) = posição no segundo t */
export const rastro = (f: (t: number) => [number, number, number], cor: string, o: {dur?: number; raio?: number; forca?: number} = {}) => {
  const n = 28, geo = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * 2 * 3), al = new Float32Array((n + 1) * 2), id: number[] = []; for (let i = 0; i < n; i++) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('al', new THREE.BufferAttribute(al, 1)); geo.setIndex(id);
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {c: {value: new THREE.Color(cor).multiplyScalar(o.forca ?? 2.4)}}, vertexShader: 'attribute float al; varying float a; void main(){ a = al; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 c; varying float a; void main(){ gl_FragColor = vec4(c * a * a, 1.0); }'})); m.frustumCulled = false;
  return {malha: m, em: (t: number, cam: THREE.Camera, k = 1) => { const d = o.dur ?? 0.45, a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3(), l = new THREE.Vector3(), c0 = new THREE.Vector3(); let soma = 0; m.visible = k > 0;
    for (let i = 0; i <= n; i++) { const s = t - d * (1 - i / n); a.set(...f(Math.max(0, s))); b.set(...f(Math.max(0, s) + 0.01)); l.copy(b).sub(a); v.copy(cam.position).sub(a); l.cross(v); if (l.lengthSq() < 1e-9) l.set(1, 0, 0); l.normalize().multiplyScalar(Math.min(o.raio ?? 0.07, v.length() * 0.012) * (0.25 + (0.75 * i) / n)); pos.set([a.x + l.x, a.y + l.y, a.z + l.z, a.x - l.x, a.y - l.y, a.z - l.z], i * 6); soma += i ? a.distanceTo(c0) : 0; c0.copy(a); al[i * 2] = al[i * 2 + 1] = soma; }
    for (let i = 0; i < al.length; i++) al[i] = soma > 0.02 ? (al[i] / soma) * k * Math.min(1, soma / 1.2) : 0;   // some na ponta e nasce fraco
    geo.attributes.position.needsUpdate = true; geo.attributes.al.needsUpdate = true; }};
};
