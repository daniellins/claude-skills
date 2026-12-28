// Um celular, três acidentes: cai na piscina, trinca na calçada e vai embora no ônibus, puxando por um fio todas as fotos.
// No plano: {"tipo": "cena", "tsx": "cenas/risco.tsx", "dados": {"aguaEm": "água", "quebraEm": "quebra", "someEm": "some", "onibusEm": "ônibus", "fotosEm": "fotos", "juntoEm": "junto"}}
import React from 'react';
import {interpolate, random, useVideoConfig} from 'remotion';
import {evolvePath} from '@remotion/paths';
import {Celular, FundoVivo, Impacto, MOV, Som, Titulo, Volume, fase, mistura, mundo, rgba, tema, useT, vento} from '@kit';
import {Foto, FotoDefs, Galeria, Pessoa} from './comum/fotos';

const {Mundo, Plano, RESPIRA} = mundo;
type Props = {aguaEm?: number; quebraEm?: number; someEm?: number; onibusEm?: number; fotosEm?: number; juntoEm?: number; titulos?: string[]};
type P = {x: number; y: number};
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const Svg: React.FC<{children: React.ReactNode}> = ({children}) => <svg width={1} height={1} style={{overflow: 'visible'}}>{children}</svg>;
const FIO = '#F4E6C4', TOTAL = 3560;

/** o fio com as fotos presas: `pos` diz onde fica cada ponto do fio, a `d` pixels do celular */
const Varal: React.FC<{pos: (d: number) => P; fotos: {d: number; n: number; k: number}[]; ate: number; gira: (i: number) => number}> = ({pos, fotos, ate, gira}) => (
  <g><path d={Array.from({length: 61}, (_, i) => { const p = pos((ate * i) / 60); return `${i ? 'L' : 'M'}${p.x} ${p.y}`; }).join('')} fill="none" stroke={FIO} strokeWidth={6} strokeLinejoin="round" />
    {fotos.map((f, i) => { const p = pos(f.d); return <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${gira(i)}) scale(${f.k})`}><Foto n={f.n} prega /></g>; })}</g>
);

// ---------- 1. a água
const Agua: React.FC<{bate: number}> = ({bate}) => {
  const t = useT(), S = 1700, d = Math.max(0, t - bate), cai = Math.min(1, t / bate), y0 = 900;
  const y = d > 0 ? S - 60 + 400 * (1 - Math.exp(-4.2 * d)) : lerp(y0, S - 60, 0.35 * cai + 0.65 * cai * cai), x = 540 + vento(t, 'q', 14), gira = lerp(-16, 11, fase(t, 0, bate + 0.3)) + vento(t, 'g', 3);
  const fy = d > 0 ? lerp(S + 40, S + 130, fase(t, bate, 0.5, MOV.entrada)) : lerp(y0 + 60, S + 40, 0.35 * cai + 0.65 * cai * cai);
  const onda = (px: number, k: number) => 16 * Math.sin(px / 90 + t * 3 + k) + 9 * Math.sin(px / 41 - t * 4.3 + k) + (d > 0 ? 46 * Math.exp(-3 * d) * Math.cos(Math.abs(px - 540) / 60 - d * 16) * Math.exp(-Math.abs(px - 540) / 420) : 0);
  const borda = (k: number) => Array.from({length: 57}, (_, i) => { const px = -300 + i * 30; return `${i ? 'L' : 'M'}${px} ${S + onda(px, k)}`; }).join('');
  const pos = (q: number): P => ({x: x + 14 + 74 * Math.sin(q / 150 + t * 6) * Math.min(1, q / 260), y: y - 235 - q * (d > 0 ? 0.94 : 1)});
  const sobe = Math.sin(Math.PI * Math.min(1, d / 0.75));
  return (
    <Mundo chaves={[[0, 540, fy, 1], [99, 540, fy, 1]]} impulso={(s) => RESPIRA(s) + 0.05 * fase(s, 0, bate) + (s > bate ? 0.05 * Math.exp(-8 * (s - bate)) : 0)}>
      <Plano p={0.5}><Svg>
        <defs><linearGradient id="r-ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mistura(tema.escuro, '#28406E', 0.35)} /><stop offset="0.6" stopColor="#35558C" /><stop offset="1" stopColor={mistura('#E08A5A', tema.destaque, 0.4)} /></linearGradient></defs>
        <rect x={-600} y={-700} width={2200} height={1700} fill="url(#r-ceu)" />
        <circle cx={520} cy={640} r={330} fill={tema.destaque} opacity={0.16} /><circle cx={520} cy={640} r={190} fill={mistura(tema.destaque, '#FFFFFF', 0.4)} opacity={0.9} />
        {[0, 1, 2].map((i) => <g key={i} transform={`translate(${-60 + i * 420 + t * 12} ${120 + (i % 2) * 210})`} fill="#FFFFFF" opacity={0.2}><ellipse rx={150} ry={30} /><ellipse cx={-40} cy={-22} rx={70} ry={34} /></g>)}
      </Svg></Plano>
      <Plano p={0.8}><Svg>
        {/* cerca viva e coqueiro do quintal */}
        <path d={`M-400 1130${Array.from({length: 16}, (_, i) => `q55 ${-70 - 40 * random(`h${i}`)} 110 0`).join('')}V1500H-400Z`} fill="#1E4A3C" /><path d={`M-400 1190${Array.from({length: 16}, (_, i) => `q55 ${-60 - 30 * random(`j${i}`)} 110 0`).join('')}V1500H-400Z`} fill="#163A31" />
        <g transform={`translate(880 760) rotate(${vento(t, 'palma', 3)} 0 500)`}><path d="M-10 0Q-30 300 -4 520H40Q14 300 18 0Z" fill="#5A3B2A" />{[-168, -140, -100, -62, -28, 10].map((a, i) => <path key={a} d="M0 0Q120 -70 270 30Q130 -10 0 20Z" fill={i % 2 ? '#2F7A56' : '#256348'} transform={`rotate(${a + vento(t, `p${i}`, 5)})`} />)}</g>
      </Svg></Plano>
      <Plano><Svg>
        <FotoDefs />
        <defs><linearGradient id="r-fundo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2FA9CF" /><stop offset="0.45" stopColor="#1677A8" /><stop offset="1" stopColor="#0A3558" /></linearGradient><linearGradient id="r-frente" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7FE0F2" stopOpacity={0.55} /><stop offset="0.12" stopColor="#2FA9CF" stopOpacity={0.34} /><stop offset="1" stopColor="#0A3558" stopOpacity={0.7} /></linearGradient>
          <pattern id="r-azul" width={92} height={92} patternUnits="userSpaceOnUse"><path d="M0 0H92M0 0V92" stroke="#FFFFFF" strokeOpacity={0.2} strokeWidth={5} /></pattern><linearGradient id="r-raio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} /><stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></linearGradient></defs>
        {/* borda de pedra, azulejo e escada da piscina */}
        <rect x={-400} y={S - 120} width={1900} height={80} fill="#D8C9B4" /><rect x={-400} y={S - 48} width={1900} height={26} fill="#A8957E" /><rect x={-400} y={S - 24} width={1900} height={1700} fill="url(#r-fundo)" /><rect x={-400} y={S - 24} width={1900} height={1700} fill="url(#r-azul)" />
        <g fill="none" stroke="#E6EDF2" strokeWidth={20} strokeLinecap="round"><path d={`M905 ${S + 420}V${S - 150}Q905 ${S - 220} 960 ${S - 220}T1010 ${S - 150}V${S + 420}`} /><path d={`M905 ${S + 90}H1010M905 ${S + 230}H1010M905 ${S + 370}H1010`} strokeWidth={15} /></g>
        {[180, 420, 700].map((a, i) => <path key={a} d={`M${a} ${S}L${a + 130} ${S}L${a - 40 + vento(t, `r${i}`, 60)} ${S + 1000}H${a - 330 + vento(t, `r${i}`, 60)}Z`} fill="url(#r-raio)" opacity={0.35} />)}
        <Varal pos={pos} ate={1400} fotos={[{d: 84, n: 1, k: 0.62}, {d: 300, n: 2, k: 0.66}, {d: 540, n: 3, k: 0.62}, {d: 780, n: 5, k: 0.62}]} gira={(i) => (i % 2 ? 1 : -1) * 34 + 16 * Math.sin(t * 9 + i * 1.7)} />
        <g transform={`translate(${x} ${y}) rotate(${gira}) scale(0.5) translate(-290 -580)`}><Celular lado="frente"><Galeria apaga={d > 0.12 && Math.sin(t * 46) > 0 ? 0.55 : 0} /></Celular></g>
        {/* a água passa na frente */}
        <path d={`${borda(0)}V${S + 1700}H-300Z`} fill="url(#r-frente)" /><path d={borda(0)} fill="none" stroke="#E9FBFF" strokeWidth={9} strokeOpacity={0.9} />
        <g transform={`translate(${190 + vento(t, 'boia', 16)} ${S + onda(190, 0) - 4}) rotate(${vento(t, 'b2', 7) - 14 * sobe})`}><ellipse rx={150} ry={50} fill="none" stroke="#F6F1E8" strokeWidth={46} />{[-1, 1].map((q) => <g key={q}><path d={`M${q * 96} -50Q${q * 176} -34 ${q * 168} 16`} fill="none" stroke="#E4577B" strokeWidth={44} /></g>)}</g>
        {d > 0 && <g>
          {/* coroa de água e gotas */}
          {Array.from({length: 11}, (_, i) => { const a = (i - 5) / 5, h = (300 + 240 * random(`jh${i}`)) * (1 - 0.45 * Math.abs(a)) * sobe, bx = a * (90 + 150 * d), tx = a * (190 + 620 * d) + 30 * (random(`jx${i}`) - 0.5), w = 34 + 16 * random(`jw${i}`), r = 9 + 9 * random(`jr${i}`);
            return <g key={i} transform={`translate(540 ${S + 16})`} fill={i % 2 ? '#F2FDFF' : '#BDEBF6'} opacity={0.9}><path d={`M${bx - w} 0Q${bx - w * 0.2} ${-h * 0.55} ${tx - r * 0.7} ${-h}L${tx + r * 0.7} ${-h}Q${bx + w * 0.5} ${-h * 0.5} ${bx + w} 0Z`} /><circle cx={tx} cy={-h} r={r} /><circle cx={tx * 1.07} cy={-h - 34} r={r * 0.55} /></g>; })}
          {[-190, -110, -30, 60, 140, 205].map((a, i) => <ellipse key={a} cx={540 + a * (0.7 + d)} cy={S + 10} rx={78 * sobe} ry={34 * sobe} fill="#FFFFFF" opacity={0.85} />)}
          {Array.from({length: 40}, (_, i) => { const s = `g${i}`, vx = (random(s) - 0.5) * 1300, vy = 700 + 900 * random(s + 'v'), px = 540 + vx * d, py = S - vy * d + 1900 * d * d; return py < S + 10 && <circle key={i} cx={px} cy={py} r={7 + 15 * random(s + 'r')} fill={i % 3 ? '#E9FBFF' : '#9FE3F2'} />; })}
          {Array.from({length: 26}, (_, i) => { const s = `b${i}`, k = d - random(s) * 0.25; return k > 0 && <circle key={i} cx={x + (random(s + 'x') - 0.5) * 330 + vento(t, s, 20, 1.5)} cy={y + (random(s + 'y') - 0.2) * 260 - k * 420} r={7 + 17 * random(s + 'r')} fill={rgba('#FFFFFF', 0.22)} stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={4} />; })}
        </g>}
      </Svg></Plano>
    </Mundo>
  );
};

// ---------- 2. a queda na calçada, vista de cima
const RACHA = ['M470 1010L390 860L420 700L330 560L360 380L250 210L270 0', 'M470 1010L300 930L190 960L0 860', 'M470 1010L520 820L480 640L540 520', 'M420 700L250 720L120 610L0 640', 'M330 560L190 450L150 300L0 240', 'M360 380L470 300L540 330', 'M390 860L240 800L170 820L60 700', 'M480 640L400 560L330 560'];
const Queda: React.FC<{bate: number}> = ({bate}) => {
  const t = useT(), d = Math.max(0, t - bate), vem = fase(t, bate - 0.16, 0.16, MOV.saida), k = lerp(1.75, 0.92, vem) + 0.05 * Math.sin(Math.PI * Math.min(1, d / 0.2)), gira = lerp(-26, 11, vem) + 3 * (1 - Math.exp(-9 * d));
  const ks = [{x: 170, y: 640, r: -22, n: 1}, {x: 930, y: 560, r: 17, n: 3}, {x: 120, y: 1190, r: 14, n: 2}, {x: 960, y: 1130, r: -13, n: 5}];
  const chega = (i: number) => fase(t, bate - 0.1 + i * 0.05, 0.28, MOV.entrada);
  return (
    <Mundo chaves={[[bate - 0.2, 540, 960, 1.02], [bate + 0.8, 540, 950, 1.13]]} impulso={(s) => (s > bate ? 0.07 * Math.exp(-8 * (s - bate)) : 0)}>
      <Plano><Svg>
        <FotoDefs />
        <defs><pattern id="q-onda" width={360} height={300} patternUnits="userSpaceOnUse"><rect width={360} height={300} fill="#CFC6B8" /><path d="M0 60C90 -30 90 -30 180 60S270 150 360 60V190C270 280 270 280 180 190S90 100 0 190Z" fill="#34343C" /></pattern>
          <pattern id="q-pedra" width={52} height={48} patternUnits="userSpaceOnUse" patternTransform="rotate(8)"><path d="M0 2L26 0L52 3M0 25L24 23L52 26M26 0L24 23M10 24L12 48M39 25L37 48" stroke="#000000" strokeOpacity={0.34} strokeWidth={4} fill="none" /><path d="M4 7H20M30 30H34" stroke="#FFFFFF" strokeOpacity={0.24} strokeWidth={4} /></pattern>
          <radialGradient id="q-luz" cx="0.5" cy="0.5"><stop offset="0" stopColor={tema.escuro} stopOpacity={0} /><stop offset="0.55" stopColor={tema.escuro} stopOpacity={0.25} /><stop offset="1" stopColor={tema.escuro} stopOpacity={0.92} /></radialGradient></defs>
        <rect x={-300} y={-200} width={1700} height={2400} fill="url(#q-onda)" /><rect x={-300} y={-200} width={1700} height={2400} fill="url(#q-pedra)" /><rect x={-300} y={-140} width={1680} height={2100} fill="url(#q-luz)" />
        <path d={`M560 520Q430 420 ${ks[0].x} ${ks[0].y}T${ks[2].x} ${ks[2].y}Q300 1500 640 1440T${ks[3].x} ${ks[3].y}Q1090 820 ${ks[1].x} ${ks[1].y}T1200 300`} fill="none" stroke="#000000" strokeOpacity={0.4} strokeWidth={9} transform="translate(5 9)" /><path d={`M560 520Q430 420 ${ks[0].x} ${ks[0].y}T${ks[2].x} ${ks[2].y}Q300 1500 640 1440T${ks[3].x} ${ks[3].y}Q1090 820 ${ks[1].x} ${ks[1].y}T1200 300`} fill="none" stroke={FIO} strokeWidth={7} />
        {ks.map((f, i) => <g key={i} transform={`translate(${f.x + (1 - chega(i)) * (f.x - 540) * -0.5} ${f.y}) rotate(${f.r + (1 - chega(i)) * 40}) scale(${0.92 + 0.5 * (1 - chega(i))})`}><Foto n={f.n} prega /></g>)}
        <ellipse cx={540 + 60 * (1 - vem)} cy={960 + 130 * (1 - vem)} rx={330} ry={560} fill="#000000" opacity={0.2 + 0.4 * vem} style={{filter: `blur(${50 - 30 * vem}px)`}} transform={`rotate(${gira} 540 960)`} />
        <g transform={`translate(540 940) rotate(${gira}) scale(${k}) translate(-290 -580)`}><Celular lado="frente"><Galeria apaga={d > 0 ? (d < 0.3 && Math.sin(t * 60) > 0 ? 0.65 : 0.28) : 0} />
          {d > 0 && <g fill="none" strokeLinejoin="bevel">
            <path d="M330 560L190 450L150 300L0 240V640L120 610L250 720L420 700Z" fill="#050507" opacity={0.72 * fase(t, bate + 0.1, 0.12)} />{[0, 1, 2].map((i) => <rect key={i} x={0} y={150 + i * 330 + 26 * Math.sin(t * 30 + i)} width={540} height={14} fill={['#39E0D0', '#FF4FA0', '#FFE14F'][i]} opacity={0.75} />)}
            {RACHA.map((p, i) => <g key={i}><path d={p} stroke="#000000" strokeOpacity={0.55} strokeWidth={16} transform="translate(4 5)" {...evolvePath(fase(t, bate + i * 0.012, 0.14, MOV.entrada), p)} /><path d={p} stroke="#FFFFFF" strokeWidth={i < 3 ? 9 : 6} {...evolvePath(fase(t, bate + i * 0.012, 0.14, MOV.entrada), p)} /></g>)}
            <circle cx={470} cy={1010} r={48} fill="#FFFFFF" opacity={0.75} /></g>}
        </Celular></g>
        {d > 0 && Array.from({length: 26}, (_, i) => { const s = `v${i}`, a = random(s) * 6.283, v = (260 + 900 * random(s + 'v')) * (1 - Math.exp(-4 * d)) * 0.6, r = 14 + 26 * random(s + 'r'); return <path key={i} transform={`translate(${610 + Math.cos(a) * v} ${1360 + Math.sin(a) * v}) rotate(${random(s + 'g') * 360 + d * 500 * Math.exp(-2 * d)})`} d={`M0 ${-r}L${r * 0.7} ${r * 0.5}L${-r * 0.5} ${r * 0.7}Z`} fill={i % 3 ? '#E9F4FA' : '#9DB4C4'} stroke="#FFFFFF" strokeWidth={2} />; })}
        <Impacto x={610} y={1360} em={bate} r={420} cor="#FFFFFF" />
      </Svg></Plano>
    </Mundo>
  );
};

// ---------- 3. o ônibus leva o celular, e o fio leva as fotos
const Onibus: React.FC<{ini: number; parte: number; solta: number; fim: number}> = ({ini, parte, solta, fim}) => {
  const t = useT(), T = Math.max(0.8, fim - parte), u = Math.max(0, t - parte) / T, ex = Math.min(3, Math.max(1.4, Math.log(1150 / TOTAL) / Math.log(Math.min(0.9, Math.max(0.1, (solta - parte) / T))))), D = TOTAL * u ** ex, vel = Math.min(1, u * 2.2), CH = 470, treme = vento(t, 'motor', 4, 9);
  // em `solta` (a palavra "fotos") a traseira do ônibus sai do quadro e as fotos tomam a tela
  const A: P = {x: D - 236, y: -330 + treme};
  // parado, o fio escorre pela lateral e as fotos ficam no chão; andando, ele estica e as fotos voam atrás
  const pos = (d: number): P => {
    const desce = Math.min(d, 560), r = {x: -236 - desce * 0.32 - Math.max(0, d - 560) * 0.95, y: -330 + desce * 1.2 + 14 * Math.sin(d / 80)};
    const v = {x: A.x - d, y: A.y - 0.04 * d + (40 + 46 * Math.min(1, d / 900)) * Math.sin(d / 260 + t * 7) * Math.min(1, d / 300)}, m = fase(t, parte + 0.1 + d / 5200, 0.6);
    return {x: lerp(r.x, v.x, m), y: lerp(r.y, v.y, m)};
  };
  const fotos = [2, 3, 1, 4, 5, 0].map((n, i) => ({n, d: 350 + i * 470 + (i === 5 ? 110 : 0), k: i === 5 ? 1.95 : 1.35}));
  const lata = mistura(tema.destaque, '#E8743B', 0.25), vidro = '#22314C', roda = (x: number) => <g transform={`translate(${x} 345)`}><circle r={128} fill="#0B0B0F" /><circle r={106} fill="#1B1B22" /><circle r={62} fill="#B9C0CB" /><g transform={`rotate(${(D / 106) * 57.3})`}>{[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={40 * Math.cos((a * Math.PI) / 180)} cy={40 * Math.sin((a * Math.PI) / 180)} r={10} fill="#4A515E" />)}<rect x={-6} y={-60} width={12} height={34} fill="#4A515E" /></g><circle r={20} fill="#6B7382" /></g>;
  const chaves: mundo.Chave[] = [[ini, 0, -160, 1.55], [parte, 10, -160, 1.78], [parte + 0.85, 190, -20, 0.78], [Math.max(fim, parte + 1), 360, -34, 0.84]];
  return (
    <Mundo chaves={chaves} impulso={RESPIRA}>
      <Plano p={0.35}><Svg><defs><linearGradient id="o-ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mistura(tema.escuro, '#1E2A4C', 0.5)} /><stop offset="0.62" stopColor="#3A3F78" /><stop offset="1" stopColor="#D9785A" /></linearGradient></defs><rect x={-2600} y={-2400} width={5600} height={3000} fill="url(#o-ceu)" />
        {Array.from({length: 26}, (_, i) => <circle key={i} cx={-1100 + random(`e${i}`) * 2300} cy={-1500 + random(`f${i}`) * 1100} r={3 + 3 * random(`h${i}`)} fill="#FFFFFF" opacity={0.35 + 0.35 * Math.sin(t * 3 + i)} />)}</Svg></Plano>
      {[{p: 0.55, c: '#2B2F5C', h: 900, s: 'a', w: 250}, {p: 0.78, c: '#1D2040', h: 640, s: 'b', w: 300}].map((l) => <Plano key={l.s} p={l.p}><Svg>{Array.from({length: 18}, (_, i) => { const h = l.h * (0.55 + 0.6 * random(l.s + i)), x = -2300 + i * l.w; return <g key={i}><rect x={x} y={470 - h} width={l.w - 14} height={h + 300} fill={l.c} />{Array.from({length: Math.floor(h / 92)}, (_, a) => [0, 1, 2].map((b) => random(`${l.s}${i}-${a}-${b}`) > 0.52 && <rect key={`${a}${b}`} x={x + 34 + b * (l.w / 3.6)} y={500 - h + a * 92} width={34} height={46} rx={4} fill={mistura(tema.destaque, '#FFFFFF', 0.25)} opacity={l.s === 'a' ? 0.3 : 0.55} />))}</g>; })}</Svg></Plano>)}
      <Plano><Svg>
        <FotoDefs />
        <defs><Volume id="o-lata" cor={lata} angulo={45} forca={0.7} /><linearGradient id="o-vidro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5C78A6" /><stop offset="0.5" stopColor={vidro} /><stop offset="1" stopColor="#131B2C" /></linearGradient><linearGradient id="o-poste" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={tema.destaque} stopOpacity={0.4} /><stop offset="1" stopColor={tema.destaque} stopOpacity={0} /></linearGradient><clipPath id="o-jan"><rect x={-236} y={-400} width={472} height={400} rx={34} /></clipPath></defs>
        {/* calçada, rua, ponto e poste */}
        <rect x={-3000} y={330} width={8000} height={90} fill="#5B5A6E" /><rect x={-3000} y={410} width={8000} height={26} fill="#8D8BA0" /><rect x={-3000} y={434} width={8000} height={1900} fill="#23232E" />{Array.from({length: 24}, (_, i) => <rect key={i} x={-2600 + i * 300} y={700} width={170} height={20} rx={5} fill="#FFFFFF" opacity={0.4} />)}
        <path d="M-520 -760L-860 420H-180Z" fill="url(#o-poste)" /><path d="M-690 420V-700Q-690 -780 -610 -780H-540" fill="none" stroke="#3B3D55" strokeWidth={24} strokeLinecap="round" /><rect x={-590} y={-792} width={130} height={34} rx={15} fill={mistura(tema.destaque, '#FFFFFF', 0.5)} />
        {/* fumaça que fica para trás */}
        {Array.from({length: 26}, (_, i) => { const k0 = parte + i * 0.085, k = t - k0; if (k <= 0 || k > 1.1) return null; const uu = (k0 - parte) / T; return <circle key={i} cx={TOTAL * uu ** ex - 480 - k * 70} cy={330 - k * 130 + 26 * Math.sin(i * 2)} r={26 + k * 95} fill="#C9C6DC" opacity={0.34 * (1 - k / 1.1)} />; })}
        <ellipse cx={D + 560} cy={CH} rx={1130} ry={36} fill="#000000" opacity={0.55} style={{filter: 'blur(12px)'}} />
        <g transform={`translate(${D} ${treme}) rotate(${-1.1 * Math.sin(Math.PI * fase(t, parte, 0.6))} 600 345)`}>
          <path d="M-440 -470Q-440 -560 -350 -560H1500Q1610 -560 1626 -450L1650 100V250Q1650 330 1580 330H-400Q-440 330 -440 280Z" fill="url(#o-lata)" /><path d="M-440 60H1650V150H-440Z" fill="#FFFFFF" opacity={0.92} /><path d="M-440 168H1650V190H-440Z" fill="#2F5D8A" /><path d="M-400 -548H1540" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={9} strokeLinecap="round" />
          <rect x={-444} y={90} width={26} height={110} rx={8} fill="#E23B3B" /><rect x={-440} y={215} width={60} height={26} rx={8} fill="#3B3D45" />
          {[300, 1080].map((x, j) => <g key={x}><rect x={x - 12} y={-412} width={424} height={424} rx={42} fill="#1A1A22" /><rect x={x} y={-400} width={400} height={400} rx={34} fill="url(#o-vidro)" /><clipPath id={`o-p${j}`}><rect x={x} y={-400} width={400} height={400} rx={34} /></clipPath><g clipPath={`url(#o-p${j})`}><g opacity={0.85}><Pessoa x={x + 190} y={-150 + vento(t, `ps${j}`, 6, 2)} s={1.5} pele={j ? '#8E5B3E' : '#D79A73'} cabelo={j ? '#22130D' : '#5A331E'} tipo={j ? 'cacho' : 'curto'} blusa={j ? '#39A08E' : '#4E5C8A'} /></g><path d={`M${x} -400H${x + 210}L${x + 60} 0H${x}Z`} fill="#FFFFFF" opacity={0.12} /></g></g>)}
          <g><rect x={742} y={-412} width={300} height={700} rx={26} fill="#1A1A22" /><rect x={756} y={-398} width={130} height={672} rx={18} fill="url(#o-vidro)" /><rect x={898} y={-398} width={130} height={672} rx={18} fill="url(#o-vidro)" /></g>
          {/* a janela onde o celular ficou esquecido */}
          <rect x={-250} y={-414} width={500} height={428} rx={44} fill="#1A1A22" /><rect x={-236} y={-400} width={472} height={400} rx={34} fill="#F2C987" /><g clipPath="url(#o-jan)"><rect x={-236} y={-400} width={472} height={400} fill={mistura('#7A5A3E', tema.destaque, 0.25)} /><rect x={-236} y={-400} width={472} height={50} fill="#FFF3D2" opacity={0.75} /><path d="M-150 40V-250Q-150 -310 -90 -310H110Q170 -310 170 -250V40Z" fill="#35568F" /><path d="M-124 40V-236Q-124 -284 -76 -284H96Q144 -284 144 -236V40Z" fill="#4470B4" /><path d="M-124 -190H144" stroke="#2A4675" strokeWidth={8} />
            <g transform={`translate(${14 + 12 * vel} -134) rotate(${9 + 8 * Math.sin(Math.PI * fase(t, parte, 0.7)) + vento(t, 'cel', 2, 2)}) scale(0.255) translate(-290 -580)`}><Celular lado="frente"><Galeria /></Celular></g>
            <rect x={-236} y={-26} width={472} height={40} fill="#22405F" /><path d="M-236 -400H60L-120 0H-236Z" fill="#FFFFFF" opacity={0.14} /><path d={`M6 -266Q-80 -336 -236 -330`} fill="none" stroke={FIO} strokeWidth={6} /></g>
          {roda(-60)}{roda(1330)}
        </g>
        <Varal pos={pos} ate={2980} fotos={fotos} gira={(i) => { const m = fase(t, parte + 0.1 + fotos[i].d / 5200, 0.6); return lerp((i % 2 ? 1 : -1) * 9, 30 + 11 * Math.sin(t * 9 + i * 1.9), m); }} />
      </Svg></Plano>
      {/* riscos de velocidade na frente */}
      <Plano p={1.4}><Svg>{Array.from({length: 9}, (_, i) => <rect key={i} x={((random(`l${i}`) * 3200 + t * 3600) % 3600) - 1400} y={-700 + random(`m${i}`) * 1300} width={260 + 240 * random(`n${i}`)} height={6} rx={3} fill="#FFFFFF" opacity={0.22 * vel} />)}</Svg></Plano>
    </Mundo>
  );
};

const Cena: React.FC<Props> = ({aguaEm = 1.15, quebraEm = 1.54, someEm = 2.31, onibusEm = 3.08, fotosEm = 4.23, juntoEm = 5.0, titulos = ['A [única] cópia', 'Não sobrou [nenhuma]']}) => {
  const t = useT(), {height, durationInFrames, fps} = useVideoConfig(), dura = durationInFrames / fps, grande = height >= 1500;
  const bateAgua = Math.max(0.3, aguaEm - 0.12), bateChao = quebraEm + 0.1, corte1 = quebraEm - 0.03, corte2 = someEm - 0.08, parte = Math.max(corte2 + 0.3, onibusEm - 0.5), vira = juntoEm - 0.35;
  // a última foto cruza a tela enquanto a frase termina: o ônibus acelera até o fim do plano
  const fim = Math.max(dura, juntoEm + 0.3);
  return (
    <>
      <FundoVivo />
      {t < corte1 ? <Agua bate={bateAgua} /> : t < corte2 ? <Queda bate={bateChao} /> : <Onibus ini={corte2} parte={parte} solta={fotosEm} fim={fim} />}
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: grande ? 560 : 260, background: `linear-gradient(${tema.escuro}, ${rgba(tema.escuro, 0.82)} 62%, ${rgba(tema.escuro, 0)})`}} />
      <div style={{position: 'absolute', left: 64, right: 64, top: grande ? 262 : 140}}><Titulo key={t >= vira ? 1 : 0} linhas={[titulos[t >= vira ? 1 : 0]]} em={t >= vira ? vira : -1} grande={grande} fator={grande ? 0.86 : 0.7} /></div>
      <Som em={0.2} volume={0.16} /><Som em={bateAgua - 0.1} volume={0.3} /><Som em={bateChao - 0.02} nome="falha" volume={0.26} /><Som em={bateChao} nome="mouse-click" volume={0.3} /><Som em={parte} volume={0.24} /><Som em={fotosEm} volume={0.16} /><Som em={juntoEm - 0.15} volume={0.26} />
    </>
  );
};
export default Cena;
