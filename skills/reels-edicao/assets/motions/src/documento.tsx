// Material real em movimento: página com o trecho grifado na hora em que é falado, e foto ou vídeo com marcas por cima.
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, interpolate, staticFile, useVideoConfig} from 'remotion';
import {Circle} from '@remotion/rough-notation';
import {mistura, rgba, tema} from './tema';
import {MOV, Som} from './movimento';
import {Rico, areaDe} from './apoio';
import {Ambiente, fase, useT} from './desenho';

type Caixa = [number, number, number, number];
const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** `grifosEm`: segundo em que cada trecho é falado. Caixas em pixels da imagem, uma por linha de texto. `traducoes`: uma por trecho, num cartão preso à página, com [destaque]. */
export const DocumentoCena: React.FC<{src: string; largura: number; altura: number; trechos: {caixas: Caixa[]}[]; grifosEm?: number[]; traducoes?: string[]; escuro?: boolean; som?: boolean}> = ({src, largura: IW, altura: IH, trechos, grifosEm = [], traducoes = [], escuro, som = true}) => {
  const t = useT(), {width: W, height: H, durationInFrames, fps} = useVideoConfig(), fim = durationInFrames / fps, a = areaDe(H);
  const passo = Math.max(1.2, (fim - 1.2) / Math.max(1, trechos.length)), traduz = traducoes.some(Boolean), meio = a.topo + a.alto * (!traduz ? 0.46 : H >= 1500 ? 0.36 : 0.27);
  const alvos = trechos.map((tr, i) => {
    const x0 = Math.min(...tr.caixas.map((c) => c[0])), x1 = Math.max(...tr.caixas.map((c) => c[2])), y0 = Math.min(...tr.caixas.map((c) => c[1])), y1 = Math.max(...tr.caixas.map((c) => c[3]));
    // aproxima só até a linha ficar legível no celular: mais que isso corta o texto em volta
    const linha = Math.max(...tr.caixas.map((c) => c[3] - c[1])), z = Math.min(Math.max(41 / linha, W / IW), (W * 0.9) / Math.max(x1 - x0, 1), (a.alto * (traduz ? 0.4 : 0.62)) / Math.max(y1 - y0, 1));
    // fica no meio da página e só anda para o lado o que faltar para o trecho caber
    const meia = W / z / 2 - 30 / z, x = Math.min(Math.max(IW / 2, x1 - meia), x0 + meia);
    return {em: grifosEm[i] ?? 0.9 + i * passo, x, y: (y0 + y1) / 2, z, y0, y1, caixas: tr.caixas};
  });
  // a câmera chega um pouco antes da palavra e continua se aproximando devagar
  const z0 = (W * 0.84) / IW, k: number[][] = [[0, IW / 2, Math.max((meio - a.topo * 0.7) / z0, alvos[0].y - 900), z0]];
  alvos.forEach((q, i) => {
    const chega = Math.max(q.em + 0.05, k[k.length - 1][0] + 0.45), sai = Math.max(k[k.length - 1][0] + 0.02, chega - (i ? 0.6 : 0.85));
    k.push([sai, ...k[k.length - 1].slice(1)], [chega, q.x, q.y, q.z]);
  });
  const em = (i: number) => interpolate(t, k.map((c) => c[0]), k.map((c) => c[i]), {...CL, easing: MOV.move});
  const z = em(3) * (1 + 0.012 * t), folga = Math.max(0, IW - W / z) / 2;
  const cx = IW * z > W ? Math.min(Math.max(em(1), IW / 2 - folga), IW / 2 + folga) : IW / 2, entra = fase(t, 0, 0.7, MOV.entrada);
  const atual = alvos.reduce((n, q, i) => (t >= q.em - 0.1 ? i : n), -1), foco = atual < 0 ? 0 : fase(t, alvos[0].em, 0.5);
  return (
    <AbsoluteFill>
      <Ambiente particulas={10} />
      <AbsoluteFill style={{perspective: 1800}}>
        <AbsoluteFill style={{transform: `translateY(${(1 - entra) * H * 0.5}px) rotateX(${(1 - entra) * 24}deg) rotateZ(${(1 - entra) * -3}deg)`, transformOrigin: '50% 60%'}}>
          <div style={{position: 'absolute', left: 0, top: 0, width: IW, height: IH, transformOrigin: '0 0', transform: `translate(${W / 2 - cx * z}px, ${meio - em(2) * z}px) scale(${z})`,
            borderRadius: 14 / z, overflow: 'hidden', boxShadow: `0 ${30 / z}px ${90 / z}px rgba(0,0,0,0.55)`}}>
            <Img src={staticFile(src)} style={{width: IW, height: IH, display: 'block'}} />
            <svg width={IW} height={IH} style={{position: 'absolute', left: 0, top: 0, mixBlendMode: escuro ? 'screen' : 'multiply'}}>
              {alvos.map((q, i) => { const total = q.caixas.reduce((s, c) => s + c[2] - c[0], 0); let antes = 0;
                return q.caixas.map((c, j) => { const w = c[2] - c[0], h = c[3] - c[1], ini = antes / total, p = Math.min(1, Math.max(0, (fase(t, q.em, 0.35 + total * z / 1900, (x) => x) - ini) / (w / total))); antes += w;
                  // marca-texto: pontas tortas e um segundo passe mais fino, como a caneta de verdade
                  return p > 0 && <g key={`${i}-${j}`} fill={mistura(tema.destaque, escuro ? '#000000' : '#FFFFFF', escuro ? 0.35 : 0.25)}><path d={`M${c[0] - h * 0.2} ${c[1] - h * 0.02}L${c[0] - h * 0.12 + (w + h * 0.3) * p} ${c[1] - h * 0.08}L${c[0] - h * 0.2 + (w + h * 0.3) * p} ${c[3] + h * 0.05}L${c[0] - h * 0.12} ${c[3] + h * 0.09}Z`} />
                    <path d={`M${c[0] - h * 0.1} ${c[3] - h * 0.2}L${c[0] + (w + h * 0.1) * p} ${c[3] - h * 0.26}V${c[3]}L${c[0] - h * 0.06} ${c[3] + h * 0.04}Z`} opacity={0.35} /></g>; }); })}
            </svg>
            {foco > 0 && <svg width={IW} height={IH} style={{position: 'absolute', left: 0, top: 0}}>
              <defs><filter id="doc-borda" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={16 / z} /></filter>
                <mask id="doc-foco"><rect width={IW} height={IH} fill="#fff" />{alvos.map((q, i) => i <= atual && <rect key={i} x={-40} y={q.y0 - 20 / z} width={IW + 80} height={q.y1 - q.y0 + 40 / z} fill="#000" opacity={i === atual ? fase(t, q.em - 0.1, 0.4) : 0.55} filter="url(#doc-borda)" />)}</mask></defs>
              <rect width={IW} height={IH} fill="#05060A" opacity={0.42 * foco} mask="url(#doc-foco)" /></svg>}
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      {/* a página some antes da faixa da legenda e do crédito: nenhum dos dois cobre o texto */}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, top: a.topo + a.alto - 90, background: `linear-gradient(${rgba(tema.escuro, 0)} 0, ${rgba(tema.escuro, 0.96)} 120px)`}} />
      {alvos.map((q, i) => { if (!traducoes[i]) return null;
        const p = fase(t, q.em + 0.15, 0.45, MOV.entrada), sai = alvos[i + 1] ? 1 - fase(t, alvos[i + 1].em - 0.35, 0.25) : 1, n = traducoes[i].replace(/[[\]]/g, '').length;
        const y = Math.min(meio + ((q.y1 - q.y0) / 2) * q.z + 44, a.topo + a.alto * 0.62);
        return p > 0 && <div key={`t${i}`} style={{position: 'absolute', left: 64, right: 64, top: y, opacity: p * sai, translate: `0px ${(1 - p) * 40}px`, background: tema.escuro, border: `3px solid ${rgba(tema.claro, 0.16)}`, borderLeft: `14px solid ${tema.destaque}`,
          borderRadius: 22, padding: '20px 34px 26px', boxShadow: '0 24px 60px rgba(0,0,0,0.55)', fontFamily: tema.fonteTexto, color: tema.claro}}>
          <div style={{fontSize: 30, fontWeight: 700, opacity: 0.7}}>Tradução</div>
          <div style={{fontSize: n <= 48 ? 62 : n <= 90 ? 52 : 44, fontWeight: 800, lineHeight: 1.16, textWrap: 'balance'}}><Rico>{traducoes[i]}</Rico></div></div>; })}
      {som && <Som em={0} />}{som && alvos.map((q, i) => <Som key={i} em={q.em} volume={0.14} />)}
    </AbsoluteFill>
  );
};

type Marca = {em: number; x: number; y: number; texto?: string; r?: number; tipo?: 'circulo' | 'seta' | 'rotulo'; lado?: 'cima' | 'baixo'};
/** Foto ou vídeo real em tela cheia. A câmera vai até a marca que está sendo falada. `x`, `y` e `r` (raio) são frações da tela */
export const AnotadaCena: React.FC<{src: string; marcas?: Marca[]; titulo?: string; tituloEm?: number; inicio?: number; aproxima?: number; foco?: [number, number]; som?: boolean}> = ({src, marcas = [], titulo, tituloEm = 0.2, inicio = 0, aproxima = 0.16, foco = [0.5, 0.5], som = true}) => {
  const t = useT(), {width: W, height: H, fps} = useVideoConfig(), a = areaDe(H), video = /\.(mp4|mov|webm)$/i.test(src);
  const k: number[][] = [[-1, 0.5, 0.5, 0], [0, 0.5, 0.5, 0]];
  marcas.forEach((m) => { const e = Math.max(m.em - 0.35, k[k.length - 1][0] + 0.02); k.push([e, ...k[k.length - 1].slice(1)], [e + 0.7, m.x, m.y, aproxima]); });
  const em = (i: number) => interpolate(t, k.map((c) => c[0]), k.map((c) => c[i]), {...CL, easing: MOV.move});
  const z = 1 + em(3) + 0.012 * t, ox = em(1) * 100, oy = em(2) * 100;
  const midia: React.CSSProperties = {width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${foco[0] * 100}% ${foco[1] * 100}%`};
  return (
    <AbsoluteFill style={{background: tema.escuro}}>
      <AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: `${ox}% ${oy}%`}}>
        {video ? <OffthreadVideo src={staticFile(src)} muted trimBefore={Math.round(inicio * fps)} style={midia} /> : <Img src={staticFile(src)} style={midia} />}
        {marcas.map((m, i) => { const r = (m.r ?? 0.12) * W, p = fase(t, m.em, 0.55), x = m.x * W, y = m.y * H, tipo = m.tipo ?? 'circulo', sai = marcas[i + 1] ? 1 - fase(t, marcas[i + 1].em - 0.35, 0.3) : 1;
          if (p <= 0) return null;
          return tipo === 'circulo' ? <div key={i} style={{position: 'absolute', left: x - r, top: y - r, opacity: sai}}><Circle color={tema.destaque} strokeWidth={9} iterations={2} progress={p}><div style={{width: r * 2, height: r * 2}} /></Circle></div>
            : tipo === 'seta' ? <svg key={i} width={W} height={H} style={{position: 'absolute', overflow: 'visible', opacity: sai}}><g transform={`translate(${x} ${y})`} fill="none" stroke={tema.destaque} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round"><path d="M150 -190Q110 -50 18 -14" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} /><path d="M48 -58L12 -10L71 1" opacity={p > 0.8 ? 1 : 0} /></g></svg> : null; })}
      </AbsoluteFill>
      <AbsoluteFill style={{background: `linear-gradient(${rgba(tema.escuro, titulo ? 0.86 : 0.25)} 0%, ${rgba(tema.escuro, 0)} 36%, ${rgba(tema.escuro, 0)} 66%, ${rgba(tema.escuro, 0.6)} 100%)`}} />
      {titulo && <div style={{position: 'absolute', left: 64, right: 64, top: a.topo, textAlign: 'center', fontFamily: tema.fonteTexto, fontWeight: 900, fontSize: H >= 1500 ? 84 : 64, lineHeight: 1.06, color: tema.claro,
        opacity: fase(t, tituloEm, 0.3), translate: `0px ${(1 - fase(t, tituloEm, 0.5, MOV.entrada)) * 40}px`}}><Rico>{titulo}</Rico></div>}
      {marcas.map((m, i) => { if (!m.texto) return null;
        const p = fase(t, m.em + 0.15, 0.4, MOV.entrada), r = m.tipo === 'rotulo' ? 0 : (m.r ?? 0.12) * W * z, seta = m.tipo === 'seta', sx = W * (ox / 100) + (m.x * W - W * (ox / 100)) * z + (seta ? 150 * z : 0), sy = H * (oy / 100) + (m.y * H - H * (oy / 100)) * z, cima = m.lado ? m.lado === 'cima' : sy > H * 0.55;
        const y = Math.min(Math.max(seta ? sy - 190 * z - 84 : cima ? sy - r - 96 : sy + r + 26, a.topo), a.topo + a.alto - 70), proxima = marcas[i + 1]?.em, some = proxima === undefined ? 1 : 1 - fase(t, proxima - 0.35, 0.25);
        return <div key={i} style={{position: 'absolute', left: Math.min(Math.max(sx, 260), W - 260), top: y, translate: `-50% ${(1 - p) * 30}px`, opacity: p * some, whiteSpace: 'nowrap', background: tema.destaque, color: tema.sobre, fontFamily: tema.fonteTexto, fontWeight: 800, fontSize: 46, padding: '10px 28px 12px', borderRadius: 18, boxShadow: '0 14px 36px rgba(0,0,0,0.45)'}}>{m.texto}</div>; })}
      {som && marcas.map((m, i) => <Som key={i} em={m.em - 0.1} volume={0.16} />)}
    </AbsoluteFill>
  );
};
