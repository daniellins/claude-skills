# Motions

O motor é o **Remotion**: React, quadro a quadro, com ícones Lucide, 3D (Three.js), Lottie, efeitos de placa de vídeo e desfoque de movimento. Tudo sai com as cores e a fonte do perfil, e o som das cenas já entra na mixagem.

O nível de acabamento está em `references/qualidade.md`: leia antes. Aqui estão as ferramentas. Escolha pela ideia, não pela facilidade:

1. **Cena pronta:** para quando o texto é o conteúdo (lista, número, citação). Não é o ponto de partida.
2. **Cena visual:** ícone 3D, esquema, imagem, vídeo ou Lottie no centro, com 1 a 3 palavras.
3. **Cena própria** em TSX: feita para aquela fala. É o caminho normal para ação, transformação e ideia que precisa de imagem.
   **Material real em movimento:** documento com grifo na fala e foto ou vídeo com marcas (`documento` e `anotada`, abaixo).
4. **Cena 3D realista** com `@kit/3d`: objeto, lugar ou pessoa em ação, com luz, foco e movimento de câmera de cinema. Só com o estilo `3d-simples` ou `3d-premium` escolhido (`references/estilos-de-animacao.md`) e quando ver a coisa acontecendo explica melhor que um desenho. Leia `references/3d-realista.md` antes.

## Âncoras
Em `dados`, qualquer campo `em` (ou que termine em `Em`) aceita a **palavra falada** ou o segundo, contado do início do plano. `[palavra]` entre colchetes recebe a cor de destaque. `icone` usa o nome do Lucide em inglês (`Camera`, `Sun`, `Timer`). A palavra só é convertida na montagem: em `motion.py --amostra`, use segundos.

## Cenas prontas (planos B e C)

| `cena` | `dados` |
|---|---|
| `frase` | `linhas` (texto ou `{texto, em}`), `apoio`, `sobretitulo` |
| `lista` | `titulo`, `itens` (`{texto, em, icone}`), `numeros` (false usa ponto), `fonte`. Até 5 |
| `passos` | `titulo`, `itens`. Até 4 em C e 3 em B |
| `numero` | `valor`, `prefixo`, `sufixo`, `casas`, `rotulo`, `fonte`, `em` |
| `comparacao` | `titulo`, `lados: [{titulo, itens, icone, em}]`, `destaque` (0 ou 1), `fonte` |
| `citacao` | `texto`, `autor`, `fonte` |
| `texto` | `sobretitulo`, `titulo: []`, `tituloEm`, `pecas`, `falha` |
| `visual` | `titulo: []`, `tituloEm`, `visual` |
| `objeto` | `titulo: []`, `linhaEm: []`, `realce: [índice da linha]`, `objeto` (PNG recortado), `objetoEm` |
| `fluxo` | `titulo`, `nos` (`{texto, em}`) |
| `anotada` | foto ou vídeo real com marcas: `src`, `titulo`, `marcas` (`{em, x, y, r, texto, tipo}`, com `tipo` `circulo`, `seta` ou `rotulo`), `aproxima`, `foco`, `inicio`. `x`, `y` e `r` são frações da tela |
| `blocos` | 2.5D isométrico: `titulo: []`, `blocos` (`{texto, em, altura}`, até 4), `destaque` |

- `pecas` de `texto`: `{tipo: "pilula", texto, icone, destaque, em}`, `{tipo: "numero", texto, rotulo, em}`, `{tipo: "citacao", texto, autor, em}`, `{tipo: "versus", a, b, em}`. No máximo 2 por cena.
- `falha`: a palavra do título que treme ao assentar. Só para erro ou ruptura, uma vez por vídeo.
- `visual`: `{tipo: "icone3d", icone, em}`, `{tipo: "esquema", nos: [{texto, icone, em}], destaque}`, `{tipo: "numero", texto, rotulo, em}`, `{tipo: "imagem", src, cheia, zoom}`, `{tipo: "video", src, inicio, cheia}`, `{tipo: "lottie", src, loop}`. `src` é um arquivo da peça (`broll/...`), com origem registrada: o crédito entra sozinho na tela. Confira um quadro do Lottie: com expressões, pode piscar.
- `documento` não precisa de cena: use a fonte `{"tipo": "documento", "arquivo": "broll/x.png", "grifosEm": ["palavra", "outra"]}` (`references/broll-e-direitos.md`).
- O cartão final (`cartao`) entra sozinho pelo `fecho`.

## Por cima do rosto (plano A)
`"sobre": [{"cena": "destaque", "dados": {"texto": "R$ 40"}, "em": "quarenta", "segundos": 2.5}]` no plano. O fundo é transparente. Sem `segundos`, fica até o plano acabar.

| `cena` | `dados` |
|---|---|
| `destaque` | `texto`, `rotulo` |
| `lateral` | `titulo`, `itens` (`{texto, em}`), `lado` (esquerda ou direita), `posicaoY` |
| `faixa` | `texto`, `posicaoY`, `entrada` |
| `gancho` | `texto`, `destaque: ["palavra"]`, `posicaoY`, `assinatura`, `rodape` |

Uma por vez, sem cobrir olhos, boca nem a legenda (y de 1370 a 1530).

## Ver antes de montar
```
<py> <skill>/scripts/motion.py <peca> --lista
<py> <skill>/scripts/motion.py <peca> --amostra '{"cena":"visual","dados":{"titulo":["Limpe"],"visual":{"tipo":"icone3d","icone":"Camera"}}}' --em 1.5 [--alto]
<py> <skill>/scripts/motion.py <peca> --studio      a pessoa vê e ajusta no navegador
```
Troque `--em 1.5` por `--tira 8 --dur 5` para ver oito quadros da cena numa imagem só: é assim que se julga movimento. Ação curta (respingo, batida) escapa entre dois quadros: olhe o trecho com `--de 1.2 --ate 2`. `--video --dur 5` gera só aquela cena em vídeo, para mostrar à pessoa. Sem `--alto`, mostra o formato do plano B. Sem `dados`, mostra o exemplo da cena.

## Cena própria
Crie `<peca>/cenas/nome.tsx` com `export default` e use `{"tipo": "cena", "tsx": "cenas/nome.tsx", "dados": {"panoEm": "pano"}}`. Estude como foram feitas as de `assets/exemplo/cenas/`: um objeto desenhado com volume, uma reação por palavra e a câmera indo ao que é dito.

`import {...} from '@kit'` traz: `tema`, `rgba`, `mistura`, `MOV`, `useEntrada`, `useProgresso`, `FundoVivo`, `Camera`, `Som`, `Titulo`, `Sobretitulo`, `Icone`, `Numero`, `Cabe`, `Rico`, `Borrao`, `CenaPro`, `CenaVisual` e `mundo` (câmera com chaves e paralaxe: `mundo.Mundo`, `mundo.Plano`, `mundo.Frase`, `mundo.Recorte`). Para desenhar: `Ambiente` (fundo vivo, com `facho` opcional), `Traco` (linha que se desenha), `Volume`, `Sombra`, `Cota` (medida que conta), `Selo`, `Lupa`, `Impacto`, `Particulas` (poeira, gota, faísca), `Celular` (costas ou frente, com tela livre), e as funções `useT`, `fase` (0 a 1 de uma ação), `salto` e `vento` (balanço). São pontos de partida: misture, troque e desenhe o que a cena pedir. `@kit/25d/...` traz o sistema 2.5D e `@kit/3d`, o 3D realista. Também dá para importar de `remotion`, `@remotion/*`, `three`, `@react-three/fiber` e `lucide-react`.

1. Preencha a folha da cena (`references/qualidade.md`): palavra, o que acontece, onde a câmera está.
2. Desenhe em SVG, use recortes PNG com fundo transparente ou foto e vídeo reais em `broll/`. Dá para combinar os três na mesma cena.
3. Monte o cenário maior que a tela e leve a câmera até o que está sendo dito. Repita uma chave para pausar; some `mundo.RESPIRA` para nada congelar.
4. Prenda cada evento a uma palavra, por propriedades `...Em`.
5. Valide e olhe os quadros de antes, durante e depois:
```
node <skill>/scripts/validar_cena.mjs <peca>/cenas
<py> <skill>/scripts/motion.py <peca> --amostra '{"tsx":"cenas/nome.tsx","dados":{"panoEm":2}}' --tira 8 --dur 5 [--alto]
```

- **Tudo é função do quadro:** nada de `Math.random`, `Date`, `setTimeout`, transição ou animação de CSS. Sorteio só com `random(semente)`.
- **Marca, texto, fundo e interface usam o `tema`:** `escuro` (fundo), `claro` (texto), `destaque`, `sobre` (texto em cima do destaque), `apoio` e `painel`. Nada de cor de marca escrita à mão. Leia o `tema` dentro do componente: numa constante no topo do arquivo, a marca ainda não carregou. Coisa do mundo real (pele, céu, água, madeira, roupa) tem a cor dela. Teste com fundo claro se a marca for clara.
- Funcione nos dois tamanhos: `useVideoConfig().height` é 1920 em C e 960 em B.
- Fora da área útil fica só fundo: y de 250 a 1340 em C, de 140 a 860 em B. O aplicativo cobre o topo. Com título, os objetos começam abaixo dele: perto de y 260 em B e de y 420 em C. Vale também durante o voo e o zoom.
- Imagem com `<Img src={staticFile(...)}>`: passe o caminho do arquivo da peça em `dados`, que ele chega pronto para o `staticFile`.

Também vale HTML (`"html": "cenas/nome.html"`), a partir de `assets/cenas.html`, com `iniciar(tipo, dados, marca, alto)` e `render(t, dur)`.

- Desenho usado por mais de uma cena vai numa subpasta (`cenas/comum/fotos.tsx`): arquivo solto em `cenas/` é tratado como cena.

### Medidas das peças
| Peça | Como usar |
|---|---|
| `Titulo` | `linhas: string[]`, `em` (segundo em que entra), `grande` (true em C), `fator` (tamanho, 1 é o normal). Vai num `div` posicionado por você. Trocar o título no meio deixa um instante sem texto: faça o novo subir enquanto o antigo sai |
| `mundo.Mundo` | `chaves: [segundo, x, y, zoom][]`: o ponto do cenário que fica no centro da tela. Duas chaves iguais fazem a câmera esperar |
| `mundo.Plano` | `p`: 1 anda junto com a câmera, menos de 1 fica ao fundo. O que está em `x * p` aparece centralizado quando a câmera chega a `x` |
| `Celular` | 580 x 1160, origem no canto de cima. `lado` `costas` ou `frente`; em `frente`, os filhos são a tela, em 540 x 1120. `sujeira` de 0 a 1 |
| `Veto` | X grande riscado por cima do que se deve evitar, na palavra (`x`, `y`, `em`, `r`) |
| `Volume` | dentro de `<defs>`, com `id` e `cor`; pinte com `fill="url(#id)"` |
| `Traco` | `d`, `em`, `dur`, `cor`, `largura`, `ponta` |
| `Particulas` | `x`, `y`, `w`, `em`, `ate`, `n`, `vx`, `vy`, `cor`, `r`, `gota` |
| `Impacto`, `Selo` | `x`, `y`, `em`, `r`; no selo, `tipo` `certo` ou `errado` |
| `Lupa`, `Cota` | `chaves: [segundo, x, y][]`, `em`, `ate`; `x1`, `x2`, `y`, `em`, `valor`, `depois` |

## 2.5D: profundidade
| Ideia | Técnica | Onde |
|---|---|---|
| sistema, peças que se juntam | isométrico, com blocos caindo na palavra | cena `blocos` ou `@kit/25d/isometric` |
| jornada, do ponto A ao B | chão em perspectiva (Mode 7) | `@kit/25d/mode7` |
| investigar por dentro | corredor em raycasting | `@kit/25d/raycaster` |
| objeto girando, personagem em pixel | pilha de sprites, spritesheet | `@kit/25d/sprites` |
| título de impacto | letras que convergem, linhas com máscara | `@kit/25d/text` |
| virada, revelação | íris, janela, diagonal | `@kit/25d/reveals` |

`assets/motions/src/25d/Example25D.tsx` mostra as peças juntas. Leia antes: `references/25d-depth-system.md` (sempre), `references/25d-camera-and-motion.md`, `references/25d-text-and-reveals.md`, `references/25d-game-techniques.md`.

## Sistema de movimento
- Entra com `MOV.entrada`, sai com `MOV.saida`, anda com `MOV.move`. Tempos: 0,5 s o principal, 0,4 s o apoio, 0,2 s o detalhe, 60 ms entre itens. Nada quica.
- Três camadas: o principal, o apoio, que assenta 60 ms depois, e o ambiente, que nunca para.
- Uma ideia por cena, uma ação por vez, na palavra certa. Um momento mais forte que os outros.
- Nada começa vazio: os itens esperam apagados e acendem quando são falados.
- Cartão que aparece e some, um por cena, cansa. Prefira um cenário que se transforma.
- A legenda leva a frase falada; a cena não repete a frase inteira.
- Tremor, falha e brilho forte só com motivo, uma vez, por até meio segundo.
