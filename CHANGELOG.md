# Histórico de versões

As versões são do plugin `reels`. O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## 0.5.2, 28/12/2026

- **Novo:** a cena precisa terminar com a conclusão da fala. Se a fala diz para evitar algo, o quadro final mostra isso recusado: riscado (peça nova, `Veto`) ou fora de cena (`qualidade.md`).
- **Novo:** personagem é desenhado e aprovado sozinho, antes de entrar na cena.
- **Novo:** documento em outro idioma com a tradução presa à página, uma por trecho grifado (`traducoes`).
- **Novo:** a conferência avisa quando sobra um pedaço de palavra antes da primeira do roteiro, e confirma com um segundo corte antes de avisar.
- **Mudou:** a página do documento some antes da faixa da legenda e do crédito, para nenhum dos dois cobrir o texto.
- **Corrigido:** o corte entre duas palavras coladas levava o fim da palavra anterior. Agora ele cai no ponto mais baixo do som entre as duas.
- **Corrigido:** falso alarme de sincronia em pausa perto de fala alta.

## 0.5.1, 28/12/2026

- **Mudou:** o tempo de rosto, de tela dividida e de imagem cheia sai do roteiro, do objetivo do vídeo e do momento do perfil, e não da animação. A tabela do plano mostra os segundos de cada formato, sem meta.
- **Novo:** `estilo.py --total` estima o tempo de cada estilo antes de a gravação ser cortada.
- **Novo:** dois cuidados em `qualidade.md`: comparação lado a lado com a câmera aberta e pessoa pública citada sem efeito de condenação.
- **Corrigido:** o verificador acusava boca fora de sincronia em plano curto com o rosto quase parado. Agora ele tira a dúvida comparando as imagens.
- **Corrigido:** cena que lia a cor da marca no topo do arquivo saía com a cor padrão. O validador passa a apontar.

## 0.5.0, 28/12/2026

- **Mudou:** o motion já sai caprichado na primeira versão, em qualquer estilo. A skill ganhou um padrão de qualidade próprio (`qualidade.md`): a forma depende do conteúdo, o acabamento não. Antes de mostrar, ela mesma revê a cena e conserta os pontos fracos.
- **Novo:** documento com vários trechos grifados, cada um na palavra em que é falado. A página entra inteira e a câmera vai ao trecho.
- **Novo:** foto ou vídeo real com círculo, seta e rótulo presos à fala.
- **Novo:** peças de desenho para cenas próprias: fundo com profundidade, volume, sombra, traço que se desenha, medida, lupa, poeira e celular detalhado.
- **Novo:** `motion.py --tira` mostra vários quadros da cena numa imagem só, para julgar o movimento.
- **Novo:** a tabela do plano mostra quanto do vídeo é rosto, desenho, texto e material real, e pergunta quando algo parece esquecido.
- **Mudou:** o exemplo tem três cenas novas, no lugar das listas prontas. Cena provisória do rascunho não vai mais para o vídeo final.
- **Novo:** segundo exemplo completo (`exemplo-fotos`), com outro tema e outra linguagem visual.
- **Novo:** `motion.py --video` gera uma cena só, para mostrar antes de montar.
- **Ainda não testado:** as cenas novas no Windows e no Linux.

## 0.4.0, 28/12/2026

- **Novo:** três estilos de animação, **padrão**, **3D simples** e **3D premium**. A cada Reel com motion, a skill sugere um, com o motivo e o tempo estimado, e só para de perguntar se você salvar a preferência.
- **Novo:** cenas 3D realistas com pessoas, campo de futebol, bola, luz de refletor, foco e desfoque de câmera. O 3D premium soma roupa que se mexe, luz do ambiente com sombra, pele mais viva e grama mais densa.
- **Novo:** chute, arremesso, marcação e freada com movimento captado de pessoas reais, e rostos juvenis com expressão. Os modelos são um opcional (`--3d`): baixam 230 MB e guardam 22 MB.
- **Novo:** o tempo de render de cada estilo é medido no seu computador e aparece na pergunta seguinte.
- **Vídeo começado na versão anterior:** ao montar de novo, a skill pergunta o estilo uma vez. O perfil antigo continua valendo.
- **Ainda não testado:** cenas 3D no Windows e no Linux.

## Contribuições, 28/12/2026

- Modelo de pull request, e guia de contribuição e formulários também em inglês.
- `verificar_repo.py` roda sozinho em todo pull request, junto com os testes.

## Documentação, 28/12/2026 (idiomas)

- README em inglês, português e espanhol. As skills e o manual continuam em português.

## 0.3.0, 28/12/2026

- **Mudou de nome:** o repositório `claude-skills` agora é `reels-kit`, só deste plugin. Os comandos `/reels:...` continuam iguais.
- **Mudou de lugar:** as skills ficam em `skills/`, e o manual em <https://daniellins.github.io/reels-kit/>.
- **Quem instalou antes** precisa trocar a origem: `claude plugin marketplace remove claude-skills` e depois a instalação do README. O perfil e os vídeos não são afetados.

## 0.2.4, 28/12/2026

Ajustes do primeiro teste completo com gravação real.

- **Novo:** campo `grafia` no plano de edição, para a legenda mostrar "sub-12", "15" e "2 a 1" enquanto a fala continua por extenso.
- **Corrigido:** a legenda some junto com a troca de cena, sem sobrar alguns quadros em cima da cena seguinte.
- **Corrigido:** a capa usa a mesma fonte do vídeo.
- **Mudou:** o relatório não aponta mais como divergência "quinze" e "15", nem "pra" e "para".
- **Mudou:** o onboarding orienta como conduzir o perfil de uma pessoa menor de idade, com o responsável presente.

## Documentação, 28/12/2026

- Repositório público, com página do manual, README por plugin, guia de contribuição e modelos de issue.
- Como usar as skills fora do Claude Code.

## 0.2.3, 28/12/2026

- **Novo:** manual ilustrado para quem nunca usou o Claude Code, com escolha de sistema, botões de copiar e passo a passo de publicação no Instagram, no TikTok e no YouTube.
- **Corrigido:** a pasta `gravacao/` agora é criada junto com o roteiro.

## 0.2.2, 28/12/2026

- **Novo:** manual em texto, da instalação ao vídeo publicado.
- **Mudou:** as skills trabalham só na pasta aberta, sem procurar arquivos em outras pastas do computador.

## 0.2.1, 28/12/2026

- **Mudou:** as cores da marca vêm sempre do perfil, sem valor padrão, com conferência de contraste e prévia.
- **Corrigido:** motions em fundo claro e margem de segurança no topo do vídeo.

## 0.2.0, 27/12/2026

- **Novo:** motions em Remotion, com cenas próprias por vídeo, 2.5D e 3D.
- **Novo:** skill `reels-preparar`, que confere, instala e testa as ferramentas.
- **Novo:** ferramentas opcionais: CapCut, troca de fundo, medição de presença, narração, Pexels e geração de mídia.

## 0.1.0, 27/12/2026

- Primeira versão: `reels-roteiro` e `reels-edicao`, com onboarding do perfil.
