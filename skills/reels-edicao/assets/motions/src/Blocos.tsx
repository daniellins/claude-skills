// Diagrama isométrico 2.5D: cada bloco cai no lugar na palavra em que é falado, com câmera e camadas de profundidade.
import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {cameraAt, Stage25D} from './25d/camera';
import {IsoScene} from './25d/isometric';
import {DepthLayer, Float, GlowBlob} from './25d/layers';
import {tema, mistura, rgba} from './tema';
import {Som} from './movimento';
import {Titulo} from './CenaPro';

// posições na grade 4x4, sem um bloco esconder o outro (até 4)
const LUGAR = [[0, 2], [2, 0], [2, 2], [0, 0]];
export const Blocos: React.FC<{titulo?: string[] | string; blocos: {texto: string; em?: number; altura?: number}[]; destaque?: number}> = ({titulo, blocos, destaque}) => {
  const frame = useCurrentFrame();
  const {fps, width, height, durationInFrames} = useVideoConfig();
  const grande = height >= 1500, linhas = typeof titulo === 'string' ? [titulo] : titulo ?? [];
  const em = blocos.map((b, i) => b.em ?? 0.5 + i * 0.6);
  const camera = cameraAt(frame, [{frame: 0, x: -36, zoom: 1}, {frame: durationInFrames, x: 36, zoom: 1.1}]);
  return (
    <Stage25D camera={camera} background={tema.escuro}>
      <DepthLayer depth={0}><AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 42%, ${mistura(tema.escuro, tema.destaque, 0.2)} 0%, ${tema.escuro} 70%)`}} /></DepthLayer>
      <DepthLayer depth={1}><GlowBlob color={tema.destaque} size={grande ? 1000 : 700} x={width / 2} y={height * 0.55} seed="luz" opacity={0.3} /></DepthLayer>
      <DepthLayer depth={3}>
        <IsoScene tileW={grande ? 226 : 150} originY={height * (grande ? 0.42 : 0.5)} floor={{cols: 4, rows: 4, color: mistura(tema.escuro, tema.claro, 0.07), lineColor: rgba(tema.claro, 0.12)}}
          fontFamily={tema.fonteTexto} blocks={blocos.slice(0, 4).map((b, i) => ({id: String(i), x: LUGAR[i][0], y: LUGAR[i][1], h: b.altura ?? (i === destaque ? 1.8 : 1), label: b.texto,
            labelColor: i === destaque ? tema.sobre : tema.claro, color: i === destaque ? tema.destaque : mistura(tema.escuro, tema.destaque, 0.42 + 0.06 * (i % 3)), appearAt: Math.max(0, Math.round((em[i] - 0.1) * fps))}))} />
      </DepthLayer>
      <DepthLayer depth={4} locked>
        <div style={{position: 'absolute', top: grande ? 250 : 140, left: 64, right: 64}}>{linhas.length > 0 && <Titulo linhas={linhas} em={0} grande={grande} fator={0.8} />}</div>
      </DepthLayer>
      <DepthLayer depth={5}>
        {Array.from({length: 12}, (_, i) => (
          <Float key={i} seed={`p${i}`} depth={5} style={{position: 'absolute', left: random(`x${i}`) * width, top: random(`y${i}`) * height}}>
            <div style={{width: 6 + random(`s${i}`) * 9, aspectRatio: '1', borderRadius: '50%', background: tema.destaque, opacity: 0.55}} />
          </Float>))}
      </DepthLayer>
      <Som em={0} />{em.map((t, i) => <Som key={i} em={t} nome="mouse-click" volume={0.2} />)}
    </Stage25D>
  );
};
