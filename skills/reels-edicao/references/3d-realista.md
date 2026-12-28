# 3D realista

Leia antes de criar cena com `@kit/3d`, já com o estilo escolhido (`references/estilos-de-animacao.md`). A cena é uma só: o estilo `3d-premium` liga sozinho os recursos a mais. Serve para o momento em que a pessoa precisa **ver a coisa acontecendo**: um lance, um produto, uma máquina, um lugar. Número, lista e conceito abstrato continuam em `references/motions.md`: 3D ali só atrasa a leitura.

O desenho é feito quadro a quadro para vídeo. Não use estas cenas numa página ao vivo: elas não foram medidas para isso.

## Antes de começar
Escreva em seis linhas, e mostre na Parada 1: o que a pessoa entende em um segundo, formato e duração, preset, semente, câmera (de onde olha e para onde vai) e a referência real. **Procure foto ou vídeo do assunto real** e anote tamanho, altura da luz e distância da câmera. Realismo vem de medida certa, não de efeito.

## Presets
| `preset` | Amostras por quadro | Desfoque de movimento e foco | Quando |
|---|---|---|---|
| `leve` | 4 | não | rascunho, objeto pequeno na tela |
| `bonito` | 12 | leve | a maioria das cenas |
| `cinema` | 32 | sim | o momento forte do vídeo, com movimento |
| `tecnico` | 8 | não, nem brilho e granulação | explicar peça ou processo: nada pode ficar borrado |

Cada quadro é a média de várias amostras: em cada uma, o tempo, a lente e a luz andam um pouco. O desfoque de movimento, o foco, a sombra suave e o contorno liso saem daí, juntos. Poucas amostras com desfoque forte deixam **cópias visíveis** do objeto ou listras no fundo: suba `amostras` (40 resolve corrida e bola chutada) ou diminua `abertura`.

Tudo tem chave de liga e desliga no `Palco3D`: `amostras`, `obturador={0}` (sem desfoque de movimento), `abertura={0}` (tudo em foco), `cor={{brilho: 0, grao: 0, vinheta: 0}}`. Para comparar, desenhe o mesmo quadro com e sem.

## Ordem de construção
Uma camada por vez, com quadro antes e depois. Não passe adiante com a anterior errada.

1. **Câmera e escala.** Tudo em metros. Bonecos de caixa bastam para acertar o enquadramento. O foco da cena fica claro sem luz nem efeito? Então siga.
2. **Forma e material.** Modelo no lugar de caixa. Cada superfície com aspereza própria: `materialGasto` dá mancha, relevo e brilho desigual. Cor real de objeto real nunca chega a 100% de saturação.
3. **Luz.** `ambiente` (céu e painéis, no lugar de um HDRI; painel que repete uma luz já criada leva `soReflexo: true`, senão o premium a soma duas vezes), uma luz principal com `luzComSombra` e, se couber, uma contraluz para recortar a pessoa do fundo. Todo pé e todo objeto apoiado precisa escurecer o chão no contato, senão flutua.
4. **Ar.** Névoa, poeira, `estilhacos`. Pouco.
5. **Cor e foco.** `foco(t)` segue o assunto. Brilho só na lâmpada.
6. **Medir.** Leia a linha `medida3d` (abaixo).
7. **Som.** `Som` na palavra, como em qualquer cena.

## Cena mínima
```tsx
import * as THREE from 'three';
import {tema} from '@kit';
import {Palco3D, ambiente, chaves, luzComSombra, materialGasto} from '@kit/3d';

const montar = async ({renderer, dur}) => {
  const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50);
  cena.environment = ambiente(renderer, {alto: '#20252B', horizonte: '#59616B', chao: '#15130F', paineis: [{pos: [3, 5, 2], w: 3, h: 2, forca: 8}]});
  const luz = luzComSombra({pos: [2, 4, 2], forca: 2.5, area: 4, tamanho: 0.5}); cena.add(luz, luz.target);
  // chão, objeto, castShadow e receiveShadow ...
  return {cena, camera, luzes: [luz], foco: () => 2, cortes: [],
    atualizar: (t) => { const k = chaves(t, [[0, 1, 1.2, 3], [dur, -0.5, 0.9, 2]]); camera.position.set(k[0], k[1], k[2]); camera.lookAt(0, 0.3, 0); }};
};
export default (dados) => <Palco3D preset="bonito" montar={montar} />;
```
Exemplo completo, sem baixar nada: `assets/exemplo/cenas/lente3d.tsx`.

- `atualizar(t)` põe **tudo** no lugar a partir de `t`, sem somar nada de uma chamada para a outra: ela roda várias vezes por quadro.
- Trocou de câmera no meio da cena? Informe o segundo em `cortes`. Sem isso, um quadro mistura as duas imagens.
- A legenda ocupa y de 1370 a 1530. Bola, mão ou produto caiu nessa faixa? Devolva `subir: () => 0.1`: a imagem sobe 10% da altura sem mudar a perspectiva.
- `chaves(t, [[segundo, ...valores], ...])` move câmera, corpo e foco sem tranco. `passo(t, inicio, duracao)` vai de 0 a 1. `naMao(t)` dá o balanço de câmera na mão. `sorte(semente, a, b)` sorteia sempre igual.
- Texto, contador e placar ficam **por cima**, em SVG, com as cores do `tema`. Nunca dentro da cena 3D, onde o foco e o brilho os borrariam. Escureça de leve o fundo atrás deles.
- Cor de marca em uniforme, placa e luz vem do `tema`. Pele, grama, madeira e metal usam a cor real.

## Pessoas
`carregarElenco` traz dois atletas com esqueleto, dois rostos juvenis e movimento captado de gente real (Microsoft Rocketbox, MIT, e CMU, uso livre). Baixe uma vez, com autorização: `<py> <skill>/scripts/modelos3d.py` (cerca de 230 MB; ficam 22 MB em `~/.reels-kit/3d`).

```ts
const elenco = await carregarElenco(['correr-rapido', 'correr', 'andar', 'parado']);
const p = elenco.criar({camisa: tema.destaque, calcao: '#111111', meias: tema.destaque, numero: '7'}, 'a', 1, 0, {cabelo: '#2A1C14'});   // corpo a ou b, tom de pele, 0 adulto a 1 juvenil, cor do cabelo
cena.add(p.raiz);
p.seguir((s) => [x(s), z(s)], t);        // anda ou corre pelo caminho, com o pé preso ao chão
p.girar('R Thigh', [1, 0, 0], -0.8);     // por cima do movimento: negativo leva a perna para a frente
p.bracos('comemorar', fase, 1);          // corre com os braços de outro movimento
```
- Movimentos: `correr-rapido`, `correr`, `trotar`, `andar`, `parado`, `agachado`, `comemorar`, `comemorar-2`.
- Deixe o `seguir` escolher o movimento pela velocidade e mude o caminho, não o corpo. Gente corre de 3 a 7 m/s e não muda de direção sem frear.
- Acima de 0,5 no juvenil, o corpo ganha o rosto juvenil do mesmo tipo. `{rosto: 'adulto' | 'menino-a' | 'menino-b'}` troca. Quem fica longe da câmera: `{semMechas: true}`, que poupa tempo.
- **Golpe captado:** `p.golpe('chutar', t - instante, [x, z], rumo, peso)`, depois do `seguir`. O tempo zero é o momento da batida, então ele cai na palavra falada. Existem `chutar`, `chutar-2`, `arremessar`, `marcar` (passo lateral para a esquerda), `marcar-2` (para a direita) e `frear`. Ponha o nome na lista do `carregarElenco`. `peso` vai de 0 a 1 em 0,3 s: é a emenda com a corrida.
- Para a corrida terminar onde o golpe começa, `p.caminho('chutar', segundos, [x, z], rumo)` diz onde o corpo está em cada instante do golpe.
- **Rosto:** `p.expressao({esforco, foco, alegria, grito, susto, piscar})`, de 0 a 1. Uma emoção por vez, com entrada de 0,2 s. Só o rosto juvenil tem expressão.
- Gesto que não foi captado (a defesa do goleiro, por exemplo) se faz com `girar`, em três tempos: arma, bate e volta. Sem armar, parece boneco.
- São figuras genéricas. **Não tente parecer com alguém de verdade.** Cena que refaz um fato leva o selo `RECONSTITUIÇÃO` na tela, e só mostra o que a pessoa contou.

## Campo de futebol
`campo(renderer, {destaque, placa, grama: [xMin, xMax, zMin, zMax], acao: [x, z], elenco})` devolve `{cena, luzes, rebate, ar, gols, torcida, golZ}`. Repasse `rebate` e `ar` no que o `montar` devolve: são a luz que volta do gramado e a dos refletores no ar, usadas só no premium. O campo tem gramado com lâminas só na área que a câmera vê, linhas oficiais, traves com rede que cede (`gols[0].bater`), arquibancada e refletores. `bola`, `rolar`, `rastro` e `estilhacos` completam. Desligue `lampadas` se a fileira cruzar o texto.

## Olhe em movimento
Quadro parado engana. Depois de renderizar, monte uma tira de quadros seguidos e confira:
```
ffmpeg -ss 3.0 -i trabalho/cenas/<cena>.mp4 -vf "fps=15,scale=270:-1,tile=8x2" -frames:v 1 tira.jpg
```
- As pernas alternam em toda a corrida? Pernas juntas com o corpo avançando é pé escorregando.
- O assunto fica inteiro no quadro do começo ao fim, longe do contador? Confira no vídeo **montado**: a legenda não pode cobrir a bola, a mão ou o objeto no instante da ação.
- Algum quadro mistura duas câmeras, ou algum objeto passa colado na lente e tampa tudo?
- O rastro e o brilho ajudam a achar a bola ou viram uma mancha na frente dela?

## Medir
Ao renderizar, cada cena imprime `{"medida3d": {"preset", "amostras", "desenhosPorAmostra", "triangulosPorAmostra", "texturas", "geometrias", "primeiroQuadroMs"}}`. Conte à pessoa o tempo real do seu render, medido, e diga "não medido" para o que não mediu. Acima de 2 milhões de triângulos ou 400 desenhos por amostra, repita objeto com `InstancedMesh`, reduza a área de `grama` ou troque multidão distante por imagem, como o `campo` já faz.

## O que o premium liga sozinho
Roupa com atraso e dobra, pele com luz na borda da sombra, luz do ambiente somada direção por direção com sombra, luz no ar (`ar`), rebate do chão (`rebate`), grama 35% mais densa que cede sob o pé, 1,5 vez a torcida e no mínimo 96 amostras. A luz do ambiente é por **amostragem**, não por traçado de raios completo: não há reflexo de um corpo no outro. Diga isso se a pessoa perguntar. `ehPremium()` serve para a cena ligar um detalhe próprio, como o respingo do gramado no chute.

## O que fica de fora, e por quê
| Técnica | Decisão |
|---|---|
| Reflexo em espelho e água com refração | só se água ou espelho for o assunto |
| Traçado de raios completo | dezenas de vezes mais lento no navegador; a amostragem do premium resolve sombra e contato |
| Simulação física de roupa | o atraso com dobra do premium dá o balanço sem quadro instável |
| Oclusão de ambiente por filtro | a sombra de contato e a luz com tamanho já escurecem o encontro com o chão |
| Níveis de detalhe, compressão de malha, luz pré-calculada | servem para página ao vivo; no vídeo, o tempo de render não aparece para quem assiste |

## Aceite
1. Dá para entender em um segundo, sem som.
2. O assunto continua claro com `abertura={0}` e brilho zero.
3. Pele, tecido, metal e chão respondem à luz de jeitos diferentes.
4. Nada some, atravessa nem flutua.
5. Desenhar de novo com a mesma semente dá a mesma cena.
6. Você disse à pessoa as técnicas usadas, as recusadas e por quê.
