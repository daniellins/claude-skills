# Receber o material

## A pasta da peça
```
pecas/AAAA-MM-DD-slug/
  roteiro.json     da reels-roteiro
  gravacao/        vídeos originais, qualquer nome, em ordem de gravação
  broll/           imagens de apoio e creditos.json
  cenas/           cenas próprias, em TSX (Remotion) ou HTML (opcional)
  plano.json       o que aparece em cada momento
  trabalho/        arquivos intermediários (pode apagar)
  saida/           vídeo, capa, relatório
```

## Conferir a gravação
- `<py> <skill>/scripts/medir_gravacao.py <video>` mostra resolução, HDR, luz, enquadramento e volume, com o que ajustar. É alerta, não nota.
- Problema sério (rosto escuro, voz estourada, horizontal)? Avise **antes** de editar. Regravar costuma custar menos que remendar.
- Pergunte se a pessoa gostou da própria aparência e do tom na gravação. Editar tudo para depois regravar é o erro mais caro.
- Vídeo vindo de aplicativo de mensagem perde qualidade. Peça o original.
- Imagem espelhada (texto da roupa ao contrário): `cortar.py --espelhar`.

## Só voz, sem vídeo
Rode `narrar.py --audio` em vez de copiar o arquivo para `gravacao/`. Veja `references/narracao-e-capcut.md`.

## Sem roteiro.json
1. Coloque a gravação em `gravacao/`. O alinhamento precisa do roteiro, então escreva um: pergunte pelo texto; se não houver, transcreva.
2. Para transcrever sem roteiro, crie a peça com `roteiro.json` copiado de `assets/exemplo/roteiro.json`, com um bloco só, rode `transcrever.py` e leia `trabalho/tomadas/*.json`.
3. Divida a fala em blocos com `id`, escolha A, B ou C para cada um e corrija a grafia de nomes e siglas. Peça a confirmação da pessoa: a legenda sai desse texto.
4. Fato ou número dito na gravação sem fonte: pergunte antes de destacar na tela.

## Fala de improviso
Funciona, desde que o roteiro seja refeito a partir da melhor leitura. Mantenha as palavras dela, tire vícios de linguagem e repetição.
