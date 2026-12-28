// Sincronia com a fala: transforma timestamps de palavras (transcrição) em frames
// de entrada dos elementos visuais. Compatível com o tipo Caption do @remotion/captions.

export type WordTiming = { text: string; startMs: number; endMs: number };

export const msToFrame = (ms: number, fps: number) => Math.round((ms / 1000) * fps);
export const frameToMs = (frame: number, fps: number) => (frame / fps) * 1000;

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .trim();

/**
 * Encontra uma frase (uma ou mais palavras) na transcrição.
 * Ignora acentos, pontuação e maiúsculas. `occurrence` começa em 1.
 */
export const findPhrase = (words: WordTiming[], phrase: string, occurrence = 1) => {
  const target = normalize(phrase).split(/\s+/).filter(Boolean);
  if (target.length === 0) return null;
  const tokens = words.map((w) => normalize(w.text));
  let found = 0;
  for (let i = 0; i <= tokens.length - target.length; i++) {
    let match = true;
    for (let j = 0; j < target.length; j++) {
      if (tokens[i + j] !== target[j]) {
        match = false;
        break;
      }
    }
    if (match) {
      found++;
      if (found === occurrence) {
        return {
          index: i,
          startMs: words[i].startMs,
          endMs: words[i + target.length - 1].endMs,
        };
      }
    }
  }
  return null;
};

export type CueSpec = string | { phrase: string; occurrence?: number; leadMs?: number };

/**
 * Frame em que o visual deve entrar para a palavra/frase dada.
 * `leadMs` antecipa a entrada (100–200 ms costuma parecer "no tempo" ao olho).
 * Lança erro se a frase não existir: melhor quebrar no preview que sair fora de sincronia.
 */
export const cueFrame = (words: WordTiming[], spec: CueSpec, fps: number, defaultLeadMs = 150) => {
  const { phrase, occurrence = 1, leadMs = defaultLeadMs } =
    typeof spec === "string" ? { phrase: spec } : spec;
  const hit = findPhrase(words, phrase, occurrence);
  if (!hit) {
    throw new Error(`Cue não encontrado na transcrição: "${phrase}" (ocorrência ${occurrence})`);
  }
  return msToFrame(Math.max(0, hit.startMs - leadMs), fps);
};

/** Monta a folha de cues inteira de uma vez: { nomeDoEvento: frame }. */
export const buildCueSheet = <K extends string>(
  words: WordTiming[],
  fps: number,
  map: Record<K, CueSpec>,
  defaultLeadMs = 150,
): Record<K, number> => {
  const out = {} as Record<K, number>;
  for (const key of Object.keys(map) as K[]) {
    out[key] = cueFrame(words, map[key], fps, defaultLeadMs);
  }
  return out;
};

/** Palavras faladas dentro de uma janela de frames (útil para legendas por cena). */
export const wordsBetween = (words: WordTiming[], fromFrame: number, toFrame: number, fps: number) =>
  words.filter((w) => {
    const f = msToFrame(w.startMs, fps);
    return f >= fromFrame && f < toFrame;
  });

/**
 * Volume da trilha com "ducking": abaixa enquanto há fala.
 * Use em <Audio volume={(f) => duckedVolume(f, words, fps)} />.
 * Atenção: `f` do callback é relativo ao início da <Sequence> do áudio.
 */
export const duckedVolume = (
  frame: number,
  words: WordTiming[],
  fps: number,
  { base = 0.35, ducked = 0.1, gapMs = 400, rampMs = 200 } = {},
) => {
  const ms = frameToMs(frame, fps);
  let minDistance = Infinity;
  for (const w of words) {
    if (ms >= w.startMs - gapMs && ms <= w.endMs + gapMs) return ducked;
    const d = Math.min(Math.abs(ms - (w.startMs - gapMs)), Math.abs(ms - (w.endMs + gapMs)));
    minDistance = Math.min(minDistance, d);
  }
  if (minDistance < rampMs) return ducked + (base - ducked) * (minDistance / rampMs);
  return base;
};
