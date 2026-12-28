import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {tema, ehVerde} from './tema';

// Faixa de título (estilo abertura-faixa): barra realce com texto escuro em caixa alta, na emenda da tela dividida.
// Sobreposta em fundo verde: entra abrindo na horizontal (clip), 100% opaca, e não some (o corte termina o clipe).
export type FaixaProps = {texto: string; posicaoY?: number; fundo?: string; entrada?: boolean};

export const Faixa: React.FC<FaixaProps> = ({texto, posicaoY = 0.45, fundo, entrada = false}) => {
  const frame = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  const t = entrada ? interpolate(frame, [0, 0.3 * fps], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)}) : 1;
  const abre = ehVerde(fundo) ? `inset(0 ${(1 - t) * 50}% 0 ${(1 - t) * 50}%)` : 'none';
  return (
    <AbsoluteFill style={{background: fundo ?? 'transparent'}}>
      <div style={{position: 'absolute', top: posicaoY * height, left: 0, right: 0, transform: 'translateY(-50%)',
        display: 'flex', justifyContent: 'center', clipPath: abre}}>
        <div style={{background: tema.destaque, color: tema.sobre, fontFamily: tema.fonteTexto, fontWeight: 900, fontSize: 62,
          lineHeight: 1.1, textTransform: 'uppercase', textAlign: 'center', padding: '22px 46px', margin: '0 50px', borderRadius: 14}}>
          {texto}
        </div>
      </div>
    </AbsoluteFill>
  );
};
