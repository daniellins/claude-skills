import React from 'react';
import {AbsoluteFill, HtmlInCanvas, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {chromaticAberration} from '@remotion/effects/chromatic-aberration';
import {Underline} from '@remotion/rough-notation';
import {icons} from 'lucide-react';
import {tema, rgba, semMarca} from './tema';
import {Borrao, Cabe, areaDe} from './apoio';
import {MOV, useProgresso, useEntrada, FundoVivo, Camera, Luz, Som} from './movimento';

// Cena de texto: título por palavra com máscara e cascata, última linha no destaque com sublinhado feito à mão,
// peças com desfoque de movimento real, ícone que assenta 60 ms depois, fundo vivo e som em cada entrada.
// `falha`: falha curta quando a palavra indicada assenta. No máximo uma por vídeo, na palavra que significa erro.
// Regra do HTML-in-canvas: o conteúdo precisa ter tamanho próprio (sem AbsoluteFill dentro).
type Base = {em: number; // segundo em que a peça entra
  icone?: keyof typeof icons};
export type PecaPro =
  | (Base & {tipo: 'pilula'; texto: string; destaque?: boolean})
  | (Base & {tipo: 'numero'; texto: string; rotulo?: string})
  | (Base & {tipo: 'citacao'; texto: string; autor?: string})
  | (Base & {tipo: 'versus'; a: string; b: string});

export type CenaProProps = {sobretitulo?: string; sobretituloEm?: number; titulo: string[]; tituloEm?: number; pecas?: PecaPro[];
  fundo?: string; som?: boolean; luz?: boolean; subir?: number; falha?: string};  // subir: px para abrir espaço à faixa da abertura

export const Icone: React.FC<{nome?: keyof typeof icons; em: number; tamanho: number; cor: string}> = ({nome, em, tamanho, cor}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (!nome || !icons[nome]) return null;
  const I = icons[nome];
  const r = [(em + MOV.atrasoApoio) * fps, (em + MOV.atrasoApoio + MOV.base) * fps];
  const op = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOV.entrada} as const;
  return (
    <span style={{display: 'inline-flex', opacity: interpolate(frame, r, [0, 1], op),
      scale: interpolate(frame, r, [0.6, 1], {...op, output: 'perceptual-scale'}), rotate: interpolate(frame, r, ['-12deg', '0deg'], op)}}>
      <I size={tamanho} color={cor} strokeWidth={2.4} />
    </span>
  );
};

const Pilula: React.FC<Extract<PecaPro, {tipo: 'pilula'}>> = ({texto, em, destaque, icone}) => {
  const e = useEntrada(em);
  const t = useProgresso(em);
  return (
    <div style={{...e, alignSelf: 'center', display: 'flex', alignItems: 'center', gap: 18,
      background: destaque ? tema.destaque : rgba(tema.painel, 0.92), color: destaque ? tema.sobre : tema.claro,
      border: `2px solid ${destaque ? tema.destaque : rgba(tema.destaque, 0.55)}`, borderRadius: 999, padding: '18px 40px 18px 28px',
      boxShadow: `0 ${18 * t}px ${40 * t}px rgba(0,0,0,0.45)`, fontFamily: tema.fonteTexto, fontWeight: 800, fontSize: 50}}>
      <Icone nome={icone} em={em} tamanho={46} cor={destaque ? tema.sobre : tema.destaque} />
      {texto}
    </div>
  );
};

export const Numero: React.FC<Extract<PecaPro, {tipo: 'numero'}>> = ({texto, rotulo, em}) => {
  const t = useProgresso(em, MOV.principal);
  const e = useEntrada(em, MOV.principal, 40);
  const er = useEntrada(em + MOV.atrasoApoio * 2);
  const n = parseFloat(texto.replace(/[^\d.,-]/g, '').replace(',', '.'));
  const mostra = isNaN(n) ? texto : texto.replace(/[\d.,]+/, String(Math.round(n * t)));
  return (
    <div style={{textAlign: 'center'}}>
      <div style={{...e, fontFamily: tema.fonteTexto, fontWeight: 900, fontSize: 190, lineHeight: 1, color: tema.destaque,
        textShadow: `0 10px 50px ${rgba(tema.destaque, 0.35)}`}}>{mostra}</div>
      {rotulo && <div style={{...er, fontFamily: tema.fonteTexto, fontWeight: 600, fontSize: 44, color: tema.claro, marginTop: 12}}>{rotulo}</div>}
    </div>
  );
};

const Citacao: React.FC<Extract<PecaPro, {tipo: 'citacao'}>> = ({texto, autor, em}) => {
  const t = useProgresso(em, MOV.principal);
  const e = useEntrada(em, MOV.principal, 40);
  const a = useProgresso(em + 0.35);
  const ea = useEntrada(em + 0.35, MOV.base, 12);
  return (
    <div style={{...e, position: 'relative', background: tema.claro, color: tema.escuro, borderRadius: 28,
      padding: '64px 54px 44px', margin: '0 30px', boxShadow: `0 ${30 * t}px ${70 * t}px rgba(0,0,0,0.5)`}}>
      <div style={{position: 'absolute', top: -46, left: 40, fontFamily: tema.fonteTitulo, fontSize: 170, lineHeight: 1, color: tema.destaque,
        opacity: a, translate: `0px ${(1 - a) * 20}px`}}>“</div>
      <div style={{fontFamily: tema.fonteTitulo, fontStyle: 'italic', fontWeight: 600, fontSize: 62, lineHeight: 1.18}}>{texto}</div>
      {autor && <div style={{...ea, fontFamily: tema.fonteTexto, fontWeight: 700, fontSize: 34, marginTop: 24, color: tema.apoio,
        display: 'flex', alignItems: 'center', gap: 12}}>
        <span style={{width: 40 * a, height: 3, background: tema.apoio, display: 'inline-block'}} />{autor}</div>}
    </div>
  );
};

const Versus: React.FC<Extract<PecaPro, {tipo: 'versus'}>> = ({a, b, em}) => {
  const ta = useProgresso(em);
  const tb = useProgresso(em + MOV.cascata * 2);
  const tx = useProgresso(em + MOV.cascata * 4, MOV.micro);
  const cartao = (t: number, lado: number, cor: string): React.CSSProperties => ({
    opacity: t, filter: `blur(${(1 - t) * 10}px)`, translate: `${(1 - t) * 60 * lado}px ${(1 - t) * -16}px`, // leve arco
    background: rgba(tema.painel, 0.92), border: `2px solid ${cor}`, borderRadius: 24, padding: '28px 26px', flex: 1,
    fontFamily: tema.fonteTexto, fontWeight: 800, fontSize: 44, color: tema.claro, textAlign: 'center', boxShadow: '0 18px 40px rgba(0,0,0,0.45)'});
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 22, margin: '0 40px'}}>
      <div style={cartao(ta, -1, rgba(tema.claro, 0.6))}>{a}</div>
      <div style={{fontFamily: tema.fonteTitulo, fontStyle: 'italic', fontSize: 70, color: tema.destaque, opacity: tx, scale: String(0.7 + 0.3 * tx)}}>×</div>
      <div style={cartao(tb, 1, tema.destaque)}>{b}</div>
    </div>
  );
};

const Palavra: React.FC<{p: string; em: number; tamanho: number; cor: string; desloca?: number}> = ({p, em, tamanho, cor, desloca = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <span style={{overflow: 'hidden', display: 'inline-block', paddingBottom: '0.08em', translate: `${desloca}px 0px`}}>
      <span style={{display: 'inline-block', fontFamily: tema.fonteTexto, fontWeight: 900, fontSize: tamanho, lineHeight: 1.04,
        letterSpacing: '-0.02em', color: cor,
        translate: interpolate(frame, [em * fps, (em + MOV.principal) * fps], ['0px 105%', '0px 0%'],
          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOV.entrada})}}>{p}</span>
    </span>
  );
};

// palavra do título que leva a falha: índice na ordem de entrada e instante de pico (quando a palavra assenta)
const limpa = (p: string) => p.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export const picoFalha = (linhas: string[], em: number, palavra?: string) => {
  if (!palavra) return null;
  const k = linhas.join(' ').split(' ').findIndex((p) => limpa(p) === limpa(palavra));
  return k < 0 ? null : {k, pico: em + k * MOV.cascata + MOV.principal * 0.7};
};
// intensidade 0→1→0: sobe em 70 ms e some em 350 ms (total ~0,4 s)
const useFalha = (pico?: number) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (pico === undefined) return 0;
  return interpolate(frame, [pico * fps, (pico + 0.07) * fps, (pico + 0.42) * fps], [0, 1, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
};

/** Com [colchetes], a cor de destaque vai nas palavras marcadas; sem eles, na última linha. `sublinhar` força ou tira o traço à mão. */
export const Titulo: React.FC<{linhas: string[]; em: number; grande: boolean; falha?: {k: number; pico: number} | null; fator?: number; sublinhar?: boolean}> = ({linhas, em, grande, falha, fator = 1, sublinhar}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const marcado = linhas.some((l) => l.includes('['));
  const maior = Math.max(...linhas.flatMap((l) => semMarca(l).split(' ')).map((p) => p.length));
  const tamanho = Math.min((grande ? 116 : 94) * fator, 930 / (maior * 0.62)); // a palavra mais longa cabe na linha
  let dentro = false;
  const f = useFalha(falha?.pico);
  const tremor = Math.round(frame / 2) % 2 === 0 ? 1 : -1; // quantizado: dá cara de sinal falhando
  let k = 0;
  return (
    <div style={{textAlign: 'center'}}>
      {linhas.map((l, i) => {
        const ultima = !marcado && i === linhas.length - 1 && linhas.length > 1;
        const traco = sublinhar ?? ultima;
        const palavras = l.split(' ');
        const linha = (
          <div key={i} style={{display: 'flex', justifyContent: 'center', flexWrap: 'wrap', columnGap: tamanho * 0.26}}>
            {palavras.map((p, j) => {
              const abre = p.includes('['), d = dentro || abre;
              dentro = d && !p.includes(']');
              return <Palavra key={j} p={semMarca(p)} em={em + (k + j) * MOV.cascata} tamanho={tamanho} cor={ultima || d ? tema.destaque : tema.claro}
              desloca={falha && falha.k === k + j ? tremor * f * 10 : 0} />;
            })}
          </div>
        );
        const fimLinha = em + (k + palavras.length) * MOV.cascata + MOV.principal;
        k += palavras.length;
        if (!traco) return linha;
        // apoio: sublinhado feito à mão, desenhado logo depois que a linha em realce assenta
        return (
          <div key={i} style={{display: 'inline-block'}}>
            <Underline color={tema.destaque} strokeWidth={6} iterations={1} padding={{top: 4}}
              progress={interpolate(frame, [(fimLinha - 0.15) * fps, (fimLinha - 0.15 + MOV.base) * fps], [0, 1],
                {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOV.move})}>
              {linha}
            </Underline>
          </div>
        );
      })}
    </div>
  );
};

const Pecas: React.FC<{pecas: PecaPro[]}> = ({pecas}) => (
  <div style={{display: 'flex', flexDirection: 'column', gap: 44}}>
    {pecas.map((p, i) => {
      if (p.tipo === 'pilula') return <Pilula key={i} {...p} />;
      if (p.tipo === 'numero') return <Numero key={i} {...p} />;
      if (p.tipo === 'citacao') return <Citacao key={i} {...p} />;
      return <Versus key={i} {...p} />;
    })}
  </div>
);

export const Sobretitulo: React.FC<{texto: string; em: number}> = ({texto, em}) => {
  const e = useEntrada(em, MOV.base, 14);
  const t = useProgresso(em);
  return (
    <div style={{...e, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16,
      fontFamily: tema.fonteTexto, fontWeight: 700, fontSize: 32, letterSpacing: 7, color: tema.destaque}}>
      <span style={{width: 46 * t, height: 3, background: tema.destaque}} />{texto.toUpperCase()}<span style={{width: 46 * t, height: 3, background: tema.destaque}} />
    </div>
  );
};

export const CenaPro: React.FC<CenaProProps> = ({sobretitulo, sobretituloEm, titulo, tituloEm = 0, pecas: entrada = [], fundo, som = true, luz = false, subir = 0, falha}) => {
  const {width, height} = useVideoConfig();
  const pecas = entrada.map((p, i) => ({...p, em: p.em ?? tituloEm + 0.6 + i * 0.5}));
  const area = areaDe(height);
  const grande = height >= 1500;
  const pf = picoFalha(titulo, tituloEm, falha);
  const f = useFalha(pf?.pico);
  // a aberração cromática é um efeito de canvas: o título vai para um HtmlInCanvas de tamanho fixo
  const alturaTitulo = Math.ceil(titulo.length * (grande ? 116 : 94) * 1.2) + 30;
  // altura da área das peças (HTML-in-canvas precisa de tamanho fixo): cresce com o número de peças
  const alturaPecas = pecas.some((p) => p.tipo === 'citacao') ? 560 : Math.max(300, 120 + 150 * pecas.length);
  return (
    <AbsoluteFill>
      <FundoVivo fundo={fundo} />
      <Camera>
        <div style={{position: 'absolute', left: 64, top: area.topo - subir, width: 952}}><Cabe alto={area.alto}><div style={{display: 'flex', flexDirection: 'column', gap: 44}}>
          {sobretitulo && <Sobretitulo texto={sobretitulo} em={sobretituloEm ?? tituloEm} />}
          {titulo.length > 0 && !(pf && HtmlInCanvas.isSupported()) && <Titulo linhas={titulo} em={tituloEm} grande={grande} />}
          {titulo.length > 0 && pf && HtmlInCanvas.isSupported() && (
            <div style={{alignSelf: 'center', marginLeft: -64, marginRight: -64}}>
              <HtmlInCanvas width={width} height={alturaTitulo} effects={[chromaticAberration({amount: f * 11, angle: 0})]}>
                <div style={{width, height: alturaTitulo, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 64px',
                  boxSizing: 'border-box'}}>
                  <Titulo linhas={titulo} em={tituloEm} grande={grande} falha={pf} />
                </div>
              </HtmlInCanvas>
            </div>
          )}
          {pecas.length > 0 && (
            <div style={{alignSelf: 'center', marginLeft: -64, marginRight: -64}}>
              <Borrao width={width} height={alturaPecas}>
                <div style={{width, height: alturaPecas, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 64px',
                  boxSizing: 'border-box'}}>
                  <Pecas pecas={pecas} />
                </div>
              </Borrao>
            </div>
          )}
        </div></Cabe></div>
      </Camera>
      {luz && <Luz />}
      {som && titulo.length > 0 && <Som em={tituloEm} nome="whoosh" />}
      {som && pf && <Som em={pf.pico} nome="falha" volume={0.28} />}
      {som && pecas.map((p, i) => <Som key={i} em={p.em} nome={p.tipo === 'pilula' ? 'mouse-click' : 'whoosh'} volume={0.18} />)}
    </AbsoluteFill>
  );
};
