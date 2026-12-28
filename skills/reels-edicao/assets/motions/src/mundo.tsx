import React, {createContext, useContext} from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {tema, rgba} from './tema';
import {MOV} from './movimento';

// Mundo contínuo: um cenário em coordenadas próprias, maior que a tela, atravessado por uma câmera com chaves
// [segundo, foco x, foco y, zoom] ancoradas na fala. Chaves repetidas = pausa.

export const W = 1080, H = 1920;
export const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export type Chave = [number, number, number, number];

// Com `mapa` (pares [segundo na voz atual, segundo na voz de referência]) o mundo acompanha uma voz regravada.
type Mapa = [number, number][];
const TempoCtx = createContext<Mapa | undefined>(undefined);
export const Tempo: React.FC<{mapa?: Mapa; children: React.ReactNode}> = ({mapa, children}) => (
  <TempoCtx.Provider value={mapa && mapa.length > 1 ? mapa : undefined}>{children}</TempoCtx.Provider>
);
const converte = (t: number, de: number[], para: number[]) => interpolate(t, de, para, {extrapolateLeft: 'clamp', extrapolateRight: 'extend'});
/** Quadro no tempo de referência (substitui useCurrentFrame dentro de um mundo). */
export const useQuadro = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = useContext(TempoCtx);
  return m ? converte(frame / fps, m.map((p) => p[0]), m.map((p) => p[1])) * fps : frame;
};
/** Segundo de referência -> segundo real do vídeo (para sons e Sequence). */
export const useReal = () => {
  const m = useContext(TempoCtx);
  return (t: number) => (m ? converte(t, m.map((p) => p[1]), m.map((p) => p[0])) : t);
};

type Cam = {fx: number; fy: number; z: number};
const CamCtx = createContext<Cam>({fx: W / 2, fy: H / 2, z: 1});

/** Câmera do mundo. `impulso(t)` soma ao zoom (ex.: empurrão de impacto, sem tremor). */
export const Mundo: React.FC<{chaves: Chave[]; impulso?: (t: number) => number; children: React.ReactNode}> = ({chaves, impulso, children}) => {
  const frame = useQuadro();
  const {fps} = useVideoConfig();
  const t = chaves.map((c) => c[0] * fps);
  const k = (i: number) => interpolate(frame, t, chaves.map((c) => c[i]), {...CL, easing: MOV.move});
  const cam = {fx: k(1), fy: k(2), z: k(3) * (1 + (impulso ? impulso(frame / fps) : 0))};
  return <CamCtx.Provider value={cam}>{children}</CamCtx.Provider>;
};
export const useCam = () => useContext(CamCtx);
/** respiração da câmera (cerca de 2 % de zoom, período de ~5,7 s): nenhuma pausa fica congelada (QA: nada parado por 12+ quadros) */
export const RESPIRA = (t: number) => 0.018 * Math.sin(t * 1.1) + 0.006 * Math.sin(t * 2.7 + 1.3);

/** Plano de paralaxe: p = 1 é o cenário; p > 1 passa mais rápido e maior (primeiro plano); p < 1 é o fundo. */
export const Plano: React.FC<{p?: number; children: React.ReactNode}> = ({p = 1, children}) => {
  const {fx, fy, z} = useCam();
  const {height} = useVideoConfig(); // 1920 nos mundos de tela cheia; 960 na tela dividida
  const zz = z * (p > 1 ? 1 + (p - 1) * 0.25 : 1);
  return (
    <AbsoluteFill style={{overflow: 'visible'}}>
      <div style={{position: 'absolute', left: 0, top: 0, transformOrigin: '0 0',
        transform: `translate(${W / 2 - fx * p * zz}px, ${height / 2 - fy * p * zz}px) scale(${zz})`}}>{children}</div>
    </AbsoluteFill>
  );
};

export const Em: React.FC<{x: number; y: number; w?: number; h?: number; children?: React.ReactNode; style?: React.CSSProperties}> = ({x, y, w, h, children, style}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, ...style}}>{children}</div>
);

/** Texto cinético: palavras sobem de uma máscara em cascata; `realce` pinta linhas; `traco` sublinha a linha em realce. */
export const Frase: React.FC<{x: number; y: number; linhas: string[]; em: number; tam: number; realce?: number[]; traco?: boolean;
  alinha?: 'centro' | 'esquerda'; peso?: number; cor?: string}> = ({x, y, linhas, em, tam, realce = [], traco, alinha = 'centro', peso = 900, cor}) => {
  const frame = useQuadro();
  const {fps} = useVideoConfig();
  let k = 0;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: alinha === 'centro' ? 'translateX(-50%)' : undefined,
      textAlign: alinha === 'centro' ? 'center' : 'left', whiteSpace: 'nowrap'}}>
      {linhas.map((l, i) => {
        const pal = l.split(' ');
        const fim = em + (k + pal.length) * MOV.cascata + MOV.principal;
        const linha = pal.map((p, j) => {
          const e = em + (k + j) * MOV.cascata;
          return (
            <span key={j} style={{display: 'inline-block', overflow: 'hidden', paddingBottom: tam * 0.1, marginRight: j < pal.length - 1 ? tam * 0.26 : 0}}>
              <span style={{display: 'inline-block', fontFamily: tema.fonteTexto, fontWeight: peso, fontSize: tam, lineHeight: 1.02,
                letterSpacing: '-0.025em', color: realce.includes(i) ? tema.destaque : (cor ?? tema.claro),
                translate: interpolate(frame, [e * fps, (e + MOV.principal) * fps], ['0px 108%', '0px 0%'], {...CL, easing: MOV.entrada})}}>{p}</span>
            </span>
          );
        });
        k += pal.length;
        const prog = interpolate(frame, [(fim - 0.1) * fps, (fim + 0.35) * fps], [0, 1], {...CL, easing: MOV.move});
        return (
          <div key={i} style={{position: 'relative'}}>
            {linha}
            {traco && realce.includes(i) && (
              <div style={{position: 'absolute', left: 0, right: 0, bottom: -tam * 0.08, height: tam * 0.08, borderRadius: tam,
                background: tema.destaque, transformOrigin: '0 50%', scale: `${prog} 1`, rotate: '-1deg'}} />
            )}
          </div>
        );
      })}
    </div>
  );
};

/** Recorte (PNG com alfa) apoiado no chão: entra com mola a partir de `em` e tem sombra de contato. */
export const Recorte: React.FC<{src: string; x: number; y: number; w: number; em?: number; style?: React.CSSProperties; sombra?: boolean; visivel?: boolean}> = ({src, x, y, w, em = -1, style, sombra = true, visivel = true}) => {
  const frame = useQuadro();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - em * fps, fps, config: {damping: 16, stiffness: 140}});
  if (!visivel) return null;
  return (
    <Em x={x} y={y} w={w} style={{scale: String(0.85 + 0.15 * s), opacity: Math.min(1, s * 1.4), transformOrigin: '50% 100%', ...style}}>
      {sombra && <div style={{position: 'absolute', left: '15%', right: '15%', bottom: -10, height: 40, borderRadius: '50%',
        background: 'rgba(0,0,0,0.55)', filter: 'blur(14px)'}} />}
      <Img src={staticFile(src)} style={{width: '100%', display: 'block', position: 'relative'}} />
    </Em>
  );
};

/** Rótulo de tela (fora do mundo): título curto com crédito pequeno embaixo, para nomes técnicos e fontes. */
export const Rotulo: React.FC<{y: number; titulo: string; credito?: string; em: number; ate?: number}> = ({y, titulo, credito, em, ate}) => {
  const frame = useQuadro();
  const {fps} = useVideoConfig();
  const sai = ate ? interpolate(frame, [(ate - 0.3) * fps, ate * fps], [1, 0], {...CL, easing: MOV.saida}) : 1;
  const c = interpolate(frame, [(em + 0.35) * fps, (em + 0.75) * fps], [0, 1], {...CL, easing: MOV.entrada});
  if (frame < em * fps - 1 || sai <= 0) return null;
  return (
    <AbsoluteFill style={{opacity: sai}}>
      <Frase x={W / 2} y={y} linhas={[titulo]} em={em} tam={78} realce={[0]} />
      {credito && <div style={{position: 'absolute', top: y + 104, width: '100%', textAlign: 'center', opacity: c, fontFamily: tema.fonteTexto,
        fontWeight: 700, fontSize: 30, letterSpacing: 4, color: rgba(tema.claro, 0.75)}}>{credito.toUpperCase()}</div>}
    </AbsoluteFill>
  );
};
