// Cena isométrica (estilo SimCity 2000 / diagramas de arquitetura).
// Projeção 2:1, blocos desenhados como 3 faces em SVG e ordenados pelo
// algoritmo do pintor (x + y, depois z). Blocos não devem se interpenetrar.
import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

export const isoProject = (x: number, y: number, z: number, tileW: number, tileH = tileW / 2) => ({
  sx: ((x - y) * tileW) / 2,
  sy: ((x + y) * tileH) / 2 - z * tileH,
});

/** Escurece/clareia uma cor hex (#rrggbb). factor < 1 escurece. */
export const shade = (hex: string, factor: number) => {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
  const b = Math.min(255, Math.round((n & 255) * factor));
  return `rgb(${r}, ${g}, ${b})`;
};

export type IsoBlockSpec = {
  id: string;
  /** Posição na grade (em tiles). */
  x: number;
  y: number;
  z?: number;
  /** Largura (eixo x), profundidade (eixo y) e altura, em tiles. */
  w?: number;
  d?: number;
  h?: number;
  /** Cor no formato #rrggbb. */
  color: string;
  label?: string;
  /** Cor do rótulo (branco se omitida). */
  labelColor?: string;
  /** Frame em que o bloco cai na cena (omita para já começar no lugar). */
  appearAt?: number;
};

const pts = (arr: { sx: number; sy: number }[]) => arr.map((p) => `${p.sx},${p.sy}`).join(" ");

const IsoBlock: React.FC<{
  b: IsoBlockSpec;
  tileW: number;
  tileH: number;
  dropOffset: number;
  opacity: number;
  fontFamily: string;
}> = ({ b, tileW, tileH, dropOffset, opacity, fontFamily }) => {
  const z = b.z ?? 0;
  const w = b.w ?? 1;
  const d = b.d ?? 1;
  const h = b.h ?? 1;
  const P = (x: number, y: number, zz: number) => isoProject(x, y, zz, tileW, tileH);
  const top = [P(b.x, b.y, z + h), P(b.x + w, b.y, z + h), P(b.x + w, b.y + d, z + h), P(b.x, b.y + d, z + h)];
  // Face frontal esquerda (plano y = y + d) e frontal direita (plano x = x + w).
  const left = [P(b.x, b.y + d, z + h), P(b.x + w, b.y + d, z + h), P(b.x + w, b.y + d, z), P(b.x, b.y + d, z)];
  const right = [P(b.x + w, b.y, z + h), P(b.x + w, b.y + d, z + h), P(b.x + w, b.y + d, z), P(b.x + w, b.y, z)];
  const center = P(b.x + w / 2, b.y + d / 2, z + h);
  return (
    <g transform={`translate(0, ${dropOffset})`} opacity={opacity}>
      <polygon points={pts(left)} fill={shade(b.color, 0.72)} />
      <polygon points={pts(right)} fill={shade(b.color, 0.86)} />
      <polygon points={pts(top)} fill={b.color} />
      {b.label ? (
        <text
          x={center.sx}
          y={center.sy}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={tileW * 0.22}
          fontWeight={700}
          fontFamily={fontFamily}
          fill={b.labelColor ?? "#ffffff"}
        >
          {b.label}
        </text>
      ) : null}
    </g>
  );
};

/**
 * Cena isométrica centrada em (originX, originY) do quadro.
 * `floor` desenha um piso de tiles em losango.
 */
export const IsoScene: React.FC<{
  blocks: IsoBlockSpec[];
  tileW?: number;
  originX?: number;
  originY?: number;
  dropHeight?: number;
  floor?: { cols: number; rows: number; color: string; lineColor?: string };
  fontFamily?: string;
}> = ({
  blocks,
  tileW = 120,
  originX,
  originY,
  dropHeight = 400,
  floor,
  fontFamily = "Inter, system-ui, sans-serif",
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const tileH = tileW / 2;
  const ox = originX ?? width / 2;
  const oy = originY ?? height / 2;
  const sorted = [...blocks].sort((a, b) => a.x + a.y - (b.x + b.y) || (a.z ?? 0) - (b.z ?? 0));
  return (
    <svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <g transform={`translate(${ox}, ${oy})`}>
        {floor
          ? Array.from({ length: floor.cols * floor.rows }, (_, i) => {
              const cx = i % floor.cols;
              const cy = Math.floor(i / floor.cols);
              const P = (x: number, y: number) => isoProject(x, y, 0, tileW, tileH);
              return (
                <polygon
                  key={`f-${i}`}
                  points={pts([P(cx, cy), P(cx + 1, cy), P(cx + 1, cy + 1), P(cx, cy + 1)])}
                  fill={floor.color}
                  stroke={floor.lineColor ?? "rgba(255,255,255,0.08)"}
                  strokeWidth={1}
                />
              );
            })
          : null}
        {sorted.map((b) => {
          if (b.appearAt === undefined) {
            return <IsoBlock key={b.id} b={b} tileW={tileW} tileH={tileH} dropOffset={0} opacity={1} fontFamily={fontFamily} />;
          }
          if (frame < b.appearAt) return null;
          const s = spring({ frame, fps, delay: b.appearAt, config: { damping: 12, stiffness: 110 } });
          return (
            <IsoBlock
              key={b.id}
              b={b}
              tileW={tileW}
              tileH={tileH}
              dropOffset={-dropHeight * (1 - s)}
              opacity={Math.min(1, s * 2)}
              fontFamily={fontFamily}
            />
          );
        })}
      </g>
    </svg>
  );
};
