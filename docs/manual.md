# Manual: do tema ao Reel pronto

Criado por [Daniel Lins da Silva](https://github.com/daniellins).

Este manual leva você da instalação ao vídeo publicado. **Nunca usou o Claude Code ou o terminal?** Use o [manual ilustrado](https://daniellins.github.io/reels-kit/): ele explica cada clique, com botões de copiar.

Siga na ordem na primeira vez. Depois, use só a [folha rápida](#folha-rápida) do final.

Cada passo diz o que **você faz** e o que **deve acontecer**. Se algo não acontecer como descrito, veja [Se algo der errado](#se-algo-der-errado).

| Passo | Skill | Quando |
|---|---|---|
| [1. Instalar](#1-instalar) | | uma vez |
| [2. Preparar o computador](#2-preparar-o-computador) | `reels-preparar` | uma vez |
| [3. Criar o seu perfil](#3-criar-o-seu-perfil) | `reels-roteiro` | uma vez |
| [4. Roteiro](#4-roteiro) | `reels-roteiro` | a cada vídeo |
| [5. Gravação](#5-gravação) | | a cada vídeo |
| [6. Edição](#6-edição) | `reels-edicao` | a cada vídeo |
| [7. Publicação](#7-publicação) | | a cada vídeo |

## Antes de começar

Você precisa de:

- **Claude Code** instalado e com a sua conta conectada (o plano grátis do Claude não dá acesso): [claude.com/claude-code](https://claude.com/claude-code)
- **Mac, Windows ou Linux** com pelo menos 5 GB livres (10 GB, se quiser todos os opcionais)
- **Um celular** para gravar
- Internet na instalação e na pesquisa de pauta

Separe também, se tiver: o logo, as cores e a fonte da sua marca, uma foto sua de rosto e dois ou três textos ou vídeos em que você gosta do seu jeito de falar.

**Como o Claude Code funciona aqui:** você conversa em português, e ele roda os programas por você. Antes de rodar um comando, ele pode pedir a sua permissão. Leia e aprove. Você não precisa saber programar.

## 1. Instalar

**Você faz.** Abra o terminal e rode, uma linha por vez:

```
claude plugin marketplace add daniellins/reels-kit
claude plugin install reels@reels-kit
```

**Deve acontecer.** Cada linha termina com uma confirmação. Para conferir, rode `claude plugin list` e procure `reels@reels-kit`.

**Para atualizar depois:**

```
claude plugin marketplace update reels-kit
claude plugin update reels@reels-kit
```

Se o Claude Code estiver aberto, feche e abra de novo depois de instalar ou atualizar.

**Onde cada coisa fica.** Os comandos acima funcionam em qualquer pasta, e nada é instalado junto dos seus vídeos:

| O quê | Onde fica |
|---|---|
| As skills | `.claude`, pasta oculta na sua pasta de usuário |
| As ferramentas de edição | `.reels-kit`, outra pasta oculta, criada no passo 2 |
| Os seus vídeos e o seu perfil | a pasta que você cria no passo 2, onde preferir |

## 2. Preparar o computador

**Você faz.** Crie uma pasta só para os seus vídeos e abra o Claude Code dentro dela:

```
mkdir meus-reels
cd meus-reels
claude
```

Crie onde preferir, de preferência fora de pastas sincronizadas com a nuvem. Use sempre essa mesma pasta: é nela que ficam o seu perfil e todas as peças. Depois, escreva para o Claude:

```
/reels:reels-preparar Confere o meu computador e instala o que falta.
```

**Deve acontecer.**

1. Ele mostra o que está **pronto**, o que está **pendente** e o que é **opcional**.
2. Pergunta quais opcionais você quer. Na dúvida, fique só com o essencial: dá para somar depois.
3. Pede autorização, instala e faz um teste de verdade, desenhando uma legenda e dois motions.
4. Termina dizendo que está **pronto para editar**, ou o que ainda falta.

| Opcional | Para quê |
|---|---|
| Troca de fundo | trocar a parede atrás de você por um cenário |
| Medição de presença | medir olhar, gesto e tom da gravação |
| CapCut | receber a edição como projeto aberto no CapCut |
| Pessoas em 3D | ter jogador, figurante e movimento real nas cenas 3D (baixa 230 MB) |
| Pexels | buscar fotos e vídeos de banco (chave grátis) |
| ElevenLabs e fal.ai | gerar voz, trilha, imagem e vídeo (pagos) |

**ffmpeg e Node:** são programas do sistema. Se faltarem, o Claude mostra o comando certo e pergunta se pode rodar. No Mac, o comando usa o [Homebrew](https://brew.sh), que precisa estar instalado.

**Chaves de serviços:** se quiser usar algum, o Claude mostra o comando para você digitar a chave no seu terminal. **Nunca cole a chave na conversa.**

## 3. Criar o seu perfil

É aqui que os vídeos passam a ter a sua cara. Leva de 10 a 15 minutos, uma vez só. As skills não trabalham sem isso.

**Você faz.** Na mesma pasta:

```
/reels:reels-roteiro Quero criar o meu perfil, já com a parte de edição.
```

**Deve acontecer.** O Claude pergunta em rodadas curtas:

| Assunto | O que ele quer saber | Dica |
|---|---|---|
| Você | nome, @, por que ouvir você | conte experiência real, sem inflar |
| Objetivo | alcance, autoridade, conversa, vendas; a meta de 90 dias | escolha um só |
| Público | uma pessoa real, o nível dela, três dores | pense em alguém que já agradeceu por uma dica sua |
| Conteúdo | assunto, temas que se repetem, o que não pode aparecer | inclua clientes e empresas que você não pode citar |
| Voz | como você fala e o que nunca diria | mande um texto ou uma transcrição sua |
| Formato | duração, quantos por semana, como o vídeo termina | prefira pouco e constante |
| **Marca** | **quatro cores: fundo, texto, destaque e texto em cima do destaque** | veja abaixo |
| Produção | onde grava, trilha, de onde podem vir imagens, estilo de animação | na dúvida sobre o estilo, deixe ele perguntar a cada vídeo |

**Cores.** Não existe cor padrão: a escolha é sua, e a edição não começa sem ela.

- Tem logo ou manual da marca? Coloque o arquivo na pasta `marca/` e peça: *"Tira as cores deste logo."*
- Tem só uma cor, ou nenhuma? Peça: *"Me sugere três paletas a partir do verde #1FA37A e me mostra."*
- Peça para **ver a prévia** antes de decidir. Combinações difíceis de ler no celular são recusadas.

**No final,** o Claude mostra o perfil inteiro. Leia tudo, inclusive o que ele preencheu com valores padrão, corrija e só então confirme. Para mudar algo depois, basta pedir: *"Muda a cor de destaque do meu perfil para #FF6B4A."*

**A pasta fica assim:**

```
meus-reels/
  reels-perfil.json   o seu perfil
  aprendizados.md     o que funcionou e o que evitar
  backlog/            pautas da semana
  marca/              logo, fonte, foto
  pecas/              um vídeo por pasta
```

## 4. Roteiro

**Você faz.** Escolha um dos pedidos:

```
/reels:reels-roteiro Me dá pautas para esta semana.
/reels:reels-roteiro Faz um roteiro sobre lente suja no celular.
```

**Deve acontecer,** com duas paradas para você decidir:

1. **Pauta.** Ele pesquisa, confere os fatos na fonte e apresenta de 3 a 5 opções, com uma recomendação. Se você já deu o tema, ele testa se o tema se sustenta. **Você escolhe.**
2. **Roteiro.** Ele mostra a fala completa, três ganchos, o que aparece na tela em cada momento e os fatos com fonte. **Você lê e aprova.**

**Leia a fala em voz alta antes de aprovar.** Se travar numa frase, ela não é sua. Peça a troca:

- *"Usa o gancho 2."*
- *"Eu não falo assim. Deixa mais simples."*
- *"Corta para 40 segundos."*
- *"De onde veio esse número?"*

**O que você recebe,** em `pecas/AAAA-MM-DD-nome/`:

| Arquivo | Para quê |
|---|---|
| `roteiro.md` | ler o roteiro inteiro |
| `teleprompter.txt` | colar no aplicativo de teleprompter |
| `guia-de-gravacao.md` | como gravar este vídeo |
| `legenda.txt` | texto do post |
| `roteiro.json` | o arquivo que a edição usa. Não mexa: peça a mudança ao Claude |

## 5. Gravação

**Prepare o celular:**

- Vertical, em 1080p ou 4K, 30 quadros por segundo e **HDR desligado**
- Lente limpa
- Enquadramento do peito para cima, com uma folga acima da cabeça
- Luz de lado, nunca atrás de você
- Microfone, ou o celular, o mais perto possível, em lugar sem eco

**Teste de 10 segundos.** Grave, coloque o arquivo na pasta da peça e peça:

```
/reels:reels-edicao Mede este teste de gravação e me diz o que ajustar: teste.mov
```

Veja também se você gostou da sua aparência e do seu tom. Regravar agora custa menos que editar tudo e regravar depois.

**Grave de verdade:**

- O texto inteiro, de **2 a 3 vezes**, com 2 segundos de silêncio entre os blocos
- Errou? Pare, respire e repita a **frase inteira**
- Olhe para a lente, não para o texto

**Passe os arquivos para o computador** por cabo, AirDrop ou nuvem. Aplicativo de mensagem estraga a qualidade. Coloque os originais em:

```
pecas/AAAA-MM-DD-nome/gravacao/
```

## 6. Edição

**Você faz:**

```
/reels:reels-edicao A gravação da peça AAAA-MM-DD-nome está pronta. Edita para mim.
```

Tem fotos ou vídeos seus que ajudam? Coloque em `broll/`, dentro da pasta da peça, e avise.

**Deve acontecer:**

1. **Fala.** Ele transcreve, escolhe a melhor leitura de cada trecho e corta erros e pausas. Na primeira vez, baixa o modelo de voz (1,5 GB). Se alguma frase não ficou boa, pede para você regravar só aquela.
2. **Estilo de animação.** Se o vídeo tiver motions, ele sugere um dos três estilos e diz quanto demora. **Você escolhe** (veja abaixo).
3. **Plano.** Ele mostra o que aparece em cada momento e as imagens escolhidas, com a origem. **Você aprova ou muda.**
4. **Prévia.** Ele monta, confere e corrige sozinho o que consegue medir. Depois, entrega a prévia. **Você assiste.**
5. **Final e capa.** Com o seu sim, gera o vídeo final e mostra opções de capa.

**Os três estilos de animação:**

| Estilo | Como fica | Escolha quando | Tempo* |
|---|---|---|---|
| Padrão | ilustração em movimento com as suas cores: objetos desenhados que reagem à sua fala | o vídeo explica uma ideia, uma notícia ou um passo a passo | cerca de 1 min |
| 3D simples | pessoas e objetos em ação, com movimento real | é preciso ver a coisa acontecendo, como um lance de futebol | cerca de 6 min |
| 3D premium | a mesma cena, com roupa que se mexe, luz e pele mais vivas | é uma peça de destaque, com imagens de perto | cerca de 28 min |

*Medido num Mac com chip M4, num vídeo de 42 segundos com 21 segundos de cenas 3D. Sem placa de vídeo, pode demorar muito mais. Nenhum dos três tem cobrança por uso.

Em qualquer estilo, o vídeo pode misturar animação com foto, vídeo e documento de verdade. Vai citar uma pesquisa, notícia ou lei? Mande o link junto com o roteiro: a página aparece com o trecho grifado na hora em que você fala.

Quer sempre o mesmo? Diga: *"Usa sempre o padrão e não pergunta mais."* Mudou de ideia? *"Volta a perguntar o estilo a cada vídeo."* Para comparar: *"Faz este também em 3D premium."*

**Assista à prévia com som, no celular se puder.** O Claude mede o vídeo e olha quadros parados, mas não assiste nem ouve: ritmo, graça e som dependem de você. Aponte pelo segundo:

- *"No segundo 12, a imagem entra tarde."*
- *"Aos 8 segundos, prefiro o meu rosto em vez da lista."*
- *"A música está alta."*
- *"A legenda escreveu errado o nome da empresa: é Fulana."*
- *"Na parte da causa, mostra a página da pesquisa em vez do desenho."*

**O que você recebe,** em `pecas/AAAA-MM-DD-nome/saida/`:

| Arquivo | O que é |
|---|---|
| `nome.mp4` | o vídeo final, 1080x1920 |
| `capa.jpg` | a capa |
| `capa-grade.jpg` | como a capa aparece na grade do perfil |
| `relatorio.md` | o que foi medido e o texto de todas as legendas |

## 7. Publicação

Quem publica é você. Antes, confira:

- [ ] Assisti ao vídeo inteiro, com som
- [ ] Li todas as legendas
- [ ] A capa está legível no tamanho da grade
- [ ] O texto do post tem as fontes e os créditos das imagens
- [ ] Marquei o rótulo de IA ou de publicidade, se for o caso
- [ ] Quem aparece no vídeo autorizou

O passo a passo de cada rede, com os nomes dos botões, está no [manual ilustrado](https://daniellins.github.io/reels-kit/#passo-7).

**Rótulo de IA.** Instagram, TikTok e YouTube pedem o rótulo quando a IA criou ou alterou bastante algo que parece real: voz artificial, imagem ou vídeo realista gerado. Cortes, legendas e animações não pedem.

**Depois de alguns dias,** traga os números. É assim que as próximas pautas melhoram:

```
/reels:reels-roteiro O vídeo da lente teve 3.200 views, 58% de pulo nos 3 segundos e 41 envios. Registra e me diz o que aprendemos.
```

## Outras formas de usar

| Você quer | Peça |
|---|---|
| Vídeo só com a sua voz, sem rosto | *"Quero este roteiro narrado, sem o meu rosto. O áudio é voz.m4a."* |
| Terminar no CapCut | *"Cria o projeto no CapCut com o nome Lente v1."* |
| Trocar o fundo | *"Troca o fundo por esta imagem. Testa num trecho antes."* |
| Editar sem ter roteiro | *"Tenho esta gravação, sem roteiro. Transcreve e me ajuda a montar."* |
| Só uma revisão de roteiro | *"Revisa este roteiro que eu escrevi."* |

A troca de fundo é a etapa mais demorada: pode passar de uma hora. Serviço pago só roda depois que você autoriza aquele gasto.

## Usar fora do Claude Code

As skills seguem o [formato aberto Agent Skills](https://agentskills.io). Só o Claude Code no terminal já foi testado; o resto segue a documentação de cada programa:

| Onde | Roteiro | Edição |
|---|---|---|
| Aplicativo do Claude (aba Code, em modo Local) e VS Code | sim | sim: a instalação do passo 1 já vale |
| Claude no navegador, no chat ou no Cowork | sim | não: precisa das ferramentas do seu computador |
| Codex, Cursor, Antigravity e GitHub Copilot | compatível, ainda sem teste | compatível, ainda sem teste |

**Claude no navegador, no chat ou no Cowork.** Em [claude.ai/customize](https://claude.ai/customize), abra Plugins, *Add*, *Add marketplace*, *Add from a repository*, escreva `daniellins/reels-kit` e adicione o plugin **reels**. A execução de código precisa estar ligada. No final do onboarding, baixe o `reels-perfil.json` e anexe em cada conversa nova do chat.

**Codex, Cursor e Antigravity.** Dentro da sua pasta de trabalho, no Mac ou no Linux:

```
git clone --depth 1 https://github.com/daniellins/reels-kit.git ~/.reels-skills
mkdir -p .agents/skills
cp -R ~/.reels-skills/skills/* .agents/skills/
```

No Windows (PowerShell):

```
git clone --depth 1 https://github.com/daniellins/reels-kit.git "$HOME\.reels-skills"
New-Item -ItemType Directory -Force .agents\skills
Copy-Item -Recurse -Force "$HOME\.reels-skills\skills\*" .agents\skills\
```

No **GitHub Copilot**, troque `.agents` por `.github`. Copie sempre as três skills juntas. No lugar de `/reels:reels-roteiro`, escreva `$reels-roteiro` no Codex e `/reels-roteiro` nos outros.

## Se algo der errado

| O que aconteceu | O que fazer |
|---|---|
| `/reels:` não aparece no Claude Code | feche e abra o Claude Code; confira com `claude plugin list` |
| O repositório não foi encontrado na instalação | confira o nome, `daniellins/reels-kit`, e se a rede não bloqueia o GitHub |
| Ele diz que o onboarding está incompleto | é a proteção funcionando: responda às perguntas que faltam |
| Ele não acha o perfil | abra o Claude Code dentro da pasta `meus-reels` |
| Falta um programa | `/reels:reels-preparar Vê o que está pendente e resolve.` |
| A instalação parou no meio | rode de novo: o que já foi baixado é aproveitado. Rede de empresa pode bloquear: tente outra |
| O título parece cortado no player | maximize a janela: a barra do player cobre o topo do vídeo |
| O vídeo saiu com a imagem espelhada | *"A imagem está espelhada. Desfaz."* |
| Uma frase ficou cortada | diga o segundo e a palavra que faltou |
| Fechei no meio | abra a pasta e peça: *"Continua a peça AAAA-MM-DD-nome de onde parou."* |

Os originais em `gravacao/` nunca são alterados. Dá para refazer a edição quantas vezes quiser.

## Folha rápida

```
cd meus-reels
claude

/reels:reels-roteiro Me dá pautas para esta semana.
      escolha a pauta → aprove o roteiro → grave 2 a 3 vezes
      originais em pecas/AAAA-MM-DD-nome/gravacao/

/reels:reels-edicao A gravação da peça AAAA-MM-DD-nome está pronta. Edita para mim.
      aprove o plano → assista à prévia com som → aponte por segundo → final e capa

publique → traga os números
```
