import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {tema, alfa, ehVerde} from './tema';

export type ListaProps = {titulo: string; itens: (string | {texto: string; em?: number})[]; tempos?: number[]; posicaoY?: number; lado?: 'esquerda' | 'direita';
  fundo?: string; saida?: boolean};

// Lista discreta sobre a fala: título e itens em pílulas compactas que deslizam da borda, cada item no segundo
// em que é falado (`tempos`, relativos ao início do motion). Ocupa uma coluna estreita e deixa o rosto livre.
// Pílulas opacas (painel da marca): funcionam com o chroma key do CapCut.
export const Lista: React.FC<ListaProps> = ({titulo, itens, tempos, posicaoY = 0.46, lado = 'esquerda', fundo, saida = true}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames, height} = useVideoConfig();
  const fim = saida ? interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1;
  const dir = lado === 'esquerda' ? -1 : 1;
  const entra = (inicio: number) => spring({frame: frame - inicio, fps, config: {damping: 18, stiffness: 140}});
  const pilula = (s: number): React.CSSProperties => ({
    display: 'inline-flex', alignItems: 'center', gap: 16, background: tema.painel, borderRadius: 999,
    padding: '12px 30px 12px 14px', border: `3px solid ${tema.destaque}`, // contorno sólido: contraste sobre roupa escura
    // no verde: sempre opaca, entra e sai deslizando de fora da tela; nos outros modos, fade + deslize curto
    opacity: ehVerde(fundo) ? (s > 0.001 ? 1 : 0) : s * fim,
    transform: `translateX(${ehVerde(fundo) ? ((1 - s) + (1 - fim)) * 1000 * dir : (1 - s) * 80 * dir}px)`,
  });
  const st = entra(0);
  return (
    <AbsoluteFill style={{background: fundo ?? 'transparent'}}>
      <div style={{position: 'absolute', top: posicaoY * height, [lado === 'esquerda' ? 'left' : 'right']: 60,
        display: 'flex', flexDirection: 'column', alignItems: lado === 'esquerda' ? 'flex-start' : 'flex-end', gap: 14}}>
        <div style={{...pilula(st), padding: '10px 28px', background: tema.destaque}}>
          <span style={{fontFamily: tema.fonteTexto, fontWeight: 800, fontSize: 34, color: tema.sobre, letterSpacing: 0.5}}>{titulo}</span>
        </div>
        {itens.map((it, i) => {
          const em = typeof it === 'object' && it.em !== undefined ? it.em : tempos?.[i];
          const s = entra(em !== undefined ? Math.round(em * fps) : 10 + i * 20);
          return (
            <div key={i} style={pilula(s)}>
              <span style={{width: 50, height: 50, borderRadius: 25, background: tema.destaque, color: tema.sobre, display: 'flex',
                alignItems: 'center', justifyContent: 'center', fontFamily: tema.fonteTexto, fontWeight: 800, fontSize: 28}}>{i + 1}</span>
              <span style={{fontFamily: tema.fonteTexto, fontWeight: 700, fontSize: 40, color: tema.claro}}>{typeof it === 'object' ? it.texto : it}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
