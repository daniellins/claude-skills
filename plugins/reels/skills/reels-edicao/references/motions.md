# Cenas de motion

As cenas usam cores e fonte do perfil. Cada item pode ter `"em": "palavra"`: ele aparece no instante em que a palavra é dita. `[palavra]` recebe a cor de destaque.

| Cena | `dados` | Serve para |
|---|---|---|
| `frase` | `linhas` (textos ou `{texto, em}`), `apoio` | uma ideia curta |
| `lista` | `titulo`, `itens`, `numeros` (false troca o número por um ponto) | itens soltos, até 5 |
| `passos` | `titulo`, `itens` | sequência, até 4 em C e 3 em B |
| `numero` | `valor`, `prefixo`, `sufixo`, `casas`, `rotulo`, `fonte`, `em` | um dado, com a fonte na tela |
| `comparacao` | `titulo`, `lados: [{titulo, itens, em}]`, `destaque` (0 ou 1), `fonte` | dois lados |
| `citacao` | `texto`, `autor`, `fonte` | frase literal de alguém |

O cartão final (`cartao`) entra sozinho pelo `fecho`.

Veja uma cena antes de montar:
```
<py> <skill>/scripts/cenas.py <peca> --amostra '{"tipo":"cena","cena":"numero","dados":{"valor":12,"sufixo":" min","rotulo":"de gravação"}}' [--alto] [--em 3]
```
`--alto` mostra no formato do estado C.

## Cena própria
Quando a peça pede uma ideia visual que as prontas não cobrem (um objeto que se abre, um mapa, um fluxo), escreva um HTML em `<peca>/cenas/` e use `{"tipo": "cena", "html": "cenas/lente.html", "dados": {...}}`. Copie `assets/cenas.html` como base e mantenha o contrato:

- `iniciar(tipo, dados, marca, alto)` monta a cena. `marca` traz `fundo`, `texto`, `destaque`, `sobre`. `alto` diz se é 1080x1920 ou 1080x960.
- `render(t, dur)` desenha o instante `t`. **O mesmo `t` dá sempre a mesma imagem:** sem `Date`, `Math.random`, `setTimeout`, transição ou animação de CSS.
- As fontes `Marca` e `Texto` já estão carregadas. Tudo é local: nada de arquivo da internet.
- Desenhe em SVG ou CSS. Nada importante abaixo de y 1330 em C ou de y 840 em B, onde fica a legenda.

## O que separa um motion bom de um slide
- Algo **acontece**: a coisa se transforma, se conecta, enche, quebra. Texto que só surge é slide.
- Uma ideia por cena, uma ação por vez, na palavra certa.
- Movimento rápido na entrada, que assenta; nada pulando sem parar.
- Letra grande: leia a prévia no celular.
- A cena nunca fica vazia esperando a fala.
