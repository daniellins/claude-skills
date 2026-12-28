// As fotos da família e a galeria do celular: as mesmas imagens aparecem nas três cenas do Reel.
// Fica numa subpasta porque não é uma cena: só as cenas moram em cenas/*.tsx.
import React from 'react';
import {Volume, mistura, rgba, tema} from '@kit';

type Cabelo = 'curto' | 'longo' | 'coque' | 'cacho' | 'bebe';
type PessoaP = {x: number; y: number; s?: number; pele: string; cabelo: string; tipo: Cabelo; blusa: string; oculos?: boolean; festa?: boolean; gira?: number};

/** busto com origem no centro da cabeça (raio perto de 50) */
export const Pessoa: React.FC<PessoaP> = ({x, y, s = 1, pele, cabelo, tipo, blusa, oculos, festa, gira = 0}) => {
  const sombra = mistura(pele, '#5A2414', 0.32), brilho = mistura(cabelo, '#FFFFFF', 0.2);
  return (
    <g transform={`translate(${x} ${y}) rotate(${gira}) scale(${s})`}>
      {tipo === 'longo' && <path d="M-60 -8C-72 -86 72 -86 60 -8C64 40 70 66 76 92Q0 116 -76 92C-70 66 -64 40 -60 -8Z" fill={mistura(cabelo, '#000000', 0.25)} />}
      {tipo === 'coque' && <circle cx={4} cy={-66} r={24} fill={cabelo} />}
      {tipo === 'cacho' && [-56, -44, 44, 56].map((a, i) => <circle key={a} cx={a} cy={i % 3 ? -22 : 8} r={24} fill={mistura(cabelo, '#000000', 0.2)} />)}
      <path d="M-100 190Q-102 74 -34 64H34Q102 74 100 190Z" fill={blusa} /><path d="M40 66Q102 78 100 190H52Q66 110 40 66Z" fill="#000000" opacity={0.14} />
      <path d="M-20 34H20V66Q0 86 -20 66Z" fill={sombra} />
      {tipo !== 'longo' && tipo !== 'cacho' && [-49, 49].map((a) => <circle key={a} cx={a} cy={6} r={11} fill={sombra} />)}
      <ellipse rx={48} ry={55} fill={pele} /><path d="M10 -54A48 55 0 0 1 10 54Q52 0 10 -54Z" fill={sombra} opacity={0.35} />
      {[-26, 26].map((a) => <ellipse key={a} cx={a} cy={20} rx={11} ry={7} fill="#E8604C" opacity={0.32} />)}
      {/* olhos sorrindo */}
      {[-18, 18].map((a) => <path key={a} d={`M${a - 8} 4Q${a} -6 ${a + 8} 4`} fill="none" stroke="#2A1812" strokeWidth={5} strokeLinecap="round" />)}
      <path d="M-20 22Q0 28 20 22Q14 44 0 44T-20 22Z" fill="#8A2B2B" /><path d="M-15 25Q0 29 15 25L12 30Q0 33 -12 30Z" fill="#FFFFFF" />
      {tipo === 'curto' && <path d="M-51 0C-60 -78 60 -80 51 0Q46 -30 22 -36Q-14 -26 -34 -36Q-48 -24 -51 0Z" fill={cabelo} />}
      {tipo === 'longo' && <path d="M-53 14C-62 -80 62 -80 53 14Q46 -26 8 -42Q-14 -14 -42 -12Q-50 0 -53 14Z" fill={cabelo} />}
      {tipo === 'coque' && <path d="M-51 -2C-56 -74 56 -74 51 -2Q36 -38 0 -40T-51 -2Z" fill={cabelo} />}
      {tipo === 'cacho' && [[-42, -34], [-20, -50], [6, -54], [30, -46], [46, -28]].map(([a, b]) => <circle key={a} cx={a} cy={b} r={20} fill={cabelo} />)}
      {tipo === 'bebe' && <path d="M-6 -52Q-22 -76 4 -78Q18 -76 8 -64M4 -54Q18 -70 24 -62" fill="none" stroke={cabelo} strokeWidth={8} strokeLinecap="round" />}
      {tipo !== 'bebe' && <path d="M-30 -48Q-10 -62 14 -60" fill="none" stroke={brilho} strokeWidth={5} strokeLinecap="round" opacity={0.6} />}
      {oculos && <g fill={rgba('#FFFFFF', 0.18)} stroke="#4A2F2A" strokeWidth={4}><circle cx={-19} cy={2} r={15} /><circle cx={19} cy={2} r={15} /><path d="M-4 0H4" /></g>}
      {festa && <g><path d="M-28 -46L4 -122L34 -42Q2 -58 -28 -46Z" fill="#E4577B" /><path d="M-17 -72L18 -84M-24 -54L28 -62" stroke="#FFFFFF" strokeWidth={7} /><circle cx={4} cy={-122} r={11} fill="#FFD966" /></g>}
    </g>
  );
};

const Cachorro: React.FC<{x: number; y: number; s: number}> = ({x, y, s}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-78 170Q-84 60 0 54T78 170Z" fill="#B9793F" /><path d="M-30 170Q-34 84 0 82T30 170Z" fill="#F4E2C8" /><rect x={-46} y={52} width={92} height={18} rx={9} fill="#D6453D" /><circle cx={0} cy={76} r={10} fill="#FFD966" />
    <ellipse rx={62} ry={58} fill="#C98A4B" /><path d="M-14 -56Q0 -20 -26 20Q0 60 26 20Q0 -20 14 -56Z" fill="#F4E2C8" />
    <path d="M-50 -40Q-96 -50 -88 24Q-80 46 -62 22Q-60 -10 -34 -46Z" fill="#7E4B22" /><path d="M50 -40Q96 -50 88 24Q80 46 62 22Q60 -10 34 -46Z" fill="#7E4B22" />
    <ellipse cy={26} rx={34} ry={26} fill="#F4E2C8" /><path d="M-10 38Q0 74 12 38Z" fill="#E86A7C" /><ellipse cy={12} rx={14} ry={10} fill="#2A1812" /><path d="M0 22V34M-16 36Q-6 42 0 34Q6 42 16 36" fill="none" stroke="#2A1812" strokeWidth={4} strokeLinecap="round" />
    {[-24, 24].map((a) => <g key={a}><circle cx={a} cy={-10} r={9} fill="#2A1812" /><circle cx={a + 3} cy={-13} r={3} fill="#FFFFFF" /></g>)}
  </g>
);

const P1 = '#D79A73', P2 = '#8E5B3E', P3 = '#EDBE99', P4 = '#B87A53';
/** O que cada foto mostra, num quadrado de 260 com origem no canto */
export const Imagem: React.FC<{n: number}> = ({n}) => {
  const k = ((n % 6) + 6) % 6;
  if (k === 0) return <g>{/* avó e neto no jardim */}
    <rect width={260} height={260} fill="#A9D8C8" /><circle cx={215} cy={44} r={30} fill="#FFF0B8" /><path d="M0 130Q60 92 130 128T260 116V260H0Z" fill="#6FAE7C" />{[[24, 160], [238, 170], [128, 236]].map(([a, b], i) => <g key={i}>{[0, 1, 2, 3, 4].map((j) => <circle key={j} cx={a + 9 * Math.cos(j * 1.257)} cy={b + 9 * Math.sin(j * 1.257)} r={6} fill={i % 2 ? '#F5B7C8' : '#FFF4D6'} />)}<circle cx={a} cy={b} r={5} fill="#F0A93B" /></g>)}
    <Pessoa x={96} y={112} s={0.98} pele={P3} cabelo="#D9D6D2" tipo="coque" blusa="#7A5AA6" oculos gira={5} /><Pessoa x={186} y={164} s={0.72} pele={P1} cabelo="#4A2C1C" tipo="curto" blusa="#E9704B" gira={-8} /></g>;
  if (k === 1) return <g>{/* praia */}
    <rect width={260} height={260} fill="#8FD0EE" /><circle cx={52} cy={48} r={28} fill="#FFE59A" /><rect y={104} width={260} height={64} fill="#2F8FB8" /><path d="M0 122Q30 114 60 122T120 122T180 122T260 120" stroke="#CDEBF5" strokeWidth={5} fill="none" /><path d="M0 158Q70 144 140 160T260 154V260H0Z" fill="#F1D7A0" />
    <path d="M222 60L206 210" stroke="#8A5A3A" strokeWidth={7} /><path d="M150 82Q176 14 236 40Q268 56 268 104Q208 74 150 82Z" fill="#E4577B" /><path d="M190 80Q204 40 236 40Q240 62 232 90Z" fill="#FFF4E2" />
    <Pessoa x={86} y={144} s={0.8} pele={P2} cabelo="#22130D" tipo="cacho" blusa="#FFC94D" gira={-6} /><Pessoa x={166} y={156} s={0.74} pele={P4} cabelo="#2B1A12" tipo="curto" blusa="#39A08E" gira={7} /></g>;
  if (k === 2) return <g>{/* aniversário */}
    <rect width={260} height={260} fill="#F6C1A4" /><path d="M0 22Q130 70 260 22" stroke="#FFFFFF" strokeWidth={4} fill="none" />{[24, 72, 122, 172, 220].map((a, i) => <path key={a} d={`M${a - 16} ${34 + 14 * Math.sin((a / 260) * Math.PI)}h32l-16 32Z`} fill={['#E4577B', '#4E8FD0', '#FFD966', '#39A08E', '#7A5AA6'][i]} />)}
    <Pessoa x={130} y={134} s={0.88} pele={P1} cabelo="#5A331E" tipo="longo" blusa="#4E8FD0" festa />
    <path d="M60 222H200V262H60Z" fill="#FFF4E2" /><path d="M56 214H204V232Q190 246 178 232Q166 248 152 232Q140 246 128 232Q114 248 102 232Q90 246 78 232Q66 244 56 232Z" fill="#E4577B" /><rect x={125} y={184} width={10} height={32} rx={3} fill="#FFFFFF" /><path d="M130 160Q142 176 130 184Q118 176 130 160Z" fill="#FFB52E" /></g>;
  if (k === 3) return <g>{/* o cachorro */}
    <rect width={260} height={260} fill="#F2CF73" /><circle cx={130} cy={130} r={112} fill="#F8E2A4" /><Cachorro x={130} y={122} s={1.05} /></g>;
  if (k === 4) return <g>{/* casal */}
    <rect width={260} height={260} fill="#E7A08C" /><circle cx={130} cy={118} r={74} fill="#FFD9A0" /><path d="M0 170Q60 130 130 164T260 150V260H0Z" fill="#9C5570" />
    <Pessoa x={88} y={128} s={0.92} pele={P4} cabelo="#1F130E" tipo="curto" blusa="#2F5D8A" gira={8} /><Pessoa x={172} y={134} s={0.88} pele={P3} cabelo="#8A4526" tipo="longo" blusa="#F4EDE2" gira={-9} /></g>;
  return <g>{/* bebê */}
    <rect width={260} height={260} fill="#BFD9F0" />{[[40, 50], [214, 40], [226, 128], [28, 150]].map(([a, b], i) => <path key={i} transform={`translate(${a} ${b}) scale(${i % 2 ? 1 : 1.3})`} d="M0 -14L4 -4L14 0L4 4L0 14L-4 4L-14 0L-4 -4Z" fill="#FFFFFF" />)}
    <Pessoa x={130} y={124} s={1.32} pele={P3} cabelo="#8A5A34" tipo="bebe" blusa="#F6E3B4" /></g>;
};

/** uma vez por cena: recortes usados por todas as fotos */
export const FotoDefs: React.FC = () => (
  <defs>
    <clipPath id="foto-q"><rect width={260} height={260} /></clipPath>
    <linearGradient id="foto-luz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF" stopOpacity={0.32} /><stop offset="0.38" stopColor="#FFFFFF" stopOpacity={0} /><stop offset="1" stopColor="#2A1030" stopOpacity={0.2} /></linearGradient>
    <Volume id="foto-papel" cor="#F7F2EA" forca={0.28} angulo={40} />
  </defs>
);

/** foto impressa, 300 x 356, com origem no meio da borda de cima (onde o pregador segura) */
export const Foto: React.FC<{n: number; sombra?: number; prega?: boolean}> = ({n, sombra = 0.4, prega}) => (
  <g>
    {sombra > 0 && <rect x={-142} y={14} width={300} height={356} rx={8} fill="#000000" opacity={sombra * 0.75} />}
    <rect x={-150} width={300} height={356} rx={8} fill="url(#foto-papel)" />
    <g transform="translate(-130 20)" clipPath="url(#foto-q)"><Imagem n={n} /><rect width={260} height={260} fill="url(#foto-luz)" /></g>
    <rect x={-130} y={20} width={260} height={260} fill="none" stroke="#000000" strokeOpacity={0.18} strokeWidth={2} />
    {prega && <Prega />}
  </g>
);

/** pregador de roupa, com origem no fio */
export const Prega: React.FC = () => (
  <g><rect x={-13} y={-34} width={26} height={78} rx={7} fill={mistura(tema.destaque, '#7A4A1E', 0.3)} /><path d="M0 -32V42" stroke="#000000" strokeOpacity={0.35} strokeWidth={3} /><rect x={-17} y={-2} width={34} height={9} rx={4} fill="#D9DCE2" /></g>
);

/** a tela do celular (540 x 1120): a galeria com todas as fotos. `cheia` abre a foto 0 em tela inteira */
export const Galeria: React.FC<{cheia?: number; apaga?: number}> = ({cheia = 0, apaga = 0}) => (
  <g>
    <rect width={540} height={1120} fill="#F4F1EC" />
    <text x={34} y={158} fontFamily={tema.fonteTexto} fontWeight={900} fontSize={60} fill="#1D1B20">Fotos</text>
    <g fill="#1D1B20"><text x={40} y={62} fontFamily={tema.fonteTexto} fontWeight={800} fontSize={30}>9:41</text><rect x={446} y={40} width={50} height={24} rx={7} /></g>
    {Array.from({length: 8}, (_, i) => <g key={i} transform={`translate(${16 + (i % 2) * 258} ${192 + Math.floor(i / 2) * 258}) scale(${250 / 260})`}><g clipPath="url(#foto-q)"><Imagem n={[0, 1, 2, 3, 4, 5, 1, 0][i]} /></g></g>)}
    {cheia > 0 && <g opacity={cheia}><rect width={540} height={1120} fill="#0E0E12" /><g transform="translate(0 270) scale(2.077)"><g clipPath="url(#foto-q)"><Imagem n={0} /></g></g><text x={270} y={180} textAnchor="middle" fontFamily={tema.fonteTexto} fontWeight={800} fontSize={38} fill="#FFFFFF">Domingo com a vó</text>
      <g fill="none" stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"><path d="M96 1000V950M76 968L96 948L116 968M70 986V1016H122V986" /><path d="M270 1016C226 984 236 946 262 956L270 966L278 956C304 946 314 984 270 1016Z" fill="#E4577B" stroke="none" /><path d="M418 962H470M428 962L433 1016H455L460 962M436 962V950H452V962" /></g></g>}
    <path d="M0 0H330L40 1120H0Z" fill="#FFFFFF" opacity={0.07} />
    {apaga > 0 && <rect width={540} height={1120} fill="#050507" opacity={apaga} />}
  </g>
);

/** número da cópia: a mesma etiqueta nas três cenas */
export const Etiqueta: React.FC<{x: number; y: number; n: string; s: number}> = ({x, y, n, s}) => s <= 0 ? null : (
  <g transform={`translate(${x} ${y}) scale(${s})`}><circle r={40} cy={5} fill="#000000" opacity={0.35} /><circle r={40} fill={tema.destaque} stroke={tema.escuro} strokeWidth={6} />
    <text y={18} textAnchor="middle" fontFamily={tema.fonteTexto} fontWeight={900} fontSize={50} fill={tema.sobre}>{n}</text></g>
);
