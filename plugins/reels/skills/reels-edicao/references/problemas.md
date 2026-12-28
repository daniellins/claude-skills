# Problemas comuns

| O que a pessoa vê | Causa provável | O que fazer |
|---|---|---|
| Palavra comida no começo ou no fim | borda do trecho apertada | ajuste `ini` e `fim` do bloco em `trabalho/selecao.json` e rode `cortar.py` |
| Leitura errada foi escolhida | nota parecida entre takes | troque pela opção de `outras` em `selecao.json` |
| Pausa longa ou fala atropelada | limite de pausa | `cortar.py --pausa 0.7` (mais ar) ou `0.35` (mais seco) |
| Palavra errada na legenda | grafia do roteiro | corrija em `roteiro.json` e rode `cortar.py` e `montar.py` |
| Número por extenso ou sigla estranha na legenda | a fala é escrita para o ouvido | preencha `grafia` no plano e rode `montar.py` |
| Falou diferente do roteiro | improviso | atualize o bloco no roteiro, ou regrave a frase |
| Pulo visível no rosto | emenda dentro do plano A | outra imagem nesse ponto, ou mude o `zoom` |
| Rosto cortado ou torto | rosto detectado errado | corrija `centro` em `trabalho/cortes.json` (x, y e altura, de 0 a 1) |
| Título sobre o cabelo | pouca folga acima da cabeça | encurte o título para uma linha, ou grave com mais folga |
| Imagem entra cedo ou tarde | âncora | troque `em` ou use `ajuste` |
| "não achei a palavra" | expressão diferente da fala | copie a grafia mostrada na mensagem |
| Cena vazia no começo | itens entram tarde | ponha `titulo`, ou comece o plano mais perto da palavra |
| Motion não sai, ou sai sem efeito | Remotion ou navegador | `ambiente.py --testar` diz qual; no `visual`, confira o nome do ícone |
| Motion treme ou muda a cada render | `Math.random`, data ou animação de CSS | `validar_cena.mjs <peca>/cenas` |
| Trilha alta ou que não combina | clima | troque `trilha` no plano: calma, animada, tensa, nenhuma |
| Chiado de fundo | gravação | `cortar.py --limpar`, comparando com e sem |
| Eco de banheiro | cômodo | não há conserto bom: regrave em lugar com tecido |
| Cor lavada | HDR | o `cortar.py` converte, mas o certo é desligar o HDR e regravar |

Depois de `cortar.py`, os tempos mudam: rode `montar.py --tabela` antes de montar.

## Troca de fundo
1. Instale com `ambiente.py --instalar --fundo` (mais uns 2 GB, com autorização).
2. `fundo.py <peca> --imagem marca/fundo.jpg --teste <segundo>` no trecho mais difícil: mãos, cabelo solto, cadeira atrás.
3. Olhe `trabalho/teste-fundo.jpg` ampliado. Halo em volta do cabelo, pedaço de cadeira ou mão transparente: tente `--modelo birefnet`.
4. O teste informa o tempo do vídeo inteiro. Diga à pessoa antes de rodar.
5. Rode sem `--teste` e ponha `"fundo_trocado": true` no plano.

Os modelos são baixados na primeira vez, de repositórios públicos, e têm licença própria: Robust Video Matting é GPL-3.0; confira a do BiRefNet antes de uso comercial. Fundo neutro e desfocado funciona melhor que cenário chamativo.

## Regravar só uma frase
Mesma roupa, lugar, luz e distância. Grave a frase inteira 3 vezes e ponha o arquivo em `gravacao/` com nome que venha depois dos outros. Rode as três etapas da fala. Se o tom ficar diferente, cubra a troca com B ou C.

## O que a conferência não vê
Ela mede formato, volume, sincronia, congelamento, piscada e palavras. Não julga graça, ritmo, expressão nem se a imagem faz sentido. Para isso: folha de contato (você) e vídeo com som (a pessoa).
