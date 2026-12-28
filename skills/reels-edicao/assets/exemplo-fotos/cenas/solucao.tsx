// Três cópias da mesma foto: uma volta para o celular, uma sobe para a nuvem, uma mergulha no HD e a gaveta fecha.
// No plano: {"tipo": "cena", "tsx": "cenas/solucao.tsx", "dados": {"copiaEm": "cópia", "celularEm": "celular", "outraEm": "outra", "nuvemEm": "nuvem", "terceiraEm": "terceira", "hdEm": "HD", "gavetaEm": "gaveta"}}
import React from 'react';
import {interpolate, useVideoConfig} from 'remotion';
import {Ambiente, Celular, MOV, Particulas, Som, Sombra, Titulo, Volume, fase, mistura, mundo, rgba, salto, tema, useT, vento} from '@kit';
import {Etiqueta, Foto, FotoDefs, Galeria} from './comum/fotos';

const {Mundo, Plano, CL} = mundo;
type Props = {copiaEm?: number; celularEm?: number; outraEm?: number; nuvemEm?: number; terceiraEm?: number; hdEm?: number; gavetaEm?: number; titulos?: string[]};
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const CEL = {x: -265, y: -262, k: 0.43}, NUV = {x: 225, y: -345}, HD = {x: 0, y: 116};

const Cena: React.FC<Props> = ({copiaEm = 1.54, celularEm = 2.69, outraEm = 3.08, nuvemEm = 4.62, terceiraEm = 5.77, hdEm = 6.54, gavetaEm = 7.69,
  titulos = ['Faça [3] cópias', '1 no [celular]', '2 na [nuvem]', '3 na [gaveta]']}) => {
  const t = useT(), {height, durationInFrames, fps} = useVideoConfig(), dura = durationInFrames / fps, grande = height >= 1500, q = grande ? 1.12 : 1;
  // a foto sai da tela, vira um leque de três e cada uma vai para o seu lugar
  const sai = fase(t, 0.25, 0.7), lado = [fase(t, copiaEm - 0.1, 0.5, MOV.entrada), 0, fase(t, copiaEm + 0.2, 0.5, MOV.entrada)], leque = Math.max(lado[0], lado[2]);
  const v1 = fase(t, celularEm - 0.45, 0.6), v2 = fase(t, nuvemEm - 0.7, 0.85), v3 = fase(t, hdEm - 0.35, 0.6);
  const abre = fase(t, terceiraEm - 0.2, 0.6, MOV.entrada), fecha = fase(t, Math.max(hdEm + 0.27, gavetaEm - 0.66), 0.42), gav = abre * (1 - fecha), bate = Math.sin(Math.PI * fase(t, gavetaEm - 0.24, 0.3));
  const engole = Math.sin(Math.PI * fase(t, nuvemEm + 0.02, 0.5)), aceso = fase(t, nuvemEm + 0.05, 0.4), grava = fase(t, hdEm + 0.2, 0.15);
  // onde a mão invisível segura as cópias: no meio da cena, na frente de tudo
  const M = {x: 78, y: -452}, k0 = lerp(0.36, 0.98, sai), base = {x: lerp(CEL.x, M.x, sai), y: lerp(CEL.y - 40, M.y, sai) - 70 * Math.sin(Math.PI * sai) + vento(t, 'leque', 7)};
  const desce = fase(t, terceiraEm - 0.25, 0.55), alvo3 = {x: HD.x, y: -178}, espera = fase(t, outraEm - 0.1, 0.6);
  const carta = (i: number) => {
    const a = (i - 1) * lado[i];
    let x = base.x + a * 158, y = base.y + Math.abs(a) * 26, r = a * 12 + vento(t, `c${i}`, 1.8), k = k0 * (1 - 0.26 * leque);
    if (i === 0) { x = lerp(x, CEL.x, v1); y = lerp(y, CEL.y - 62, v1) - 60 * Math.sin(Math.PI * v1); r *= 1 - v1; k = lerp(k, 0.4, v1); }
    if (i === 1) { x = lerp(lerp(x, 60, espera), NUV.x + vento(t, 'nx', 9), v2); y = lerp(y, NUV.y - 128 + vento(t, 'ny', 10) + 16 * engole, v2) - 70 * Math.sin(Math.PI * v2); r = lerp(r, 5, v2) - 16 * Math.sin(Math.PI * v2); k = lerp(k, 0.46, v2); }
    if (i === 2) { x = lerp(lerp(lerp(x, -52, espera), alvo3.x, desce), HD.x + 34, v3); y = lerp(lerp(lerp(y, -262, espera), alvo3.y, desce), HD.y - 46, v3) - 34 * Math.sin(Math.PI * v3); r = lerp(lerp(r, -5, espera), 0, desce); k = lerp(lerp(lerp(k, 0.62, espera), 0.5, desce), 0.25, v3); }
    return {x, y, r, k};
  };
  const Carta: React.FC<{i: number; op?: number}> = ({i, op = 1}) => { const c = carta(i); return <g transform={`translate(${c.x} ${c.y}) rotate(${c.r}) scale(${c.k})`} opacity={op}><Foto n={0} sombra={0.35} /></g>; };
  // a câmera fecha em quem recebe a cópia e abre no fim, com as três guardadas
  const Z = 0.8 * q, cy = grande ? -190 : -246;
  const chaves: mundo.Chave[] = [[0, -120, -300, 1.08 * q], [copiaEm - 0.2, -10, -290, 1.0 * q], [celularEm - 0.5, -30, -290, 1.02 * q], [celularEm + 0.2, -140, -322, 1.12 * q], [outraEm + 0.35, -110, -322, 1.12 * q], [nuvemEm - 0.1, 110, -318, 1.1 * q], [terceiraEm - 0.35, 120, -322, 1.12 * q], [terceiraEm + 0.35, 92, 34, 1.36 * q], [gavetaEm - 0.42, 84, 40, 1.44 * q], [gavetaEm + 0.16, 0, cy, Z], [Math.max(dura, gavetaEm + 0.4), 0, cy, Z * 1.02]];
  const mad = mistura('#9A6238', tema.escuro, 0.18), mEsc = mistura(mad, '#000000', 0.45), inicios = [0, celularEm - 0.3, nuvemEm - 0.45, terceiraEm - 0.12], agora = inicios.reduce((n, e, i) => (t >= e ? i : n), 0);
  const nuvem = 'M-150 74Q-206 70 -204 18Q-200 -34 -146 -36Q-132 -104 -58 -104Q-16 -146 46 -120Q92 -104 98 -58Q168 -72 190 -14Q206 60 140 74Z';
  const puxador = (y: number, w = 96) => <g><rect x={-w / 2} y={y + 5} width={w} height={20} rx={10} fill="#000000" opacity={0.4} /><rect x={-w / 2} y={y} width={w} height={18} rx={9} fill="url(#latao)" /></g>;
  const py = 26 + 176 * gav, pk = 1 + 0.07 * gav;                       // a frente da gaveta desce e cresce: vem na direção de quem olha
  return (
    <>
      <Ambiente malha={false} brilho={0.1} />
      <Mundo chaves={chaves}>
        {/* parede do quarto, com a luz do abajur */}
        <Plano p={0.7}><svg width={1} height={1} style={{overflow: 'visible'}}>
          <defs><radialGradient id="abajur"><stop offset="0" stopColor={tema.destaque} stopOpacity={0.42} /><stop offset="1" stopColor={tema.destaque} stopOpacity={0} /></radialGradient></defs>
          {Array.from({length: 17}, (_, i) => <rect key={i} x={-1240 + i * 150} y={-1300} width={74} height={2200} fill={rgba(tema.claro, 0.022)} />)}
          <ellipse cx={360} cy={-240} rx={620} ry={560} fill="url(#abajur)" opacity={0.75 + 0.05 * Math.sin(t * 1.7) + 0.25 * aceso} />
        </svg></Plano>
        <Plano><svg width={1} height={1} style={{overflow: 'visible'}}>
          <FotoDefs />
          <defs><Volume id="madeira" cor={mad} forca={0.6} /><Volume id="tampo" cor={mistura(mad, '#FFFFFF', 0.14)} forca={0.5} angulo={0} /><Volume id="latao" cor={mistura(tema.destaque, '#8A6A3A', 0.35)} angulo={60} /><Volume id="nuvem" cor={mistura('#DCE8F6', tema.destaque, 0.05)} forca={0.55} angulo={40} /><Volume id="hd" cor="#3C424F" forca={0.75} /><Volume id="vaso" cor="#C9674A" forca={0.7} />
            <clipPath id="nuvem-corte"><path d={nuvem} /></clipPath><filter id="macio" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation={16} /></filter></defs>
          {/* cômoda */}
          <rect x={-520} y={18} width={1040} height={900} rx={14} fill={mEsc} /><rect x={-506} y={18} width={1012} height={900} fill="url(#madeira)" />
          {[222, 424].map((y) => <g key={y}><rect x={-470} y={y} width={940} height={180} rx={10} fill={mEsc} /><rect x={-464} y={y + 5} width={928} height={166} rx={8} fill="url(#madeira)" /><path d={`M-440 ${y + 50}Q-200 ${y + 30} 60 ${y + 56}T440 ${y + 44}M-440 ${y + 126}Q-120 ${y + 142} 120 ${y + 120}T440 ${y + 130}`} stroke={rgba('#000000', 0.14)} strokeWidth={4} fill="none" />{puxador(y + 74)}</g>)}
          {/* dentro da gaveta */}
          <rect x={-470} y={24} width={940} height={186 + 20 * gav} rx={8} fill="#0B0807" />
          {gav > 0.01 && <g><path d={`M-440 30H440L${470 * pk} ${py + 20}H${-470 * pk}Z`} fill={mistura(mad, '#000000', 0.5)} /><path d={`M-440 30H440L446 58H-446Z`} fill="#000000" opacity={0.45} />
            <clipPath id="gav"><path d={`M-440 26H440L${470 * pk} ${py + 20}H${-470 * pk}Z`} /></clipPath>
            <g clipPath="url(#gav)">
              <g transform="translate(-300 110) rotate(-8)"><path d="M-92 -40Q0 -58 92 -40V44Q0 60 -92 44Z" fill="#5C7FA8" /><path d="M-92 -12Q0 -30 92 -12M-92 16Q0 0 92 16" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={9} fill="none" /></g>
              <g transform="translate(312 116) rotate(9)"><rect x={-70} y={-50} width={140} height={104} rx={8} fill="#A8463C" /><rect x={-58} y={-50} width={12} height={104} fill="#000000" opacity={0.25} /><path d="M-26 -18H46M-26 6H30" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={8} strokeLinecap="round" /></g>
              <g transform={`translate(${HD.x} ${HD.y})`}><ellipse cy={64} rx={160} ry={16} fill="#000000" opacity={0.5} />
                <path d="M130 -8C190 -20 176 44 236 30" stroke="#15171C" strokeWidth={13} fill="none" strokeLinecap="round" /><rect x={-140} y={-62} width={280} height={124} rx={22} fill="url(#hd)" stroke="#000000" strokeOpacity={0.5} strokeWidth={4} /><path d="M-118 -50H118" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" />
                {/* a cópia fica guardada na tampa do HD */}{v3 >= 1 && <g transform="translate(34 -46) scale(0.25)"><Foto n={0} sombra={0.35} /></g>}
                <text x={-122} y={24} fontFamily={tema.fonteTexto} fontWeight={900} fontSize={62} fill="#FFFFFF">HD</text>
                <circle cx={106} cy={26} r={11} fill={grava > 0 ? tema.destaque : '#20242C'} /><circle cx={106} cy={26} r={28} fill={tema.destaque} opacity={grava * (0.25 + 0.2 * Math.sin(t * 16))} /></g>
            </g></g>}
          {/* o que mora em cima da cômoda */}
          <Sombra x={CEL.x} y={2} w={330} />
          <path d={`M${CEL.x - 74} 4L${CEL.x - 40} -46H${CEL.x + 40}L${CEL.x + 74} 4Z`} fill={mEsc} />
          <g transform={`translate(${CEL.x} ${CEL.y}) scale(${CEL.k * (1 + 0.03 * Math.sin(Math.PI * fase(t, celularEm + 0.1, 0.35)))}) translate(-290 -580)`}><Celular lado="frente"><Galeria cheia={fase(t, celularEm + 0.05, 0.25)} /></Celular></g>
          <path d={`M${CEL.x - 92} -8H${CEL.x + 92}Q${CEL.x + 98} 8 ${CEL.x + 88} 8H${CEL.x - 88}Q${CEL.x - 98} 8 ${CEL.x - 92} -8Z`} fill={mad} />
          <Sombra x={420} y={4} w={170} /><g transform="translate(420 0)">{[-46, -22, 4, 28, 50].map((a, i) => <path key={a} d={`M0 -80Q${a * 0.6} -140 ${a * 1.7 + vento(t, `f${i}`, 7)} ${-176 - 24 * Math.cos(a / 30)}Q${a * 1.7 - 20} -120 0 -80Z`} fill={mistura('#4F9A68', '#16301F', i % 2 ? 0.15 : 0.4)} />)}<path d="M-50 -88H50L38 2H-38Z" fill="url(#vaso)" /><rect x={-56} y={-98} width={112} height={22} rx={7} fill="url(#vaso)" /></g>
          {/* nuvem: parte de trás, a foto entrando, parte da frente */}
          <ellipse cx={NUV.x} cy={NUV.y} rx={260} ry={180} fill={tema.destaque} opacity={0.08 + 0.26 * aceso} filter="url(#macio)" />
          <g transform={`translate(${NUV.x + vento(t, 'nx', 9)} ${NUV.y + vento(t, 'ny', 10)}) scale(${1 + 0.1 * engole} ${1 - 0.07 * engole})`}><path d={nuvem} fill="url(#nuvem)" /></g>
          {v2 > 0 && <Carta i={1} />}
          <g transform={`translate(${NUV.x + vento(t, 'nx', 9)} ${NUV.y + vento(t, 'ny', 10)}) scale(${1 + 0.1 * engole} ${1 - 0.07 * engole})`}>
            <path d="M-150 74Q-206 70 -204 26Q-200 -6 -160 -14Q-120 -28 -84 2Q-44 -26 0 0Q40 -28 84 2Q120 -26 164 -24Q188 -16 194 12Q200 62 140 74Z" fill="url(#nuvem)" /><g clipPath="url(#nuvem-corte)"><ellipse cx={-20} cy={96} rx={220} ry={44} fill="#5E7FA8" opacity={0.4} filter="url(#macio)" /></g>
            <path d="M-128 -58Q-112 -88 -70 -88M-34 -112Q0 -128 34 -114" stroke="#FFFFFF" strokeWidth={11} strokeLinecap="round" fill="none" opacity={0.85} /></g>
          <Particulas x={NUV.x} y={NUV.y - 70} w={280} em={nuvemEm + 0.05} ate={nuvemEm + 0.4} vy={-170} n={14} r={8} cor={mistura(tema.destaque, '#FFFFFF', 0.4)} />
          {/* cópias em voo */}
          {t > copiaEm - 0.1 && v1 < 1 && <Carta i={0} op={1 - fase(t, celularEm + 0.05, 0.12)} />}
          {t > copiaEm + 0.2 && v3 < 1 && <Carta i={2} />}
          {v2 <= 0 && <Carta i={1} />}
          {/* frente da gaveta: passa na frente do HD */}
          <g transform={`translate(0 ${py + 6 * bate}) scale(${pk})`}><rect x={-470} y={-4} width={940} height={190} rx={10} fill={mEsc} /><rect x={-464} y={0} width={928} height={176} rx={8} fill="url(#madeira)" /><rect x={-464} y={0} width={928} height={9} rx={4} fill="#FFFFFF" opacity={0.2} /><path d="M-440 52Q-200 32 60 58T440 46M-440 132Q-120 148 120 126T440 136" stroke={rgba('#000000', 0.14)} strokeWidth={4} fill="none" />{puxador(78, 120)}</g>
          {/* tampo por cima de tudo: esconde o topo da gaveta */}
          <rect x={-548} y={-2} width={1096} height={30} rx={9} fill="url(#tampo)" /><rect x={-520} y={28} width={1040} height={14} fill="#000000" opacity={0.3} />
          <Etiqueta x={CEL.x - 118} y={CEL.y - 176} n="1" s={salto(t, celularEm + 0.12)} /><Etiqueta x={NUV.x + 158} y={NUV.y - 88} n="2" s={salto(t, nuvemEm + 0.2)} /><Etiqueta x={-180} y={112} n="3" s={1.15 * salto(t, gavetaEm - 0.12, 0.36)} />
        </svg></Plano>
      </Mundo>
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: grande ? 460 : 250, background: `linear-gradient(${tema.escuro}, ${tema.escuro} 86%, ${rgba(tema.escuro, 0)})`}} />
      <div style={{position: 'absolute', left: 64, right: 64, top: grande ? 262 : 140}}>{titulos.map((s, i) => i === agora && <Titulo key={i} linhas={[s]} em={i ? inicios[i] : -1} grande={grande} fator={grande ? 0.9 : 0.78} />)}</div>
      <Som em={0.25} volume={0.16} /><Som em={copiaEm - 0.05} nome="mouse-click" volume={0.2} /><Som em={copiaEm + 0.25} nome="mouse-click" volume={0.2} /><Som em={celularEm - 0.4} volume={0.18} /><Som em={nuvemEm - 0.6} volume={0.2} /><Som em={terceiraEm - 0.2} volume={0.16} /><Som em={gavetaEm - 0.24} nome="mouse-click" volume={0.3} />
    </>
  );
};
export default Cena;
