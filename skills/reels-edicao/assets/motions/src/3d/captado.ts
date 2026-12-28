// Movimentos captados da CMU (chute, arremesso, marcação, freada) passados para o esqueleto das pessoas da Rocketbox.
// Os dois esqueletos têm proporções e poses de repouso diferentes: o que se copia é o giro de cada osso no mundo, não o ângulo local.
import * as THREE from 'three';
import {staticFile} from 'remotion';
import {BVHLoader} from 'three/examples/jsm/loaders/BVHLoader.js';

/** `de`, `marca`, `ate`: segundos no arquivo original. `marca` é o instante que importa: o pé na bola, a bola saindo da mão, a parada.
 *  `osso`: o que chega ao ponto marcado. `mira`: para onde esse osso ia na marca vira a frente do movimento; sem ela, vale a frente do quadril; 'vem', a direção da corrida até ali */
export const CAPTADOS = {
  chutar: {de: 2.35, marca: 3.375, ate: 4.4, osso: 'R Toe0', mira: 'RightToeBase'},
  'chutar-2': {de: 0.12, marca: 1.135, ate: 2.35, osso: 'R Toe0', mira: 'RightToeBase'},
  arremessar: {de: 3.2, marca: 3.68, ate: 4.7, osso: 'R Hand', mira: 'RightHand'},
  /** marcar: passo lateral baixo para a esquerda da pessoa; marcar-2: para a direita */
  marcar: {de: 0.1, marca: 0.6, ate: 1.35, osso: 'Pelvis', mira: ''},
  'marcar-2': {de: 1.45, marca: 2.05, ate: 2.95, osso: 'Pelvis', mira: ''},
  frear: {de: 0.02, marca: 0.86, ate: 2.2, osso: 'Pelvis', mira: 'vem'},
} as const;
export type Captado = keyof typeof CAPTADOS;
export const ehCaptado = (n: string): n is Captado => n in CAPTADOS;
/** por onde o corpo passa, em cm do esqueleto, contado da marca: [x, z] em cada passo de 1/60 s */
export type Trajeto = {passo: number; pontos: Float32Array; marca: number; duracao: number};

const LADO = (s: 'Left' | 'Right', l: 'L' | 'R') => [[`${l} Clavicle`, `${s}Shoulder`, `${l} UpperArm`, `${s}Arm`], [`${l} UpperArm`, `${s}Arm`, `${l} Forearm`, `${s}ForeArm`], [`${l} Forearm`, `${s}ForeArm`, `${l} Hand`, `${s}Hand`], [`${l} Hand`, `${s}Hand`],
  [`${l} Thigh`, `${s}UpLeg`, `${l} Calf`, `${s}Leg`], [`${l} Calf`, `${s}Leg`, `${l} Foot`, `${s}Foot`], [`${l} Foot`, `${s}Foot`, `${l} Toe0`, `${s}ToeBase`], [`${l} Toe0`, `${s}ToeBase`]];
// [osso da pessoa, osso da captura, e o osso seguinte de cada um, que dá a direção]
const PARES: string[][] = [['Pelvis', 'Hips'], ['Spine', 'LowerBack'], ['Spine1', 'Spine'], ['Spine2', 'Spine1'], ['Neck', 'Neck1'], ['Head', 'Head'], ...LADO('Left', 'L'), ...LADO('Right', 'R')];
export const nomeCurto = (n: string) => n.replace(/^Bip0\d_?/, '').replace(/_/g, ' ') || 'raiz';

export const carregarCaptado = async (nome: Captado, modelo: THREE.Object3D): Promise<{clipe: THREE.AnimationClip; trajeto: Trajeto}> => {
  const r = await fetch(staticFile(`3d/${nome === 'marcar-2' ? 'marcar' : nome}.bvh`)); if (!r.ok) throw new Error(`não achei ${nome}.bvh. Rode scripts/modelos3d.py`);
  const {skeleton, clip} = new BVHLoader().parse(await r.text()), C = CAPTADOS[nome], osC = skeleton.bones, iC = new Map(osC.map((b, i) => [b.name, i])), pai = osC.map((b) => osC.indexOf(b.parent as THREE.Bone));
  const giro = osC.map((b) => clip.tracks.find((t) => t.name === `${b.name}.quaternion`)?.values), hips = clip.tracks.find((t) => t.name === 'Hips.position')!.values, dt = clip.tracks[0].times[1] - clip.tracks[0].times[0];
  /** giro e lugar de cada osso da captura no quadro q */
  const mundo = (q: number) => { const Q: THREE.Quaternion[] = [], P: THREE.Vector3[] = [];
    osC.forEach((b, i) => { const g = giro[i], l = g ? new THREE.Quaternion(g[q * 4], g[q * 4 + 1], g[q * 4 + 2], g[q * 4 + 3]) : new THREE.Quaternion(); if (pai[i] < 0) { Q[i] = l; P[i] = new THREE.Vector3(hips[q * 3], hips[q * 3 + 1], hips[q * 3 + 2]); } else { Q[i] = Q[pai[i]].clone().multiply(l); P[i] = b.position.clone().applyQuaternion(Q[pai[i]]).add(P[pai[i]]); } });
    return {Q, P}; };
  const T = mundo(0), em = (s: number) => Math.min(hips.length / 3 - 1, Math.max(1, Math.round(s / dt))), qm = em(C.marca), v3 = (m: ReturnType<typeof mundo>, n: string) => m.P[iC.get(n)!];
  // para onde o movimento aponta na marca: vira o +z da pessoa
  let d: THREE.Vector3; if (C.mira === 'vem') d = v3(mundo(qm - 30), 'Hips').clone().sub(v3(mundo(em(C.de)), 'Hips')); else if (C.mira) d = v3(mundo(qm + 3), C.mira).clone().sub(v3(mundo(qm - 3), C.mira)); else { const m = mundo(qm); d = v3(m, 'LeftUpLeg').clone().sub(v3(m, 'RightUpLeg')).cross(new THREE.Vector3(0, 1, 0)); }
  const vira = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(d.x, d.z));
  // repouso da pessoa, no espaço do modelo
  modelo.updateMatrixWorld(true); const inv = modelo.matrixWorld.clone().invert(), ossos: THREE.Bone[] = [], rep = new Map<string, {q: THREE.Quaternion; p: THREE.Vector3; b: THREE.Bone}>();
  modelo.traverse((o) => { if ((o as THREE.Bone).isBone) { ossos.push(o as THREE.Bone); const m = inv.clone().multiply(o.matrixWorld), q = new THREE.Quaternion(), p = new THREE.Vector3(); m.decompose(p, q, new THREE.Vector3()); rep.set(nomeCurto(o.name), {q, p, b: o as THREE.Bone}); } });
  const alinha = new Map<string, {i: number; q: THREE.Quaternion}>();
  for (const [a, c, a2, c2] of PARES) { const x = rep.get(a), i = iC.get(c); if (!x || i === undefined) continue; const q = new THREE.Quaternion();
    if (a2 && rep.get(a2)) q.setFromUnitVectors(rep.get(a2)!.p.clone().sub(x.p).normalize(), v3(T, c2).clone().sub(v3(T, c)).normalize());
    alinha.set(a, {i, q: q.multiply(x.q)}); }
  const raiz = rep.get('raiz')!, pelve = rep.get('Pelvis')!, solaC = Math.min(v3(T, 'LeftToeBase').y, v3(T, 'RightToeBase').y), escala = pelve.p.y / (v3(T, 'Hips').y - solaC), T0 = T.Q.map((q) => q.clone().invert());
  const q0 = em(C.de), q1 = em(C.ate), pq = 2, n = Math.floor((q1 - q0) / pq) + 1, tempos = new Float32Array(n), pos = new Float32Array(n * 3), pontos = new Float32Array(n * 2), sai = new Map<string, Float32Array>(), marca = v3(mundo(qm), 'Hips').clone().applyQuaternion(vira);
  const paiInv = new THREE.Quaternion(); if (raiz.b.parent) { const m = inv.clone().multiply(raiz.b.parent.matrixWorld); m.decompose(new THREE.Vector3(), paiInv, new THREE.Vector3()); paiInv.invert(); }
  for (let k = 0; k < n; k++) {
    const m = mundo(q0 + k * pq), W = new Map<THREE.Object3D, THREE.Quaternion>(); tempos[k] = k * pq * dt;
    const delta = (i: number) => vira.clone().multiply(m.Q[i]).multiply(T0[i]);
    for (const b of ossos) {
      const nm = nomeCurto(b.name), al = nm === 'raiz' ? {i: iC.get('Hips')!, q: raiz.q} : alinha.get(nm), P = b.parent && W.get(b.parent), w = al ? delta(al.i).multiply(al.q) : P!.clone().multiply(b.quaternion); W.set(b, w);
      if (!al) continue;
      const l = (P ? P.clone().invert() : paiInv.clone()).multiply(w); let s = sai.get(b.name); if (!s) sai.set(b.name, (s = new Float32Array(n * 4))); s.set([l.x, l.y, l.z, l.w], k * 4);
    }
    const h = v3(m, 'Hips').clone().applyQuaternion(vira), y = (h.y - solaC) * escala, dif = raiz.p.clone().sub(pelve.p).applyQuaternion(delta(iC.get('Hips')!)), p = new THREE.Vector3(dif.x, y + dif.y, dif.z).applyQuaternion(paiInv);
    pos.set([p.x, p.y, p.z], k * 3); pontos.set([(h.x - marca.x) * escala, (h.z - marca.z) * escala], k * 2);
  }
  const trilhas: THREE.KeyframeTrack[] = [new THREE.VectorKeyframeTrack(`${raiz.b.name}.position`, tempos as unknown as number[], pos as unknown as number[])];
  for (const [nm, v] of sai) trilhas.push(new THREE.QuaternionKeyframeTrack(`${nm}.quaternion`, tempos as unknown as number[], v as unknown as number[]));
  return {clipe: new THREE.AnimationClip(nome, tempos[n - 1], trilhas), trajeto: {passo: pq * dt, pontos, marca: C.marca - C.de, duracao: tempos[n - 1]}};
};
/** lugar do corpo dt segundos depois da marca, em cm do esqueleto. Antes e depois do trecho captado, segue na mesma velocidade */
export const noTrajeto = (j: Trajeto, dt: number): [number, number] => {
  const n = j.pontos.length / 2, x = (dt + j.marca) / j.passo, i = Math.min(n - 2, Math.max(0, Math.floor(x))), f = x - i, k = f < 0 || f > 1 ? 4 : 1, a = Math.min(n - 1 - k, i);
  const v = (c: number) => (k === 1 ? j.pontos[i * 2 + c] + (j.pontos[i * 2 + 2 + c] - j.pontos[i * 2 + c]) * f : (f < 0 ? j.pontos[c] : j.pontos[(n - 1) * 2 + c]) + ((j.pontos[(a + k) * 2 + c] - j.pontos[a * 2 + c]) / k) * (f < 0 ? x : x - (n - 1)));
  return [v(0), v(1)];
};
