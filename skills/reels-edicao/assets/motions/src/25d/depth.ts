// Sistema de 6 camadas de profundidade, adaptado do epic-design (MIT) para vídeo.
// Diferença em relação à web: no vídeo o fundo precisa cobrir o quadro inteiro,
// então as camadas 0 e 1 usam overscan (escala >= 1.1) e a sensação de distância
// vem do blur, do parallax lento e do tamanho dos objetos dentro da camada.

export type DepthLevel = 0 | 1 | 2 | 3 | 4 | 5;

export type DepthSpec = {
  name: string;
  /** Quanto a camada se move em relação à câmera (1 = plano de referência). */
  parallax: number;
  /** Blur fixo da camada, em px. */
  blur: number;
  /** Escala base da camada (overscan nas camadas de fundo). */
  scale: number;
  /** drop-shadow aplicado aos objetos da camada (use em imagens recortadas). */
  shadow: string | null;
  zIndex: number;
};

export const DEPTH: Record<DepthLevel, DepthSpec> = {
  0: { name: "Fundo distante", parallax: 0.1, blur: 8, scale: 1.15, shadow: null, zIndex: 0 },
  1: { name: "Brilho / atmosfera", parallax: 0.25, blur: 4, scale: 1.1, shadow: null, zIndex: 1 },
  2: {
    name: "Decoração intermediária",
    parallax: 0.5,
    blur: 0,
    scale: 1,
    shadow: "drop-shadow(0 10px 20px rgba(0,0,0,0.20))",
    zIndex: 2,
  },
  3: {
    name: "Objeto principal (herói)",
    parallax: 0.8,
    blur: 0,
    scale: 1.05,
    shadow: "drop-shadow(0 25px 50px rgba(0,0,0,0.35))",
    zIndex: 3,
  },
  4: { name: "Texto / UI", parallax: 1, blur: 0, scale: 1, shadow: null, zIndex: 4 },
  5: {
    name: "Efeitos de primeiro plano",
    parallax: 1.2,
    blur: 0,
    scale: 1.1,
    shadow: "drop-shadow(0 5px 15px rgba(0,0,0,0.50))",
    zIndex: 5,
  },
};

/**
 * Escala mínima para uma camada de fundo não mostrar bordas, dado o maior
 * deslocamento da câmera (em px) e a largura do quadro.
 */
export const overscanFor = (maxCameraShift: number, depth: DepthLevel, frameWidth = 1080) =>
  1 + (2 * Math.abs(maxCameraShift) * DEPTH[depth].parallax) / frameWidth;
