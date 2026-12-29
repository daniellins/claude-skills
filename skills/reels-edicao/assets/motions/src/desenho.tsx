// Peças para desenhar uma ação de verdade: ambiente vivo, traço que se desenha, volume, cota, lupa, impacto, poeira, aparelhos.
// Tudo é função do tempo da cena e usa só as cores da marca. Coordenadas em pixels, dentro de um <svg> do cenário.
import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {evolvePath, getLength, getPointAtLength} from '@remotion/paths';
import {noise2D} from '@remotion/noise';
import {clara, mistura, rgba, tema} from './tema';
import {FundoVivo, MOV} from './movimento';

const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** segundo atual da cena */
export const useT = () => useCurrentFrame() / useVideoConfig().fps;
/** 0 a 1 de uma ação que começa em `em` e dura `dur` segundos */
export const fase = (t: number, em: number, dur = 0.6, easing = MOV.move) => interpolate(t, [em, em + dur], [0, 1], {...CL, easing});
/** surge, passa um pouco do tamanho e assenta: só para um selo, um carimbo, um clique */
export const salto = (t: number, em: number, dur = 0.42) => interpolate(t, [em, em + dur * 0.6, em + dur], [0, 1.12, 1], {...CL, easing: MOV.entrada});
/** balanço que nunca para. Dê uma semente a cada objeto para eles não andarem juntos */
export const vento = (t: number, semente: string, forca = 1, ritmo = 0.35) => noise2D(semente, t * ritmo, 0) * forca;

/** Fundo com profundidade: brilho que deriva, malha que respira, partículas fora de foco e uma varredura de luz na entrada.
 *  `facho`: posição horizontal (0 a 1) de um feixe de luz que desce do topo; `fachoEm`: quando ele acende. */
export const Ambiente: React.FC<{brilho?: number; malha?: boolean; particulas?: number; varredura?: boolean; facho?: number; fachoEm?: number}> = ({brilho = 0.16, malha = true, particulas = 16, varredura = true, facho, fachoEm = 0}) => {
  const t = useT(), {width: W, height: H} = useVideoConfig(), claro = clara(tema.escuro), luz = claro ? tema.destaque : '#FFFFFF';
  const v = fase(t, 0.05, 1.3), liga = facho === undefined ? 0 : fase(t, fachoEm, 0.5);
  return (
    <AbsoluteFill>
      <FundoVivo brilho={brilho} />
      <svg width={W} height={H} style={{position: 'absolute'}}>
        <defs>
          <pattern id="amb-malha" width={54} height={54} patternUnits="userSpaceOnUse" patternTransform={`translate(${t * 5} ${t * -3})`}><circle cx={27} cy={27} r={1.7} fill={rgba(tema.claro, 0.13 + 0.05 * Math.sin(t * 1.3))} /></pattern>
          <radialGradient id="amb-some" cx="50%" cy="42%" r="62%"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#000" /></radialGradient>
          <mask id="amb-mascara"><rect width={W} height={H} fill="url(#amb-some)" /></mask>
          <linearGradient id="amb-luz" x1="0" x2="1"><stop offset="0" stopColor={luz} stopOpacity={0} /><stop offset="0.5" stopColor={luz} stopOpacity={0.13} /><stop offset="1" stopColor={luz} stopOpacity={0} /></linearGradient>
          <linearGradient id="amb-facho" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={luz} stopOpacity={0} /><stop offset="0.2" stopColor={mistura(tema.destaque, luz, 0.6)} stopOpacity={0.28} /><stop offset="1" stopColor={tema.destaque} stopOpacity={0} /></linearGradient>
          <radialGradient id="amb-bolha"><stop offset="0" stopColor={tema.destaque} stopOpacity={0.5} /><stop offset="0.7" stopColor={tema.destaque} stopOpacity={0.28} /><stop offset="1" stopColor={tema.destaque} stopOpacity={0} /></radialGradient>
        </defs>
        {malha && <rect width={W} height={H} fill="url(#amb-malha)" mask="url(#amb-mascara)" />}
        {facho !== undefined && <polygon points={`${W * facho - 150},-20 ${W * facho + 130},-20 ${W * facho + 430 + vento(t, 'facho', 26)},${H * 0.86} ${W * facho - 330 + vento(t, 'facho', 26)},${H * 0.86}`} fill="url(#amb-facho)" opacity={liga * (0.92 + 0.08 * Math.sin(t * 2.1))} />}
        {Array.from({length: particulas}, (_, i) => {
          const s = `amb${i}`, r = 5 + random(s + 'r') * 17, sobe = (random(s + 'y') + t * (0.012 + random(s + 'v') * 0.022)) % 1;
          return <circle key={i} cx={random(s + 'x') * W + vento(t, s, 34)} cy={H * (1.05 - sobe * 1.1)} r={r} fill="url(#amb-bolha)" opacity={(0.2 + 0.5 * random(s + 'o')) * Math.sin(Math.PI * sobe)} />;
        })}
        {varredura && v > 0 && v < 1 && <rect x={-520} y={-H * 0.3} width={420} height={H * 1.6} fill="url(#amb-luz)" transform={`translate(${v * (W + 900)} 0) rotate(16 0 ${H / 2})`} />}
      </svg>
    </AbsoluteFill>
  );
};

/** Traço que se desenha a partir de `em`. `ponta`: um ponto de luz corre na frente do traço enquanto ele cresce. */
export const Traco: React.FC<{d: string; em: number; dur?: number; cor?: string; largura?: number; ponta?: boolean; brilho?: boolean} & Omit<React.SVGProps<SVGPathElement>, 'd'>> = ({d, em, dur = 0.7, cor = tema.destaque, largura = 7, ponta = true, brilho, ...resto}) => {
  const p = fase(useT(), em, dur);
  if (p <= 0) return null;
  const e = evolvePath(p, d), q = getPointAtLength(d, getLength(d) * p);
  return (
    <g>
      {brilho && <path d={d} fill="none" stroke={rgba(tema.destaque, 0.22)} strokeWidth={largura * 3.4} strokeLinecap="round" {...e} />}
      <path d={d} fill="none" stroke={cor} strokeWidth={largura} strokeLinecap="round" strokeLinejoin="round" {...resto} {...e} />
      {ponta && q && p < 1 && <><circle cx={q.x} cy={q.y} r={largura * 3} fill={rgba(tema.destaque, 0.3)} /><circle cx={q.x} cy={q.y} r={largura * 0.95} fill={mistura(tema.destaque, '#FFFFFF', 0.65)} /></>}
    </g>
  );
};

/** Preenchimento com volume: luz de um lado, sombra do outro. Use `fill="url(#id)"` */
export const Volume: React.FC<{id: string; cor: string; angulo?: number; forca?: number}> = ({id, cor, angulo = 25, forca = 1}) => (
  <linearGradient id={id} x1="0" y1="0" x2="1" y2="1" gradientTransform={`rotate(${angulo} 0.5 0.5)`}>
    <stop offset="0" stopColor={mistura(cor, '#FFFFFF', 0.3 * forca)} /><stop offset="0.45" stopColor={cor} /><stop offset="1" stopColor={mistura(cor, '#000000', 0.38 * forca)} />
  </linearGradient>
);

/** Sombra de contato no chão, embaixo de um objeto. `alto`: distância do chão (0 a 1), que espalha e clareia a sombra */
export const Sombra: React.FC<{x: number; y: number; w: number; alto?: number}> = ({x, y, w, alto = 0}) => (
  <ellipse cx={x} cy={y} rx={(w / 2) * (1 + alto * 0.25)} ry={w * 0.055 * (1 + alto)} fill="#000000" opacity={0.42 * (1 - alto * 0.65)} style={{filter: `blur(${8 + alto * 14}px)`}} />
);

/** Cota de desenho técnico, com o número contando até o valor */
export const Cota: React.FC<{x1: number; x2: number; y: number; em: number; valor: number; antes?: string; depois?: string; casas?: number; tam?: number}> = ({x1, x2, y, em, valor, antes = '', depois = '', casas = 0, tam = 44}) => {
  const t = useT(), p = fase(t, em, 0.6), m = (x1 + x2) / 2, a = m + (x1 - m) * p, b = m + (x2 - m) * p;
  if (p <= 0) return null;
  return (
    <g stroke={tema.claro} strokeWidth={4} fill="none" strokeLinecap="round">
      <path d={`M${a} ${y}H${b}M${a + 18} ${y - 12}L${a} ${y}L${a + 18} ${y + 12}M${b - 18} ${y - 12}L${b} ${y}L${b - 18} ${y + 12}`} />
      <text x={m} y={y + tam * 1.25} textAnchor="middle" fill={tema.claro} stroke="none" fontFamily={tema.fonteTexto} fontWeight={800} fontSize={tam} style={{fontVariantNumeric: 'tabular-nums'}}>
        {antes}{(valor * fase(t, em + 0.1, 0.8, MOV.entrada)).toLocaleString('pt-BR', {minimumFractionDigits: casas, maximumFractionDigits: casas})}{depois}
      </text>
    </g>
  );
};

/** Selo redondo de certo ou errado */
export const Selo: React.FC<{x: number; y: number; em: number; r?: number; tipo?: 'certo' | 'errado'}> = ({x, y, em, r = 34, tipo = 'certo'}) => {
  const t = useT(), s = salto(t, em);
  if (s <= 0) return null;
  const d = tipo === 'certo' ? 'M-13 1L-4 11L14 -10' : 'M-11 -11L11 11M11 -11L-11 11';
  return (
    <g transform={`translate(${x} ${y}) scale(${(s * r) / 30})`}>
      <circle r={30} fill={tema.destaque} stroke={tema.escuro} strokeWidth={5} />
      <path d={d} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - fase(t, em + 0.12, 0.25)} fill="none" stroke={tema.sobre} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

/** Recusa: um X grande riscado por cima do que se deve evitar, sem esconder o que é. `r` é a metade do tamanho */
export const Veto: React.FC<{x: number; y: number; em: number; r?: number; cor?: string}> = ({x, y, em, r = 220, cor = '#E5383B'}) => {
  const t = useT(), a = fase(t, em, 0.16), b = fase(t, em + 0.14, 0.16);
  const risco = (d: string, p: number) => p > 0 && <g fill="none" strokeLinecap="round"><path d={d} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} stroke={tema.escuro} strokeOpacity={0.55} strokeWidth={r * 0.27} /><path d={d} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} stroke={cor} strokeWidth={r * 0.18} /></g>;
  return <g transform={`translate(${x} ${y}) scale(${1 + 0.1 * (1 - fase(t, em + 0.28, 0.25))})`}>{risco(`M${-r} ${-r}L${r} ${r}`, a)}{risco(`M${r} ${-r}L${-r} ${r}`, b)}</g>;
};

/** Lupa que percorre `chaves`: [segundo, x, y]. Entra e sai por `em` e `ate` */
export const Lupa: React.FC<{chaves: [number, number, number][]; em: number; ate?: number; r?: number}> = ({chaves, em, ate, r = 92}) => {
  const t = useT(), v = fase(t, em, 0.35, MOV.entrada) * (ate ? 1 - fase(t, ate, 0.25, MOV.saida) : 1), k = chaves.length > 1 ? chaves : [chaves[0], [chaves[0][0] + 1, chaves[0][1], chaves[0][2]] as [number, number, number]];
  if (v <= 0) return null;
  const em_ = (i: 1 | 2) => interpolate(t, k.map((c) => c[0]), k.map((c) => c[i]), {...CL, easing: MOV.move});
  return (
    <g transform={`translate(${em_(1)} ${em_(2) + (1 - v) * 90}) rotate(${vento(t, 'lupa', 4)}) scale(${0.7 + 0.3 * v})`} opacity={Math.min(1, v * 2)}>
      <line x1={r * 0.74} y1={r * 0.74} x2={r * 1.55} y2={r * 1.55} stroke={mistura(tema.destaque, '#000000', 0.25)} strokeWidth={r * 0.27} strokeLinecap="round" />
      <circle r={r} fill={rgba('#FFFFFF', 0.1)} stroke={tema.destaque} strokeWidth={r * 0.13} />
      <path d={`M${-r * 0.62} ${-r * 0.18}A${r * 0.66} ${r * 0.66} 0 0 1 ${-r * 0.1} ${-r * 0.64}`} fill="none" stroke={rgba('#FFFFFF', 0.75)} strokeWidth={r * 0.08} strokeLinecap="round" />
    </g>
  );
};

/** Ondas e fagulhas no ponto do acontecimento: quebra, batida, encaixe. Uma vez por cena */
export const Impacto: React.FC<{x: number; y: number; em: number; cor?: string; r?: number}> = ({x, y, em, cor = tema.destaque, r = 170}) => {
  const t = useT(), p = fase(t, em, 0.75, MOV.entrada);
  if (p <= 0 || p >= 1) return null;
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={cor} strokeLinecap="round">
      {[0.55, 1].map((k) => <circle key={k} r={r * k * p} strokeWidth={9 * (1 - p)} opacity={1 - p} />)}
      {Array.from({length: 12}, (_, i) => { const a = (i / 12) * Math.PI * 2 + random(`imp${i}`) * 0.4, l = r * (0.7 + 0.6 * random(`iml${i}`)), c = Math.cos(a), s = Math.sin(a);
        return <line key={i} x1={c * l * p * 0.75} y1={s * l * p * 0.75} x2={c * l * p} y2={s * l * p} strokeWidth={7 * (1 - p)} />; })}
    </g>
  );
};

/** Poeira, gotas ou faíscas soltas de `em` a `ate`, na direção `vx`, `vy` (pixels por segundo) */
export const Particulas: React.FC<{x: number; y: number; w: number; em: number; ate: number; n?: number; vx?: number; vy?: number; vida?: number; cor?: string; r?: number; gota?: boolean}> = ({x, y, w, em, ate, n = 18, vx = 0, vy = 260, vida = 0.9, cor = tema.destaque, r = 6, gota}) => {
  const t = useT();
  return (
    <g fill={cor}>{Array.from({length: n}, (_, i) => {
      const s = `pt${x}${y}${i}`, k = t - (em + ((ate - em) * (i + random(s))) / n), p = k / vida;
      if (p <= 0 || p >= 1) return null;
      const px = x + (random(s + 'x') - 0.5) * w + vx * k + (random(s + 'd') - 0.5) * 60 * p, py = y + vy * k * (gota ? 0.6 + k : 1), e = r * (0.5 + random(s + 'r'));
      return gota ? <path key={i} transform={`translate(${px} ${py}) scale(${e / 6})`} d="M0 -13Q8 0 0 7Q-8 0 0 -13Z" opacity={Math.min(1, (1 - p) * 3)} /> : <circle key={i} cx={px} cy={py} r={e} opacity={1 - p} />;
    })}</g>
  );
};

/** Celular detalhado, 580 x 1160, com a origem no canto de cima. `lado`: costas com as câmeras ou frente com a tela (`children`, em 540 x 1120) */
export const Celular: React.FC<{lado?: 'costas' | 'frente'; sujeira?: number; children?: React.ReactNode; id?: string}> = ({lado = 'costas', sujeira = 0, children, id = 'cel'}) => {
  const corpo = mistura(tema.escuro, tema.claro, 0.17), metal = mistura(tema.escuro, tema.claro, 0.42);
  return (
    <g>
      <defs>
        <Volume id={`${id}-corpo`} cor={corpo} forca={0.55} /><Volume id={`${id}-metal`} cor={metal} />
        <radialGradient id={`${id}-vidro`} cx="0.36" cy="0.32"><stop offset="0" stopColor={mistura(tema.destaque, '#FFFFFF', 0.45)} stopOpacity={0.95 - 0.5 * sujeira} /><stop offset="0.3" stopColor={mistura('#0A0B10', tema.destaque, 0.42)} /><stop offset="1" stopColor="#040407" /></radialGradient>
        <filter id={`${id}-bafo`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={11} /></filter>
        <clipPath id={`${id}-tela`}><rect x={20} y={20} width={540} height={1120} rx={74} /></clipPath>
      </defs>
      {[250, 380].map((y) => <rect key={y} x={-7} y={y} width={14} height={92} rx={6} fill={metal} />)}<rect x={573} y={300} width={14} height={140} rx={6} fill={metal} />
      <rect width={580} height={1160} rx={92} fill={`url(#${id}-metal)`} /><rect x={8} y={8} width={564} height={1144} rx={85} fill={lado === 'costas' ? `url(#${id}-corpo)` : '#050507'} />
      {lado === 'costas' ? <>
        <path d="M8 700L572 250V93Q572 8 487 8H93Q8 8 8 93Z" fill={rgba('#FFFFFF', 0.035)} />
        <rect x={40} y={40} width={278} height={430} rx={78} fill={mistura(corpo, '#FFFFFF', 0.07)} stroke={rgba('#FFFFFF', 0.14)} strokeWidth={3} />
        {[150, 355].map((y, i) => <g key={y} transform={`translate(${i ? 156 : 172} ${y})`}>
          <circle r={98 - i * 14} fill={`url(#${id}-metal)`} /><circle r={86 - i * 14} fill="#07070A" /><circle r={70 - i * 12} fill={`url(#${id}-vidro)`} /><circle r={36} fill="none" stroke={rgba('#FFFFFF', 0.16)} strokeWidth={3} />
          <ellipse cx={-24} cy={-26} rx={19} ry={11} fill={rgba('#FFFFFF', 0.85 - 0.6 * sujeira)} transform="rotate(-32 -24 -26)" />
          {sujeira > 0 && <g opacity={sujeira}><circle r={84} fill={rgba('#FFFFFF', 0.36)} filter={`url(#${id}-bafo)`} />{[0, 1, 2, 3].map((k) => <ellipse key={k} rx={17 + k * 13} ry={26 + k * 14} fill="none" stroke={rgba('#FFFFFF', 0.42)} strokeWidth={4} strokeDasharray="20 6" transform={`rotate(${24 + i * 40})`} />)}</g>}
        </g>)}
        <circle cx={272} cy={300} r={20} fill={mistura(tema.destaque, '#FFFFFF', 0.75)} opacity={0.85} />
      </> : <g clipPath={`url(#${id}-tela)`}><g transform="translate(20 20)">{children}</g><rect x={208} y={44} width={164} height={44} rx={22} fill="#000000" /></g>}
    </g>
  );
};
