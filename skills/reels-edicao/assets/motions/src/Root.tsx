// Registro das cenas. Props comuns a todas: marca (cores e fonte), segundos, tamanho ("cheio" 1080x1920 ou "metade" 1080x960).
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {alturaDe, aplicarMarca, tema} from './tema';
import {CenaPro} from './CenaPro';
import {CenaVisual} from './CenaVisual';
import {Reforco} from './Reforco';
import {Diagrama} from './Diagrama';
import {Blocos} from './Blocos';
import {Gancho} from './Gancho';
import {Lista} from './Lista';
import {Destaque} from './Destaque';
import {Faixa} from './Faixa';
import {AnotadaCena, DocumentoCena} from './documento';
import {Cartao, CitacaoCena, Comparacao, Frase, ListaCena, NumeroCena, PassosCena} from './Prontas';

type Comp = React.FC<any>;
/** Cenas com fundo (planos B e C) */
export const CENAS: Record<string, [Comp, object]> = {
  frase: [Frase, {linhas: ['Uma ideia', '[por cena]'], apoio: 'o resto fica com a voz'}],
  lista: [ListaCena, {titulo: 'Onde a lente [suja]', numeros: false, itens: [{texto: 'Bolso', icone: 'Shirt'}, {texto: 'Bolsa', icone: 'ShoppingBag'}, {texto: 'Mão', icone: 'Hand'}]}],
  passos: [PassosCena, {titulo: 'Faz assim', itens: ['[Pano] macio', 'Olhe contra a [luz]', 'Teste de [10 s]']}],
  numero: [NumeroCena, {valor: 12, sufixo: ' min', rotulo: 'de gravação por [semana]'}],
  comparacao: [Comparacao, {titulo: 'Compare', destaque: 1, lados: [{titulo: 'Antes', icone: 'CloudFog', itens: ['luz espalhada']}, {titulo: 'Depois', icone: 'Sun', itens: ['contorno firme']}]}],
  citacao: [CitacaoCena, {texto: 'Uma frase dita [de verdade] por alguém.', autor: 'Nome', fonte: 'veículo, data'}],
  cartao: [Cartao, {arroba: '@seu_perfil', nome: 'Você', promessa: 'Uma dica por semana'}],
  texto: [CenaPro, {sobretitulo: 'Atenção', titulo: ['O erro que', 'ninguém vê'], pecas: [{tipo: 'pilula', texto: 'Lente suja', icone: 'Camera', em: 0.8}, {tipo: 'pilula', texto: 'Luz atrás', icone: 'Sun', destaque: true, em: 1.4}]}],
  visual: [CenaVisual, {titulo: ['Limpe', 'a lente'], visual: {tipo: 'icone3d', icone: 'Camera', em: 0.2}}],
  objeto: [Reforco, {titulo: ['Um objeto', 'e a ideia'], realce: [1]}],
  fluxo: [Diagrama, {titulo: 'O caminho', nos: ['Gravar', 'Cortar', 'Publicar']}],
  documento: [DocumentoCena, {src: 'exemplo/pagina.svg', largura: 900, altura: 1300, trechos: [{caixas: [[80, 470, 780, 508], [80, 524, 520, 562]]}], grifosEm: [1.2]}],
  anotada: [AnotadaCena, {src: 'exemplo/pagina.svg', titulo: 'Olhe [aqui]', marcas: [{x: 0.4, y: 0.45, texto: 'o detalhe', em: 1}]}],
  blocos: [Blocos, {titulo: ['Como se monta'], blocos: [{texto: 'Ideia'}, {texto: 'Roteiro'}, {texto: 'Vídeo'}], destaque: 2}],
};
/** Sobreposições: fundo transparente, por cima do rosto (plano A) */
export const SOBRE: Record<string, [Comp, object]> = {
  gancho: [Gancho, {texto: 'Seu vídeo sai embaçado?', destaque: ['embaçado']}],
  lateral: [Lista, {titulo: 'CHECKLIST', itens: ['Lente', 'Luz', 'Som'], posicaoY: 0.5}],
  destaque: [Destaque, {texto: '10 segundos', rotulo: 'o teste leva'}],
  faixa: [Faixa, {texto: 'O teste da janela', entrada: true, posicaoY: 0.64}],
};

// os dados de exemplo só entram no Studio e nas amostras: no vídeo, motion.py manda exemplo: false
const comMarca = (C: Comp, amostra: object): Comp => ({marca, animacao, segundos, tamanho, exemplo, ...p}) => { aplicarMarca(marca); tema.animacao = animacao ?? '3d-simples'; return <C {...(exemplo ? amostra : {})} {...p} />; };
const Uma: React.FC<{id: string; c: Comp}> = ({id, c}) => (
  <Composition id={id} component={c} width={1080} height={1920} fps={tema.fps} durationInFrames={120} defaultProps={{segundos: 4, tamanho: 'cheio', exemplo: true} as Record<string, unknown>}
    calculateMetadata={({props: p}) => ({durationInFrames: Math.max(1, Math.round(Number(p.segundos ?? 4) * tema.fps)), height: alturaDe(p.tamanho as string)})} />
);
/** registra as cenas prontas e as da peça ({id: componente}) */
export const registrar = (proprias: Record<string, Comp> = {}) => {
  const todas = [...Object.entries(CENAS), ...Object.entries(SOBRE), ...Object.entries(proprias).map(([k, c]) => [k, [c, {}]] as [string, [Comp, object]])]
    .map(([id, [c, props]]) => ({id, c: comMarca(c, props)}));
  registerRoot(() => <>{todas.map((x) => <Uma key={x.id} {...x} />)}</>);
};
