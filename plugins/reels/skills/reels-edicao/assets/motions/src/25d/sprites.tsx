// Sprites estilo jogo. Recortes feitos com <Img> dentro de um wrapper com
// overflow hidden (o <Img> do Remotion espera a imagem carregar; background-image não).
import React, { CSSProperties } from "react";
import { Img, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Spritesheet animada (o conceito de animação por frames do Phaser).
 * O índice do sprite sai do frame do vídeo: idx = floor(frame * spriteFps / fps).
 * Meça o sheet antes: frameWidth = larguraDoSheet / colunas (erro aqui = sprite "cortado").
 */
export const SpriteSheet: React.FC<{
  src: string;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  frameCount: number;
  /** Velocidade da animação do sprite, independente do fps do vídeo. */
  spriteFps?: number;
  startAt?: number;
  loop?: boolean;
  scale?: number;
  pixelated?: boolean;
  style?: CSSProperties;
}> = ({
  src,
  frameWidth,
  frameHeight,
  columns,
  frameCount,
  spriteFps = 12,
  startAt = 0,
  loop = true,
  scale = 1,
  pixelated = true,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const raw = Math.max(0, Math.floor(((frame - startAt) * spriteFps) / fps));
  const idx = loop ? raw % frameCount : Math.min(raw, frameCount - 1);
  const col = idx % columns;
  const row = Math.floor(idx / columns);
  return (
    <div style={{ width: frameWidth * scale, height: frameHeight * scale, ...style }}>
      <div
        style={{
          width: frameWidth,
          height: frameHeight,
          overflow: "hidden",
          position: "relative",
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        <Img
          src={src}
          style={{
            position: "absolute",
            left: -col * frameWidth,
            top: -row * frameHeight,
            maxWidth: "none",
            imageRendering: pixelated ? "pixelated" : undefined,
          }}
        />
      </div>
    </div>
  );
};

/**
 * Sprite stacking: um objeto desenhado como pilha de fatias 2D (de baixo para cima),
 * cada uma rotacionada pelo mesmo ângulo e deslocada para cima na tela.
 * O resultado parece um voxel 3D girando. Fatias em tira horizontal no PNG.
 */
export const SpriteStack: React.FC<{
  src: string;
  slices: number;
  sliceWidth: number;
  sliceHeight: number;
  /** Ângulo em graus (anime pelo frame para girar). */
  angle: number;
  /** Distância entre fatias, em px da fatia (antes da escala). */
  spacing?: number;
  scale?: number;
  pixelated?: boolean;
  style?: CSSProperties;
}> = ({ src, slices, sliceWidth, sliceHeight, angle, spacing = 1, scale = 4, pixelated = true, style }) => {
  const box = Math.ceil(Math.hypot(sliceWidth, sliceHeight)) * scale;
  const stackHeight = slices * spacing * scale;
  return (
    <div style={{ position: "relative", width: box, height: box + stackHeight, ...style }}>
      {Array.from({ length: slices }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: (box - sliceWidth * scale) / 2,
            top: stackHeight + (box - sliceHeight * scale) / 2,
            width: sliceWidth * scale,
            height: sliceHeight * scale,
            transform: `translateY(${-i * spacing * scale}px) rotate(${angle}deg)`,
          }}
        >
          <div
            style={{
              width: sliceWidth,
              height: sliceHeight,
              overflow: "hidden",
              position: "relative",
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            <Img
              src={src}
              style={{
                position: "absolute",
                left: -i * sliceWidth,
                top: 0,
                maxWidth: "none",
                imageRendering: pixelated ? "pixelated" : undefined,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
