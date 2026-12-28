// Técnicas de texto do epic-design, reescritas para frames.
// SplitConverge, MaskedLines, WordLighting, Scramble, CylinderText, SkewBounce.
import React, { CSSProperties } from "react";
import { Easing, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { msToFrame, WordTiming } from "./cues";
import { progress } from "./motion";

/** Metades do título vêm de lados opostos, convergem, seguram e (opcional) divergem. */
export const SplitConverge: React.FC<{
  text: string;
  enterAt: number;
  exitAt?: number;
  /** Frames entre palavras. */
  stagger?: number;
  /** Distância de origem em px (padrão: largura do quadro). */
  distance?: number;
  style?: CSSProperties;
}> = ({ text, enterAt, exitAt, stagger = 2, distance, style }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const words = text.split(/\s+/).filter(Boolean);
  const mid = Math.max(1, Math.floor(words.length / 2));
  const dist = distance ?? width;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 0.25em", ...style }}>
      {words.map((word, i) => {
        const isLeft = i < mid;
        const order = isLeft ? i : words.length - 1 - i;
        const dir = isLeft ? -1 : 1;
        const s = spring({ frame, fps, delay: enterAt + order * stagger, config: { damping: 200 } });
        const e =
          exitAt === undefined
            ? 0
            : progress(frame, exitAt + order * stagger, Math.round(fps * 0.45), Easing.in(Easing.cubic));
        return (
          <span
            key={`${word}-${i}`}
            style={{
              display: "inline-block",
              transform: `translateX(${dir * dist * (1 - s) + dir * dist * e}px)`,
              opacity: s * (1 - e),
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

/** Linhas sobem de trás de uma "cortina" invisível (overflow hidden). */
export const MaskedLines: React.FC<{
  lines: string[];
  enterAt: number;
  stagger?: number;
  durationInFrames?: number;
  style?: CSSProperties;
  lineStyle?: CSSProperties;
}> = ({ lines, enterAt, stagger = 4, durationInFrames, style, lineStyle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = durationInFrames ?? Math.round(fps * 0.6);
  return (
    <div style={style}>
      {lines.map((line, i) => {
        const p = progress(frame, enterAt + i * stagger, dur, Easing.out(Easing.poly(4)));
        return (
          <div key={`${line}-${i}`} style={{ overflow: "hidden", lineHeight: 1.2 }}>
            <div style={{ transform: `translateY(${(1 - p) * 110}%)`, ...lineStyle }}>{line}</div>
          </div>
        );
      })}
    </div>
  );
};

type WordLightingProps = {
  dimOpacity?: number;
  /** Cor/estilo extra da palavra sendo dita agora. */
  currentStyle?: CSSProperties;
  style?: CSSProperties;
} & (
  | { words: WordTiming[]; leadMs?: number }
  | { text: string; from: number; to: number }
);

/**
 * Palavras "acendem" uma a uma. Com `words` (timestamps da transcrição), acendem
 * exatamente quando são faladas; com `text/from/to`, distribuem-se no intervalo.
 */
export const WordLighting: React.FC<WordLightingProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dim = props.dimOpacity ?? 0.18;
  let items: { text: string; litAt: number; endAt: number }[];
  if ("words" in props) {
    const lead = props.leadMs ?? 80;
    items = props.words.map((w) => ({
      text: w.text.trim(),
      litAt: msToFrame(w.startMs - lead, fps),
      endAt: msToFrame(w.endMs, fps),
    }));
  } else {
    const list = props.text.split(/\s+/).filter(Boolean);
    const step = (props.to - props.from) / Math.max(1, list.length);
    items = list.map((t, i) => ({
      text: t,
      litAt: Math.round(props.from + i * step),
      endAt: Math.round(props.from + (i + 1) * step),
    }));
  }
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0 0.28em", ...props.style }}>
      {items.map((it, i) => {
        const lit = progress(frame, it.litAt, 3, Easing.linear);
        const isCurrent = frame >= it.litAt && frame < it.endAt;
        return (
          <span
            key={`${it.text}-${i}`}
            style={{
              display: "inline-block",
              opacity: dim + (1 - dim) * lit,
              ...(isCurrent ? props.currentStyle : null),
            }}
          >
            {it.text}
          </span>
        );
      })}
    </div>
  );
};

const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>/";

/** Caracteres giram aleatoriamente até resolverem no texto final. Determinístico. */
export const Scramble: React.FC<{
  text: string;
  enterAt: number;
  durationInFrames: number;
  /** Troca os caracteres a cada N frames (2 = mais legível). */
  every?: number;
  seed?: string;
  style?: CSSProperties;
}> = ({ text, enterAt, durationInFrames, every = 2, seed = "scramble", style }) => {
  const frame = useCurrentFrame();
  if (frame < enterAt) return null;
  const p = Math.min(1, (frame - enterAt) / durationInFrames);
  const tick = Math.floor(frame / every);
  const out = text
    .split("")
    .map((ch, i) => {
      if (ch === " " || i / text.length < p) return ch;
      const r = random(`${seed}-${i}-${tick}`);
      return SCRAMBLE_CHARS[Math.floor(r * SCRAMBLE_CHARS.length)];
    })
    .join("");
  return <span style={{ fontVariantNumeric: "tabular-nums", whiteSpace: "pre", ...style }}>{out}</span>;
};

/** Letras giram num cilindro 3D (estilo odômetro) até assentarem. */
export const CylinderText: React.FC<{
  text: string;
  enterAt: number;
  stagger?: number;
  style?: CSSProperties;
}> = ({ text, enterAt, stagger = 1.2, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <span style={{ display: "inline-block", perspective: 800, whiteSpace: "pre", ...style }}>
      {text.split("").map((ch, i) => {
        const s = spring({
          frame,
          fps,
          delay: enterAt + i * stagger,
          config: { damping: 14, stiffness: 140 },
        });
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              transformOrigin: "50% 50% -0.6em",
              transform: `rotateX(${-90 * (1 - s)}deg)`,
              opacity: Math.min(1, s * 1.5),
            }}
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
};

/** Entrada com inclinação que se corrige e leve overshoot. Bom para listas. */
export const SkewBounce: React.FC<{
  enterAt: number;
  index?: number;
  stagger?: number;
  style?: CSSProperties;
  children?: React.ReactNode;
}> = ({ enterAt, index = 0, stagger = 3, style, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({
    frame,
    fps,
    delay: enterAt + index * stagger,
    config: { damping: 11, stiffness: 120 },
  });
  return (
    <div
      style={{
        transform: `translateY(${80 * (1 - s)}px) skewY(${7 * (1 - s)}deg)`,
        opacity: Math.min(1, s * 2),
        ...style,
      }}
    >
      {children}
    </div>
  );
};
