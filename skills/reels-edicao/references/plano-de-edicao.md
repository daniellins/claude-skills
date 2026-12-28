# Plano de edição (plano.json)

```json
{
  "animacao": "padrao",
  "titulo": {"linhas": ["Seu vídeo sai", "[embaçado]?"], "selo": "", "segundos": 3.0},
  "trilha": "calma",
  "fecho": "cartao",
  "palavras_destaque": ["gordura", "pano"],
  "grafia": {"quinze": "15"},
  "planos": [
    {"bloco": "gancho", "estado": "A", "zoom": 1.0},
    {"bloco": "gancho", "em": "Calma", "estado": "A", "zoom": 1.12},
    {"bloco": "causa", "estado": "B", "fonte": {"tipo": "broll", "arquivo": "broll/causa-lente.mp4", "ini": 2.0}},
    {"bloco": "passos", "estado": "C", "fonte": {"tipo": "cena", "cena": "passos", "dados": {"itens": [{"texto": "Pano seco", "em": "pano"}]}}}
  ]
}
```

| Campo do plano | O que faz |
|---|---|
| `bloco` | id do bloco no roteiro. O 1º plano do bloco começa junto com ele |
| `em` | palavra ou trecho falado em que o plano entra. Obrigatório do 2º plano do bloco em diante |
| `ajuste` | adianta ou atrasa em segundos (`-0.2`) |
| `estado` | **A** rosto cheio, **B** imagem em cima e rosto embaixo, **C** só imagem |
| `zoom` | aproximação do rosto, de 1.0 a cerca de 1.25 |
| `alternar` | `false` desliga a troca automática de zoom nas emendas |
| `sobre` | motions por cima do rosto, só em A: `[{"cena": "destaque", "em": "palavra", "segundos": 2.5, "dados": {}}]` |
| `fonte` | obrigatória em B e C: `cena`, `broll` ou `documento` |
| `provisoria` | posta pelo rascunho em cena que só guarda lugar. O vídeo final não sai com ela: troque a cena, ou apague a linha se a cena pronta for a melhor escolha |

`animacao` no topo é o estilo das cenas: `padrao`, `3d-simples` ou `3d-premium`. Grave com `estilo.py`, depois de perguntar (`references/estilos-de-animacao.md`).

Em `fonte`: `ini` é o segundo inicial do vídeo de apoio; `foco` é o ponto de interesse, `[x, y]` de 0 a 1; `credito` troca o texto do crédito registrado; `grifosEm` diz em que palavra cada trecho do documento é marcado. No topo do plano, `"fundo_trocado": true` usa o resultado do `fundo.py`, e `trilha` também aceita o caminho de um arquivo da peça (música própria, licenciada ou gerada).

## Ritmo
- Abra em A. O título já está na tela no quadro 0 e some antes da primeira imagem.
- Troca a cada 2 a 3 s nos primeiros 10 s, e a cada 2 a 5 s depois. O mínimo é 0,6 s, e na prática 1,2 s.
- Cada troca tem motivo: muda o assunto, mostra o que foi dito ou dá ênfase. Imagem que só enfeita, tire.
- A imagem entra **na palavra** que ela ilustra, não no começo da frase.
- Onde há emenda de fala, prefira trocar de plano no mesmo ponto. O `montar.py` já encosta a troca na emenda próxima e alterna o zoom nas que sobram.
- Volte ao rosto nas frases de opinião, emoção e CTA.
- Nada de transição enfeitada. Corte seco.

## Imagem certa para cada momento
Vale para os três estilos de animação. A tabela que liga a fala à forma está em `references/qualidade.md`.

1. **Existe a coisa real?** O lugar, o objeto, a tela, a reportagem, a página da pesquisa. Se cabe na fala, ela entra, sozinha ou combinada com motion.
2. **A fala cita uma fonte?** Mostre o documento com o trecho grifado na palavra: `{"tipo": "documento", "arquivo": "broll/prova-doc.png", "grifosEm": ["gordura", "a luz se espalha"]}`, uma âncora por trecho.
3. **É ação, causa ou ideia abstrata?** Cena própria (TSX), com a ação acontecendo.
4. **O texto é o conteúdo?** Lista, número, citação: cena pronta ou desenhada.
5. Banco de imagem genérico (pessoa sorrindo no computador) quase nunca ajuda.

Texto da tela rotula o que a fala explica. Até 7 palavras por item.

## Destaques
`palavras_destaque` ganham a cor da marca na legenda. Uma a cada 1 ou 2 frases: se tudo é destaque, nada é.

## Números e siglas na legenda
A fala do roteiro vai por extenso, porque é para ler em voz alta. Na tela, algarismo se lê mais rápido. `grafia` troca só o que aparece na legenda, sem mexer no tempo nem nas âncoras: `{"sub-doze": "sub-12", "quinze": "15", "dois a um": "2 a 1", "i á": "IA"}`. Passe pelas falas e preencha idade, placar, valor, porcentagem, data e sigla. Deixe por extenso o "um" que é artigo e o número que faz parte de uma expressão ("mil vezes melhor").
