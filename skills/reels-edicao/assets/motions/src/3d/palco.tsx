// Palco 3D para vídeo. Cada quadro é a média de várias amostras: em cada uma, o tempo anda dentro do obturador, a câmera
// anda dentro da lente e as luzes andam dentro do próprio tamanho. Daí saem, de uma vez e sem filtro, o desfoque de movimento,
// a profundidade de campo, a sombra suave e o serrilhado limpo. Depois vêm brilho, cor, vinheta e granulação.
// Só serve para vídeo renderizado: não foi feito para rodar ao vivo no celular.
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {tema} from '../tema';
import {AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {TexturePass} from 'three/examples/jsm/postprocessing/TexturePass.js';
import {ATRASO_PANO, Ar, Ceu, Painel, acertarAntes, RAIO_DA_FATIA, ambienteSoNoReflexo, ehPremium, fatiaDoCeu, guardarAntes, passeDoAr, porAr} from './premium';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export type Cor3D = {exposicao?: number; contraste?: number; saturacao?: number; temperatura?: number; vinheta?: number; grao?: number;
  brilho?: number; limiar?: number; raio?: number};
/** o que a função `montar` devolve. `atualizar(t)` põe TUDO no lugar para o segundo t: sem acumular nada de um quadro para o outro */
export type Cena3D = {cena: THREE.Scene; camera: THREE.PerspectiveCamera; atualizar: (t: number) => void;
  /** distância do foco, em metros, no segundo t */ foco?: (t: number) => number;
  /** luzes que projetam sombra: o tamanho da fonte (userData.tamanho, em metros) amacia a sombra */ luzes?: THREE.Light[];
  /** segundos em que a câmera corta: o obturador não atravessa o corte, senão as duas imagens se misturam num quadro */ cortes?: number[];
  /** luz que o chão devolve, em cor linear: só o premium usa. Sem ela, vale o chão do `ambiente` */ rebate?: THREE.Color;
  /** luz dos refletores espalhada no ar: só o premium usa */ ar?: Ar;
  /** quanto a imagem sobe, em fração da altura (0.1 = 192 px), sem mudar a perspectiva: tira a ação de trás da legenda */ subir?: (t: number) => number};
export type Ctx3D = {renderer: THREE.WebGLRenderer; largura: number; altura: number; dur: number; fps: number};

// amostras: qualidade; obturador: fração do quadro com a lente aberta; abertura: raio da lente, em metros
export const PRESETS = {
  leve: {amostras: 4, obturador: 0, abertura: 0, cor: {brilho: 0, grao: 0.012}},
  bonito: {amostras: 12, obturador: 0.45, abertura: 0.006, cor: {brilho: 0.16, grao: 0.02}},
  cinema: {amostras: 32, obturador: 0.5, abertura: 0.018, cor: {brilho: 0.22, grao: 0.028}},
  tecnico: {amostras: 8, obturador: 0, abertura: 0, cor: {brilho: 0, grao: 0, vinheta: 0}},
} as const;
export type Preset3D = keyof typeof PRESETS;
/** no estilo 3D premium, toda cena usa pelo menos estas amostras: a luz do ambiente é somada direção por direção */
export const AMOSTRAS_PREMIUM = 96;
/** embaralha as fatias de luz: sem isso, o começo do desfoque teria luz de cima e o fim, luz de baixo */
const salto = (n: number) => { const m = (a: number, b: number): number => (b ? m(b, a % b) : a); let k = Math.max(1, Math.round(n * 0.618)); while (m(k, n) !== 1) k++; return k; };

const halton = (i: number, b: number) => { let f = 1, r = 0; for (let n = i; n > 0; n = Math.floor(n / b)) { f /= b; r += f * (n % b); } return r; };

const FINAL = {
  uniforms: {tDiffuse: {value: null}, exposicao: {value: 1}, contraste: {value: 1.04}, saturacao: {value: 1.02}, temperatura: {value: 0}, vinheta: {value: 0.3},
    grao: {value: 0.02}, semente: {value: 0}, proporcao: {value: 1}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float exposicao, contraste, saturacao, temperatura, vinheta, grao, semente, proporcao; varying vec2 vUv;
    // ACES ajustado por Stephen Hill: realces que viram branco aos poucos, em vez de estourar
    vec3 aces(vec3 c) {
      const mat3 e = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777);
      const mat3 s = mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602);
      c = e * c; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(s * c, 0.0, 1.0);
    }
    float sorte(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb * exposicao;
      c *= vec3(1.0 + 0.12 * temperatura, 1.0, 1.0 - 0.12 * temperatura);
      vec2 d = (vUv - 0.5) * vec2(proporcao, 1.0); c *= 1.0 - vinheta * smoothstep(0.18, 0.95, dot(d, d) * 2.6);
      c = aces(c / 0.6 * 0.72);
      c = pow(c, vec3(1.0 / 2.2));
      c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, saturacao);
      c = clamp((c - 0.45) * contraste + 0.45, 0.0, 1.0);
      c += (sorte(gl_FragCoord.xy + semente * 17.0) - 0.5) * grao * 2.0 * (1.0 - 0.6 * dot(c, vec3(0.333)));
      gl_FragColor = vec4(c, 1.0);
    }`,
};

class Motor {
  renderer: THREE.WebGLRenderer; quadro: THREE.WebGLRenderTarget; soma: THREE.WebGLRenderTarget; comp: EffectComposer; final: ShaderPass; brilho: UnrealBloomPass;
  tela = new THREE.Scene(); orto = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); mat: THREE.ShaderMaterial; w: number; h: number; premium = ehPremium(); fatia?: THREE.DirectionalLight; ceu?: Ceu; panos: THREE.SkinnedMesh[] = []; ar = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), passeDoAr()); telaAr = new THREE.Scene();
  constructor(canvas: HTMLCanvasElement, w: number, h: number) {
    this.w = w; this.h = h; ambienteSoNoReflexo(this.premium);
    const r = this.renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
    r.setPixelRatio(1); r.setSize(w, h, false);
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping;    // a cor final é feita no último passo
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.quadro = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType}); if (this.premium) this.quadro.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.ar.frustumCulled = false; this.telaAr.add(this.ar);
    this.soma = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, depthBuffer: false});
    this.mat = new THREE.ShaderMaterial({uniforms: {t: {value: this.quadro.texture}, k: {value: 1}}, depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      // o teto evita que um único reflexo muito forte vire um ponto piscando
      fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 v; void main(){ gl_FragColor = vec4(min(texture2D(t, v).rgb, vec3(24.0)) * k, k); }'});
    this.tela.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat));
    this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType}));
    this.brilho = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.2, 0.6, 1);
    this.final = new ShaderPass(FINAL);
    this.comp.addPass(new TexturePass(this.soma.texture)); this.comp.addPass(this.brilho); this.comp.addPass(this.final);
  }
  /** luz do ambiente com sombra e roupa solta: liga uma vez, com a cena pronta */
  preparar(c: Cena3D) {
    if (!this.premium) return;
    const l = c.luzes?.find((x) => (x as THREE.DirectionalLight).isDirectionalLight && x.castShadow) as THREE.DirectionalLight | undefined, cores = c.cena.environment?.userData?.ceu as THREE.Color[] | undefined, forca = c.cena.environmentIntensity;
    c.cena.traverse((o) => { if (o.userData.antes) this.panos.push(o as THREE.SkinnedMesh); });
    if (!l || !cores) { ambienteSoNoReflexo(false); return; }
    const f = this.fatia = new THREE.DirectionalLight('#FFFFFF', 1), a = l.shadow.camera; f.castShadow = true; f.shadow.mapSize.set(1024, 1024); f.shadow.bias = -0.0006; f.shadow.normalBias = 0.03; f.shadow.radius = RAIO_DA_FATIA;
    Object.assign(f.shadow.camera, {left: a.left, right: a.right, top: a.top, bottom: a.bottom, near: 0.5, far: 60}); c.cena.add(f, f.target);
    this.ceu = {alto: cores[0], horizonte: cores[1], chao: c.rebate ? c.rebate.clone().multiplyScalar(1 / Math.max(0.01, forca)) : cores[2], forca, paineis: c.cena.environment!.userData.paineis as Painel[] | undefined};
  }
  desenhar(c: Cena3D, t: number, fps: number, quadro: number, amostras: number, obturador: number, abertura: number, cor: Cor3D) {
    const {renderer: r, w, h} = this, cam = c.camera;
    r.info.reset(); r.setClearColor(0x000000, 1);
    r.setRenderTarget(this.soma); r.setClearAlpha(0); r.clear(); r.setClearAlpha(1); r.autoClear = true;
    this.mat.uniforms.k.value = 1 / amostras;
    let de = Math.max(0, t - obturador / fps / 2), ate = t + obturador / fps / 2;
    for (const x of c.cortes ?? []) { if (x <= t) de = Math.max(de, x); else ate = Math.min(ate, x - 1e-4); }
    const sobe = (c.subir?.(t) ?? 0) * h;
    const pulo = salto(amostras), corte = Math.max(0, ...(c.cortes ?? []).filter((x) => x <= t));
    for (let i = 0; i < amostras; i++) {
      const ti = de + ((i + 0.5) / amostras) * (ate - de);
      if (this.panos.length) { c.atualizar(Math.max(corte, ti - ATRASO_PANO)); c.cena.updateMatrixWorld(); guardarAntes(this.panos); }
      c.atualizar(ti);
      if (this.panos.length) { c.cena.updateMatrixWorld(); acertarAntes(this.panos, ti); }
      if (this.fatia && this.ceu) { const l = c.luzes!.find((x) => x.castShadow) as THREE.DirectionalLight; this.fatia.target.position.copy(l.target.position); this.fatia.target.updateMatrixWorld(); fatiaDoCeu(this.fatia, this.ceu, (i * pulo) % amostras, amostras); }
      const luzes = (c.luzes ?? []).map((l) => [l, l.position.clone()] as const);
      luzes.forEach(([l], j) => { const a = halton(i + 1, 5) * 6.2832 + j * 1.7, m = Math.sqrt(halton(i + 1, 7)) * ((l.userData.tamanho as number) ?? 0); l.position.x += Math.cos(a) * m; l.position.y += Math.sin(a) * m; });
      cam.aspect = w / h; cam.setViewOffset(w, h, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5 + sobe, w, h); cam.updateMatrixWorld(true);
      if (abertura > 0 && c.foco) {   // a câmera anda na lente e a projeção compensa: só o plano do foco fica parado
        const a = i * 2.39996, m = Math.sqrt((i + 0.5) / amostras) * abertura, x = Math.cos(a) * m, y = Math.sin(a) * m, d = Math.max(0.2, c.foco(t));
        const alto = 2 * d * Math.tan((cam.fov * Math.PI) / 360) / cam.zoom;
        cam.translateX(x); cam.translateY(y); cam.updateMatrixWorld(true);
        cam.projectionMatrix.elements[8] -= (2 * x) / (alto * cam.aspect); cam.projectionMatrix.elements[9] -= (2 * y) / alto;
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      }
      r.setRenderTarget(this.quadro); r.render(c.cena, cam);
      luzes.forEach(([l, p]) => l.position.copy(p));
      r.autoClear = false; r.setRenderTarget(this.soma); r.render(this.tela, this.orto);
      if (this.premium && c.ar) { porAr(this.ar.material, c.ar, cam, this.quadro.depthTexture!, 1 / amostras); r.render(this.telaAr, this.orto); }
      r.autoClear = true;
    }
    const u = this.final.uniforms;
    for (const k of ['exposicao', 'contraste', 'saturacao', 'temperatura', 'vinheta', 'grao'] as const) if (cor[k] !== undefined) u[k].value = cor[k];
    u.semente.value = quadro % 97; u.proporcao.value = Math.min(1, w / h);
    this.brilho.enabled = (cor.brilho ?? 0) > 0; this.brilho.strength = cor.brilho ?? 0; this.brilho.threshold = cor.limiar ?? 1.1; this.brilho.radius = cor.raio ?? 0.65;
    r.setRenderTarget(null); this.comp.render(1 / fps);
  }
  fim() { this.quadro.dispose(); this.soma.dispose(); this.comp.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); }
}

export type Palco3DProps = {montar: (ctx: Ctx3D) => Cena3D | Promise<Cena3D>; preset?: Preset3D; amostras?: number; obturador?: number; abertura?: number; cor?: Cor3D;
  width?: number; height?: number; style?: React.CSSProperties};

/** O palco. `montar` roda uma vez e devolve a cena; `atualizar(t)` posiciona tudo a cada amostra. */
export const Palco3D: React.FC<Palco3DProps> = ({montar, preset = 'bonito', amostras, obturador, abertura, cor, width, height, style}) => {
  const frame = useCurrentFrame();
  const v = useVideoConfig(), w = width ?? v.width, h = height ?? v.height;
  const tela = useRef<HTMLCanvasElement>(null), motor = useRef<Motor | null>(null), cena = useRef<Cena3D | null>(null), medido = useRef(false);
  const [pronto, setPronto] = useState(false);
  const [espera] = useState(() => delayRender('montando a cena 3D', {timeoutInMilliseconds: 180000}));
  useEffect(() => {
    let vivo = true;
    (async () => {
      const m = motor.current = new Motor(tela.current!, w, h);
      cena.current = await montar({renderer: m.renderer, largura: w, altura: h, dur: v.durationInFrames / v.fps, fps: v.fps});
      m.preparar(cena.current); if (vivo) setPronto(true);
    })().catch(cancelRender);
    return () => { vivo = false; motor.current?.fim(); motor.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => {
    const m = motor.current, c = cena.current, p = PRESETS[preset];
    if (!pronto || !m || !c) return;
    try {
      // rascunho (menos de 16 amostras) vale como pedido; fora dele, o premium sobe para o mínimo dele
      const t0 = performance.now(), pede = amostras ?? p.amostras, n = m.premium && !(amostras && amostras < 16) ? Math.max(AMOSTRAS_PREMIUM, pede) : pede;
      m.desenhar(c, frame / v.fps, v.fps, frame, n, obturador ?? p.obturador, abertura ?? p.abertura, {...p.cor, ...cor});
      if (!medido.current) {
        medido.current = true;
        m.renderer.getContext().finish();
        const i = m.renderer.info;
        console.log(JSON.stringify({medida3d: {estilo: tema.animacao, preset, amostras: n, desenhosPorAmostra: Math.round(i.render.calls / n), triangulosPorAmostra: Math.round(i.render.triangles / n),
          texturas: i.memory.textures, geometrias: i.memory.geometries, primeiroQuadroMs: Math.round(performance.now() - t0)}}));
      }
      continueRender(espera);
    } catch (e) { cancelRender(e); }
  }, [frame, pronto, preset, amostras, obturador, abertura, cor, espera, v.fps]);
  return <AbsoluteFill style={style}><canvas ref={tela} width={w} height={h} style={{width: w, height: h}} /></AbsoluteFill>;
};
