// Mode 7 (F-Zero, Mario Kart do SNES): uma textura plana vira chão em perspectiva,
// amostrada linha a linha. Desenhado em canvas a cada frame, numa resolução interna
// baixa (padrão 270x480) e ampliado com pixelated: rápido de renderizar e com cara retrô.
import React, { CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useDelayRender } from "remotion";

export type Mode7Camera = {
  /** Posição no mundo, em texels da textura. */
  x: number;
  y: number;
  /** Direção em radianos (0 = olhando para -y, "para cima" na textura). */
  angle: number;
  /** Altura da câmera, em texels. */
  height: number;
  /** Linha do horizonte, fração da altura (0.35 = 35% do topo). */
  horizon?: number;
  /** Distância focal em px da resolução interna (maior = FOV mais fechado). */
  focal?: number;
};

type Texture = { data: Uint8ClampedArray; w: number; h: number };

/** Textura procedural, para quando não há imagem (grade, xadrez, "Tron"). */
export const proceduralTexture = (
  w: number,
  h: number,
  pixel: (x: number, y: number) => [number, number, number],
): Texture => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b] = pixel(x, y);
      const i = (y * w + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return { data, w, h };
};

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const Mode7Floor: React.FC<{
  camera: Mode7Camera;
  /** Imagem da textura (use staticFile). Ou passe `texture` procedural. */
  src?: string;
  texture?: Texture;
  resolution?: { width: number; height: number };
  skyTop?: string;
  skyBottom?: string;
  /** Cor da névoa no horizonte (#rrggbb). */
  fogColor?: string;
  /** Distância (texels) em que a névoa fica total. */
  fogDistance?: number;
  style?: CSSProperties;
}> = ({
  camera,
  src,
  texture,
  resolution = { width: 270, height: 480 },
  skyTop = "#0b1026",
  skyBottom = "#3a2a6b",
  fogColor = "#3a2a6b",
  fogDistance = 900,
  style,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => (src && !texture ? delayRender("Carregando textura Mode 7") : null));
  const [loaded, setLoaded] = useState<Texture | null>(null);
  const continued = useRef(false);

  useEffect(() => {
    if (!src || texture) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext("2d");
      if (!ctx) {
        cancelRender(new Error("Canvas 2D indisponível"));
        return;
      }
      ctx.drawImage(img, 0, 0);
      const id = ctx.getImageData(0, 0, c.width, c.height);
      setLoaded({ data: id.data, w: c.width, h: c.height });
    };
    img.onerror = () => cancelRender(new Error(`Falha ao carregar textura: ${src}`));
    img.src = src;
  }, [src, texture, cancelRender]);

  const tex = texture ?? loaded;
  const fog = useMemo(() => hexToRgb(fogColor), [fogColor]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !tex) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = resolution.width;
    const H = resolution.height;
    const horizonY = Math.floor(H * (camera.horizon ?? 0.35));
    const focal = camera.focal ?? W * 0.9;

    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, skyTop);
    sky.addColorStop(1, skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizonY);

    const rows = H - horizonY;
    if (rows <= 0) return;
    const out = ctx.createImageData(W, rows);
    const fx = Math.sin(camera.angle);
    const fy = -Math.cos(camera.angle);
    const rx = Math.cos(camera.angle);
    const ry = Math.sin(camera.angle);

    for (let r = 0; r < rows; r++) {
      // +0.5: amostra o centro da linha e evita divisão por zero no horizonte
      const dist = (camera.height * focal) / (r + 0.5);
      const fogT = Math.min(1, dist / fogDistance);
      const k = dist / focal;
      // mundo no pixel x = 0 da linha, e passo por pixel
      let wx = camera.x + fx * dist + rx * (-W / 2) * k;
      let wy = camera.y + fy * dist + ry * (-W / 2) * k;
      const sx = rx * k;
      const sy = ry * k;
      for (let x = 0; x < W; x++) {
        const tx = ((Math.floor(wx) % tex.w) + tex.w) % tex.w;
        const ty = ((Math.floor(wy) % tex.h) + tex.h) % tex.h;
        const ti = (ty * tex.w + tx) * 4;
        const oi = (r * W + x) * 4;
        out.data[oi] = tex.data[ti] + (fog[0] - tex.data[ti]) * fogT;
        out.data[oi + 1] = tex.data[ti + 1] + (fog[1] - tex.data[ti + 1]) * fogT;
        out.data[oi + 2] = tex.data[ti + 2] + (fog[2] - tex.data[ti + 2]) * fogT;
        out.data[oi + 3] = 255;
        wx += sx;
        wy += sy;
      }
    }
    ctx.putImageData(out, 0, horizonY);

    if (handle !== null && !continued.current) {
      continued.current = true;
      continueRender(handle);
    }
  }, [tex, camera, resolution.width, resolution.height, skyTop, skyBottom, fog, fogDistance, handle, continueRender]);

  return (
    <canvas
      ref={canvasRef}
      width={resolution.width}
      height={resolution.height}
      style={{ width: "100%", height: "100%", imageRendering: "pixelated", ...style }}
    />
  );
};

/**
 * Projeta um objeto do mundo Mode 7 para a tela (billboarding):
 * devolve posição (fração 0–1 do quadro) e escala, ou null se estiver atrás da câmera.
 */
export const mode7Billboard = (
  camera: Mode7Camera,
  worldX: number,
  worldY: number,
  resolution = { width: 270, height: 480 },
) => {
  const W = resolution.width;
  const H = resolution.height;
  const focal = camera.focal ?? W * 0.9;
  const dx = worldX - camera.x;
  const dy = worldY - camera.y;
  const forward = dx * Math.sin(camera.angle) - dy * Math.cos(camera.angle);
  const lateral = dx * Math.cos(camera.angle) + dy * Math.sin(camera.angle);
  if (forward <= 1) return null;
  const horizonY = H * (camera.horizon ?? 0.35);
  const screenX = W / 2 + (lateral * focal) / forward;
  const screenY = horizonY + (camera.height * focal) / forward;
  return {
    x: screenX / W,
    y: screenY / H,
    scale: focal / forward,
    distance: forward,
  };
};
