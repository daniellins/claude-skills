# Texto e revelações

As 13 técnicas de texto e os 8 padrões de revelação do epic-design, convertidos para frames, com as regras de legibilidade de vídeo curto.

## Índice
1. Legibilidade no Reels (antes de animar)
2. Técnicas de texto
3. Revelações direcionais (clip-path)
4. Combinações que funcionam

---

## 1. Legibilidade no Reels (antes de animar)

- **Tamanho mínimo:** título 80–110px, frase de apoio 56–72px, legenda 52–64px (em 1080 de largura). Abaixo de 44px quase ninguém lê no celular.
- **Tempo de leitura:** cerca de 3–4 palavras por segundo. Um texto precisa ficar **totalmente legível** por no mínimo 1,2 s, mais 0,3 s por palavra.
- **Peso:** 700–900 para títulos. Fonte fina some no vídeo comprimido.
- **Contraste:** texto claro sobre fundo escuro com brilho atrás, ou faixa/caixa semitransparente. Nunca texto sobre a área mais detalhada da imagem.
- **Uma ideia por tela.** Se a frase não cabe em duas linhas, divida em duas cenas.
- **Sem estroboscópio:** nada piscando mais de 3 vezes por segundo (risco para fotossensíveis).
- O texto é a camada 4: nítido, sem blur, e normalmente dentro de `<SafeArea>`.

## 2. Técnicas de texto

Prontas em `@kit/25d/text`:

| # | Técnica | Componente | Bom para |
|---|---|---|---|
| 1 | Split converge (metades vêm de lados opostos) | `SplitConverge` | título do gancho, nome de marca |
| 2 | Masked line reveal (linhas sobem de trás de uma cortina) | `MaskedLines` | frases de apoio, CTA |
| 3 | Character cylinder (letras giram como odômetro) | `CylinderText` | números, palavras curtas de impacto |
| 4 | Word-by-word lighting (palavras acendem) | `WordLighting` | **frase falada**: acende no timestamp de cada palavra |
| 5 | Scramble (caracteres embaralham até resolver) | `Scramble` | tema tech, código, "decifrar", engenharia reversa |
| 6 | Skew + elastic bounce | `SkewBounce` | itens de lista, bullets falados |

Como fazer as demais com os helpers:

**7. Theatrical enter + exit**: `enterExit(frame, { enterAt, enterDuration, exitAt })`. Entrada: `translateY(60px → 0)`, `blur(4px → 0)`, opacidade 0 → 1. Saída: sobe 60px e some.

**8. Offset diagonal**: duas linhas do título em posições deslocadas (linha 1 alinhada à esquerda e mais alta, linha 2 à direita e mais baixa), cada uma entrando do seu lado com `progress()`. Forma uma "escada" que já é dinâmica parada.

**9. Line clip wipe**: cada linha com `clipPath: wipeRight(p)` em sequência (stagger de 5 frames).

**10. Marquee reativo**: faixa de texto repetido que corre em `x = -(frame × velocidade) % larguraDoBloco`. "Reativo à velocidade" no vídeo = acelere a faixa quando a câmera se move (`velocidade = base + |Δcamera.x| × k`).

**11. Variable font wave**: fonte variável com `fontVariationSettings: "'wght' ${400 + 300 * Math.sin(frame / 6 + i * 0.5)}"` por letra. Precisa de fonte variável carregada (`@remotion/google-fonts` ou `staticFile`).

**12. Bleed typography**: título gigante (180–260px, peso 900, `letterSpacing: -0.04em`) que passa das bordas do quadro de propósito, numa camada própria com parallax diferente do conteúdo. Funciona como fundo tipográfico (depth 1–2) com o herói na frente.

**13. Ghost outlined text**: palavra enorme só com contorno (`color: "transparent"`, `WebkitTextStroke: "2px rgba(255,255,255,0.15)"`) na camada 1, atrás do herói. Dá profundidade sem competir com o título.

Cuidados específicos de vídeo:
- `Scramble` usa `random(seed)`, não `Math.random`, e troca os caracteres a cada 2 frames (`every`); trocar a cada frame vira ruído ilegível.
- `CylinderText` usa `perspective` no container e `transformOrigin` com profundidade negativa: é CSS 3D estático por frame, o que o Remotion aceita bem.
- Fontes: carregue antes de usar (`@remotion/google-fonts` ou `@font-face` com `staticFile` e `delayRender` até carregar). Texto renderizado com fonte fallback muda de largura e quebra o layout.

## 3. Revelações direcionais (clip-path)

Prontas em `@kit/25d/reveals`. Todas recebem o progresso 0 → 1 (`progress()`).

| Padrão | Função | Sensação | Uso típico |
|---|---|---|---|
| Top-down clip birth | `topDown(p)` | algo "cai" e se desdobra de cima | nova seção, card |
| Bottom-up | `bottomUp(p)` | algo nasce do chão | número, gráfico |
| Wipe horizontal | `wipeRight(p)` / `wipeLeft(p)` | passagem, leitura | linha de texto, comparação |
| Circle iris | `circleIris(p, at)` | foco, "abre o olho" | transição para a próxima cena, abrir a partir de um objeto |
| Window pane iris | `windowPane(p)` | "entrar no mundo" (estilo DJI) | da miniatura para a tela cheia |
| Diagonal wipe | `diagonalWipe(p)` | dinamismo | transição energética |
| Curtain panels | `curtainPanels(p, n)` | camadas sendo levantadas | revelar um resultado em etapas |
| Stagger grid multidirecional | combine `progress()` + direção por índice | sistema, mosaico | grade de cards ou ícones |

Dica: o `circleIris` com `at` na posição de um objeto (`"62% 40%"`) cria uma transição que parece nascer daquele objeto. É uma das transições mais "caras" visualmente com custo zero de render.

Para transições entre `Sequence` com sobreposição (as duas cenas visíveis ao mesmo tempo), o pacote `@remotion/transitions` (`TransitionSeries`) é a opção oficial; os clip-paths acima servem como apresentação personalizada ou podem ser usados direto no início de cada cena, como no `Example25D.tsx`.

## 4. Combinações que funcionam

| Momento do reel | Câmera | Texto | Revelação |
|---|---|---|---|
| Gancho (0–3 s) | dolly-in rápido | `SplitConverge` ou `CylinderText` |: (já começa cheio) |
| Explicação | push lento + pedestal | `WordLighting` sincronizado à fala | `topDown` para cada novo elemento |
| Lista de dicas | pedestal por item | `SkewBounce` por item | card stack |
| Virada / "mas" | roll + whip | `Scramble` | `diagonalWipe` |
| Resultado | dolly-out | `MaskedLines` | `windowPane` ou `circleIris` |
| CTA final | quase parada | `MaskedLines`, travado (`locked`) na zona segura |: |
