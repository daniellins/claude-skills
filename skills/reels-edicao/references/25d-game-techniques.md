# Técnicas 2.5D de jogos (para vídeo)

Os truques que os jogos 16-bit e os primeiros FPS usavam para parecer 3D sem 3D. Alguns conceitos vêm do Phaser (scroll factor, y-sort, spritesheets, tilemaps isométricos), reescritos para o modelo de frames do Remotion.

## Índice
1. Qual técnica para qual ideia
2. Parallax de jogo e scroll factor
3. Y-sorting (ordem de desenho)
4. Isométrico
5. Spritesheets
6. Sprite stacking
7. Mode 7
8. Billboarding
9. Estrada pseudo-3D (OutRun)
10. Raycasting (Wolfenstein)
11. Canvas no Remotion: regras

---

## 1. Qual técnica para qual ideia

| Ideia a comunicar | Técnica | Template |
|---|---|---|
| Arquitetura, sistema, fluxo de dados, "peças que se encaixam" | Isométrico com blocos que caem conforme a fala | `isometric.tsx` |
| Jornada, progresso, "do ponto A ao B", velocidade | Mode 7 com marcador em billboard | `mode7.tsx` |
| Explorar por dentro, investigar, labirinto, engenharia reversa | Raycasting em corredor | `raycaster.tsx` |
| Objeto-ícone girando (produto, troféu, chip) | Sprite stacking | `sprites.tsx` → `SpriteStack` |
| Personagem/mascote animado em pixel art | Spritesheet | `sprites.tsx` → `SpriteSheet` |
| Cenário que passa (paisagem, cidade) | Parallax de jogo com faixas repetidas | seção 2 |
| Estrada, corrida, "acelerar resultados" | Estrada pseudo-3D | seção 9 |

Essas técnicas são **cenas inteiras**, não camadas decorativas. Combine com o sistema de profundidade: a cena de jogo vira a camada 0–3, e texto/partículas entram nas camadas 4–5 por cima.

## 2. Parallax de jogo e scroll factor

No Phaser, cada camada tem um `scrollFactor`: 0 = presa à tela, 1 = anda com a câmera. É exatamente o `parallax` da tabela de profundidade.

Faixa infinita (o `tileSprite` do Phaser): uma imagem que se repete horizontalmente e anda em loop:

```tsx
const offset = -((cameraX * parallax) % tileWidth);
<div style={{ position: "absolute", inset: 0, transform: `translateX(${offset}px)` }}>
  {[0, 1, 2].map((i) => <Img key={i} src={src} style={{ position: "absolute", left: i * tileWidth }} />)}
</div>
```

Use 3 cópias para cobrir 1080 + deslocamento. Paisagens clássicas: céu (0.05), montanhas (0.2), colinas (0.45), árvores (0.8), grama em primeiro plano (1.3).

## 3. Y-sorting (ordem de desenho)

Em vistas de cima ou 3/4, quem está mais **embaixo na tela está mais perto** e deve ser desenhado por cima. No Phaser: `sprite.setDepth(sprite.y)`. Aqui:

```tsx
[...items].sort((a, b) => a.y - b.y).map(...) // ou zIndex: Math.round(y)
```

Recalcule a cada frame se os objetos se movem. A sombra no chão fica sempre logo abaixo do objeto.

## 4. Isométrico

Projeção 2:1 (o tile tem largura W e altura W/2):

```
telaX = (x − y) × W/2
telaY = (x + y) × W/4 − z × W/2
```

- **Ordem de desenho:** algoritmo do pintor por `x + y`, depois `z`. Funciona enquanto os blocos não se interpenetram e não são muito alongados; para blocos longos, quebre em blocos de 1 tile.
- **Faces visíveis:** topo (cor base), frente-esquerda (×0,72) e frente-direita (×0,86). A diferença de tom é o que vende o volume; não use cores iguais nas três.
- **Rotação de câmera:** isométrico não gira livre. Para "girar", troque os eixos em passos de 90° (`(x, y) → (y, −x)`) com um corte ou flash no meio.
- **Animação:** blocos caem com mola no frame do cue (`appearAt`), o piso aparece antes. É o formato ideal para "diagrama que se monta enquanto eu falo".
- **Em tilemaps do Phaser** a mesma conversão vale; um mapa exportado do Tiled (orientação isometric) pode ser lido como JSON e desenhado com `isoProject`.

## 5. Spritesheets

Regras herdadas da skill de Phaser, que evitam o erro mais comum (sprite "cortado" ou "tremendo"):

1. **Meça o sheet antes**: `frameWidth = larguraTotal / colunas`, `frameHeight = alturaTotal / linhas`. Abra a imagem e confira; não chute.
2. Frames sem margem nem espaçamento entre eles (ou desconte o `spacing` no cálculo).
3. A velocidade do sprite é **independente** do fps do vídeo: `índice = floor(frame × spriteFps / fps)`. Pixel art clássica anda em 8–12 fps de sprite mesmo num vídeo a 30.
4. `imageRendering: "pixelated"` e escala inteira (3x, 4x, 6x) para pixel art.

## 6. Sprite stacking

Um objeto 3D desenhado como **pilha de fatias horizontais** (como uma tomografia), cada fatia uma imagem 2D. Todas giram pelo mesmo ângulo, e cada uma é desenhada 1px (× escala) acima da anterior. O olho lê volume.

- Faça as fatias num editor de pixel art ou exporte de um voxel (MagicaVoxel → fatias por altura).
- Tira horizontal: fatia 0 (base) à esquerda.
- `angle` animado pelo frame: `angle={frame * 3}` dá uma volta a cada 4 s a 30 fps.
- Escala 8–16 para ocupar o herói (depth 3) num quadro de 1080.

## 7. Mode 7

O chão é uma textura plana; cada linha da tela abaixo do horizonte amostra a textura numa distância diferente:

```
distância(linha) = alturaDaCâmera × focal / (linha − horizonte)
```

Na mesma linha, a posição lateral cresce com a distância. O template `Mode7Floor`:
- renderiza numa resolução interna baixa (270×480) e amplia com `pixelated`: rápido e com cara de SNES;
- aceita imagem (`src` via `staticFile`, espera carregar com `useDelayRender`) ou textura procedural (`proceduralTexture`);
- aplica névoa por distância (`fogColor`, `fogDistance`), que esconde o serrilhado do horizonte.

Câmera: `x, y` em texels, `angle` em radianos (0 = olhando para −y), `height` em texels. Mova `y` para "andar para frente" e `angle` para virar. Texturas que funcionam bem: grade neon, mapa, tabuleiro, pista desenhada.

## 8. Billboarding

Objetos num mundo pseudo-3D são sprites que sempre olham para a câmera; só a posição e a escala mudam:

```
escala = focal / profundidade
telaX  = centro + lateral × focal / profundidade
telaY  = horizonte + alturaDaCâmera × focal / profundidade
```

`mode7Billboard(camera, worldX, worldY)` devolve posição (fração do quadro) e escala. Ordene vários billboards por distância (mais longe primeiro).

## 9. Estrada pseudo-3D (OutRun)

Não há template; o algoritmo é curto:

1. A pista é uma lista de segmentos (ex.: 300), cada um com `curva` e `colina`.
2. Para cada segmento à frente da câmera, projete a borda: `escala = focal / (z − câmeraZ)`; `telaY = horizonte + (alturaCâmera − colinaAcumulada) × escala`; `telaX = centro + (xAcumulado − câmeraX) × escala`.
3. Curvas: `dx += curva; xAcumulado += dx` a cada segmento (é isso que dobra a estrada).
4. Desenhe do mais longe para o mais perto, em trapézios (grama, acostamento zebrado alternando a cada 3 segmentos, asfalto, faixa central).
5. Andar para frente = aumentar `câmeraZ` pelo frame.

Desenhe em canvas com as mesmas regras da seção 11.

## 10. Raycasting (Wolfenstein)

Um raio por coluna de pixels sobre um mapa em grade, com o algoritmo DDA (pula de célula em célula até bater numa parede):

- Altura da parede = `planoDeProjeção × alturaDaParede / distânciaPerpendicular`.
- **Correção de fisheye:** use a distância perpendicular (`distância × cos(ânguloDoRaio − ânguloDaCâmera)`), senão as paredes ficam curvas.
- Faces em y mais escuras (`side === 1`) dão o sombreamento clássico.
- Névoa por distância esconde o fim do corredor e dá atmosfera.

`Raycaster` recebe `map` como linhas de texto, `camera {x, y, angle}` e cores por caractere. Faça a câmera percorrer o caminho com `track()`, **sem atravessar paredes**: planeje o trajeto olhando o mapa célula por célula.

## 11. Canvas no Remotion: regras

1. Desenhe em `useLayoutEffect`, com o frame (ou a câmera derivada dele) nas dependências.
2. Recursos assíncronos (imagem de textura, fonte) bloqueiam o render com `useDelayRender()` até carregarem; chame `continueRender` **depois** de desenhar o primeiro frame.
3. Nada de loop próprio (`requestAnimationFrame`): o Remotion pede cada frame.
4. Resolução interna baixa + `imageRendering: "pixelated"` deixa o render rápido; para visual liso, use resolução cheia e aceite o custo.
5. Aleatoriedade (estrelas, ruído) com `random(seed)`, calculada uma vez com `useMemo`.
6. Se quiser 3D de verdade (perspectiva real, iluminação), o caminho é `@remotion/three` com a animação também guiada por `useCurrentFrame()`. Esta skill fica no 2.5D.
