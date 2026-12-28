import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {mistura, tema} from './tema';
import {MOV} from './movimento';

// Uma ideia por cena: o título entra na palavra falada e um único objeto (PNG recortado) apoia.
// Na metade de cima, texto à esquerda e objeto à direita; em tela cheia, texto em cima e objeto no centro.
export type ReforcoProps = {
  sobretitulo?: string; titulo: string[]; tituloEm?: number; realce?: number[];
  /** quando cada linha entra (segundos); sem isto, as linhas entram em cascata a partir de tituloEm */
  linhaEm?: number[];
  objeto?: string; objetoEm?: number; objetoLargura?: number; fundo?: string;
};

const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const Reforco: React.FC<ReforcoProps> = ({sobretitulo, titulo, tituloEm = 0.1, linhaEm, realce = [], objeto, objetoEm = 0.25, objetoLargura, fundo}) => {
  const frame = useCurrentFrame();
  const {fps, height, width} = useVideoConfig();
  const t = frame / fps;
  const dividida = height < 1200;
  const tam = dividida ? (titulo.some((l) => l.length > 14) ? 70 : 84) : (titulo.some((l) => l.length > 16) ? 92 : 108);
  const obj = spring({frame: frame - objetoEm * fps, fps, config: {damping: 15, stiffness: 130}});
  const flutua = Math.sin(t * 1.6) * 8;
  const ow = objetoLargura ?? (dividida ? 400 : 640);
  let k = 0;
  const linhas = titulo.map((l, i) => {
    const pal = l.split(' ');
    const out = (
      <div key={i} style={{whiteSpace: 'nowrap'}}>
        {pal.map((p, j) => {
          const e = linhaEm ? linhaEm[i] + j * MOV.cascata : tituloEm + (k + j) * MOV.cascata;
          return (
            <span key={j} style={{display: 'inline-block', overflow: 'hidden', paddingBottom: tam * 0.1, marginRight: j < pal.length - 1 ? tam * 0.24 : 0}}>
              <span style={{display: 'inline-block', fontFamily: tema.fonteTexto, fontWeight: 900, fontSize: tam, lineHeight: 1.04, letterSpacing: '-0.025em',
                color: realce.includes(i) ? tema.destaque : tema.claro,
                translate: interpolate(frame, [e * fps, (e + MOV.principal) * fps], ['0px 108%', '0px 0%'], {...CL, easing: MOV.entrada})}}>{p}</span>
            </span>
          );
        })}
      </div>
    );
    k += pal.length;
    return out;
  });
  const sob = sobretitulo ? (
    <div style={{fontFamily: tema.fonteTexto, fontWeight: 800, fontSize: dividida ? 30 : 36, letterSpacing: 6, color: tema.destaque, textTransform: 'uppercase', marginBottom: 18,
      opacity: interpolate(t, [0, 0.3], [0, 1], CL)}}>{sobretitulo}</div>
  ) : null;
  return (
    <AbsoluteFill style={{background: fundo ?? `radial-gradient(ellipse at 70% 45%, ${mistura(tema.escuro, tema.destaque, 0.18)} 0%, ${tema.escuro} 65%)`}}>
      {/* avanço lento contínuo (cerca de 1,5 %/s): a cena nunca fica parada (QA: nada parado por 12+ quadros) */}
      <AbsoluteFill style={{scale: String(1 + 0.015 * t)}}>
      {dividida ? (
        <>
          <div style={{position: 'absolute', left: 70, top: 0, bottom: 0, width: objeto ? 560 : width - 140, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
            {sob}{linhas}
          </div>
          {objeto && (
            <div style={{position: 'absolute', right: 50, top: height / 2 + flutua, width: ow, translate: '0 -50%', scale: String(0.7 + 0.3 * obj), opacity: Math.min(1, obj * 1.5)}}>
              <Img src={staticFile(objeto)} style={{width: '100%', display: 'block', filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.55))'}} />
            </div>
          )}
        </>
      ) : (
        <>
          <div style={{position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center'}}>{sob}{linhas}</div>
          {objeto && (
            <div style={{position: 'absolute', left: (width - ow) / 2, top: 760 + flutua, width: ow, scale: String(0.7 + 0.3 * obj), opacity: Math.min(1, obj * 1.5), transformOrigin: '50% 0%'}}>
              <Img src={staticFile(objeto)} style={{width: '100%', maxHeight: 700, objectFit: 'contain', display: 'block', filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.55))'}} />
            </div>
          )}
        </>
      )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
