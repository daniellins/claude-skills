// Revelações direcionais (clip-path). Cada função recebe o progresso 0→1
// (use `progress()` de motion.ts) e devolve o valor de `clipPath`.
import { lerp } from "./motion";

/** Nasce de cima e desce (top-down clip birth / "seção cai"). */
export const topDown = (p: number) => `inset(0 0 ${100 - 100 * p}% 0)`;

/** Sobe de baixo. */
export const bottomUp = (p: number) => `inset(${100 - 100 * p}% 0 0 0)`;

/** Varredura da esquerda para a direita. */
export const wipeRight = (p: number) => `inset(0 ${100 - 100 * p}% 0 0)`;

/** Varredura da direita para a esquerda. */
export const wipeLeft = (p: number) => `inset(0 0 0 ${100 - 100 * p}%)`;

/** Íris circular abrindo do centro (ou de outro ponto). */
export const circleIris = (p: number, at = "50% 50%", maxRadius = 75) =>
  `circle(${maxRadius * p}% at ${at})`;

/** "Janela" pequena com cantos arredondados que se expande até a tela cheia. */
export const windowPane = (p: number) =>
  `inset(${lerp(45, 0, p)}% ${lerp(30, 0, p)}% ${lerp(45, 0, p)}% ${lerp(30, 0, p)}% round ${lerp(24, 0, p)}px)`;

/** Varredura diagonal (da esquerda para a direita, inclinada). */
export const diagonalWipe = (p: number) => {
  const top = p * 200;
  const bottom = p * 200 - 100;
  return `polygon(0% 0%, ${top}% 0%, ${bottom}% 100%, 0% 100%)`;
};

/**
 * Cortina de painéis: devolve o clip-path de cada painel, que "enrola" para cima
 * em sequência. `panels` = quantos painéis; `overlap` = sobreposição (0–1).
 */
export const curtainPanels = (p: number, panels: number, overlap = 0.3) =>
  Array.from({ length: panels }, (_, i) => {
    const slot = 1 / panels;
    const start = i * slot * (1 - overlap);
    const local = Math.min(1, Math.max(0, (p - start) / (slot * (1 + overlap))));
    return `inset(0 0 ${100 * local}% 0)`;
  });
