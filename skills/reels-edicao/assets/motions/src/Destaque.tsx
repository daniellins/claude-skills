import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {tema, sombra, alfa, ehVerde} from './tema';

export type DestaqueProps = {texto: string; rotulo?: string; posicaoY?: number; fundo?: string};

// Pílula de palavra-chave / número que "salta" na tela (ex.: "-40% de custo").
export const Destaque: React.FC<DestaqueProps> = ({texto, rotulo, posicaoY, fundo}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames, height} = useVideoConfig();
  const py = posicaoY ?? (height >= 1920 ? 0.55 : 0.38);
  const s = spring({frame, fps, config: {damping: 10, stiffness: 180}});
  const saida = interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: fundo ?? 'transparent'}}>
      <div style={{position: 'absolute', top: `${py * 100}%`, width: '100%', display: 'flex', flexDirection: 'column',
        alignItems: 'center', gap: 14, opacity: alfa(fundo, ehVerde(fundo) ? 1 : saida),
        transform: `scale(${(0.6 + 0.4 * s) * (ehVerde(fundo) ? saida : 1)})`}}>
        {rotulo && <div style={{fontFamily: tema.fonteTexto, fontWeight: 600, fontSize: 40, color: tema.claro,
          textShadow: sombra(fundo, '0 3px 14px rgba(0,0,0,0.7)'), letterSpacing: 2, textTransform: 'uppercase'}}>{rotulo}</div>}
        <div style={{background: tema.destaque, color: tema.sobre, fontFamily: tema.fonteTexto, fontWeight: 800, fontSize: 92,
          padding: '14px 44px', borderRadius: 999, boxShadow: sombra(fundo, '0 12px 40px rgba(0,0,0,0.45)')}}>{texto}</div>
      </div>
    </AbsoluteFill>
  );
};
