# Qualidade do motion

**A qualidade é fixa. A forma é livre.** Desenho, foto, vídeo, documento, texto, muito ou pouco movimento: isso sai do conteúdo e da marca, e muda de um Reel para o outro. O acabamento não muda. A primeira versão que a pessoa vê já precisa ser a versão caprichada, sem ela ter de pedir "deixa mais profissional".

Nada aqui é receita de estilo. Uma frase forte num fundo limpo pode ser a melhor cena do vídeo, desde que seja escolha, e não o que sobrou por falta de ideia.

## Escolha a forma pelo que a fala pede

| A fala... | Costuma funcionar |
|---|---|
| cita pesquisa, notícia, lei, contrato, post | o **documento real**, com o trecho grifado na hora em que é dito |
| fala de um lugar, pessoa pública, produto, tela, fato que tem registro | **foto ou vídeo real**, com crédito; marca ou rótulo por cima se ajudar a achar o detalhe |
| descreve uma ação, uma transformação, uma causa e efeito | a **ação desenhada**, ou filmada pela própria pessoa |
| explica algo que não se vê: fluxo, risco, relação, escala | uma **imagem concreta** da ideia, que muda enquanto ela explica |
| dá um número | o número **com a grandeza à vista**: o que enche, cresce, sobra ou falta |
| enumera coisas curtas, para a pessoa anotar | lista ou passos, prontos ou desenhados |
| opina, confessa, convida | o **rosto**. Sem motion |

**O roteiro manda na tela.** O tempo de rosto, de tela dividida e de imagem cheia sai do que cada trecho precisa causar, do objetivo do vídeo e do momento do perfil, nunca da animação que ficou bonita: `references/plano-de-edicao.md`.

Misture. Vídeo só com desenho cansa, e vídeo só com banco de imagem não tem voz própria. Para cada bloco pergunte primeiro: **existe a coisa real para mostrar?** Se existe e cabe, ela entra, sozinha ou junto com o motion. Se não existe, desenhe. Nem todo Reel precisa dos dois.

## Antes do código: a folha da cena
Uma linha por momento forte da fala. Leva um minuto e decide quase tudo.

| Palavra | O que a pessoa vê acontecer | Onde a câmera está |
|---|---|---|
| bolso | o celular cai no bolso e levanta poeira | aberta |
| mão | os dedos fecham e a lente embaça | chega na lente |

Se a coluna do meio só tem "aparece o texto", falta ideia: qual objeto faz isso na vida real?

## O que separa a versão simples da versão pronta

| Simples | Pronta |
|---|---|
| ícone de traço fino com a palavra embaixo, dentro de um cartão | o objeto em si, com partes, material, luz e sombra |
| duas ou três ideias pequenas dividindo a tela | uma ideia de cada vez, ocupando o quadro |
| o elemento entra por fade e fica parado | cada parte entra do seu jeito, e algo reage a cada palavra |
| câmera parada do começo ao fim | a câmera vai ao que está sendo dito, ou o mundo anda |
| título sozinho na tela, esperando | a cena já começa com o que interessa à vista |
| fundo liso ou grade parada | ambiente com profundidade e algum movimento lento |
| a tela escreve o que a voz diz | a tela mostra; o texto só dá nome, em até dois níveis |

## Acabamento: vale para toda forma
- **Desenho:** silhueta reconhecível sem o texto. Volume (`Volume`), sombra de contato (`Sombra`), detalhe de fabricação: costura, parafuso, reflexo, dobra. Mão, pano, papel e folha têm curva, não retângulo.
- **Movimento:** antecipação, ação, acomodação. Objetos diferentes têm pesos e tempos diferentes. Nada para de vez: `vento` dá a respiração.
- **Foto e vídeo:** boa resolução, enquadrados para o vertical, com aproximação ou deslize com destino. Cor coerente com o resto. Corte antes de a imagem cansar.
- **Documento:** a página entra inteira, para a pessoa reconhecer o que é. A câmera chega ao trecho e o marca-texto passa **na palavra falada**.
- **Texto e lista:** hierarquia clara, um destaque, ritmo na fala, algo acontecendo junto. Lista também merece cenário.
- **Duas opções lado a lado:** quando a segunda entra, a câmera volta ao plano aberto e fica. Câmera aproximada corta uma delas.
- **Pessoa pública citada numa crítica:** a foto entra como citação, com crédito e data. Quem reage é o número ou a ideia: nada de rosto cinza, escurecido ou com seta vermelha.
- **Quadro parado:** pause em qualquer instante. Tem que parecer um cartaz, não um erro: nada cortado, sobreposto, vazio ou desalinhado.

## A segunda passada é sua, não da pessoa
1. Tire a tira: `motion.py --amostra ... --tira 8 --dur 5`, com `--alto` no plano C. Olhe **com os olhos de quem vai publicar**.
2. Responda: dá para entender sem som? Os quadros são diferentes entre si? Algo cobre o título? Há mão solta, objeto torto, buraco vazio, cena parada? Está à altura do melhor Reel que você já viu sobre isso?
3. **Escreva os três pontos mais fracos e conserte.** Toda primeira versão tem três. Faça isso antes da Parada 1, sem esperar pedido.
4. Só então mostre.

O `montar.py --tabela` lê a composição do vídeo e pergunta quando algo parece esquecido: só texto, nenhum material real, fonte citada sem documento. São perguntas, não proibições. Se a escolha foi consciente, siga.

Há dois exemplos completos, diferentes de propósito: a mesma qualidade com outra forma.

- `assets/exemplo-fotos/cenas/`: `risco.tsx` (piscina, calçada e ônibus, um cenário por verbo), `solucao.tsx` (uma foto vira três) e `porque.tsx` (um cabo solta, dois seguram). Um fio costura as três.
- `assets/exemplo/cenas/`: `suja.tsx` (três lugares, uma câmera), `passos.tsx` (três passos numa ação só), `compare.tsx` (antes e depois na mesma imagem) e `lente.tsx` (mergulho no detalhe).

Estude **como** foram feitas. O tema, o objeto e a composição do seu Reel são outros: não repita o celular, a divisa, o fio nem a ordem delas.
