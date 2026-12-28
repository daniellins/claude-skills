// Sistema de movimento: uma família de easing, uma unidade de tempo, um ritmo de cascata, sem quicar.
// Três camadas: principal, apoio e ambiente. Um único momento forte por peça.
import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, Solid, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import {noise2D} from '@remotion/noise';
import {noise} from '@remotion/effects/noise';
import {vignette} from '@remotion/effects/vignette';
import {lightLeak} from '@remotion/effects/light-leak';
import {tema, rgba, matiz, clara} from './tema';

export const MOV = {
  entrada: Easing.bezier(0.16, 1, 0.3, 1),   // chega com energia e assenta (ease-out)
  saida: Easing.bezier(0.7, 0, 0.84, 0),     // acelera para sair (ease-in)
  move: Easing.bezier(0.65, 0, 0.35, 1),     // reposicionar na tela
  base: 0.4,                                  // unidade de tempo (s): apoio 0.4, principal 0.5, micro 0.2
  principal: 0.5,
  micro: 0.2,
  cascata: 0.06,                              // 60 ms entre itens de um grupo
  atrasoApoio: 0.06,                          // follow-through: o apoio assenta 60 ms depois do principal
  deslize: 28,                                // distância máxima de entrada (px)
};

const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Progresso 0→1 de uma entrada que começa em `inicio` (s) e dura `dur` (s), com o easing de entrada. */
export const useProgresso = (inicio: number, dur = MOV.base) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return interpolate(frame, [inicio * fps, (inicio + dur) * fps], [0, 1], {...CLAMP, easing: MOV.entrada});
};

/** Entrada padrão (só em fundo opaco): desfoque que foca, deslize curto e escala 0,96→1 perceptual. */
export const useEntrada = (inicio: number, dur = MOV.base, dy = MOV.deslize): React.CSSProperties => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const r = [inicio * fps, (inicio + dur) * fps];
  return {
    opacity: interpolate(frame, r, [0, 1], {...CLAMP, easing: MOV.entrada}),
    filter: `blur(${interpolate(frame, r, [12, 0], {...CLAMP, easing: MOV.entrada})}px)`,
    translate: interpolate(frame, r, [`0px ${dy}px`, '0px 0px'], {...CLAMP, easing: MOV.entrada}),
    scale: interpolate(frame, r, [0.96, 1], {...CLAMP, easing: MOV.entrada, output: 'perceptual-scale'}),
  };
};

/** Camada ambiente: fundo com granulação e vinheta nativas (@remotion/effects) e brilhos que derivam devagar. */
export const FundoVivo: React.FC<{fundo?: string; brilho?: number}> = ({fundo, brilho = 0.16}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const x = 50 + noise2D('bx', frame / 140, 0) * 18;
  const y = 30 + noise2D('by', 0, frame / 140) * 12;
  return (
    <AbsoluteFill>
      <Solid width={width} height={height} color={fundo ?? tema.escuro}
        effects={[noise({amount: 0.06, seed: Math.floor(frame / 2) % 12}), vignette({amount: clara(fundo ?? tema.escuro) ? 0 : 0.5, radius: 0.6, feather: 0.45})]} />
      <AbsoluteFill style={{background: `radial-gradient(60% 45% at ${x}% ${y}%, ${rgba(tema.destaque, brilho)} 0%, ${rgba(tema.destaque, 0)} 70%)`}} />
      <AbsoluteFill style={{background: `radial-gradient(70% 50% at ${100 - x}% ${85 - y / 3}%, ${rgba(tema.apoio, brilho * 0.5)} 0%, ${rgba(tema.apoio, 0)} 70%)`}} />
    </AbsoluteFill>
  );
};

/** Câmera viva: aproximação lenta e contínua (linear, só para movimento ambiente). */
export const Camera: React.FC<{children: React.ReactNode; zoom?: number}> = ({children, zoom = 0.035}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  return <AbsoluteFill style={{scale: interpolate(frame, [0, durationInFrames], [1, 1 + zoom], {output: 'perceptual-scale'})}}>{children}</AbsoluteFill>;
};

/** O "uau" da peça: light leak (@remotion/effects) na entrada da cena, em modo tela e com força baixa. */
// o efeito nasce amarelo (matiz 50): hueShift leva até a cor de destaque da marca
export const Luz: React.FC<{dur?: number; forca?: number; seed?: number}> = ({dur = 1.2, forca = 0.35, seed = 3}) => {
  const {fps} = useVideoConfig();
  return (
    <Sequence durationInFrames={Math.round(dur * fps)} layout="none">
      <LuzQuadro dur={dur} forca={forca} seed={seed} />
    </Sequence>
  );
};

const LuzQuadro: React.FC<{dur: number; forca: number; seed: number}> = ({dur, forca, seed}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  return (
    <Solid width={width} height={height} color="#000000" style={{position: 'absolute', inset: 0, mixBlendMode: 'screen', opacity: forca}}
      effects={[lightLeak({seed, hueShift: (matiz(tema.destaque) + 310) % 360, progress: interpolate(frame, [0, dur * fps], [0, 1], CLAMP)})]} />
  );
};

/** Efeito sonoro sincronizado (CC0, em public/sfx). Volume baixo: a voz é a protagonista. */
export const Som: React.FC<{em: number; nome?: 'whoosh' | 'mouse-click' | 'falha'; volume?: number}> = ({em, nome = 'whoosh', volume = 0.22}) => {
  const {fps} = useVideoConfig();
  return (
    <Sequence from={Math.max(0, Math.round(em * fps))} layout="none">
      <Audio src={staticFile(`sfx/${nome}.wav`)} volume={volume} />
    </Sequence>
  );
};
