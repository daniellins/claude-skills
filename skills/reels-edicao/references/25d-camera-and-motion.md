# Câmera e padrões de movimento

No epic-design o scroll é o "relógio" das animações. Aqui o relógio é o frame, e a câmera virtual substitui o scroll como fonte de parallax.

## Índice
1. Regra de ouro do Remotion
2. A câmera virtual
3. Vocabulário de movimentos e quando usar
4. Tabela de equivalência: padrões do epic-design → vídeo
5. Receitas
6. Easing e ritmo
7. Elementos persistentes entre cenas

---

## 1. Regra de ouro do Remotion

O Remotion renderiza cada frame de forma independente, em qualquer ordem, às vezes em paralelo. Por isso **todo valor animado precisa ser uma função pura do frame**:

- Sim: `useCurrentFrame()`, `interpolate()`, `spring()`, `Easing`, `random(seed)`, e os helpers de `motion.ts`.
- Não: CSS `animation`, `transition`, `@keyframes`, classes `animate-*`, `setTimeout`, `setInterval`, `requestAnimationFrame`, `Math.random()`, `Date.now()`, GSAP rodando sozinho, `useFrame` do react-three-fiber.

GSAP só funciona se a timeline ficar pausada e for posicionada pelo frame (`tl.seek(frame / fps)`), e mesmo assim só vale a pena para portar código existente. Para código novo, use os helpers desta skill.

`scripts/validate_scene.mjs` detecta as violações.

## 2. A câmera virtual

`camera.tsx` define `Camera = { x, y, zoom, roll }` e:

- `cameraAt(frame, keys)`: interpola cada propriedade de forma independente entre os keyframes que a definem. O easing de um segmento é o do keyframe de chegada.
- `handheld(frame, fps, amount)` + `withHandheld()`: tremor sutil e determinístico (câmera na mão).
- `<Stage25D camera={...}>`: fornece a câmera às `DepthLayer`.

```tsx
const camera = cameraAt(frame, [
  { frame: 0, zoom: 1, y: 0 },
  { frame: 45, zoom: 1.08, easing: Easing.out(Easing.cubic) },   // aproximação rápida no gancho
  { frame: 120, zoom: 1.15, y: -60 },                           // sobe devagar enquanto explica
]);
```

## 3. Vocabulário de movimentos e quando usar

| Movimento | Propriedade | Efeito | Quando usar no reel |
|---|---|---|---|
| Dolly-in | `zoom` ↑ | entra na cena, camadas próximas crescem mais | gancho, ênfase, "olha isso" |
| Dolly-out | `zoom` ↓ | revela contexto | "e o quadro maior é…" |
| Pedestal | `y` | sobe/desce pelas camadas | listas verticais, de causa para efeito |
| Truck | `x` | desliza lateralmente | comparação lado a lado (moderado no 9:16) |
| Roll | `roll` | inclina (≤ 3°) | energia, transição, tensão |
| Handheld | `handheld()` | vida, documental | por cima de qualquer outro, amount 3–8 |
| Whip | `x` muito rápido + blur | corte energético | transição entre cenas (6–8 frames) |
| Push lento contínuo | `zoom` 1 → 1,05 na cena inteira | evita quadro "morto" | sempre que a cena dura > 3 s |

Regra: **a câmera nunca fica totalmente parada** por mais de ~2 s. Um push lento contínuo já basta.

## 4. Tabela de equivalência: padrões do epic-design → vídeo

| Padrão web | Equivalente em vídeo | Como fazer aqui |
|---|---|---|
| Multi-layer parallax (sempre ligado) | Câmera + `DepthLayer` | `Stage25D` + 3–6 camadas |
| Pinned sticky section | Cena com câmera quase parada enquanto o conteúdo anima | `<Sequence>` + push lento |
| Scrub timeline (scroll = tempo) | Timeline de beats por frame | `progress()` / `track()` por elemento, frames vindos da folha de cues |
| Cascading card stack | Cartões entram por cima; o de baixo encolhe (0,88), escurece e desfoca | `progress()` no cartão de baixo, disparado pela entrada do próximo |
| Clip-path wipe reveals | Igual, movido por frame | `reveals.ts` |
| Horizontal scroll | Pan entre painéis | `track()` em `x` de um container com painéis lado a lado |
| Perspective zoom fly-through | Objeto vem do fundo: escala 0,1 → 1, blur 20 → 0 | `progress()` + `perspective` no container |
| Snap-to-section | Corte com transição | `Series` + reveal, ou `@remotion/transitions` |
| Elastic drop + shake | Mola com overshoot; rotação segue o overshoot | `elasticDrop()` |
| DJI scale-in pin | Mídia pequena com cantos arredondados cresce até ocupar a tela | `windowPane()` ou escala + `borderRadius` por `progress()` |
| Floating product between sections | Elemento persistente fora das `Sequence` | seção 7 |
| Curved path travel | Elemento percorre um caminho SVG | `@remotion/paths` (`getPointAtLength`) ou bezier própria |
| Section peel | Cena atual "descola" revelando a próxima | `bottomUp()`/`topDown()` invertido na cena de cima |
| Lenis smooth scroll | Desnecessário | o easing já faz isso |
| IntersectionObserver | Desnecessário | use `<Sequence from>` para montar só quando precisa |

## 5. Receitas

**Herói com entrada elástica e companheiros que se espalham na saída**
```tsx
const drop = elasticDrop(frame, fps, { delay: cues.produto });
const out = progress(frame, cues.saida, 20, Easing.in(Easing.cubic));
// herói
<div style={{ transform: `translateY(${drop.y}px) rotate(${drop.rotate}deg) scale(${drop.scale * (1 + out * 0.6)})`, opacity: drop.opacity * (1 - out) }}>
// companheiro direito
const sc = scatter(out, 80, -50, 0.3);
<div style={{ transform: `translate(${sc.x}px, ${sc.y}px) scale(${sc.scale})`, opacity: 1 - out }}>
```

**Pilha de cartões (card stack)**
```tsx
cards.map((c, i) => {
  const enter = progress(frame, c.at, 18, Easing.out(Easing.cubic));
  const buried = i < cards.length - 1 ? progress(frame, cards[i + 1].at, 18) : 0;
  return (
    <div style={{
      transform: `translateY(${(1 - enter) * 1200}px) scale(${1 - 0.12 * buried})`,
      filter: `brightness(${1 - 0.5 * buried}) blur(${3 * buried}px)`,
      zIndex: i,
    }} />
  );
});
```

**Fly-through (objeto vem do fundo)**
```tsx
const p = progress(frame, start, 40, Easing.out(Easing.quad));
<AbsoluteFill style={{ perspective: 1200 }}>
  <div style={{ transform: `translateZ(${-2000 * (1 - p)}px) scale(${0.1 + 0.9 * p})`, filter: `blur(${20 * (1 - p)}px)`, opacity: p }} />
</AbsoluteFill>
```

**Whip pan entre cenas**: nos últimos 6 frames da cena A, `x` da câmera vai de 0 a 900 com `Easing.in(Easing.cubic)` e blur horizontal (`filter: blur(…)` de 0 a 12px no stage). A cena B começa com o movimento inverso.

## 6. Easing e ritmo

| Situação | Easing |
|---|---|
| Entrada de elemento | `Easing.out(Easing.cubic)` ou `spring({ damping: 200 })` (sem overshoot) |
| Entrada com peso/impacto | `spring({ damping: 7–12 })` |
| Saída | `Easing.in(Easing.cubic)` |
| Câmera | `Easing.inOut(Easing.cubic)` (padrão de `cameraAt`) |
| Revelações com clip-path | `Easing.out(Easing.poly(4))` |

Durações típicas a 30 fps: entrada de texto 12–20 frames, objeto herói 20–30, transição entre cenas 10–18, stagger entre palavras 2–3, entre linhas 4–6.

Ritmo de reel: algo novo acontece a cada **1,5–3 s**. Mais rápido que isso cansa; mais lento, a pessoa passa o vídeo.

## 7. Elementos persistentes entre cenas

Para um objeto atravessar várias cenas (o "produto flutuando entre seções" do epic-design), renderize-o **fora** das `<Sequence>`, num nível acima, e calcule posição/escala com `track()` sobre o frame global:

```tsx
<AbsoluteFill>
  <Series>…cenas…</Series>
  <PersistentHero /> {/* usa useCurrentFrame() global e track() para x, y, scale */}
</AbsoluteFill>
```

As cenas mudam por baixo; o objeto continua, e isso dá a sensação de continuidade espacial.
