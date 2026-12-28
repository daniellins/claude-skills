// Cenas prontas: frase, lista, passos, numero, comparacao, citacao e cartao. Os itens esperam apagados e acendem
// quando são falados, para a tela nunca ficar vazia. `em` = segundo em que o item entra (vem da palavra falada).
import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {icons} from 'lucide-react';
import {tema, rgba, semMarca} from './tema';
import {MOV, useProgresso, useEntrada, FundoVivo, Camera, Som} from './movimento';
import {Titulo, Sobretitulo, Icone} from './CenaPro';
import {Cabe, Rico, areaDe} from './apoio';

const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
type NomeIcone = keyof typeof icons;
type Texto = string | {texto: string; em?: number; icone?: NomeIcone};
const txt = (x: Texto) => (typeof x === 'string' ? x : x.texto);
const quando = (x: unknown, padrao: number) => { const e = (x as {em?: number} | null)?.em; return typeof e === 'number' ? e : padrao; };
const icone = (x: Texto) => (typeof x === 'string' ? undefined : x.icone);

const Palco: React.FC<{sobretitulo?: string; titulo?: string | string[]; fonte?: string; fonteEm?: number; gap?: number; children: React.ReactNode}> =
  ({sobretitulo, titulo, fonte, fonteEm = 0.9, gap, children}) => {
    const {height} = useVideoConfig();
    const a = areaDe(height), grande = height >= 1500;
    const linhas = typeof titulo === 'string' ? (titulo ? [titulo] : []) : titulo ?? [];
    const ef = useEntrada(fonteEm, MOV.base, 10);
    return (
      <AbsoluteFill>
        <FundoVivo />
        <Camera>
          <div style={{position: 'absolute', left: 64, top: a.topo, width: 952}}>
            <Cabe alto={a.alto}>
              <div style={{display: 'flex', flexDirection: 'column', gap: gap ?? (grande ? 48 : 34)}}>
                {sobretitulo && <Sobretitulo texto={sobretitulo} em={0} />}
                {linhas.length > 0 && <Titulo linhas={linhas} em={0} grande={grande} fator={0.8} />}
                {children}
                {fonte && <div style={{...ef, textAlign: 'center', fontFamily: 'Inter', fontWeight: 500, fontSize: 29, color: rgba(tema.claro, 0.72)}}>{fonte}</div>}
              </div>
            </Cabe>
          </div>
        </Camera>
      </AbsoluteFill>
    );
  };

export const Frase: React.FC<{sobretitulo?: string; linhas: Texto[]; apoio?: Texto; sublinhar?: boolean}> = ({sobretitulo, linhas, apoio, sublinhar}) => {
  const {height} = useVideoConfig();
  const grande = height >= 1500;
  let t = 0;
  const em = linhas.map((l, i) => (t = quando(l, i ? t + semMarca(txt(linhas[i - 1])).split(' ').length * MOV.cascata + 0.12 : 0)));
  const ea = useEntrada(quando(apoio, (em[em.length - 1] ?? 0) + 0.7));
  return (
    <Palco sobretitulo={sobretitulo} gap={grande ? 36 : 24}>
      <div>{linhas.map((l, i) => <Titulo key={i} linhas={[txt(l)]} em={em[i]} grande={grande} fator={1.35} sublinhar={sublinhar !== false && i === linhas.length - 1} />)}</div>
      {apoio && <div style={{...ea, textAlign: 'center', fontFamily: 'Inter', fontWeight: 600, fontSize: 42, lineHeight: 1.25, color: rgba(tema.claro, 0.88)}}><Rico>{txt(apoio)}</Rico></div>}
      {em.map((x, i) => <Som key={i} em={x} volume={0.18} />)}
    </Palco>
  );
};

/** Cartão que já está na tela, apagado, e acende na palavra. */
const Item: React.FC<{x: Texto; i: number; em: number; marca: 'numero' | 'ponto' | 'nada'; centro?: boolean}> = ({x, i, em, marca, centro}) => {
  const {height} = useVideoConfig();
  const chega = useProgresso(0.05 + i * MOV.cascata), k = useProgresso(em), kt = useProgresso(em + MOV.atrasoApoio);
  const nome = icone(x), tam = height >= 1500 ? 62 : 52;
  return (
    <div style={{display: 'flex', alignItems: 'center', justifyContent: centro ? 'center' : 'flex-start', gap: 28, borderRadius: 30, padding: height >= 1500 ? '30px 38px' : '20px 32px',
      background: tema.painel, border: `3px solid ${rgba(tema.destaque, 0.14 + 0.62 * k)}`, opacity: chega * (0.62 + 0.38 * k), translate: `0px ${(1 - chega) * MOV.deslize}px`,
      scale: String(1 + 0.035 * Math.sin(Math.PI * k)), boxShadow: `0 ${18 * k}px ${44 * k}px rgba(0,0,0,0.4)`}}>
      {nome ? <span style={{display: 'inline-flex', width: 70, justifyContent: 'center'}}><Icone nome={nome} em={em} tamanho={62} cor={tema.destaque} /></span>
        : marca === 'numero' ? <span style={{flex: 'none', width: 74, height: 74, borderRadius: 37, display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: rgba(tema.destaque, 0.25 + 0.75 * k), color: tema.sobre, fontFamily: tema.fonteTexto, fontWeight: 900, fontSize: 44}}>{i + 1}</span>
        : marca === 'ponto' ? <span style={{flex: 'none', width: 26, height: 26, borderRadius: 13, background: tema.destaque, scale: String(0.6 + 0.4 * k)}} /> : null}
      <span style={{fontFamily: tema.fonteTexto, fontWeight: 800, fontSize: tam, lineHeight: 1.1, color: tema.claro, opacity: kt, translate: `${(1 - kt) * 36}px 0px`}}><Rico>{txt(x)}</Rico></span>
    </div>
  );
};

export const ListaCena: React.FC<{sobretitulo?: string; titulo?: string; itens: Texto[]; numeros?: boolean; fonte?: string}> = ({sobretitulo, titulo, itens, numeros = true, fonte}) => {
  const {height} = useVideoConfig();
  const em = itens.map((x, i) => quando(x, 0.5 + i * 0.55));
  return (
    <Palco sobretitulo={sobretitulo} titulo={titulo} fonte={fonte}>
      <div style={{display: 'flex', flexDirection: 'column', gap: height >= 1500 ? 26 : 18}}>
        {itens.map((x, i) => <Item key={i} x={x} i={i} em={em[i]} marca={numeros ? 'numero' : 'ponto'} />)}
      </div>
      <Som em={0} />
      {em.map((t, i) => <Som key={i} em={t} nome="mouse-click" volume={0.18} />)}
    </Palco>
  );
};

const Seta: React.FC<{em: number}> = ({em}) => {
  const frame = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  const alto = height >= 1500 ? 62 : 40;
  const p = interpolate(frame, [(em - 0.35) * fps, (em - 0.02) * fps], [0, 1], {...CL, easing: MOV.move});
  return (
    <svg width={50} height={alto} viewBox={`0 0 50 ${alto}`} style={{alignSelf: 'center', overflow: 'visible'}}>
      <line x1={25} y1={4} x2={25} y2={alto - 8} stroke={tema.destaque} strokeWidth={7} strokeLinecap="round" strokeDasharray={alto} strokeDashoffset={alto * (1 - p)} />
      <path d={`M11 ${alto - 20} L25 ${alto - 5} L39 ${alto - 20}`} fill="none" stroke={tema.destaque} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity={p > 0.9 ? 1 : 0} />
    </svg>
  );
};

export const PassosCena: React.FC<{sobretitulo?: string; titulo?: string; itens: Texto[]; fonte?: string}> = ({sobretitulo, titulo, itens, fonte}) => {
  const em = itens.map((x, i) => quando(x, 0.5 + i * 0.7));
  return (
    <Palco sobretitulo={sobretitulo} titulo={titulo} fonte={fonte}>
      <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
        {itens.map((x, i) => <React.Fragment key={i}>{i > 0 && <Seta em={em[i]} />}<Item x={x} i={i} em={em[i]} marca="nada" centro /></React.Fragment>)}
      </div>
      <Som em={0} />
      {em.map((t, i) => <Som key={i} em={t} nome="mouse-click" volume={0.18} />)}
    </Palco>
  );
};

export const NumeroCena: React.FC<{sobretitulo?: string; valor: number; prefixo?: string; sufixo?: string; casas?: number; rotulo?: Texto; fonte?: string; em?: number}> =
  ({sobretitulo, valor, prefixo = '', sufixo = '', casas = 0, rotulo, fonte, em = 0.1}) => {
    const {height} = useVideoConfig();
    const t = useProgresso(em, 1.1), e = useEntrada(em, MOV.principal, 40), tr = quando(rotulo, em + 0.45);
    const f = (v: number) => prefixo + v.toLocaleString('pt-BR', {minimumFractionDigits: casas, maximumFractionDigits: casas}) + sufixo;
    const tam = Math.min(height >= 1500 ? 330 : 270, 930 / (f(valor).length * 0.6));
    return (
      <Palco sobretitulo={sobretitulo} fonte={fonte} fonteEm={em + 0.9}>
        <div style={{...e, textAlign: 'center', fontFamily: tema.fonteTexto, fontWeight: 900, fontSize: tam, lineHeight: 1, whiteSpace: 'nowrap', color: tema.destaque,
          fontVariantNumeric: 'tabular-nums', textShadow: `0 10px 60px ${rgba(tema.destaque, 0.35)}`}}>{f(valor * t)}</div>
        {rotulo && <Titulo linhas={[txt(rotulo)]} em={tr} grande={height >= 1500} fator={0.72} />}
        <Som em={em} />
      </Palco>
    );
  };

type Lado = {titulo: string; itens?: Texto[]; em?: number; icone?: NomeIcone};
const Coluna: React.FC<{l: Lado; em: number; lado: number; bom: boolean}> = ({l, em, lado, bom}) => {
  const {height} = useVideoConfig();
  const chega = useProgresso(0.1 + (lado > 0 ? MOV.cascata : 0)), k = useProgresso(em, MOV.principal), grande = height >= 1500;
  return (
    <div style={{flex: 1, borderRadius: 34, padding: grande ? '44px 34px' : '32px 28px', background: tema.painel, border: `4px solid ${bom ? rgba(tema.destaque, 0.25 + 0.75 * k) : rgba(tema.claro, 0.12 + 0.2 * k)}`,
      opacity: chega * (0.35 + 0.65 * k), translate: `${(1 - k) * 34 * lado}px 0px`, boxShadow: bom ? `0 0 ${70 * k}px ${rgba(tema.destaque, 0.22)}` : 'none'}}>
      {l.icone && <div style={{marginBottom: 18}}><Icone nome={l.icone} em={em} tamanho={76} cor={bom ? tema.destaque : tema.claro} /></div>}
      <div style={{fontFamily: tema.fonteTexto, fontWeight: 900, fontSize: grande ? 62 : 54, lineHeight: 1.05, color: bom ? tema.destaque : tema.claro}}><Rico cor={tema.destaque}>{l.titulo}</Rico></div>
      {(l.itens ?? []).map((x, i) => <Linha key={i} x={x} em={quando(x, em + 0.2 + i * 0.12)} />)}
    </div>
  );
};
const Linha: React.FC<{x: Texto; em: number}> = ({x, em}) => {
  const e = useEntrada(em, MOV.base, 16);
  return <div style={{...e, fontFamily: 'Inter', fontWeight: 600, fontSize: 40, lineHeight: 1.24, color: rgba(tema.claro, 0.9), marginTop: 20}}><Rico>{txt(x)}</Rico></div>;
};

export const Comparacao: React.FC<{sobretitulo?: string; titulo?: string; lados: Lado[]; destaque?: number; fonte?: string}> = ({sobretitulo, titulo, lados, destaque, fonte}) => {
  const em = lados.map((l, i) => quando(l, 0.4 + i * 0.7));
  return (
    <Palco sobretitulo={sobretitulo} titulo={titulo} fonte={fonte}>
      <div style={{display: 'flex', gap: 28, alignItems: 'stretch'}}>{lados.map((l, i) => <Coluna key={i} l={l} em={em[i]} lado={i ? 1 : -1} bom={destaque === i} />)}</div>
      {em.map((t, i) => <Som key={i} em={t} volume={0.18} />)}
    </Palco>
  );
};

export const CitacaoCena: React.FC<{texto: string; autor?: string; fonte?: string; em?: number}> = ({texto, autor, fonte, em = 0}) => {
  const {height} = useVideoConfig();
  const e = useEntrada(em, MOV.principal, 40), t = useProgresso(em, MOV.principal), a = useProgresso(em + 0.35);
  return (
    <Palco>
      <div style={{...e, position: 'relative', background: tema.claro, color: tema.escuro, borderRadius: 30, padding: '74px 58px 48px', margin: '40px 20px 0', boxShadow: `0 ${30 * t}px ${70 * t}px rgba(0,0,0,0.5)`}}>
        <div style={{position: 'absolute', top: -50, left: 44, fontFamily: tema.fonteTitulo, fontSize: 190, lineHeight: 1, color: tema.destaque, opacity: a, translate: `0px ${(1 - a) * 20}px`}}>“</div>
        <div style={{fontFamily: tema.fonteTitulo, fontStyle: 'italic', fontWeight: 600, fontSize: height >= 1500 ? 72 : 60, lineHeight: 1.18}}><Rico cor={tema.apoio}>{texto}</Rico></div>
        <div style={{opacity: a, display: 'flex', alignItems: 'center', gap: 14, marginTop: 28, fontFamily: 'Inter', fontWeight: 700, fontSize: 34, color: tema.apoio}}>
          <span style={{width: 44 * a, height: 4, background: tema.apoio}} />{[autor, fonte].filter(Boolean).join(' · ')}</div>
      </div>
      <Som em={em} />
    </Palco>
  );
};

/** Cartão final: perfil com botão Seguir e o clique. O som do clique entra na mixagem (scripts/som.py). */
export const Cartao: React.FC<{arroba: string; nome?: string; promessa?: string; avatar?: string; clique?: number}> = ({arroba, nome, promessa, avatar, clique = 1.55}) => {
  const frame = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  const t = frame / fps, ok = t >= clique, e = useEntrada(0.05, MOV.principal, 160), meio = areaDe(height).topo + areaDe(height).alto / 2;
  const mov = interpolate(t, [0.4, clique - 0.1], [0, 1], {...CL, easing: MOV.move});
  const aperto = 1 - 0.08 * Math.max(0, 1 - Math.abs(t - clique) / 0.1), onda = interpolate(t, [clique, clique + 0.45], [0, 1], {...CL, easing: MOV.entrada});
  return (
    <AbsoluteFill>
      <FundoVivo brilho={0.26} />
      <Camera>
        <div style={{...e, position: 'absolute', left: 80, width: 920, top: meio - 190, height: 380, borderRadius: 48, background: '#FFFFFF', boxShadow: '0 40px 100px rgba(0,0,0,0.5)'}}>
          <div style={{position: 'absolute', left: 46, top: 72, width: 236, height: 236, borderRadius: 118, border: `9px solid ${tema.destaque}`, overflow: 'hidden', boxSizing: 'border-box', background: tema.escuro,
            color: tema.claro, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: tema.fonteTexto, fontWeight: 900, fontSize: 130}}>
            {avatar ? <Img src={staticFile(avatar)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : (nome || arroba.replace('@', ''))[0].toUpperCase()}
          </div>
          <div style={{position: 'absolute', left: 324, right: 36, top: 56, bottom: 52, display: 'flex', flexDirection: 'column', justifyContent: 'center', color: '#15151A'}}>
            <div style={{fontFamily: tema.fonteTexto, fontWeight: 900, fontSize: Math.min(64, 560 / (arroba.length * 0.56)), lineHeight: 1.05, whiteSpace: 'nowrap'}}>{arroba}</div>
            <div style={{fontFamily: 'Inter', fontWeight: 600, fontSize: 36, lineHeight: 1.2, color: '#5C5C66', margin: '8px 0 22px'}}>{promessa}</div>
            <div style={{position: 'relative', width: 310, scale: String(aperto)}}>
              <div style={{position: 'absolute', inset: 0, borderRadius: 22, border: '6px solid #0095F6', opacity: ok ? 1 - onda : 0, scale: String(1 + 0.35 * onda)}} />
              <div style={{borderRadius: 22, padding: '17px 0', textAlign: 'center', fontFamily: 'Inter', fontWeight: 700, fontSize: 42, background: ok ? '#DCDCE2' : '#0095F6', color: ok ? '#222222' : '#FFFFFF'}}>{ok ? 'Seguindo' : 'Seguir'}</div>
            </div>
          </div>
        </div>
        <svg viewBox="0 0 46 74" width={70} height={90} style={{position: 'absolute', left: 1000 - (1000 - 600) * mov, top: meio + 100 + 420 * (1 - mov), opacity: interpolate(t, [0.35, 0.5], [0, 1], CL), scale: String(aperto)}}>
          <path d="M0 0L0 62L15 48L26 74L37 69L26 44L46 44Z" fill="#fff" stroke="#000" strokeWidth={4} /></svg>
      </Camera>
      <Som em={0} />
    </AbsoluteFill>
  );
};
