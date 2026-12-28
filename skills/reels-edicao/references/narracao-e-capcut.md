# Reel sem rosto e CapCut

## Reel narrado
A voz conduz e a tela inteira é cena ou imagem. Do `transcrever.py` em diante, o processo é o mesmo.

```
<py> <skill>/scripts/narrar.py <peca> --audio voz.m4a [--limpar]     a pessoa gravou a voz: o melhor resultado
<py> <skill>/scripts/narrar.py <peca> --voz eleven --pago-ok         voz do ElevenLabs
<py> <skill>/scripts/narrar.py <peca> --voz say                      voz do Mac, só para testar os tempos
```

- O texto vem das falas do `roteiro.json`. Escreva para o ouvido: frase curta, número por extenso, sigla como se fala.
- Todos os planos são `"estado": "C"`. Sem rosto para voltar, a imagem precisa carregar a história: prefira um cenário que se transforma (`references/motions.md`, cena própria) a uma pilha de cartões.
- Voz clonada só da própria pessoa, ou de quem autorizou por escrito. Avise na legenda do post que a voz é sintética.
- A capa sai de um quadro do vídeo pronto. Monte antes de rodar `capa.py`.

## Terminar no CapCut
Instale com `ambiente.py --instalar --capcut`. Depois de `montar.py`:

```
<py> <skill>/scripts/capcut.py <peca> --nome "Lente suja v1"
```

- Rosto, cenas, motions, legenda, título e som vão em trilhas separadas. O projeto aparece na tela inicial do CapCut: feche e abra o programa se não aparecer.
- Use **nome novo a cada versão**. Nunca grave por cima de um projeto que a pessoa já editou.
- A legenda já vai no projeto. Se ela quiser as legendas automáticas do CapCut, apague a trilha antes.
- Efeitos pagos e exportação são com a pessoa. Atualização do CapCut pode mudar o formato: se a linha do tempo abrir vazia, entregue o MP4.
