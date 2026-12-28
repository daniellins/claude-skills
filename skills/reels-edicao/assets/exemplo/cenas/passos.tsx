// Os três passos numa ação só: o pano limpa a lente, o celular vai para a janela e grava o teste de dez segundos.
// No plano: {"tipo": "cena", "tsx": "cenas/passos.tsx", "dados": {"panoEm": "pano", "janelaEm": "olha", "testeEm": "dez", "passos": ["[Pano] macio e seco", "Contra a [janela]", "[10 s] de teste"]}}
import React from 'react';
import {interpolate, useVideoConfig} from 'remotion';
import {Ambiente, Celular, Impacto, MOV, Rico, Selo, Som, Sombra, Volume, fase, mistura, mundo, rgba, tema, useT, vento} from '@kit';

const {Mundo, Plano, CL} = mundo, LON = 1150;
type Props = {panoEm?: number; janelaEm?: number; testeEm?: number; passos?: string[]};

const Cena: React.FC<Props> = ({panoEm = 0.6, janelaEm = 2.2, testeEm = 3.6, passos = ['[Pano] macio e seco', 'Contra a [janela]', '[10 s] de teste']}) => {
  const t = useT(), {height, durationInFrames, fps} = useVideoConfig(), dura = durationInFrames / fps, grande = height >= 1500, z = grande ? 1 : 0.62, dy = grande ? 110 : -60;
  const inicios = [panoEm, janelaEm, testeEm], agora = inicios.reduce((n, e, i) => (t >= e - 0.1 ? i : n), 0);
  const limpa = fase(t, panoEm + 0.15, 0.9), vai = fase(t, janelaEm - 0.45, 0.8), vira = fase(t, testeEm - 0.4, 0.55), giro = Math.cos(Math.PI * vira), frente = giro < 0;
  const px = LON * vai, py = 40 + 26 * Math.sin(Math.PI * vai) + vento(t, 'fone', 8), e = 0.62 - 0.07 * Math.sin(Math.PI * vai);
  // a câmera chega perto da lente para limpar, abre para a janela e fecha na tela que grava
  const chaves: mundo.Chave[] = [[0, 0, dy, z * 1.02], [panoEm - 0.15, 0, dy, z * 1.05], [panoEm + 0.45, -50, dy - 120, z * 1.5], [janelaEm - 0.6, -40, dy - 110, z * 1.54], [janelaEm + 0.2, LON, dy, z], [testeEm - 0.3, LON, dy, z * 1.03], [testeEm + 0.5, LON, dy, z * 1.16], [Math.max(dura, testeEm + 0.6), LON, dy, z * 1.22]];
  const some = fase(t, panoEm + 1.15, 0.35, MOV.saida), pano = {x: interpolate(limpa, [0, 0.33, 0.66, 1], [-300, 20, -185, -20], CL), y: interpolate(limpa, [0, 0.33, 1], [-120, -210, -90], CL), g: 14 * Math.sin(limpa * Math.PI * 3)};
  const conta = Math.min(10, Math.max(0, (t - testeEm) * (10 / Math.max(0.8, dura - testeEm - 0.35)))), ceu = mistura('#8FC7F2', tema.destaque, 0.12), pisca = Math.sin(t * 9) > -0.2;
  return (
    <>
      <Ambiente facho={grande ? 0.68 : undefined} fachoEm={janelaEm - 0.2} />
      <Mundo chaves={chaves}>
        <Plano p={0.8}><svg width={1} height={1} style={{overflow: 'visible'}}>
          <defs><linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={ceu} /><stop offset="1" stopColor={mistura(ceu, '#FFFFFF', 0.6)} /></linearGradient><radialGradient id="sol"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.25" stopColor="#FFF3C9" stopOpacity={0.95} /><stop offset="1" stopColor="#FFE08A" stopOpacity={0} /></radialGradient><Volume id="cortina" cor={mistura(tema.destaque, tema.claro, 0.55)} angulo={0} forca={0.7} /><clipPath id="vidraca"><rect x={-400} y={-560} width={800} height={1010} rx={10} /></clipPath></defs>
          {/* o plano anda 0.8 da câmera: em LON * 0.8 a janela fica no centro quando a câmera chega */}
          <g transform={`translate(${LON * 0.8} 141) scale(0.8)`}>
            <rect x={-436} y={-596} width={872} height={1082} rx={24} fill={mistura(tema.escuro, tema.claro, 0.62)} /><g clipPath="url(#vidraca)"><rect x={-400} y={-560} width={800} height={1010} fill="url(#ceu)" />
              {[0, 1, 2].map((i) => <g key={i} transform={`translate(${((i * 420 + t * (16 + i * 7)) % 1300) - 640} ${-330 + i * 150})`} fill="#FFFFFF" opacity={0.85}><ellipse rx={92} ry={34} /><ellipse cx={-44} cy={-24} rx={46} ry={34} /><ellipse cx={26} cy={-34} rx={56} ry={42} /></g>)}
              <circle cx={215} cy={-380} r={330} fill="url(#sol)" opacity={0.75 + 0.1 * Math.sin(t * 2)} /><path d="M-400 330Q-220 210 -40 300T400 240V450H-400Z" fill={mistura('#4F8F5B', tema.escuro, 0.15)} /><path d="M-400 390Q-150 300 90 380T400 340V450H-400Z" fill={mistura('#3B7348', tema.escuro, 0.2)} /></g>
            <path d="M0 -560V450M-400 -60H400" stroke={mistura(tema.escuro, tema.claro, 0.62)} strokeWidth={24} />
            {[-1, 1].map((s) => <g key={s} transform={`scale(${s} 1)`}><path d={`M-520 -640H-300Q${-330 + vento(t, `c${s}`, 26)} -100 ${-372 + vento(t, `d${s}`, 34)} 540H-520Z`} fill="url(#cortina)" />{[-480, -430, -375].map((a, i) => <path key={a} d={`M${a} -636Q${a - 14 + vento(t, `e${s}${i}`, 16)} -60 ${a - 26 + vento(t, `f${s}${i}`, 22)} 536`} stroke={rgba('#000000', 0.16)} strokeWidth={9} fill="none" />)}</g>)}
            <rect x={-560} y={-668} width={1120} height={26} rx={13} fill={mistura(tema.escuro, tema.claro, 0.4)} />
          </g></svg></Plano>
        <Plano><svg width={1} height={1} style={{overflow: 'visible'}}>
          <defs><Volume id="flanela" cor={tema.destaque} angulo={40} forca={0.75} /></defs>
          <Sombra x={px} y={470} w={380} alto={Math.sin(Math.PI * vai)} />
          <g transform={`translate(${px} ${py}) rotate(${-7 * (1 - vai) + vento(t, 'gira', 1.6)}) scale(${e * (Math.abs(giro) < 0.03 ? 0.03 : Math.abs(giro))} ${e}) translate(-290 -580)`}>
            <Celular lado={frente ? 'frente' : 'costas'} sujeira={1 - limpa}>
              <rect width={540} height={1120} fill={mistura(ceu, '#FFFFFF', 0.25)} /><circle cx={410} cy={270} r={250} fill="url(#sol)" /><path d="M0 760Q160 640 300 730T540 680V1120H0Z" fill={mistura('#4F8F5B', tema.escuro, 0.1)} />
              <g transform={`translate(270 ${640 + vento(t, 'pessoa', 9)})`}><path d="M-190 480Q-190 190 0 190T190 480Z" fill={mistura(tema.destaque, tema.escuro, 0.2)} /><rect x={-42} y={100} width={84} height={120} rx={36} fill="#B97F5E" /><ellipse rx={118} ry={146} fill="#CF9672" /><path d="M-124 -20Q-138 -176 0 -172T124 -20Q96 -96 0 -98T-124 -20Z" fill="#3A2A22" />{[-44, 44].map((a) => <ellipse key={a} cx={a} cy={6} rx={10} ry={t % 2.6 < 0.12 ? 2 : 13} fill="#2A1C16" />)}<path d={`M-40 62Q0 ${92 + 12 * Math.sin(t * 11)} 40 62Q0 74 -40 62Z`} fill="#7D2F2F" /></g>
              <g stroke="#FFFFFF" strokeWidth={7} fill="none" opacity={0.9}><path d="M60 230V170H120M420 170H480V230M480 900V960H420M120 960H60V900" /></g>
              <rect x={150} y={1000} width={240} height={74} rx={37} fill="#000000" opacity={0.6} /><circle cx={194} cy={1037} r={15} fill="#FF3B30" opacity={pisca ? 1 : 0.25} /><text x={226} y={1054} fill="#FFFFFF" fontFamily={tema.fonteTexto} fontWeight={800} fontSize={46} style={{fontVariantNumeric: 'tabular-nums'}}>{`0:${String(Math.floor(conta)).padStart(2, '0')}`}</text>
            </Celular>
            {frente && <rect x={20} y={20} width={540} height={1120} rx={74} fill="none" stroke={tema.destaque} strokeWidth={14} pathLength={1} strokeDasharray={`${conta / 10} 1`} />}
          </g>
          {t > panoEm - 0.4 && some < 1 && <g transform={`translate(${pano.x + some * 520 - (1 - fase(t, panoEm - 0.4, 0.5, MOV.entrada)) * 620} ${pano.y - 60 + some * 160}) rotate(${pano.g})`}>
            <path d="M-34 -128Q0 -146 36 -126Q74 -60 158 54Q120 104 78 78Q40 122 2 86Q-40 124 -78 82Q-122 108 -156 58Q-80 -58 -34 -128Z" fill="url(#flanela)" /><path d="M-20 -112Q-44 -20 -78 76M2 -116Q6 -20 2 80M22 -112Q50 -20 78 72" stroke={rgba('#000000', 0.16)} strokeWidth={8} fill="none" strokeLinecap="round" /><path d="M-138 54Q-116 86 -78 64Q-40 106 2 68Q40 104 78 60Q116 84 140 50" stroke={rgba('#FFFFFF', 0.45)} strokeWidth={5} fill="none" strokeDasharray="12 9" /></g>}
          <Impacto x={-52} y={-228} em={panoEm + 1.05} r={150} cor={mistura(tema.destaque, '#FFFFFF', 0.5)} /><Selo x={-172} y={-330} em={panoEm + 1.05} r={36} />
          {vai > 0.6 && !frente && <g transform={`translate(${px - 84} ${py - 278}) rotate(${t * 20}) scale(${fase(t, janelaEm + 0.15, 0.4, MOV.entrada) * (0.85 + 0.15 * Math.sin(t * 6))})`}><circle r={74} fill="url(#sol)" /><path d="M0 -86Q6 -6 86 0Q6 6 0 86Q-6 6 -86 0Q-6 -6 0 -86Z" fill="#FFFFFF" /></g>}
        </svg></Plano>
      </Mundo>
      <div style={{position: 'absolute', left: 64, right: 64, top: grande ? 262 : 140, textAlign: 'center', fontFamily: tema.fonteTexto, fontWeight: 900, color: tema.claro}}>
        <div style={{display: 'flex', justifyContent: 'center', gap: 16, marginBottom: grande ? 26 : 12}}>{passos.map((_, i) => <div key={i} style={{width: i === agora ? 88 : 24, height: 14, borderRadius: 7, background: i <= agora ? tema.destaque : rgba(tema.claro, 0.25)}} />)}</div>
        {passos.map((s, i) => i === agora && <div key={i} style={{fontSize: grande ? 86 : 62, lineHeight: 1.05, translate: `0px ${(1 - fase(t, i ? inicios[i] - 0.1 : 0, 0.4, MOV.entrada)) * 46}px`, opacity: fase(t, i ? inicios[i] - 0.1 : 0, 0.2)}}><Rico>{s}</Rico></div>)}
      </div>
      <Som em={panoEm - 0.3} /><Som em={panoEm + 1.05} nome="mouse-click" volume={0.2} /><Som em={janelaEm - 0.4} /><Som em={testeEm - 0.35} /><Som em={testeEm} nome="mouse-click" volume={0.25} />
    </>
  );
};
export default Cena;
