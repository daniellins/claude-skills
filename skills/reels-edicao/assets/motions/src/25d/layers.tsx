// Componentes de camada: DepthLayer (parallax pela câmera), DepthImage (sombra
// conforme a profundidade) e Float (flutuação contínua determinística).
import React, { CSSProperties } from "react";
import { AbsoluteFill, Img, random, useCurrentFrame, useVideoConfig } from "remotion";
import { useCamera } from "./camera";
import { DEPTH, DepthLevel } from "./depth";

export const DepthLayer: React.FC<{
  depth: DepthLevel;
  /** Ignora a câmera (legendas, CTA, logo): fica fixo na zona segura. */
  locked?: boolean;
  /** Sobrescreve o blur padrão da camada. */
  blur?: number;
  /** Sobrescreve a escala base (ex.: overscan maior para câmera com muito movimento). */
  scale?: number;
  style?: CSSProperties;
  children?: React.ReactNode;
}> = ({ depth, locked = false, blur, scale, style, children }) => {
  const cam = useCamera();
  const spec = DEPTH[depth];
  const p = locked ? 0 : spec.parallax;
  const zoom = locked ? 1 : 1 + (cam.zoom - 1) * p;
  const finalBlur = blur ?? spec.blur;
  const baseScale = scale ?? spec.scale;
  const counterRoll = locked ? ` rotate(${-cam.roll}deg)` : "";
  return (
    <AbsoluteFill
      data-depth={depth}
      style={{
        zIndex: spec.zIndex,
        transform: `translate(${-cam.x * p}px, ${-cam.y * p}px) scale(${baseScale * zoom})${counterRoll}`,
        filter: finalBlur > 0 ? `blur(${finalBlur}px)` : undefined,
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** Imagem recortada (PNG com alpha) com a sombra certa para a profundidade. */
export const DepthImage: React.FC<{
  src: string;
  depth: DepthLevel;
  style?: CSSProperties;
  alt?: string;
}> = ({ src, depth, style, alt = "" }) => {
  const shadow = DEPTH[depth].shadow;
  return <Img src={src} alt={alt} style={{ filter: shadow ?? undefined, ...style }} />;
};

export type FloatVariant = "y" | "orbit" | "rotate" | "breathe";

/** Flutuação padrão por profundidade (null = estático). Fundo e texto não flutuam. */
export const DEPTH_FLOAT: Record<
  DepthLevel,
  { variant: FloatVariant; periodSec: number; amplitude: number } | null
> = {
  0: null,
  1: { variant: "breathe", periodSec: 12, amplitude: 0.04 },
  2: { variant: "y", periodSec: 10, amplitude: 18 },
  3: { variant: "orbit", periodSec: 8, amplitude: 20 },
  4: null,
  5: { variant: "rotate", periodSec: 6, amplitude: 12 },
};

export const floatAt = (
  frame: number,
  fps: number,
  {
    variant,
    periodSec,
    amplitude,
    seed,
  }: { variant: FloatVariant; periodSec: number; amplitude: number; seed: string },
) => {
  const phase = random(seed) * Math.PI * 2;
  const t = (frame / fps / periodSec) * Math.PI * 2 + phase;
  const wave = (1 - Math.cos(t)) / 2; // 0 → 1 → 0, suave nas pontas
  switch (variant) {
    case "y":
      return { x: 0, y: -amplitude * wave, rotate: 0, scale: 1 };
    case "orbit":
      return { x: Math.sin(t) * amplitude * 0.4, y: -amplitude * wave, rotate: Math.sin(t) * 2, scale: 1 };
    case "rotate":
      return { x: 0, y: -amplitude * wave * 0.6, rotate: Math.sin(t) * 2, scale: 1 };
    case "breathe":
      return { x: 0, y: 0, rotate: 0, scale: 1 + amplitude * wave };
  }
};

/**
 * Envolve um elemento com flutuação contínua. Use um `seed` diferente em cada
 * elemento para que não flutuem em sincronia (equivale aos animation-delay da web).
 */
export const Float: React.FC<{
  seed: string;
  depth?: DepthLevel;
  variant?: FloatVariant;
  periodSec?: number;
  amplitude?: number;
  style?: CSSProperties;
  children?: React.ReactNode;
}> = ({ seed, depth = 3, variant, periodSec, amplitude, style, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const preset = DEPTH_FLOAT[depth] ?? { variant: "y" as FloatVariant, periodSec: 10, amplitude: 0 };
  const f = floatAt(frame, fps, {
    variant: variant ?? preset.variant,
    periodSec: periodSec ?? preset.periodSec,
    amplitude: amplitude ?? preset.amplitude,
    seed,
  });
  return (
    <div
      style={{
        transform: `translate(${f.x}px, ${f.y}px) rotate(${f.rotate}deg) scale(${f.scale})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Bolha de brilho (camada 1). Fica atrás do herói e "respira". */
export const GlowBlob: React.FC<{
  color: string;
  size: number;
  x: number;
  y: number;
  opacity?: number;
  seed: string;
}> = ({ color, size, x, y, opacity = 0.45, seed }) => (
  <Float seed={seed} depth={1} style={{ position: "absolute", left: x - size / 2, top: y - size / 2 }}>
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${color} 0%, transparent 70%)`,
        filter: "blur(60px)",
        opacity,
        mixBlendMode: "screen",
      }}
    />
  </Float>
);
