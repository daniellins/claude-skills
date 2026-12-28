// Utilitários de movimento. Tudo é função do frame: nada de CSS animation,
// transition, setTimeout ou Math.random (o Remotion renderiza frames fora de ordem).
import { Easing, EasingFunction, interpolate, spring } from "remotion";

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Progresso 0→1 entre `start` e `start + duration` (em frames), com clamp. */
export const progress = (
  frame: number,
  start: number,
  duration: number,
  easing: EasingFunction = Easing.out(Easing.cubic),
) =>
  interpolate(frame, [start, start + Math.max(1, duration)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

/**
 * Trilha de keyframes numéricos: [[frame, valor], ...].
 * O easing de cada segmento é o do keyframe de chegada (ou o padrão).
 */
export const track = (
  frame: number,
  keys: Array<[number, number] | [number, number, EasingFunction]>,
  defaultEasing: EasingFunction = Easing.inOut(Easing.cubic),
): number => {
  if (keys.length === 0) return 0;
  const sorted = [...keys].sort((a, b) => a[0] - b[0]);
  if (frame <= sorted[0][0]) return sorted[0][1];
  const last = sorted[sorted.length - 1];
  if (frame >= last[0]) return last[1];
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (frame >= a[0] && frame <= b[0]) {
      const span = b[0] - a[0];
      const t = span === 0 ? 1 : (frame - a[0]) / span;
      const easing = b[2] ?? defaultEasing;
      return lerp(a[1], b[1], easing(t));
    }
  }
  return last[1];
};

/**
 * Entrada elástica com impacto (equivalente ao "elastic drop + shake" do epic-design).
 * A rotação acompanha o overshoot da mola, o que dá o tremor de impacto de graça.
 */
export const elasticDrop = (
  frame: number,
  fps: number,
  { delay = 0, from = -180, damping = 7, stiffness = 120, mass = 1 } = {},
) => {
  const s = spring({ frame, fps, delay, config: { damping, stiffness, mass } });
  return {
    y: from * (1 - s),
    opacity: Math.min(1, s * 3),
    rotate: (s - 1) * -8,
    scale: 1 + (1 - Math.min(1, s)) * 0.1,
  };
};

/**
 * Companheiros que "se espalham" quando o herói cresce ou sai de cena.
 * `p` é o progresso (0→1) da saída do herói.
 */
export const scatter = (p: number, dx: number, dy: number, dScale = 0.25) => ({
  x: dx * p,
  y: dy * p,
  scale: 1 + dScale * p,
});

/** Entrada + saída de um elemento, para cenas com começo, meio e fim. */
export const enterExit = (
  frame: number,
  {
    enterAt,
    enterDuration,
    exitAt,
    exitDuration,
  }: { enterAt: number; enterDuration: number; exitAt?: number; exitDuration?: number },
) => {
  const enter = progress(frame, enterAt, enterDuration);
  const exit =
    exitAt === undefined
      ? 0
      : progress(frame, exitAt, exitDuration ?? enterDuration, Easing.in(Easing.cubic));
  return { enter, exit, visible: enter * (1 - exit) };
};
