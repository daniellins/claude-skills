// Exemplo de cena 3D realista, sem baixar nada: uma lente de câmera na bancada. A gordura embaça o vidro e o pano limpa, na palavra "pano".
// No plano: {"tipo": "cena", "tsx": "cenas/lente3d.tsx", "dados": {"panoEm": "pano", "titulo": ["A lente", "[suja]"], "depois": ["Lente", "[limpa]"]}}
import React, {useCallback} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Som, Titulo, rgba, tema} from '@kit';
import {Cena3D, Ctx3D, Palco3D, Preset3D, ambiente, chaves, luzComSombra, materialGasto, naMao, passo, pintar, relevoDe, ruidoDe, texturaDe} from '@kit/3d';

type Props = {panoEm?: number; titulo?: string[]; depois?: string[]; preset?: Preset3D};
const RAIO = 0.036, ALTO = 0.075;   // metros: uma lente de verdade tem uns 7 cm de diâmetro

const montar = ({renderer, dur, altura}: Ctx3D, panoEm: number): Cena3D => {
  const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.01, 20), grande = altura >= 1500;
  cena.background = new THREE.Color(tema.escuro).multiplyScalar(0.6); cena.fog = new THREE.Fog(cena.background, 0.5, 1.6);
  cena.environment = ambiente(renderer, {alto: '#1C2026', horizonte: '#4A4F57', chao: '#1A1410', paineis: [{pos: [-3, 4, 1], w: 4, h: 2, forca: 12}, {pos: [3, 1.6, 3], w: 1.2, h: 4, forca: 7}, {pos: [-4, 1, 3], w: 0.8, h: 4, cor: tema.destaque, forca: 4}]});
  const luz = luzComSombra({pos: [-0.35, 0.7, 0.25], forca: 2.6, area: 0.6, tamanho: 0.09}); cena.add(luz, luz.target);
  const por = (g: THREE.BufferGeometry, m: THREE.Material, y = 0, pai: THREE.Object3D = cena) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = o.receiveShadow = true; pai.add(o); return o; };

  // tábuas: veio é ruído esticado, e cada tábua tem o seu tom
  const veio = ruidoDe('veio', 4, 5), alt = (u: number, v: number) => { const y = v * 4, f = y - Math.floor(y); return veio(u * 0.5 + Math.floor(y) * 0.37, v * 7) - (f < 0.012 ? 0.8 : 0); };
  const madeira = new THREE.MeshPhysicalMaterial({roughness: 0.5, normalMap: relevoDe(1024, alt, 3, 5), normalScale: new THREE.Vector2(0.5, 0.5),
    map: texturaDe(1024, (u, v) => { const k = 0.55 + 0.75 * alt(u, v) + 0.12 * Math.sin(Math.floor(v * 4) * 2.4); return [0.42 * k, 0.27 * k, 0.17 * k]; }, true, 5)});
  por(new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2), madeira);
  const metal = materialGasto({cor: '#4A4D52', aspereza: 0.4, metal: 0.9, variacao: 0.2, relevo: 0.12, repetir: 2, semente: 'metal'});
  // corpo torneado: cada par é [raio, altura]
  por(new THREE.LatheGeometry([[0, 0], [0.9, 0], [0.92, 0.04], [0.92, 0.3], [1, 0.33], [1, 0.72], [0.96, 0.75], [0.96, 0.86], [1.02, 0.89], [1.02, 1], [0.93, 1], [0.86, 0.9], [0.8, 0.82], [0.4, 0.5], [0, 0.48]].map(([r, y]) => new THREE.Vector2(r * RAIO, y * ALTO)), 96), metal);
  // ranhuras do anel de foco: a mesma peça repetida, num desenho só
  const n = 90, dente = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0011, ALTO * 0.3, 0.0016), new THREE.MeshStandardMaterial({color: '#232527', roughness: 0.7}), n), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; dente.setMatrixAt(i, M.makeRotationY(a).setPosition(Math.sin(a) * RAIO * 1.005, ALTO * 0.52, Math.cos(a) * RAIO * 1.005)); } dente.castShadow = true; cena.add(dente);
  por(new THREE.TorusGeometry(RAIO * 0.965, 0.0007, 12, 96).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({color: tema.destaque, roughness: 0.35, metalness: 0.4}), ALTO * 0.8);

  // vidros: calotas com o reflexo colorido do tratamento antirreflexo
  const calota = (r: number, curva: number) => new THREE.SphereGeometry(r / Math.sin(curva), 64, 24, 0, Math.PI * 2, 0, curva).translate(0, -r / Math.tan(curva), 0);
  por(new THREE.CircleGeometry(RAIO * 0.34, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#020203'}), ALTO * 0.52);
  const vidro = (cor: string, op: number) => new THREE.MeshPhysicalMaterial({color: cor, roughness: 0.03, metalness: 0, transparent: true, opacity: op, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.9, iridescenceIOR: 1.8, envMapIntensity: 1.6, depthWrite: false});
  for (const [r, y, c] of [[0.55, 0.6, '#1B2A44'], [0.84, 0.86, '#231B3A']] as const) { const v = por(calota(RAIO * r, 0.5), vidro(c, 0.32), ALTO * y); v.castShadow = false; v.renderOrder = 1 + y; }

  // gordura: manchas com semente. O pano apaga por onde passa: um plano de corte anda junto com ele
  renderer.localClippingEnabled = true;
  const r1 = ruidoDe('gordura', 5, 4), corte = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
  const mancha = pintar(256, 256, (c) => { const d = c.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const k = Math.min(1, Math.max(0, r1((i % 256) / 256, Math.floor(i / 256) / 256) - 0.34) * 2.4); d.data.set([196, 200, 194, 40 + 120 * k], i * 4); } c.putImageData(d, 0, 0); });
  const filme = calota(RAIO * 0.842, 0.5), fp = filme.attributes.position, uv = filme.attributes.uv; for (let i = 0; i < fp.count; i++) uv.setXY(i, 0.5 + fp.getX(i) / RAIO / 2, 0.5 + fp.getZ(i) / RAIO / 2);   // mancha vista de cima, sem torcer no centro
  const suja = por(filme, new THREE.MeshStandardMaterial({map: mancha, transparent: true, roughness: 0.6, depthWrite: false, clippingPlanes: [corte]}), ALTO * 0.862); suja.castShadow = false; suja.renderOrder = 3;

  const dobra = ruidoDe('pano', 3, 3), tecido = new THREE.PlaneGeometry(0.075, 0.1, 60, 80).rotateX(-Math.PI / 2), p = tecido.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.016 * dobra(x * 9 + 0.5, z * 9 + 0.5) + 0.004 * Math.sin(x * 190 + z * 60) - 4.5 * (x * x + z * z)); } tecido.computeVertexNormals();
  const pano = por(tecido, new THREE.MeshPhysicalMaterial({color: new THREE.Color(tema.destaque).multiplyScalar(0.8), roughness: 0.95, sheen: 0.6, sheenRoughness: 0.5, side: THREE.DoubleSide}));

  let foco = 0.4;
  return {cena, camera, luzes: [luz], foco: () => foco, atualizar: (t) => {
    const k = passo(t, panoEm - 0.15, 1.0), x = -0.13 + 0.27 * k;
    pano.position.set(x, ALTO * 1.02 + 0.016 + 0.07 * Math.abs(k * 2 - 1) ** 3, 0.004 * Math.sin(t * 22) * k * (1 - k) * 4); pano.rotation.set(0, 0.25, 0.5 * (k - 0.5));
    corte.constant = -x; suja.visible = k < 0.98;
    const c = chaves(t, [[0, 0.2, 0.25, 0.36], [Math.max(0.1, panoEm), 0.08, 0.235, 0.27], [Math.max(panoEm + 0.4, dur), -0.05, 0.225, 0.25]]), m = naMao(t, 0.06), longe = grande ? 1.55 : 1.15;
    camera.position.set(c[0] * longe + m[0], c[1] * longe + m[1], c[2] * longe); camera.lookAt(0, ALTO * (grande ? 0.35 : 1.25), 0); foco = camera.position.distanceTo(new THREE.Vector3(0, ALTO, 0));
  }};
};

const Cena: React.FC<Props> = ({panoEm = 1.4, titulo = ['A lente', '[suja]'], depois = ['Lente', '[limpa]'], preset = 'bonito'}) => {
  const {fps, height} = useVideoConfig(), t = useCurrentFrame() / fps, monta = useCallback((c: Ctx3D) => montar(c, panoEm), []);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <AbsoluteFill style={{background: tema.escuro}}>
      <Palco3D preset={preset} abertura={preset === 'tecnico' || preset === 'leve' ? 0 : 0.0016} montar={monta} />
      <AbsoluteFill style={{background: `linear-gradient(180deg, ${rgba(tema.escuro, 0.85)} 0%, ${rgba(tema.escuro, 0)} 42%)`}} />
      <div style={{position: 'absolute', left: 64, right: 64, top: height >= 1500 ? 270 : 140}}>
        {t < panoEm + 0.75 ? <Titulo linhas={titulo} em={0} grande={height >= 1500} fator={0.85} /> : <Titulo linhas={depois} em={panoEm + 0.75} grande={height >= 1500} fator={0.85} />}
      </div>
      <Som em={panoEm} volume={0.3} />
    </AbsoluteFill>
  );
};
export default Cena;
