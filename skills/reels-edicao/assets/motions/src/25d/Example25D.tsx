// Exemplo completo: reel 1080x1920, 14 s, três cenas 2.5D sincronizadas com a fala.
// Registre no Root.tsx:
//   <Composition id="Example25D" component={Example25D} durationInFrames={420}
//     fps={30} width={1080} height={1920} />
import React from "react";
import { AbsoluteFill, random, Series, useCurrentFrame, useVideoConfig } from "remotion";
import { cameraAt, Stage25D } from "./camera";
import { buildCueSheet, WordTiming } from "./cues";
import { IsoScene } from "./isometric";
import { DepthLayer, Float, GlowBlob } from "./layers";
import { Mode7Floor, mode7Billboard, proceduralTexture } from "./mode7";
import { progress, track } from "./motion";
import { Raycaster } from "./raycaster";
import { SafeArea } from "./reels";
import { circleIris, windowPane } from "./reveals";
import { MaskedLines, Scramble, SplitConverge, WordLighting } from "./text";

// Em produção estes timestamps vêm da transcrição (@remotion/captions / Whisper).
const SCENE1_WORDS: WordTiming[] = [
  { text: "Um", startMs: 300, endMs: 450 },
  { text: "agente", startMs: 450, endMs: 900 },
  { text: "junta", startMs: 1100, endMs: 1400 },
  { text: "dados,", startMs: 1400, endMs: 1900 },
  { text: "contexto", startMs: 2100, endMs: 2700 },
  { text: "e", startMs: 2700, endMs: 2800 },
  { text: "ações.", startMs: 2800, endMs: 3400 },
];

const SCENE2_WORDS: WordTiming[] = [
  { text: "E", startMs: 200, endMs: 300 },
  { text: "percorre", startMs: 300, endMs: 800 },
  { text: "o", startMs: 800, endMs: 900 },
  { text: "caminho", startMs: 900, endMs: 1400 },
  { text: "até", startMs: 1500, endMs: 1700 },
  { text: "o", startMs: 1700, endMs: 1800 },
  { text: "resultado.", startMs: 1800, endMs: 2600 },
];

const FONT = "Inter, system-ui, sans-serif";

const Particles: React.FC<{ count: number; seed: string }> = ({ count, seed }) => {
  const { width, height } = useVideoConfig();
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const x = random(`${seed}-x-${i}`) * width;
        const y = random(`${seed}-y-${i}`) * height;
        const size = 6 + random(`${seed}-s-${i}`) * 10;
        return (
          <Float key={i} seed={`${seed}-${i}`} depth={5} style={{ position: "absolute", left: x, top: y }}>
            <div
              style={{
                width: size,
                height: size,
                borderRadius: "50%",
                background: "#ffd9a8",
                boxShadow: "0 0 18px #ff9f43",
                opacity: 0.8,
              }}
            />
          </Float>
        );
      })}
    </>
  );
};

/** Cena 1: parallax de 6 camadas + diagrama isométrico que monta conforme a fala. */
const SceneHero: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const cues = buildCueSheet(SCENE1_WORDS, fps, {
    agente: "agente",
    dados: "dados",
    contexto: "contexto",
    acoes: "ações",
  });
  const camera = cameraAt(frame, [
    { frame: 0, x: -40, zoom: 1 },
    { frame: 150, x: 50, zoom: 1.15 },
  ]);
  return (
    <Stage25D camera={camera} background="#0b0718">
      <DepthLayer depth={0}>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 35%, #3b1f6e 0%, #0b0718 70%)" }} />
      </DepthLayer>
      <DepthLayer depth={1}>
        <GlowBlob color="#ff7a3d" size={900} x={width / 2} y={height * 0.55} seed="g1" />
        <GlowBlob color="#7a5cff" size={700} x={width * 0.25} y={height * 0.3} seed="g2" opacity={0.35} />
      </DepthLayer>
      <DepthLayer depth={2}>
        {[0, 1, 2].map((i) => (
          <Float
            key={i}
            seed={`ring-${i}`}
            depth={2}
            style={{ position: "absolute", left: 120 + i * 330, top: 520 + (i % 2) * 120 }}
          >
            <div style={{ width: 140, height: 140, borderRadius: "50%", border: "3px solid rgba(255,255,255,0.18)" }} />
          </Float>
        ))}
      </DepthLayer>
      <DepthLayer depth={3}>
        <IsoScene
          tileW={150}
          originY={height * 0.5}
          floor={{ cols: 4, rows: 4, color: "#1c1433" }}
          blocks={[
            { id: "dados", x: 0, y: 2, h: 1, color: "#3d8bff", label: "Dados", appearAt: cues.dados },
            { id: "ctx", x: 2, y: 2, h: 1.5, color: "#7a5cff", label: "Contexto", appearAt: cues.contexto },
            { id: "agente", x: 1, y: 0, h: 2, color: "#ff7a3d", label: "Agente", appearAt: cues.agente },
            { id: "acoes", x: 3, y: 0, h: 1, color: "#2ec4a6", label: "Ações", appearAt: cues.acoes },
          ]}
        />
      </DepthLayer>
      <DepthLayer depth={4}>
        <SafeArea style={{ justifyContent: "flex-start", alignItems: "center" }}>
          <SplitConverge
            text="Como nasce um agente"
            enterAt={0}
            exitAt={125}
            style={{ fontFamily: FONT, fontSize: 92, fontWeight: 900, color: "#fff", textAlign: "center", lineHeight: 1.05 }}
          />
        </SafeArea>
      </DepthLayer>
      <DepthLayer depth={5}>
        <Particles count={14} seed="p" />
      </DepthLayer>
    </Stage25D>
  );
};

const GRID = proceduralTexture(256, 256, (x, y) => {
  const line = x % 32 < 2 || y % 32 < 2;
  return line ? [255, 122, 61] : [20, 12, 40];
});

/** Cena 2: chão Mode 7 com um marcador em billboard e legenda que acende com a fala. */
const SceneMode7: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const camera = {
    x: 144,
    y: track(frame, [
      [0, 600],
      [150, 120],
    ]),
    angle: track(frame, [
      [0, -0.15],
      [150, 0.1],
    ]),
    height: 22,
    horizon: 0.38,
  };
  const marker = mode7Billboard(camera, 144, 40);
  const reveal = progress(frame, 0, Math.round(fps * 0.6));
  return (
    <AbsoluteFill style={{ clipPath: circleIris(reveal), background: "#000" }}>
      <Mode7Floor camera={camera} texture={GRID} />
      {marker ? (
        <div
          style={{
            position: "absolute",
            left: `${marker.x * 100}%`,
            top: `${marker.y * 100}%`,
            width: 40 * marker.scale,
            height: 160 * marker.scale,
            transform: "translate(-50%, -100%)",
            background: "linear-gradient(#fff3, #ff7a3d)",
            borderRadius: 12 * marker.scale,
            boxShadow: "0 0 40px #ff7a3d",
          }}
        />
      ) : null}
      <SafeArea style={{ justifyContent: "flex-end" }}>
        <WordLighting
          words={SCENE2_WORDS}
          currentStyle={{ color: "#ffb38a" }}
          style={{ fontFamily: FONT, fontSize: 72, fontWeight: 800, color: "#fff", lineHeight: 1.1 }}
        />
      </SafeArea>
    </AbsoluteFill>
  );
};

const MAZE = [
  "##########",
  "#........#",
  "#.##..##.#",
  "#.#....#.#",
  "#...AA...#",
  "#.#....#.#",
  "#.##..##.#",
  "#........#",
  "##########",
];

/** Cena 3: corredor em raycasting + título scramble + CTA. */
const SceneRaycast: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const camera = {
    x: 1.5,
    y: track(frame, [
      [0, 7.5],
      [120, 2.0],
    ]),
    angle: track(frame, [
      [0, -Math.PI / 2],
      [120, -Math.PI / 2 + 0.6],
    ]),
  };
  const reveal = progress(frame, 0, Math.round(fps * 0.7));
  return (
    <AbsoluteFill style={{ clipPath: windowPane(reveal), background: "#000" }}>
      <Raycaster map={MAZE} camera={camera} wallColors={{ "#": "#5b4bd6", A: "#ff7a3d" }} />
      <SafeArea style={{ justifyContent: "space-between", alignItems: "center" }}>
        <Scramble
          text="ENGENHARIA REVERSA"
          enterAt={10}
          durationInFrames={40}
          style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 64, fontWeight: 700, color: "#fff" }}
        />
        <MaskedLines
          lines={["Siga para a parte 2"]}
          enterAt={70}
          style={{ fontFamily: FONT, fontSize: 56, fontWeight: 700, color: "#ffb38a" }}
        />
      </SafeArea>
    </AbsoluteFill>
  );
};

export const Example25D: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Series>
      <Series.Sequence durationInFrames={150}>
        <SceneHero />
      </Series.Sequence>
      <Series.Sequence durationInFrames={150}>
        <SceneMode7 />
      </Series.Sequence>
      <Series.Sequence durationInFrames={120}>
        <SceneRaycast />
      </Series.Sequence>
    </Series>
    {/* Áudio: voz + trilha com ducking (descomente com arquivos reais em public/)
    <Audio src={staticFile("voz.mp3")} />
    <Audio src={staticFile("trilha.mp3")} volume={(f) => duckedVolume(f, ALL_WORDS, 30)} />
    */}
  </AbsoluteFill>
);
