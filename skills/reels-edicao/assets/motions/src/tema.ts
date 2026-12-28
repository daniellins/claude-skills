// Identidade visual. As cores e a fonte chegam pelas props ("marca", preenchida por scripts/motion.py com o perfil)
// e valem para todas as composições. Os valores abaixo são só o padrão do Studio.
import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

loadFont({family: 'Inter', url: staticFile('fonts/Inter.ttf'), weight: '100 900'});
loadFont({family: 'Fraunces', url: staticFile('fonts/Fraunces.ttf'), weight: '100 900'});

export type Marca = {fundo?: string; texto?: string; destaque?: string; sobre?: string; fonte?: string};

/** estilo de animação do vídeo: motions desenhados, 3D ou 3D com luz e tecido mais fiéis (e render mais longo) */
export type Animacao = 'padrao' | '3d-simples' | '3d-premium';

export const tema = {
  animacao: '3d-simples' as Animacao,   // quem escolhe é o plano da peça; numa cena 3D, 'padrao' desenha como '3d-simples'
  escuro: '#10131A',      // fundo
  claro: '#FFFFFF',       // texto
  destaque: '#2F6FED',    // destaque
  sobre: '#FFFFFF',       // texto em cima do destaque
  apoio: '#2450A4',       // derivado do destaque
  painel: '#1E2128',      // cartões: derivado do fundo
  fonteTexto: 'Inter, Helvetica, Arial, sans-serif',
  fonteTitulo: 'Fraunces, Georgia, serif',
  largura: 1080,
  altura: 1920,
  fps: 30,
};

const canais = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
/** mistura b em a: mistura('#000000', '#ffffff', 0.1) */
export const mistura = (a: string, b: string, t: number) => { const x = canais(a), y = canais(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
/** cor da marca com transparência */
export const rgba = (h: string, a: number) => `rgba(${canais(h).join(',')},${a})`;

let fonteCarregada = '';
export const aplicarMarca = (m?: Marca) => {
  if (!m) return;
  if (m.fundo) tema.escuro = m.fundo;
  if (m.texto) tema.claro = m.texto;
  if (m.destaque) tema.destaque = m.destaque;
  if (m.sobre) tema.sobre = m.sobre;
  tema.painel = mistura(tema.escuro, tema.claro, 0.06);
  tema.apoio = mistura(tema.destaque, tema.escuro, 0.35);
  if (m.fonte && fonteCarregada !== m.fonte) {
    fonteCarregada = m.fonte;
    loadFont({family: 'Marca', url: staticFile(m.fonte), weight: '100 900'});
    tema.fonteTexto = 'Marca, Inter, sans-serif';
  }
};

// Tamanhos de saída: "cheio" = tela inteira (estado C e sobreposição no A); "metade" = bloco de cima do estado B.
export const TAMANHOS = {cheio: 1920, metade: 960} as const;
export type Tamanho = keyof typeof TAMANHOS;
export const alturaDe = (t?: string) => TAMANHOS[(t as Tamanho) in TAMANHOS ? (t as Tamanho) : 'cheio'];

// Modo verde (sobreposição no CapCut, que ignora transparência de vídeo): pixel semitransparente se mistura ao verde e
// vira um fantasma esverdeado. Por isso, no verde, nada tem sombra e a opacidade é 0 ou 1. Entradas e saídas são por movimento.
export const ehVerde = (fundo?: string) => !!fundo && fundo.toLowerCase() === '#00ff00';
// marca clara tem texto escuro: a sombra que o separa da imagem precisa ser clara
export const sombra = (fundo: string | undefined, valor: string) => (ehVerde(fundo) ? 'none' : clara(tema.escuro) ? valor.replace(/rgba\(0,0,0,/g, 'rgba(255,255,255,') : valor);
export const alfa = (fundo: string | undefined, v: number) => (ehVerde(fundo) ? (v >= 0.5 ? 1 : 0) : v);

/** "Texto com [destaque]" -> pedaços com e sem a cor de destaque */
export const pedacos = (s: string) => s.split(/(\[[^\]]+\])/).filter(Boolean).map((p) => (p.startsWith('[') ? {t: p.slice(1, -1), d: true} : {t: p, d: false}));
export const semMarca = (s: string) => s.replace(/[[\]]/g, '');

/** matiz (0 a 360) da cor de destaque, para efeitos que giram a cor */
export const matiz = (h: string) => {
  const [r, g, b] = canais(h).map((v) => v / 255), max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  if (!d) return 0;
  return (60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360;
};

/** a cor é clara? Fundo claro pede menos sombra e nenhuma vinheta */
export const clara = (h: string) => { const [r, g, b] = canais(h); return 0.299 * r + 0.587 * g + 0.114 * b > 140; };
