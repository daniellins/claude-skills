// Formato Reels (1080x1920) e zonas seguras.
// Valores conservadores: a interface do Instagram cobre o topo (nome, áudio), a base
// (legenda, botões) e a lateral direita (curtir, comentar, compartilhar). Confira no preview.
import React, { CSSProperties } from "react";
import { AbsoluteFill } from "remotion";

export const REELS = { width: 1080, height: 1920, fps: 30 } as const;

export const SAFE = { top: 250, bottom: 420, left: 60, right: 140 } as const;

/** Conteúdo importante (texto, legenda, CTA) vai aqui dentro. */
export const SafeArea: React.FC<{ style?: CSSProperties; children?: React.ReactNode }> = ({
  style,
  children,
}) => (
  <AbsoluteFill
    style={{
      paddingTop: SAFE.top,
      paddingBottom: SAFE.bottom,
      paddingLeft: SAFE.left,
      paddingRight: SAFE.right,
      ...style,
    }}
  >
    {children}
  </AbsoluteFill>
);

/** Guia visual das zonas cobertas pela interface. Use só no Studio (`showGuide`). */
export const SafeZoneGuide: React.FC = () => {
  const band: CSSProperties = { position: "absolute", background: "rgba(255,0,80,0.25)" };
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 999 }}>
      <div style={{ ...band, top: 0, left: 0, right: 0, height: SAFE.top }} />
      <div style={{ ...band, bottom: 0, left: 0, right: 0, height: SAFE.bottom }} />
      <div style={{ ...band, top: SAFE.top, bottom: SAFE.bottom, right: 0, width: SAFE.right }} />
      <div style={{ ...band, top: SAFE.top, bottom: SAFE.bottom, left: 0, width: SAFE.left }} />
    </AbsoluteFill>
  );
};
