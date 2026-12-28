// A mesma gravação antes e depois de limpar a lente: a divisa atravessa a imagem e o embaçado some.
// No plano: {"tipo": "cena", "tsx": "cenas/compare.tsx", "dados": {"viraEm": "diferença", "antes": "ontem", "depois": "hoje"}}
import React from 'react';
import {useVideoConfig} from 'remotion';
import {Ambiente, MOV, Som, Volume, fase, mistura, rgba, tema, useT, vento} from '@kit';

type Props = {viraEm?: number; antes?: string; depois?: string};
const Cena: React.FC<Props> = ({viraEm = 1.4, antes = 'ontem', depois = 'hoje'}) => {
  const t = useT(), {height: H} = useVideoConfig(), grande = H >= 1500, w = 900, h = grande ? 980 : 690, y0 = grande ? 300 : 146, abre = fase(t, 0, 0.6, MOV.entrada);
  const d = w * (0.86 - 0.7 * fase(t, viraEm - 0.1, 1) + 0.02 * vento(t, 'divisa', 1)), z = 1 + 0.02 * t, luzes = [[90, 120], [250, 70], [430, 130], [640, 80], [800, 140], [720, 250], [150, 270]];
  const foto = (
    <g transform={`translate(${w / 2} ${h / 2}) scale(${z}) translate(${-w / 2} ${-h / 2})`}>
      <rect x={-60} y={-60} width={w + 120} height={h + 120} fill="url(#noite)" />{luzes.map(([a, b], i) => <circle key={i} cx={a + vento(t, `l${i}`, 7)} cy={b} r={34 + (i % 3) * 13} fill="url(#luzinha)" opacity={0.75 + 0.15 * Math.sin(t * 3 + i)} />)}
      <path d={`M0 ${h * 0.62}Q${w * 0.3} ${h * 0.55} ${w} ${h * 0.64}V${h + 60}H0Z`} fill="#1B2233" />
      <g transform={`translate(${w * 0.5} ${h * 0.5}) rotate(${vento(t, 'cabeca', 2.4)} 0 200)`}><path d="M-160 -20C-196 -260 196 -260 160 -20C170 90 178 150 206 214Q120 262 0 250Q-120 262 -206 214C-178 150 -170 90 -160 -20Z" fill="url(#cabelo)" /><path d={`M-250 ${h * 0.62}Q-250 190 0 176T250 ${h * 0.62}Z`} fill="url(#blusa)" /><rect x={-52} y={104} width={104} height={130} rx={44} fill="#B67B59" /><ellipse rx={136} ry={168} fill="url(#rosto)" /><path d="M-148 20C-186 -256 186 -256 148 20Q132 -84 34 -128Q-30 -66 -112 -58Q-138 -30 -146 20Z" fill="url(#cabelo)" /><path d="M30 -136Q-34 -78 -104 -70M46 -134Q104 -96 126 -44" stroke="#FFFFFF" strokeOpacity={0.12} strokeWidth={7} fill="none" strokeLinecap="round" />
        {[-52, 52].map((a) => <g key={a}><ellipse cx={a} cy={4} rx={22} ry={t % 3 < 0.12 ? 2 : 14} fill="#FFFFFF" /><circle cx={a + 3} cy={4} r={t % 3 < 0.12 ? 0 : 10} fill="#3B2418" /><path d={`M${a - 28} -32Q${a} -48 ${a + 28} -32`} stroke="#33231C" strokeWidth={9} fill="none" strokeLinecap="round" /></g>)}<path d="M-4 20Q-18 54 6 58" stroke="#A56C4C" strokeWidth={6} fill="none" strokeLinecap="round" />{[-84, 84].map((a) => <ellipse key={a} cx={a} cy={64} rx={30} ry={20} fill="#E0765F" opacity={0.28} />)}<path d={`M-52 86Q0 ${132 + 8 * Math.sin(t * 9)} 52 86Q0 98 -52 86Z`} fill="#8E3838" /><path d="M-36 92Q0 102 36 92" stroke="#FFFFFF" strokeWidth={6} fill="none" strokeLinecap="round" /></g>
    </g>);
  return (
    <>
      <Ambiente />
      <svg width={1080} height={H} style={{position: 'absolute', overflow: 'visible'}}>
        <defs><linearGradient id="noite" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#26365E" /><stop offset="1" stopColor="#10172A" /></linearGradient><radialGradient id="luzinha"><stop offset="0" stopColor="#FFF1CC" /><stop offset="0.6" stopColor={mistura(tema.destaque, "#FFFFFF", 0.3)} stopOpacity={0.8} /><stop offset="1" stopColor={tema.destaque} stopOpacity={0} /></radialGradient><Volume id="cabelo" cor="#3A2820" forca={0.45} /><Volume id="blusa" cor={mistura(tema.destaque, '#000000', 0.12)} forca={0.7} /><Volume id="rosto" cor="#D39A75" forca={0.4} />
          <clipPath id="tudo"><rect width={w} height={h} rx={44} /></clipPath><clipPath id="sujo"><rect width={d} height={h} /></clipPath><filter id="bafo" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation={13} /></filter></defs>
        <g transform={`translate(90 ${y0 + (1 - abre) * 140})`} opacity={Math.min(1, abre * 1.6)}><rect x={-10} y={-10} width={w + 20} height={h + 20} rx={54} fill={mistura(tema.escuro, tema.claro, 0.22)} />
          <g clipPath="url(#tudo)">{foto}<g clipPath="url(#sujo)"><g filter="url(#bafo)">{foto}</g><rect width={w} height={h} fill="#FFFFFF" opacity={0.2} />{luzes.map(([a, b], i) => <circle key={i} cx={a} cy={b} r={120} fill="#FFFFFF" opacity={0.1} filter="url(#bafo)" />)}</g>
            <rect x={d - 4} width={8} height={h} fill={tema.destaque} /></g>
          <g transform={`translate(${d} ${h * 0.5})`}><circle r={40} fill={tema.destaque} stroke={tema.escuro} strokeWidth={6} /><path d="M-10 -13L-23 0L-10 13M10 -13L23 0L10 13" stroke={tema.sobre} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
          {[{s: antes, x: 26, v: d > 260, a: 'start'}, {s: depois, x: w - 26, v: d < w - 220, a: 'end'}].map((q) => <g key={q.s} opacity={q.v ? 1 : 0}><text x={q.x} y={h - 34} textAnchor={q.a as 'start'} fill="#FFFFFF" stroke={rgba('#000000', 0.55)} strokeWidth={10} paintOrder="stroke" fontFamily={tema.fonteTexto} fontWeight={900} fontSize={60}>{q.s}</text></g>)}
        </g>
      </svg>
      <Som em={0} /><Som em={viraEm - 0.1} volume={0.28} />
    </>
  );
};
export default Cena;
