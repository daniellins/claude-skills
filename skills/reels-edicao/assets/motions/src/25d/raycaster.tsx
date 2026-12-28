// Raycasting estilo Wolfenstein 3D: um raio por coluna sobre um mapa em grade (DDA).
// Altura da parede = altura da tela / distância perpendicular (corrige o fisheye).
// A câmera vem de props (calcule pelo frame com `track()`), nunca do teclado.
import React, { CSSProperties, useLayoutEffect, useRef } from "react";

export type RayCamera = { x: number; y: number; angle: number };

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/**
 * `map`: linhas de texto; "." ou " " = vazio, qualquer outro caractere = parede
 * (a cor vem de `wallColors[caractere]`). Fora do mapa conta como parede.
 */
export const Raycaster: React.FC<{
  map: string[];
  camera: RayCamera;
  fov?: number;
  resolution?: { width: number; height: number };
  wallColors?: Record<string, string>;
  ceiling?: string;
  floor?: string;
  fogColor?: string;
  maxDepth?: number;
  /** Multiplicador da altura das paredes (no vertical, 1.2–1.6 enche mais a tela). */
  wallHeight?: number;
  style?: CSSProperties;
}> = ({
  map,
  camera,
  fov = Math.PI / 3,
  resolution = { width: 270, height: 480 },
  wallColors = {},
  ceiling = "#14121f",
  floor = "#2b2438",
  fogColor = "#14121f",
  maxDepth = 24,
  wallHeight = 1.3,
  style,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = resolution.width;
    const H = resolution.height;
    const fog = hexToRgb(fogColor);
    // Plano de projeção: mantém as proporções corretas em qualquer aspect ratio.
    const projPlane = W / 2 / Math.tan(fov / 2);

    ctx.fillStyle = ceiling;
    ctx.fillRect(0, 0, W, H / 2);
    ctx.fillStyle = floor;
    ctx.fillRect(0, H / 2, W, H / 2);

    const cellAt = (cx: number, cy: number) => {
      const row = map[cy];
      if (row === undefined || cx < 0 || cx >= row.length) return "#";
      return row[cx];
    };

    for (let col = 0; col < W; col++) {
      const rayAngle = camera.angle + (col / W - 0.5) * fov;
      const dirX = Math.cos(rayAngle);
      const dirY = Math.sin(rayAngle);
      let mapX = Math.floor(camera.x);
      let mapY = Math.floor(camera.y);
      const deltaX = dirX === 0 ? 1e30 : Math.abs(1 / dirX);
      const deltaY = dirY === 0 ? 1e30 : Math.abs(1 / dirY);
      const stepX = dirX < 0 ? -1 : 1;
      const stepY = dirY < 0 ? -1 : 1;
      let sideX = dirX < 0 ? (camera.x - mapX) * deltaX : (mapX + 1 - camera.x) * deltaX;
      let sideY = dirY < 0 ? (camera.y - mapY) * deltaY : (mapY + 1 - camera.y) * deltaY;
      let side = 0;
      let cell = ".";
      let dist = maxDepth;
      for (let i = 0; i < maxDepth * 3; i++) {
        if (sideX < sideY) {
          sideX += deltaX;
          mapX += stepX;
          side = 0;
        } else {
          sideY += deltaY;
          mapY += stepY;
          side = 1;
        }
        cell = cellAt(mapX, mapY);
        if (cell !== "." && cell !== " ") {
          dist = side === 0 ? sideX - deltaX : sideY - deltaY;
          break;
        }
      }
      if (cell === "." || cell === " ") continue;
      const perp = Math.max(0.0001, dist * Math.cos(rayAngle - camera.angle));
      const lineH = Math.min(H * 4, (projPlane * wallHeight) / perp);
      const [r, g, b] = hexToRgb(wallColors[cell] ?? "#8a7cff");
      const sideShade = side === 1 ? 0.7 : 1;
      const fogT = Math.min(1, perp / maxDepth);
      const mix = (c: number, f: number) => Math.round(c * sideShade + (f - c * sideShade) * fogT);
      ctx.fillStyle = `rgb(${mix(r, fog[0])}, ${mix(g, fog[1])}, ${mix(b, fog[2])})`;
      ctx.fillRect(col, (H - lineH) / 2, 1, lineH);
    }
  }, [map, camera, fov, resolution.width, resolution.height, wallColors, ceiling, floor, fogColor, maxDepth, wallHeight]);

  return (
    <canvas
      ref={canvasRef}
      width={resolution.width}
      height={resolution.height}
      style={{ width: "100%", height: "100%", imageRendering: "pixelated", ...style }}
    />
  );
};
