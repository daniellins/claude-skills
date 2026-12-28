// O celular passa pelo bolso, pela bolsa e pela mão, e a lente suja um pouco em cada lugar. Uma palavra falada, uma ação.
// No plano: {"tipo": "cena", "tsx": "cenas/suja.tsx", "dados": {"bolsoEm": "bolso", "bolsaEm": "bolsa", "maoEm": "mão", "titulo": ["Onde a lente [suja]"]}}
import React from 'react';
import {interpolate, useVideoConfig} from 'remotion';
import {Ambiente, Celular, Impacto, MOV, Particulas, Som, Sombra, Titulo, Volume, fase, mistura, mundo, rgba, tema, useT, vento} from '@kit';

const {Mundo, Plano, CL} = mundo, PASSO = 900, K = 0.42;
type Props = {bolsoEm?: number; bolsaEm?: number; maoEm?: number; titulo?: string[]};

const Cena: React.FC<Props> = ({bolsoEm = 0.8, bolsaEm = 1.7, maoEm = 2.6, titulo = ['Onde a lente [suja]']}) => {
  const t = useT(), {height} = useVideoConfig(), grande = height >= 1500, z = grande ? 1.05 : 0.8, dy = grande ? 44 : -94;
  const cai = [bolsoEm, bolsaEm, maoEm], pousa = [56, 30, -96];
  // voo: sai um pouco antes da palavra, faz um arco e pousa em cima dela
  const voa = (i: number) => fase(t, cai[i] - 0.42, 0.5, MOV.move), x = PASSO * (voa(1) + voa(2)), arco = (p: number) => -235 * Math.sin(Math.PI * p);
  const y = interpolate(voa(0), [0, 1], [-165, pousa[0]]) + (pousa[1] - pousa[0]) * voa(1) + (pousa[2] - pousa[1]) * voa(2) + arco(voa(1)) + arco(voa(2)) + vento(t, 'fone', 7);
  const gira = -8 * (1 - voa(0)) + 14 * Math.sin(Math.PI * voa(1)) - 12 * Math.sin(Math.PI * voa(2)) + vento(t, 'gira', 2), sujeira = cai.reduce((s, c) => s + fase(t, c + 0.08, 0.3) / 3, 0);
  const fim = fase(t, maoEm + 0.35, 1.1), cam = (k: number, a = 0): mundo.Chave => [k, a * PASSO, dy, z];
  const chaves: mundo.Chave[] = [cam(0), cam(bolsaEm - 0.45), cam(bolsaEm + 0.12, 1), cam(maoEm - 0.45, 1), cam(maoEm + 0.12, 2), [maoEm + 0.35, 2 * PASSO, dy, z], [maoEm + 1.5, 2 * PASSO - 25, dy - 34, z * 1.35]];
  const jeans = mistura('#2E4A78', tema.escuro, 0.25), couro = mistura(tema.destaque, tema.escuro, 0.45), pele = '#C98F6B', linha = mistura(tema.destaque, '#FFFFFF', 0.25);
  const chega = fase(t, maoEm - 0.5, 0.5, MOV.entrada);
  const bate = (i: number) => 1 - 0.05 * Math.sin(Math.PI * fase(t, cai[i], 0.35));
  return (
    <>
      <Ambiente />
      <Mundo chaves={chaves}>
        <Plano p={0.45}><svg width={1} height={1} style={{overflow: 'visible'}}>{Array.from({length: 9}, (_, i) => <circle key={i} cx={-300 + i * 190} cy={60 + 130 * Math.sin(i * 2.1) + vento(t, `f${i}`, 26)} r={70 + (i % 3) * 38} fill={rgba(tema.destaque, 0.05)} />)}</svg></Plano>
        <Plano><svg width={1} height={1} style={{overflow: 'visible'}}>
          <defs><Volume id="jeans" cor={jeans} forca={0.6} /><Volume id="couro" cor={couro} forca={0.8} /><Volume id="pele" cor={pele} angulo={70} forca={0.55} />
            <pattern id="trama" width={9} height={9} patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width={9} height={9} fill="none" /><line x1={0} x2={0} y1={0} y2={9} stroke={rgba('#FFFFFF', 0.13)} strokeWidth={3} /></pattern></defs>
          {/* fundo de cada lugar */}
          <rect x={-330} y={-60} width={660} height={400} rx={36} fill="url(#jeans)" /><rect x={-330} y={-60} width={660} height={400} rx={36} fill="url(#trama)" /><path d="M-330 -14H330" stroke={linha} strokeWidth={5} strokeDasharray="20 11" opacity={0.75} />
          <Sombra x={PASSO} y={322} w={600} /><path d={`M${PASSO - 150} 20C${PASSO - 150} -300 ${PASSO + 150} -300 ${PASSO + 150} 20`} fill="none" stroke={mistura(couro, '#000000', 0.35)} strokeWidth={26} transform={`rotate(${vento(t, 'alca', 2)} ${PASSO} 20)`} />
          <path d={`M${PASSO - 235} 6H${PASSO + 235}L${PASSO + 250} 90H${PASSO - 250}Z`} fill={mistura(couro, '#000000', 0.6)} />
          <g transform={`translate(${x} ${y}) rotate(${gira}) scale(${K}) translate(-290 -580)`}><Celular sujeira={sujeira} /></g>
          {/* frente de cada lugar: o celular entra por trás dela */}
          <g transform={`translate(0 130) scale(1 ${bate(0)})`}><path d="M-215 -36Q0 6 215 -36V150Q215 205 0 238Q-215 205 -215 150Z" fill="url(#jeans)" stroke={rgba('#000000', 0.35)} strokeWidth={5} /><path d="M-215 -36Q0 6 215 -36V150Q215 205 0 238Q-215 205 -215 150Z" fill="url(#trama)" />
            <path d="M-194 -12Q0 28 194 -12M-194 0V144Q-194 190 0 216Q194 190 194 144V0" fill="none" stroke={linha} strokeWidth={5} strokeDasharray="20 11" />{[-196, 196].map((a) => <g key={a}><circle cx={a} cy={-20} r={12} fill={mistura(tema.destaque, '#000000', 0.15)} /><circle cx={a - 3} cy={-24} r={4} fill={rgba('#FFFFFF', 0.7)} /></g>)}</g>
          <g transform={`translate(${PASSO} 90) scale(1 ${bate(1)})`}><path d="M-252 -8H252L288 196Q290 232 250 232H-250Q-290 232 -288 196Z" fill="url(#couro)" /><path d="M-234 10H234L268 190Q270 212 246 212H-246Q-270 212 -268 190Z" fill="none" stroke={linha} strokeWidth={4} strokeDasharray="17 10" opacity={0.8} />
            <path d="M-252 -8H252" stroke={rgba('#FFFFFF', 0.35)} strokeWidth={6} /><rect x={-42} y={-30} width={84} height={76} rx={16} fill={mistura(couro, '#000000', 0.25)} /><circle cy={14} r={15} fill={linha} /><circle cx={-4} cy={9} r={5} fill="#FFFFFF" opacity={0.8} /></g>
          {/* a mão inteira entra pela direita e os dedos fecham sobre as costas do aparelho */}
          <g transform={`translate(${PASSO * 2 + 620 * (1 - chega)} ${y + 150}) rotate(${vento(t, 'braco', 1.2)} 300 300)`} opacity={chega > 0 ? 1 : 0}>
            {[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${150 + 60 * (1 - fase(t, maoEm - 0.1 + i * 0.05, 0.22))} ${-104 + i * 55}) rotate(${-7 + i * 4})`}><rect x={-104 + (i === 3 ? 24 : i === 0 ? 8 : 0)} y={-26} width={230} height={52} rx={26} fill="url(#pele)" stroke={rgba('#000000', 0.16)} strokeWidth={3} />
              <rect x={-97 + (i === 3 ? 24 : i === 0 ? 8 : 0)} y={-15} width={32} height={29} rx={13} fill={mistura(pele, '#FFFFFF', 0.45)} /><path d="M-22 -17Q-14 0 -22 17M-14 -17Q-6 0 -14 17" stroke={mistura(pele, '#000000', 0.22)} strokeWidth={3} fill="none" /></g>)}
            <path d="M196 -140C262 -142 316 -92 330 -10C344 80 400 150 500 262L330 430C262 330 190 250 186 150C190 60 176 -60 196 -140Z" fill="url(#pele)" /><path d="M206 -76Q232 -72 244 -58M206 -20Q236 -18 248 -4M206 36Q232 38 244 52" stroke={mistura(pele, '#000000', 0.22)} strokeWidth={4} fill="none" strokeLinecap="round" />
            <path d="M306 402L478 236L760 520L560 720Z" fill={mistura(tema.destaque, tema.escuro, 0.2)} /><path d="M326 416L490 256" stroke={linha} strokeWidth={6} strokeDasharray="18 9" />
          </g>
          <Particulas x={0} y={95} w={330} em={bolsoEm} ate={bolsoEm + 0.25} vy={-150} cor={linha} n={16} r={5} /><Particulas x={PASSO} y={70} w={360} em={bolsaEm} ate={bolsaEm + 0.25} vy={-170} cor={linha} n={16} r={5} />
          <Impacto x={2 * PASSO - 52} y={y - 178} em={maoEm + 0.1} r={150} />
          {fim > 0 && [0, 1, 2].map((i) => <ellipse key={i} cx={2 * PASSO - 50} cy={y - 180} rx={54 + i * 20} ry={62 + i * 20} fill="none" stroke={rgba(tema.destaque, 0.5 * fim * (0.6 + 0.4 * Math.sin(t * 5 - i)))} strokeWidth={4} />)}
        </svg></Plano>
      </Mundo>
      <div style={{position: 'absolute', left: 64, right: 64, top: grande ? 262 : 140}}><Titulo linhas={titulo} em={0} grande={grande} fator={0.72} /></div>
      {cai.map((c, i) => <Som key={i} em={c - 0.35} volume={0.2} />)}
    </>
  );
};
export default Cena;
