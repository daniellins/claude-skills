import React, {useEffect, useMemo, useState} from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, cancelRender, continueRender, delayRender, interpolate, staticFile,
  useCurrentFrame, useVideoConfig} from 'remotion';
import {Lottie, LottieAnimationData} from '@remotion/lottie';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader.js';
import {renderToStaticMarkup} from 'react-dom/server';
import {icons} from 'lucide-react';
import {tema, rgba} from './tema';
import {MOV, useProgresso, useEntrada, FundoVivo, Camera, Som} from './movimento';
import {Titulo, Sobretitulo, Icone, Numero} from './CenaPro';

// Cena visual: a imagem conta a ideia e o título fica em 1 a 3 palavras (a legenda leva a frase falada).
// `cheia: true` (imagem ou vídeo) ocupa a tela toda, com degradê escuro em cima para o título.
export type Visual =
  | {tipo: 'imagem'; src: string; em?: number; cheia?: boolean; zoom?: number}
  | {tipo: 'video'; src: string; em?: number; cheia?: boolean; inicio?: number}
  | {tipo: 'lottie'; src: string; em?: number; loop?: boolean; velocidade?: number}
  | {tipo: 'icone3d'; icone: keyof typeof icons; em?: number; cor?: string}
  | {tipo: 'esquema'; em?: number; nos: {texto: string; icone?: keyof typeof icons; em: number}[]; destaque?: number}
  | {tipo: 'numero'; texto: string; rotulo?: string; em?: number};

export type CenaVisualProps = {sobretitulo?: string; sobretituloEm?: number; titulo?: string[]; tituloEm?: number;
  visual: Visual; fundo?: string; som?: boolean};

const caixaDe = (height: number, comTitulo: boolean) => (height >= 1500 ? {w: 960, h: 820, topo: 520, titulo: 290}
  : comTitulo ? {w: 940, h: 490, topo: 370, titulo: 140} : {w: 960, h: 720, topo: 140, titulo: 140});  // área do visual
const CaixaCtx = React.createContext(caixaDe(1920, true));
const fonte = (src: string) => (/^https?:/.test(src) ? src : staticFile(src));

const Moldura: React.FC<{em: number; children: React.ReactNode}> = ({em, children}) => {
  const CAIXA = React.useContext(CaixaCtx);
  const t = useProgresso(em, MOV.principal);
  const e = useEntrada(em, MOV.principal, 40);
  return (
    <div style={{...e, width: CAIXA.w, height: CAIXA.h, borderRadius: 36, overflow: 'hidden', position: 'relative',
      boxShadow: `0 ${30 * t}px ${80 * t}px rgba(0,0,0,0.55)`, border: `2px solid ${rgba(tema.destaque, 0.35)}`}}>
      {children}
    </div>
  );
};

const KenBurns: React.FC<{src: string; em: number; zoom: number}> = ({src, em, zoom}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const s = interpolate(frame, [em * fps, durationInFrames], [1, zoom], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <Img src={fonte(src)} style={{width: '100%', height: '100%', objectFit: 'cover', scale: String(s)}} />;
};

const Video: React.FC<{src: string; inicio: number}> = ({src, inicio}) => {
  const {fps} = useVideoConfig();
  return <OffthreadVideo src={fonte(src)} muted trimBefore={Math.round(inicio * fps)}
    style={{width: '100%', height: '100%', objectFit: 'cover'}} />;
};

const LottieArquivo: React.FC<{src: string; loop?: boolean; velocidade?: number}> = ({src, loop, velocidade}) => {
  const [dados, setDados] = useState<LottieAnimationData | null>(null);
  const [h] = useState(() => delayRender(`lottie ${src}`));
  useEffect(() => {
    fetch(fonte(src)).then((r) => r.json()).then((j) => { setDados(j); continueRender(h); }).catch(cancelRender);
  }, [src, h]);
  if (!dados) return null;
  return <Lottie animationData={dados} loop={loop} playbackRate={velocidade} style={{width: '100%', height: '100%'}} />;
};

// Ícone Lucide (traço 24x24) vira tubos 3D: cada trecho do SVG é um tubo, com esferas nas pontas (linecap redondo)
const Curva3 = class extends THREE.Curve<THREE.Vector3> {
  constructor(private c: THREE.Curve<THREE.Vector2>) { super(); }
  getPoint(t: number, alvo = new THREE.Vector3()) { const p = this.c.getPoint(t); return alvo.set(p.x - 12, 12 - p.y, 0); }
};
const useTubos = (nome: keyof typeof icons) => useMemo(() => {
  const I = icons[nome];
  const svg = renderToStaticMarkup(<I size={24} strokeWidth={2} />);
  const geos: THREE.BufferGeometry[] = [];
  for (const p of new SVGLoader().parse(svg).paths) {
    for (const sp of p.subPaths) {
      const c = new Curva3(sp as unknown as THREE.Curve<THREE.Vector2>);
      geos.push(new THREE.TubeGeometry(c, 160, 1.05, 14, sp.autoClose));
      if (!sp.autoClose) for (const t of [0, 1]) geos.push(new THREE.SphereGeometry(1.05, 16, 12).translate(...c.getPoint(t).toArray()));
    }
  }
  return geos;
}, [nome]);

const Icone3D: React.FC<{icone: keyof typeof icons; em: number; cor: string}> = ({icone, em, cor}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const CAIXA = React.useContext(CaixaCtx);
  const geos = useTubos(icone);
  const t = interpolate(frame, [em * fps, (em + 0.8) * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOV.entrada});
  const giro = (1 - t) * -1.4 + Math.sin(frame / 38) * 0.32;   // chega girando e depois balança devagar
  return (
    <ThreeCanvas width={CAIXA.w} height={CAIXA.h} camera={{position: [0, 0, 46], fov: 35}}>
      <ambientLight intensity={0.55} />
      <directionalLight position={[8, 12, 20]} intensity={2.2} color="#FFFFFF" />
      <directionalLight position={[-14, -6, 8]} intensity={0.9} color={tema.apoio} />
      <pointLight position={[0, 0, 30]} intensity={180} color="#FFFFFF" />
      <group scale={0.0001 + t} rotation={[0.18 + Math.sin(frame / 55) * 0.08, giro, 0]}>
        {geos.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshStandardMaterial color={cor} metalness={0.55} roughness={0.28} emissive={cor} emissiveIntensity={0.08} />
          </mesh>
        ))}
      </group>
    </ThreeCanvas>
  );
};

// Esquema: nós empilhados com setas que se desenham. O nó `destaque` fica em realce.
const Esquema: React.FC<{nos: {texto: string; icone?: keyof typeof icons; em: number}[]; destaque?: number}> = ({nos, destaque}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const CAIXA = React.useContext(CaixaCtx);
  const alto = Math.min(150, (CAIXA.h - 126 * nos.length) / Math.max(1, nos.length - 1));
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0}}>
      {nos.map((n, i) => {
        const e = useEntrada(n.em, MOV.principal, 30);
        const realce = destaque === i;
        const seta = i < nos.length - 1 ? interpolate(frame, [(nos[i + 1].em - 0.35) * fps, (nos[i + 1].em - 0.05) * fps], [0, 1],
          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOV.move}) : 0;
        return (
          <React.Fragment key={i}>
            <div style={{...e, display: 'flex', alignItems: 'center', gap: 22, minWidth: 560, justifyContent: 'center',
              background: realce ? tema.destaque : rgba(tema.painel, 0.95), color: realce ? tema.sobre : tema.claro,
              border: `3px solid ${realce ? tema.destaque : rgba(tema.destaque, 0.6)}`, borderRadius: 28, padding: '26px 44px',
              fontFamily: tema.fonteTexto, fontWeight: 800, fontSize: 54, boxShadow: '0 18px 40px rgba(0,0,0,0.45)'}}>
              <Icone nome={n.icone} em={n.em} tamanho={58} cor={realce ? tema.sobre : tema.destaque} />{n.texto}
            </div>
            {i < nos.length - 1 && (
              <svg width={60} height={alto} viewBox={`0 0 60 ${alto}`} style={{overflow: 'visible'}}>
                <line x1={30} y1={8} x2={30} y2={alto - 14} stroke={tema.destaque} strokeWidth={6} strokeLinecap="round"
                  strokeDasharray={alto} strokeDashoffset={alto * (1 - seta)} />
                <path d={`M14 ${alto - 30} L30 ${alto - 10} L46 ${alto - 30}`} fill="none" stroke={tema.destaque} strokeWidth={6}
                  strokeLinecap="round" strokeLinejoin="round" opacity={seta > 0.9 ? 1 : 0} />
              </svg>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export const CenaVisual: React.FC<CenaVisualProps> = ({sobretitulo, sobretituloEm, titulo = [], tituloEm = 0, visual, fundo, som = true}) => {
  const em = visual.em ?? 0;
  const {height} = useVideoConfig();
  const CAIXA = caixaDe(height, titulo.length > 0 || !!sobretitulo);
  const cheia = (visual.tipo === 'imagem' || visual.tipo === 'video') && visual.cheia;
  const conteudo = (() => {
    switch (visual.tipo) {
      case 'imagem': return <KenBurns src={visual.src} em={em} zoom={visual.zoom ?? 1.12} />;
      case 'video': return <Video src={visual.src} inicio={visual.inicio ?? 0} />;
      case 'lottie': return (  // a animação começa em `em`, não no início da cena
        <Sequence from={Math.max(0, Math.round(em * tema.fps))} layout="none">
          <LottieArquivo src={visual.src} loop={visual.loop} velocidade={visual.velocidade} />
        </Sequence>
      );
      case 'icone3d': return <Icone3D icone={visual.icone} em={em} cor={visual.cor ?? tema.destaque} />;
      case 'esquema': return <Esquema nos={visual.nos} destaque={visual.destaque} />;
      case 'numero': return <Numero tipo="numero" texto={visual.texto} rotulo={visual.rotulo} em={em} />;
    }
  })();
  const emMoldura = visual.tipo === 'imagem' || visual.tipo === 'video';
  return (
    <CaixaCtx.Provider value={CAIXA}><AbsoluteFill>
      <FundoVivo fundo={fundo} />
      {cheia && (
        <AbsoluteFill style={useEntrada(em, MOV.principal, 0)}>
          {conteudo}
          <AbsoluteFill style={{background: `linear-gradient(180deg, ${rgba(tema.escuro, 0.92)} 0%, ${rgba(tema.escuro, 0.55)} 30%, ${rgba(tema.escuro, 0)} 48%, ${rgba(tema.escuro, 0)} 62%, ${rgba(tema.escuro, 0.75)} 100%)`}} />
        </AbsoluteFill>
      )}
      <Camera>
        <AbsoluteFill style={{alignItems: 'center'}}>
          <div style={{position: 'absolute', top: CAIXA.titulo, width: '100%', padding: '0 64px', boxSizing: 'border-box',
            display: 'flex', flexDirection: 'column', gap: 28}}>
            {sobretitulo && <Sobretitulo texto={sobretitulo} em={sobretituloEm ?? tituloEm} />}
            {titulo.length > 0 && <Titulo linhas={titulo} em={tituloEm} grande={false} />}
          </div>
          {!cheia && (
            <div style={{position: 'absolute', top: CAIXA.topo, width: CAIXA.w, height: CAIXA.h, display: 'flex',
              alignItems: 'center', justifyContent: 'center'}}>
              {emMoldura ? <Moldura em={em}>{conteudo}</Moldura> : conteudo}
            </div>
          )}
        </AbsoluteFill>
      </Camera>
      {som && titulo.length > 0 && <Som em={tituloEm} nome="whoosh" />}
      {som && visual.tipo !== 'esquema' && <Som em={em} nome="whoosh" volume={0.16} />}
      {som && visual.tipo === 'esquema' && visual.nos.map((n, i) => <Som key={i} em={n.em} nome="mouse-click" volume={0.18} />)}
    </AbsoluteFill></CaixaCtx.Provider>
  );
};
