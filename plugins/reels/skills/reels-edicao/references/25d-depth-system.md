# Sistema de profundidade (6 camadas)

A ilusão 2.5D vem de quatro sinais que o olho usa para julgar distância: **velocidade relativa** (parallax), **nitidez** (blur), **tamanho** e **sombra**. Com eles combinados, imagens planas parecem estar no espaço. Este modelo vem do epic-design e foi adaptado de scroll para câmera.

## Índice
1. Tabela das camadas
2. Fórmulas (web → vídeo)
3. O que vai em cada camada
4. Composição: a regra do herói único
5. Composição no vertical (9:16)
6. Flutuação: nada fica parado
7. Sombra, brilho e perspectiva atmosférica
8. Overscan

---

## 1. Tabela das camadas

| Nível | Nome | Parallax | Blur | Escala base | Sombra | Flutuação padrão |
|---|---|---|---|---|---|---|
| 0 | Fundo distante | 0.10x | 8px | 1.15 (overscan) |: | nenhuma |
| 1 | Brilho / atmosfera | 0.25x | 4px | 1.10 |: | breathe, 12 s |
| 2 | Decoração intermediária | 0.50x | 0 | 1.00 | 0 10 20 / 0.20 | y, 10 s |
| 3 | Objeto principal (herói) | 0.80x | 0 | 1.05 | 0 25 50 / 0.35 | orbit, 8 s |
| 4 | Texto / UI | 1.00x | 0 | 1.00 |: | nenhuma |
| 5 | Efeitos de primeiro plano | 1.20x | 0 | 1.10 | 0 5 15 / 0.50 | rotate, 6 s |

Implementação pronta: `assets/motions/src/25d/depth.ts` (tabela) e `layers.tsx` (`DepthLayer`, `DepthImage`, `Float`, `GlowBlob`).

**Mudança em relação à web:** no epic-design a camada 0 tem escala 0,70 porque a seção é maior que a viewport. No vídeo o fundo precisa cobrir o quadro o tempo todo, então as camadas 0 e 1 têm escala ≥ 1,1 (overscan). A sensação de distância continua vindo do blur, do parallax lento e do tamanho pequeno dos objetos *desenhados dentro* do fundo.

## 2. Fórmulas (web → vídeo)

Web (epic-design): `translateY = scroll × fator × -1`.

Vídeo (esta skill), para uma câmera `{x, y, zoom, roll}` que vem de keyframes por frame:

```
translate = (-camera.x × parallax, -camera.y × parallax)
escala    = escalaBase × (1 + (camera.zoom − 1) × parallax)
```

Consequências práticas:
- Um dolly-in (`zoom` 1 → 1,15) faz o primeiro plano crescer 18%, o herói 12% e o fundo só 1,5%. Essa diferença é o "efeito 3D".
- Um movimento lateral de 60px desloca o fundo 6px e as partículas 72px.
- Camadas `locked` (legenda, CTA, logo) ignoram a câmera e ficam presas na zona segura.

## 3. O que vai em cada camada

**Depth 0, fundo:** gradiente, céu, textura, foto de ambiente, cenário panorâmico. Detalhe baixo é bom: vai levar blur. Em 1080x1920, use imagem com pelo menos 1920px no maior lado (2400px se houver pan).

**Depth 1, atmosfera:** bolhas de brilho (gradiente radial + blur 60–100px), névoa, feixes de luz. Sempre com `mixBlendMode: "screen"` (ou `lighten`) sobre fundos escuros. Fica atrás do herói.

**Depth 2, decoração:** formas geométricas, anéis, ícones secundários, "companheiros" do herói. 150–400px na tela. Sombra moderada, sem blur.

**Depth 3, herói:** o produto, personagem, diagrama principal, print de interface em perspectiva. PNG recortado de alta resolução. Sombra forte com `drop-shadow` (nunca `box-shadow` em recorte: gera um retângulo).

**Depth 4, texto:** títulos, listas, números. Sempre nítido. Cada texto tem pelo menos uma técnica de entrada (ver `25d-text-and-reveals.md`).

**Depth 5, primeiro plano:** partículas, faíscas, poeira de luz, respingos, desfoque de lente. Pequenos (6–128px), muitos, com seeds diferentes.

## 4. Composição: a regra do herói único

Cada cena tem **um** elemento dominante. Todo o resto serve a ele.

| Papel | Tamanho na tela (1080 de largura) | Camada |
|---|---|---|
| Herói | 55–85% da largura (600–920px) | 3 |
| Companheiro primário | 15–25% do herói (120–220px) | 2 |
| Companheiro secundário | 8–15% do herói | 2 |
| Partícula | 6–40px | 5 |
| Fundo | quadro inteiro + overscan | 0 |

- Companheiros ficam **colados às bordas do herói** (ombro, cintura, base), não espalhados nos cantos.
- Quando o herói cresce ou sai, os companheiros **se espalham para fora** (`scatter()` em `motion.ts`), em vez de só sumirem. Isso reforça que estavam "em órbita".
- Checklist antes de dimensionar: qual é o herói? Os companheiros têm 15–25% do tamanho dele? Há contraste de tamanho suficiente entre camadas? Tudo parece do mesmo tamanho? (Se sim, refaça.)

## 5. Composição no vertical (9:16)

- O herói vive no **terço do meio** (y entre ~600 e ~1300).
- Texto de impacto no **topo da zona segura** (logo abaixo de y=250) ou logo acima da base segura (y < 1500).
- A base (y > 1500) é coberta pela legenda e pelos botões do Instagram: nada importante ali.
- A lateral direita (x > 940) tem os botões de curtir/comentar.
- Profundidade no vertical funciona melhor **com movimento vertical** (pedestal: câmera sobe/desce) e dolly. Pan lateral grande expõe as bordas rápido.

Use `SafeArea`, de `@kit/25d/reels`.

## 6. Flutuação: nada fica parado

Elemento perfeitamente estático "mata" a ilusão. Tudo nas camadas 1, 2, 3 e 5 flutua de leve, cada um com `seed` diferente (para não flutuarem em sincronia).

| Variante | Movimento | Uso |
|---|---|---|
| `y` | sobe e desce | companheiros (10 s) |
| `orbit` | pequena órbita + inclinação | herói (8 s) |
| `rotate` | sobe com leve rotação | partículas (6 s) |
| `breathe` | escala 1 → 1,04 | brilhos (12 s) |

Num reel de 30 s, períodos de 6–12 s dão 3 a 5 ciclos: o suficiente para parecer vivo sem parecer "balançando".

## 7. Sombra, brilho e perspectiva atmosférica

- **Sombra mais forte = mais perto.** Use `DepthImage`, que já aplica a sombra da camada.
- **Brilho atrás do herói** (camada 1, cor da marca, opacidade 0,35–0,5) dá o visual de "produto flutuando na luz".
- **Perspectiva atmosférica:** o que está longe tem menos contraste, menos saturação e puxa para a cor do céu/névoa. Para reforçar, aplique em camadas 0–1 `filter: blur(…) saturate(0.8) brightness(0.9)` ou um overlay da cor de fundo com opacidade 0,2–0,4.
- **Sombra no chão** (quando há chão): elipse escura com blur sob o herói, que encolhe e clareia quando ele sobe (`elasticDrop`).

## 8. Overscan

Se a câmera anda muito, o fundo pode mostrar borda. Calcule a escala mínima:

```ts
import { overscanFor } from "./depth";
overscanFor(maxCameraShift, 0); // ex.: shift 300px → ~1.06 só para a camada 0
```

Some a isso o efeito do `roll` (cada 1° pede ~3% a mais) e passe `scale` na `DepthLayer`. Sempre confira com `npx remotion still` no frame de maior deslocamento.
