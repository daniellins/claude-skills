import React from 'react';
import {areaDe} from './apoio';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {tema, sombra, alfa, mistura} from './tema';

export type DiagramaProps = {titulo?: string; nos: (string | {texto: string; em?: number})[]; fundo?: string; framesPorNo?: number};

// Fluxo vertical: caixas aparecem em sequência, ligadas por setas que se desenham.
export const Diagrama: React.FC<DiagramaProps> = ({titulo, nos, fundo, framesPorNo = 22}) => {
  const frame = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  const inicio = titulo ? 14 : 0;
  // Ajusta caixas ao espaço disponível (tela cheia, metade ou quadrado).
  const tituloH = titulo ? 150 : 0, area = areaDe(height);
  const base = nos.length * 150 + (nos.length - 1) * 90;
  const k = Math.min(1, (area.alto - tituloH) / base);
  const alturaCaixa = 150 * k, gap = 90 * k, fonte = Math.round(54 * Math.max(k, 0.72));
  const total = nos.length * alturaCaixa + (nos.length - 1) * gap;
  const topo = area.topo + (area.alto - total - tituloH) / 2 + tituloH;
  return (
    <AbsoluteFill style={{background: fundo ?? `radial-gradient(ellipse at 50% 45%, ${mistura(tema.escuro, tema.destaque, 0.18)} 0%, ${tema.escuro} 70%)`}}>
      {titulo && (
        <div style={{position: 'absolute', top: topo - tituloH + 10, width: '100%', display: 'flex', justifyContent: 'center',
          opacity: alfa(fundo, interpolate(frame, [0, 12], [0, 1], {extrapolateRight: 'clamp'}))}}>
          <span style={{fontFamily: tema.fonteTexto, fontWeight: 900, fontSize: 74, color: tema.claro,
            padding: '12px 36px', borderRadius: 20, textShadow: sombra(fundo, '0 4px 20px rgba(0,0,0,0.6)')}}>{titulo}</span>
        </div>
      )}
      {nos.map((n, i) => {
        const em = typeof n === 'object' ? n.em : undefined;
        const t0 = em !== undefined ? Math.max(0, em * fps) : inicio + i * framesPorNo;
        const s = spring({frame: frame - t0, fps, config: {damping: 15}});
        const y = topo + i * (alturaCaixa + gap);
        const seta = interpolate(frame, [t0 - 10, t0], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <React.Fragment key={i}>
            {i > 0 && (
              <svg style={{position: 'absolute', left: tema.largura / 2 - 20, top: y - gap}} width={40} height={gap}>
                <line x1={20} y1={8} x2={20} y2={8 + (gap - 30) * seta} stroke={tema.destaque} strokeWidth={8} strokeLinecap="round" />
                {seta > 0.95 && <polygon points={`6,${gap - 26} 34,${gap - 26} 20,${gap - 6}`} fill={tema.destaque} />}
              </svg>
            )}
            <div style={{position: 'absolute', top: y, left: 120, right: 120, height: alturaCaixa, borderRadius: 28,
              background: tema.painel, border: `4px solid ${i === nos.length - 1 ? tema.destaque : tema.apoio}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 40px', textAlign: 'center',
              fontFamily: tema.fonteTexto, fontWeight: 700, fontSize: fonte, color: tema.claro,
              opacity: alfa(fundo, s), transform: `scale(${0.8 + 0.2 * s})`}}>{typeof n === 'object' ? n.texto : n}</div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
