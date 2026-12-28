// Câmera virtual 2.5D. Na web do epic-design quem move as camadas é o scroll;
// aqui é a câmera, cujos valores saem de keyframes indexados por frame.
import React, { createContext, useContext } from "react";
import { AbsoluteFill, Easing, EasingFunction, random } from "remotion";
import { lerp } from "./motion";

export type Camera = {
  /** Deslocamento horizontal em px (positivo = câmera vai para a direita). */
  x: number;
  /** Deslocamento vertical em px (positivo = câmera desce). */
  y: number;
  /** 1 = neutro; 1.2 = dolly para dentro. Camadas próximas crescem mais. */
  zoom: number;
  /** Inclinação em graus. Mantenha pequeno (<= 3). */
  roll: number;
};

export const NEUTRAL_CAMERA: Camera = { x: 0, y: 0, zoom: 1, roll: 0 };

export type CameraKey = { frame: number; easing?: EasingFunction } & Partial<Camera>;

const DEFAULT_EASING = Easing.inOut(Easing.cubic);
const PROPS: (keyof Camera)[] = ["x", "y", "zoom", "roll"];

/** Interpola cada propriedade da câmera de forma independente entre os keyframes que a definem. */
export const cameraAt = (frame: number, keys: CameraKey[]): Camera => {
  const sorted = [...keys].sort((a, b) => a.frame - b.frame);
  const result: Camera = { ...NEUTRAL_CAMERA };
  for (const prop of PROPS) {
    const trackKeys = sorted.filter((k) => k[prop] !== undefined);
    if (trackKeys.length === 0) continue;
    const first = trackKeys[0];
    const last = trackKeys[trackKeys.length - 1];
    if (frame <= first.frame) {
      result[prop] = first[prop] as number;
      continue;
    }
    if (frame >= last.frame) {
      result[prop] = last[prop] as number;
      continue;
    }
    for (let i = 0; i < trackKeys.length - 1; i++) {
      const a = trackKeys[i];
      const b = trackKeys[i + 1];
      if (frame >= a.frame && frame <= b.frame) {
        const span = b.frame - a.frame;
        const t = span === 0 ? 1 : (frame - a.frame) / span;
        const eased = (b.easing ?? DEFAULT_EASING)(t);
        result[prop] = lerp(a[prop] as number, b[prop] as number, eased);
        break;
      }
    }
  }
  return result;
};

/** Tremor de câmera na mão, sutil e determinístico. Some ao resultado de cameraAt. */
export const handheld = (frame: number, fps: number, amount = 6, seed = "cam") => {
  const t = frame / fps;
  const p1 = random(`${seed}-1`) * Math.PI * 2;
  const p2 = random(`${seed}-2`) * Math.PI * 2;
  const p3 = random(`${seed}-3`) * Math.PI * 2;
  return {
    x: (Math.sin(t * 1.3 + p1) + Math.sin(t * 2.9 + p2) * 0.5) * amount,
    y: (Math.sin(t * 1.7 + p2) + Math.sin(t * 3.7 + p3) * 0.4) * amount * 0.7,
    roll: Math.sin(t * 0.9 + p3) * amount * 0.04,
  };
};

export const withHandheld = (cam: Camera, shake: ReturnType<typeof handheld>): Camera => ({
  ...cam,
  x: cam.x + shake.x,
  y: cam.y + shake.y,
  roll: cam.roll + shake.roll,
});

const CameraContext = createContext<Camera>(NEUTRAL_CAMERA);
export const useCamera = () => useContext(CameraContext);

/**
 * Palco da cena 2.5D. Fornece a câmera para as DepthLayer filhas.
 * O recorte fica no wrapper externo; o roll gira só o conteúdo.
 */
export const Stage25D: React.FC<{
  camera: Camera;
  background?: string;
  children: React.ReactNode;
}> = ({ camera, background, children }) => (
  <CameraContext.Provider value={camera}>
    <AbsoluteFill style={{ background, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `rotate(${camera.roll}deg)` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  </CameraContext.Provider>
);
