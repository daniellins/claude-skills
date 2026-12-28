# Motions

O motor é o **Remotion**: React, quadro a quadro, com ícones Lucide, 3D (Three.js), Lottie, efeitos de placa de vídeo e desfoque de movimento. Tudo sai com as cores e a fonte do perfil, e o som das cenas já entra na mixagem.

Há quatro níveis. Suba de nível quando a ideia pedir:

1. **Cena pronta:** rápida, para lista, número, passos, comparação.
2. **Cena visual:** ícone 3D, esquema, imagem, vídeo ou Lottie no centro, com 1 a 3 palavras.
3. **Cena própria** em TSX: um cenário com ação e câmera, feito para aquela fala. É o que separa um vídeo marcante de um slide. Faça pelo menos uma por vídeo, no momento mais importante.
4. **Cena 3D realista** com `@kit/3d`: objeto, lugar ou pessoa em ação, com luz, foco e movimento de câmera de cinema. Só com o estilo `3d-simples` ou `3d-premium` escolhido (`references/estilos-de-animacao.md`) e quando ver a coisa acontecendo explica melhor que um desenho. Leia `references/3d-realista.md` antes.

## Âncoras
Em `dados`, qualquer campo `em` (ou que termine em `Em`) aceita a **palavra falada** ou o segundo, contado do início do plano. `[palavra]` entre colchetes recebe a cor de destaque. `icone` usa o nome do Lucide em inglês (`Camera`, `Sun`, `Timer`).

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
| `blocos` | 2.5D isométrico: `titulo: []`, `blocos` (`{texto, em, altura}`, até 4), `destaque` |

- `pecas` de `texto`: `{tipo: "pilula", texto, icone, destaque, em}`, `{tipo: "numero", texto, rotulo, em}`, `{tipo: "citacao", texto, autor, em}`, `{tipo: "versus", a, b, em}`. No máximo 2 por cena.
- `falha`: a palavra do título que treme ao assentar. Só para erro ou ruptura, uma vez por vídeo.
- `visual`: `{tipo: "icone3d", icone, em}`, `{tipo: "esquema", nos: [{texto, icone, em}], destaque}`, `{tipo: "numero", texto, rotulo, em}`, `{tipo: "imagem", src, cheia, zoom}`, `{tipo: "video", src, inicio, cheia}`, `{tipo: "lottie", src, loop}`. `src` é um arquivo da peça. Confira um quadro do Lottie: com expressões, pode piscar.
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
Sem `--alto`, mostra o formato do plano B. Sem `dados`, mostra o exemplo da cena.

## Cena própria
Crie `<peca>/cenas/nome.tsx` com `export default` e use `{"tipo": "cena", "tsx": "cenas/nome.tsx", "dados": {"panoEm": "pano"}}`. Estude `assets/exemplo/cenas/lente.tsx`: a câmera mergulha na lente, o pano passa na palavra "pano" e a sujeira some.

`import {...} from '@kit'` traz: `tema`, `rgba`, `mistura`, `MOV`, `useEntrada`, `useProgresso`, `FundoVivo`, `Camera`, `Som`, `Titulo`, `Sobretitulo`, `Icone`, `Numero`, `Cabe`, `Rico`, `Borrao`, `CenaPro`, `CenaVisual` e `mundo` (câmera com chaves e paralaxe: `mundo.Mundo`, `mundo.Plano`, `mundo.Frase`, `mundo.Recorte`). `@kit/25d/...` traz o sistema 2.5D e `@kit/3d`, o 3D realista. Também dá para importar de `remotion`, `@remotion/*`, `three`, `@react-three/fiber` e `lucide-react`.

1. Escreva em uma frase o que **acontece**: "o pano passa e o brilho aparece". Se a frase for "aparece um texto", use uma cena pronta.
2. Desenhe em SVG ou use recortes PNG com fundo transparente em `broll/`.
3. Monte o cenário maior que a tela e leve a câmera até o que está sendo dito. Repita uma chave para pausar; some `mundo.RESPIRA` para nada congelar.
4. Prenda cada evento a uma palavra, por propriedades `...Em`.
5. Valide e olhe os quadros de antes, durante e depois:
```
node <skill>/scripts/validar_cena.mjs <peca>/cenas
<py> <skill>/scripts/motion.py <peca> --amostra '{"tsx":"cenas/nome.tsx","dados":{"panoEm":2}}' --em 2.4
```

- **Tudo é função do quadro:** nada de `Math.random`, `Date`, `setTimeout`, transição ou animação de CSS. Sorteio só com `random(semente)`.
- **Cor só do `tema`:** `escuro` (fundo), `claro` (texto), `destaque`, `sobre` (texto em cima do destaque), `apoio` e `painel`. Nada de cor de marca escrita à mão. Preto e branco fixos só para luz, vidro e sombra de objeto. Teste com fundo claro se a marca for clara.
- Funcione nos dois tamanhos: `useVideoConfig().height` é 1920 em C e 960 em B.
- Fora da área útil fica só fundo: y de 250 a 1340 em C, de 140 a 860 em B. O aplicativo cobre o topo. Num zoom, prenda a borda do objeto abaixo do título, como em `lente.tsx`.
- Imagem com `<Img src={staticFile(...)}>`: passe o caminho do arquivo da peça em `dados`, que ele chega pronto para o `staticFile`.

Também vale HTML (`"html": "cenas/nome.html"`), a partir de `assets/cenas.html`, com `iniciar(tipo, dados, marca, alto)` e `render(t, dur)`.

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
- Uma ideia por cena, uma ação por vez, na palavra certa. Um único momento forte por vídeo.
- Nada começa vazio: os itens esperam apagados e acendem quando são falados.
- Cartão que aparece e some, um por cena, cansa. Prefira um cenário que se transforma.
- A legenda leva a frase falada; a cena não repete a frase inteira.
- Tremor, falha e brilho forte só com motivo, uma vez, por até meio segundo.
