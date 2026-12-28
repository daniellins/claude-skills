// O porta-retrato pendurado em três cabos: o do celular arrebenta, o quadro despenca de um lado e os outros dois seguram.
// No plano: {"tipo": "cena", "tsx": "cenas/porque.tsx", "dados": {"falhaEm": "falhar", "outrosEm": "outros", "seguraEm": "seguram"}}
import React from 'react';
import {interpolate, useVideoConfig} from 'remotion';
import {Ambiente, Celular, Impacto, MOV, Particulas, Selo, Som, Titulo, Volume, fase, mistura, mundo, rgba, tema, useT, vento} from '@kit';
import {FotoDefs, Galeria, Imagem} from './comum/fotos';

const {Mundo, Plano, RESPIRA} = mundo;
type Props = {falhaEm?: number; outrosEm?: number; seguraEm?: number; titulos?: string[]};

const Cena: React.FC<Props> = ({falhaEm = 0.77, outrosEm = 1.54, seguraEm = 2.31, titulos = ['1 [falha]', '2 [seguram]']}) => {
  const t = useT(), {height, durationInFrames, fps} = useVideoConfig(), dura = durationInFrames / fps, grande = height >= 1500, q = grande ? 1.05 : 1;
  const estoura = falhaEm + 0.16, d = Math.max(0, t - estoura), firme = fase(t, seguraEm - 0.12, 0.45, MOV.entrada);
  // o quadro: cai do lado solto, balança e assenta; na palavra "seguram" os cabos puxam e ele volta ao prumo
  const queda = d > 0 ? 1 - Math.exp(-7 * d) * Math.cos(9 * d) : 0, bal = d > 0 ? Math.exp(-1.5 * d) * Math.sin(8 * d) : 0;
  const ang = (-8 * queda - 6 * bal) * (1 - firme) + vento(t, 'q', 1.6, 0.8), qx = 0 + 26 * queda * (1 - firme) + 20 * bal, qy = 116 + 22 * queda * (1 - 0.6 * firme) + 6 * bal;
  const treme = t > falhaEm - 0.35 && d === 0 ? Math.sin(t * 95) * 4 * fase(t, falhaEm - 0.35, 0.4) : 0;
  const PX = [-330, 0, 330], TRILHO = -262, base = [44, -62, -44];                                         // onde o cabo sai de cada aparelho
  const peso = [0, 1, 2].map((i) => (i && d > 0 ? 20 * Math.exp(-3 * d) * Math.sin(12 * d) + 9 * Math.min(1, d * 6) * (1 - firme) : 0));  // os que ficam sentem o tranco
  const rad = (ang * Math.PI) / 180, W = 400, preso = [-170, 0, 170].map((a) => ({x: qx + a * Math.cos(rad), y: qy + a * Math.sin(rad)}));
  // celular: apaga, trinca, solta do gancho e cai girando
  const cai = Math.max(0, d - 0.06), cy = 0.5 * 2900 * cai * cai, cr = -34 * Math.min(1, cai * 2.2), cx = -70 * cai, morto = fase(t, falhaEm - 0.05, 0.16);
  // o trilho fica sempre logo abaixo do título, qualquer que seja o zoom
  const z = 0.85 * q, ch = (k: number, x: number, e: number): mundo.Chave => [k, x, TRILHO + (height / 2 - (grande ? 560 : 268)) / (z * e), z * e];
  const cam = [ch(0, 0, 1), ch(falhaEm - 0.2, -40, 1.05), ch(estoura + 0.06, -40, 1.06), ch(estoura + 0.55, 10, 0.98), ch(seguraEm - 0.2, 20, 1), ch(seguraEm + 0.3, 20, 1.04), ch(Math.max(dura, seguraEm + 0.4), 20, 1.06)];
  const aco = mistura(tema.escuro, tema.claro, 0.66), cabo = mistura(tema.destaque, '#FFFFFF', 0.25 * firme), virou = t >= outrosEm - 0.1;
  const Cabo: React.FC<{i: number}> = ({i}) => {
    const y0 = TRILHO + 60 + 140 + base[i] + 60 + peso[i], p = preso[i], ten = Math.sin(t * 60) * 5 * Math.exp(-5 * d) * (d > 0 ? 1 : 0), D = `M${PX[i]} ${y0}Q${(PX[i] + p.x) / 2 + ten + treme * (i === 0 ? 1.6 : 0)} ${(y0 + p.y) / 2} ${p.x} ${p.y}`;
    return <g fill="none" strokeLinecap="round">{i > 0 && firme > 0 && <path d={D} stroke={rgba(tema.destaque, 0.3 * firme * (0.8 + 0.2 * Math.sin(t * 9)))} strokeWidth={34} />}<path d={D} stroke="#000000" strokeOpacity={0.45} strokeWidth={17} /><path d={D} stroke={cabo} strokeWidth={12} /><path d={D} stroke={mistura(tema.destaque, '#000000', 0.4)} strokeWidth={12} strokeLinecap="butt" strokeDasharray="5 13" /></g>;
  };
  return (
    <>
      <Ambiente malha={false} brilho={0.13} facho={0.5} />
      <Mundo chaves={cam} impulso={(s) => RESPIRA(s) * 0.3 + (s > estoura ? 0.03 * Math.exp(-9 * (s - estoura)) : 0)}>
        <Plano p={0.6}><svg width={1} height={1} style={{overflow: 'visible'}}>{Array.from({length: 19}, (_, i) => <g key={i}><rect x={-1150 + i * 124} y={-900} width={118} height={2000} fill={mistura(tema.escuro, '#6B4A3A', 0.13 + 0.05 * Math.sin(i * 2.4))} /><rect x={-1034 + i * 124} y={-900} width={8} height={2000} fill="#000000" opacity={0.3} /></g>)}<ellipse cy={80} rx={760} ry={560} fill="url(#pq-luz)" /></svg></Plano>
        <Plano><svg width={1} height={1} style={{overflow: 'visible'}}>
          <FotoDefs />
          <defs><radialGradient id="pq-luz"><stop offset="0" stopColor={tema.destaque} stopOpacity={0.34} /><stop offset="1" stopColor={tema.destaque} stopOpacity={0} /></radialGradient><Volume id="pq-nuvem" cor="#DCE8F6" forca={0.55} angulo={40} /><Volume id="pq-hd" cor="#4A5162" forca={0.75} /><Volume id="pq-mold" cor={mistura('#B4793F', tema.destaque, 0.25)} forca={0.75} /><Volume id="pq-trilho" cor={aco} angulo={-45} forca={0.9} /></defs>
          {/* trilho com três ganchos */}
          <rect x={-900} y={TRILHO + 10} width={1800} height={30} fill="#000000" opacity={0.4} /><rect x={-900} y={TRILHO - 14} width={1800} height={30} rx={8} fill="url(#pq-trilho)" />
          {PX.map((x, i) => <g key={x} transform={`translate(${x} ${TRILHO}) rotate(${i ? 0 : 16 * Math.exp(-2.5 * cai) * Math.sin(13 * cai)})`}><rect x={-20} y={-20} width={40} height={42} rx={8} fill={mistura(aco, '#000000', 0.35)} /><path d={`M0 10V${24 + peso[i]}`} stroke={mistura(aco, '#FFFFFF', 0.25)} strokeWidth={9} /><path transform={`translate(0 ${peso[i]})`} d="M0 20V44A15 15 0 1 1 -16 58" fill="none" stroke={mistura(aco, '#FFFFFF', 0.25)} strokeWidth={9} strokeLinecap="round" /></g>)}
          {/* nuvem e HD continuam firmes */}
          <Cabo i={1} /><Cabo i={2} />
          <g transform={`translate(${PX[1]} ${TRILHO + 142 + peso[1]}) scale(0.72)`}><circle cy={-104} r={18} fill="none" stroke={aco} strokeWidth={9} /><path d="M-150 74Q-206 70 -204 18Q-200 -34 -146 -36Q-132 -104 -58 -104Q-16 -146 46 -120Q92 -104 98 -58Q168 -72 190 -14Q206 60 140 74Z" fill="url(#pq-nuvem)" /><path d="M-128 -58Q-112 -88 -70 -88" stroke="#FFFFFF" strokeWidth={11} strokeLinecap="round" fill="none" /><path d="M-164 54Q0 82 160 50" stroke="#5E7FA8" strokeOpacity={0.35} strokeWidth={16} strokeLinecap="round" fill="none" /></g>
          <g transform={`translate(${PX[2]} ${TRILHO + 146 + peso[2]})`}><circle cy={-78} r={14} fill="none" stroke={aco} strokeWidth={7} /><rect x={-108} y={-64} width={216} height={128} rx={20} fill="url(#pq-hd)" stroke="#000000" strokeOpacity={0.5} strokeWidth={4} /><path d="M-88 -52H88" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" /><text x={-84} y={24} fontFamily={tema.fonteTexto} fontWeight={900} fontSize={62} fill="#FFFFFF">HD</text><circle cx={74} cy={34} r={9} fill={tema.destaque} opacity={0.6 + 0.4 * Math.sin(t * 9)} /></g>
          {/* o cabo que arrebenta */}
          {d === 0 && <Cabo i={0} />}
          <g transform={`translate(${PX[0] + cx + treme} ${TRILHO + 186 + cy}) rotate(${cr + treme * 0.4})`}>
            {d > 0 && <path d={`M0 114q${30 * Math.sin(t * 20)} 40 ${-20 + 26 * Math.cos(t * 17)} 92`} fill="none" stroke={cabo} strokeWidth={12} strokeLinecap="round" />}
            <circle cy={-120} r={14} fill="none" stroke={aco} strokeWidth={7} /><g transform="scale(0.2) translate(-290 -580)"><Celular lado="frente"><Galeria apaga={Math.max(0.94 * morto, t > falhaEm - 0.4 && Math.sin(t * 40) > 0.3 ? 0.55 : 0)} />
              {morto > 0 && <g stroke="#FFFFFF" strokeWidth={9} fill="none" opacity={0.9 * morto} strokeLinejoin="bevel"><path d="M300 420L210 250L240 120L160 0M300 420L470 330L540 340M300 420L380 640L330 800L420 1120M300 420L120 520L0 480M120 520L60 760M380 640L540 720M210 250L60 300" /></g>}</Celular></g></g>
          {/* porta-retrato da família */}
          <g transform={`translate(${qx} ${qy}) rotate(${ang})`}><rect x={-W / 2 + 14} y={20} width={W} height={330} rx={16} fill="#000000" opacity={0.4} style={{filter: 'blur(14px)'}} />
            {[-170, 0, 170].map((a) => <g key={a}><circle cx={a} r={15} fill="none" stroke={aco} strokeWidth={8} /></g>)}
            <rect x={-W / 2} y={10} width={W} height={318} rx={14} fill="url(#pq-mold)" /><rect x={-W / 2 + 12} y={22} width={W - 24} height={294} rx={6} fill="none" stroke="#000000" strokeOpacity={0.22} strokeWidth={5} /><rect x={-168} y={42} width={336} height={254} fill="#F7F2EA" />
            <clipPath id="pq-f"><rect x={-154} y={56} width={308} height={226} /></clipPath><g clipPath="url(#pq-f)"><g transform="translate(-154 28) scale(1.185)"><Imagem n={0} /></g><path d="M-154 56H40L-70 282H-154Z" fill="#FFFFFF" opacity={0.13} /></g></g>
          {d > 0 && <path d={`M${preso[0].x} ${preso[0].y}q${-52 - 40 * bal} ${-30 + 60 * queda} ${-34 - 80 * bal} ${70 + 50 * queda}`} fill="none" stroke={cabo} strokeWidth={12} strokeLinecap="round" />}
          <Impacto x={PX[0] + 60} y={70} em={estoura} r={190} /><Particulas x={PX[0] + 50} y={64} w={210} em={estoura} ate={estoura + 0.1} vy={330} vx={-30} n={22} r={5} cor={mistura(tema.destaque, '#FFFFFF', 0.4)} />
          <Selo x={118} y={TRILHO + 92 + peso[1]} em={seguraEm} r={38} /><Selo x={PX[2] + 100} y={TRILHO + 88 + peso[2]} em={seguraEm + 0.12} r={38} />
        </svg></Plano>
      </Mundo>
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: grande ? 460 : 250, background: `linear-gradient(${tema.escuro}, ${tema.escuro} 84%, ${rgba(tema.escuro, 0)})`}} />
      <div style={{position: 'absolute', left: 64, right: 64, top: grande ? 262 : 140}}><Titulo key={virou ? 1 : 0} linhas={[titulos[virou ? 1 : 0]]} em={virou ? outrosEm - 0.1 : -1} grande={grande} fator={grande ? 0.9 : 0.78} /></div>
      <Som em={estoura - 0.03} nome="falha" volume={0.25} /><Som em={estoura + 0.05} volume={0.24} /><Som em={seguraEm} nome="mouse-click" volume={0.28} />
    </>
  );
};
export default Cena;
