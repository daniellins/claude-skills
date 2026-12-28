// Exemplo de cena própria: uma ação de verdade, contada por uma câmera que atravessa um cenário maior que a tela.
// O celular aparece inteiro, a câmera mergulha na lente, a gordura espalha a luz e o pano limpa, na palavra "pano".
// No plano: {"tipo": "cena", "tsx": "cenas/lente.tsx", "dados": {"mergulhoEm": "lente", "panoEm": "pano", "titulo": ["A lente", "[suja]"], "depois": ["Lente", "[limpa]"]}}
import React from 'react';
import {interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {FundoVivo, MOV, Som, Titulo, mistura, mundo, rgba, tema} from '@kit';

const {Mundo, Plano, RESPIRA, CL} = mundo;
type Props = {mergulhoEm?: number; panoEm?: number; titulo?: string[]; depois?: string[]};

const Cena: React.FC<Props> = ({mergulhoEm = 1, panoEm = 2.6, titulo = ['A lente', '[suja]'], depois = ['Lente', '[limpa]']}) => {
  const frame = useCurrentFrame();
  const {fps, height, durationInFrames} = useVideoConfig();
  const t = frame / fps, fim = durationInFrames / fps, grande = height >= 1500;
  const limpo = interpolate(t, [panoEm, panoEm + 0.9], [0, 1], {...CL, easing: MOV.move});
  // o título tem uma faixa só dele: o zoom cresce, mas o topo do celular (y 330 no mundo) fica preso em `teto`
  const teto = grande ? 530 : 350, [longe, perto] = grande ? [0.7, 2.1] : [0.46, 1.45];
  const vai = interpolate(t, [Math.max(0.05, mergulhoEm - 0.2), mergulhoEm + 0.7], [0, 1], {...CL, easing: MOV.move});
  const z = (longe + (perto - longe) * vai + 0.05 * vai * (t / fim)) * (1 + RESPIRA(t));
  const cam: [number, number, number] = [540 - 110 * vai, 330 + (height / 2 - teto) / z, z];
  const chaves: mundo.Chave[] = [[0, ...cam], [999, ...cam]];
  const panoX = interpolate(limpo, [0, 1], [-330, 330]), metal = mistura(tema.escuro, tema.claro, 0.2);
  return (
    <>
      <FundoVivo brilho={0.12 + 0.16 * limpo} />
      <Mundo chaves={chaves}>
        <Plano p={0.6}>
          <svg width={1080} height={1920} style={{overflow: 'visible'}}>
            {Array.from({length: 16}, (_, i) => <circle key={i} cx={random(`x${i}`) * 1500 - 200} cy={random(`y${i}`) * 1900} r={10 + random(`r${i}`) * 34} fill={rgba(tema.destaque, 0.05 + 0.07 * random(`o${i}`))} />)}
          </svg>
        </Plano>
        <Plano>
          <svg width={1080} height={1920} style={{overflow: 'visible'}}>
            <defs>
              <radialGradient id="vidro"><stop offset="0" stopColor={mistura(tema.destaque, '#FFFFFF', 0.35)} stopOpacity={0.25 + 0.7 * limpo} /><stop offset="0.35" stopColor={mistura('#08080B', tema.destaque, 0.35)} /><stop offset="1" stopColor="#050507" /></radialGradient>
              <filter id="gordura" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={16} /></filter>
              <clipPath id="sujo"><rect x={430 + panoX} y={200} width={700} height={700} /></clipPath>
            </defs>
            <rect x={250} y={330} width={580} height={1160} rx={92} fill={mistura(tema.escuro, tema.claro, 0.1)} stroke={metal} strokeWidth={7} />
            <rect x={296} y={376} width={268} height={420} rx={74} fill={mistura(tema.escuro, tema.claro, 0.16)} stroke={metal} strokeWidth={4} />
            <circle cx={430} cy={690} r={62} fill="#08080B" stroke={metal} strokeWidth={9} /><circle cx={430} cy={690} r={24} fill={mistura('#08080B', tema.destaque, 0.25)} />
            <circle cx={430} cy={520} r={112} fill="#08080B" stroke={metal} strokeWidth={12} />
            <circle cx={430} cy={520} r={88} fill="url(#vidro)" /><circle cx={430} cy={520} r={46} fill="none" stroke={rgba('#FFFFFF', 0.16)} strokeWidth={4} />
            <ellipse cx={402} cy={486} rx={26} ry={15} fill={rgba('#FFFFFF', 0.25 + 0.6 * limpo)} transform="rotate(-32 402 486)" />
            {/* a sujeira só existe à direita do pano */}
            <g clipPath="url(#sujo)">
              <circle cx={430} cy={520} r={120} fill={rgba('#FFFFFF', 0.34)} filter="url(#gordura)" />
              {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={430} cy={520} rx={26 + i * 13} ry={36 + i * 14} fill="none" stroke={rgba('#FFFFFF', 0.4)} strokeWidth={4.5} strokeDasharray="22 7" transform="rotate(24 430 520)" />)}
            </g>
            {limpo > 0 && limpo < 1 && (
              <g transform={`translate(${430 + panoX} 520) rotate(${-10 + 20 * limpo})`}>
                <path d="M-70 -120 Q0 -150 70 -118 Q104 0 74 122 Q0 152 -74 120 Q-106 0 -70 -120Z" fill={tema.destaque} /><path d="M-40 -90 Q-8 0 -44 92 M14 -100 Q42 0 10 98" fill="none" stroke={mistura(tema.destaque, '#000000', 0.22)} strokeWidth={7} strokeLinecap="round" />
              </g>)}
            {/* o brilho que prova que ficou limpa */}
            {[0, 1, 2, 3].map((i) => <rect key={i} x={426} y={330} width={8} height={70 * Math.sin(Math.PI * interpolate(t, [panoEm + 0.8, panoEm + 1.5], [0, 1], CL))} rx={4} fill={tema.destaque} transform={`rotate(${45 + i * 90} 430 520)`} />)}
          </svg>
        </Plano>
      </Mundo>
      <div style={{position: 'absolute', left: 64, right: 64, top: grande ? 270 : 140}}>
        {t < panoEm + 0.75 ? <Titulo linhas={titulo} em={0} grande={grande} fator={0.85} /> : <Titulo linhas={depois} em={panoEm + 0.75} grande={grande} fator={0.85} />}
      </div>
      <Som em={0} /><Som em={mergulhoEm} /><Som em={panoEm} volume={0.3} /><Som em={panoEm + 0.8} nome="mouse-click" volume={0.2} />
    </>
  );
};
export default Cena;
