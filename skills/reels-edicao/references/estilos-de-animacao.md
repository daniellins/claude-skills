# Estilos de animação

Todo Reel com motion usa um destes três estilos. Quem escolhe é a pessoa. Você sugere, com motivo e tempo. Nenhum gera cobrança por uso: tudo é desenhado no computador dela. O que muda é o visual, o tempo de render e o seu trabalho para escrever a cena.

| Estilo | `animacao` | O que é |
|---|---|---|
| **Padrão** | `padrao` | Ilustração em movimento feita em Remotion, na cara da marca: objetos desenhados com volume, câmera, 2.5D, texto e material real |
| **3D simples** | `3d-simples` | Pessoas e objetos em 3D com movimento captado de gente real, rosto com expressão, cabelo em mechas, grama, foco e desfoque de câmera |
| **3D premium** | `3d-premium` | Tudo do simples, mais: roupa que balança e faz dobra, pele que deixa passar luz, luz do ambiente com sombra própria, luz dos refletores no ar, grama mais densa que cede sob o pé e o triplo de amostras por quadro |

Vídeo gerado por IA não faz parte de nenhum dos três: é pago por uso e só entra a pedido, por `gerar.py`.

**Padrão não quer dizer simples.** Os três têm o mesmo nível de acabamento (`references/qualidade.md`), e os três se misturam com foto, vídeo e documento reais quando couber. O que muda é a técnica do desenho.

O estilo vale para as **cenas de ação**: um lance, um produto em uso, uma máquina, um lugar. Lista, passos, número, comparação e citação ficam no padrão mesmo num Reel 3D, porque ali o 3D atrasa a leitura.

## A pergunta
Faça depois do rascunho do plano e antes de criar qualquer cena.

1. Rode `<py> <skill>/scripts/estilo.py <peca> --acao <segundos>`, com a soma das cenas que mostram ação ou objeto. Ele diz o que já está decidido, o tempo estimado de cada estilo e se faltam os modelos 3D.
2. **Já há estilo no plano ou no perfil?** Siga com ele e avise em uma frase. Não pergunte. **O Reel não tem motion?** Também não pergunte.
3. Senão, pergunte assim, com a sua sugestão em primeiro lugar:
   > Este Reel tem 25 s de animação, e 20 s mostram a jogada acontecendo. Sugiro **3D simples**, porque o lance só se entende vendo os corpos em movimento. O desenho leva cerca de X min. O **premium** melhora roupa, pele e luz e leva cerca de Y min. O **padrão** fica pronto em Z s, com ilustração em movimento. Qual você prefere? E quer usar sempre esse, ou prefere que eu pergunte a cada Reel?
4. Grave: `--usar 3d-simples`. Só acrescente `--sempre` se a pessoa disser que quer esse estilo em todos. Escolher para este Reel não é escolher para sempre.

Quer mudar depois? `--usar` troca neste Reel, `--sempre` troca no perfil e `--perguntar` volta a perguntar. Sem escolha, `montar.py` para e avisa.

## O que sugerir

| O Reel... | Sugira |
|---|---|
| explica conceito, notícia, número, lista ou passo a passo | padrão |
| mostra tela, aplicativo, documento ou dado | padrão |
| tem prazo de minutos, ou o computador não tem placa de vídeo | padrão |
| conta uma ação do corpo ou de um objeto: esporte, acidente, gesto técnico, peça que se move | 3D simples |
| é a primeira versão de uma cena 3D, ainda sem aprovação | 3D simples, e o premium só no final |
| tem close em rosto, roupa ou material por mais de 2 s, e é peça de destaque (campanha, abertura de série, portfólio) | 3D premium |
| tem ação sempre longe da câmera, em quadro pequeno | 3D simples: de longe, o ganho do premium quase não aparece |

Na dúvida entre simples e premium, sugira o simples. A cena é a mesma: para subir, basta `--usar 3d-premium` e montar de novo, sem reescrever nada.

## Custo
Medido num Apple M4 com 16 GB, em dezembro de 2026, no mesmo Reel de 42 s com 21 s de cenas de futebol (vários corpos, grama e torcida, que é caso pesado):

| Estilo | Render por segundo de cena | Reel completo, sem cache | Cobrança |
|---|---|---|---|
| Padrão | 1,7 s | 1 min 05 s | zero |
| 3D simples | 13,6 s | 5 min 49 s | zero |
| 3D premium | 78 s | 28 min 24 s | zero |

O arquivo final tem quase o mesmo tamanho nos dois 3D. No padrão, cena própria ilustrada custa o mesmo que cena pronta: no exemplo da skill, 20 s de motion levaram 25 s de render.

- `estilo.py` começa com a referência de um Apple M4 e passa a usar a medida deste computador depois do primeiro Reel (`~/.reels-kit/custos.json`). Diga à pessoa se o número é medido ou de referência.
- Computador sem placa de vídeo pode levar muitas vezes mais. Desenhe um quadro antes (`motion.py --amostra ... --estilo 3d-premium`) e conte o tempo real.
- Escrever uma cena 3D gasta mais do seu trabalho que uma cena gráfica: roteiro da ação, câmera, conferência em tiras. Do simples para o premium, esse gasto é quase o mesmo; o que cresce é o tempo de máquina.
- Aprove a ação e a câmera no simples. Só então renderize no premium.
