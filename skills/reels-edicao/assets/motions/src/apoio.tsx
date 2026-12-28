// Peças usadas por várias cenas: texto com [destaque], ajuste ao espaço e desfoque de movimento.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {HtmlInCanvas, continueRender, delayRender} from 'remotion';
import {HtmlInCanvasMotionBlur} from '@remotion/motion-blur';
import {pedacos, tema} from './tema';

export const Rico: React.FC<{children: string; cor?: string}> = ({children, cor}) => (
  <>{pedacos(children).map((p, i) => <span key={i} style={p.d ? {color: cor ?? tema.destaque} : undefined}>{p.t}</span>)}</>
);

/** Área útil da cena, livre da legenda (y 1450 na tela cheia, y 960 na divisa) dos botões e da barra de cima do aplicativo. */
export const areaDe = (height: number) => (height >= 1500 ? {topo: 250, alto: 1090} : {topo: 140, alto: 720});

/** Reduz o conteúdo até caber na área. A medida ignora transformações: é igual em todos os quadros. */
export const Cabe: React.FC<{alto: number; largura?: number; children: React.ReactNode}> = ({alto, largura = 952, children}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  const [h] = useState(() => delayRender('ajuste ao espaço'));
  useLayoutEffect(() => {
    document.fonts.ready.then(() => {
      const e = ref.current;
      if (e) setK(Math.min(1, alto / e.offsetHeight, largura / e.scrollWidth));
      continueRender(h);
    });
  }, [alto, largura, h]);
  return (
    <div style={{height: alto, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div ref={ref} style={{width: largura, scale: String(k), flex: 'none'}}>{children}</div>
    </div>
  );
};

/** Desfoque de movimento real. Num navegador sem HTML-in-canvas, desenha o mesmo conteúdo sem o desfoque. */
export const Borrao: React.FC<{width: number; height: number; children: React.ReactElement}> = ({width, height, children}) =>
  HtmlInCanvas.isSupported() ? <HtmlInCanvasMotionBlur width={width} height={height} samples={8} shutterAngle={180}>{children}</HtmlInCanvasMotionBlur> : children;
