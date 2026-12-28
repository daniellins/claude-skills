---
name: reels-edicao
description: "Edita Reels, Shorts e TikToks verticais de ponta a ponta: recebe o roteiro aprovado e a gravação da pessoa falando e devolve o MP4 final 1080x1920 com capa. Escolhe os melhores takes, corta erros e pausas, põe legendas, cria cenas de motion na marca de quem usa, busca imagens e vídeos com crédito, troca o fundo (opcional), compõe trilha, mixa, mede o resultado e corrige. Use quando a pessoa mandar uma gravação para editar, cortar, legendar ou montar, pedir motion, b-roll, capa, trilha ou troca de fundo num vídeo curto falado, ou corrigir corte, legenda, imagem ou som de um Reel. NÃO use para criar pauta ou roteiro (use reels-roteiro) nem para vídeo longo ou horizontal."
---

# Reels: da gravação ao vídeo pronto

Recebe `roteiro.json` e os vídeos em `gravacao/`. Entrega `saida/<slug>.mp4`, `saida/capa.jpg`, a legenda do post e um relatório de conferência. Tudo roda no computador da pessoa, com ffmpeg, Python e Remotion. Serviços externos (Pexels, ElevenLabs, fal.ai, Codex) são opcionais.

`<skill>` é a pasta deste arquivo e `<peca>` é a pasta da peça.

## 0. Portões

1. **Perfil:** `python3 <skill>/scripts/perfil.py checar --skill edicao`. Saiu com 1? Faça o onboarding de `references/onboarding.md` antes de qualquer edição, mesmo com pressa. Não preencha por suposição.
2. **Computador:** `python3 <skill>/scripts/ambiente.py`. Se houver pendência, siga a skill `reels-preparar`: explica, pede autorização, instala e testa. O script informa qual Python usar: chame-o de `<py>` nas etapas abaixo.
3. **Material:** `references/receber-material.md`. Sem vídeo em `gravacao/`, diga a pasta exata onde a pessoa deve colocar. Sem `roteiro.json`, monte um a partir do texto da pessoa ou da transcrição e peça que ela confirme.

Leia também o `aprendizados.md` ao lado do perfil.

## 1. Fala

```
<py> <skill>/scripts/transcrever.py <peca>     tempo de cada palavra
<py> <skill>/scripts/alinhar.py <peca>         melhor leitura de cada bloco
<py> <skill>/scripts/cortar.py <peca>          cortes, pausas, velocidade, recorte 9:16
```

- Leia a tabela do `alinhar.py`. Bloco com nota abaixo de 85: compare o que foi ouvido com o roteiro. Pode ser improviso bom (atualize o roteiro, com a pessoa) ou erro (use outra leitura em `selecao.json`, ou peça para regravar **só aquela frase**).
- Leia as divergências do `cortar.py`. A legenda usa a grafia do roteiro, então o que a pessoa disse diferente precisa ser corrigido no roteiro.
- **Sem rosto** (só voz, ou voz sintética)? Comece por `narrar.py`: `references/narracao-e-capcut.md`.
- Quer uma leitura do olhar, do gesto e do tom antes de editar? `<py> <skill>/scripts/presenca.py <video> <pasta de saída>`. Mede e aponta; não dá nota.
- Quer trocar o fundo? `fundo.py`, sempre com `--teste` antes (`references/problemas.md`).

## 2. Plano

1. `<py> <skill>/scripts/planejar.py <peca>` cria o `plano.json`, um rascunho.
2. **Estilo de animação.** O Reel tem motion? `<py> <skill>/scripts/estilo.py <peca>` diz se a pessoa já escolheu. Se não, pergunte antes de criar as cenas: **padrão, 3D simples ou 3D premium**, com a sua sugestão para este Reel, o motivo e o tempo de cada um. Grave com `--usar`, e com `--sempre` só se ela quiser o mesmo em todos. Como sugerir: `references/estilos-de-animacao.md`.
3. **Edite o plano.** O rascunho só garante que nada quebra. Siga `references/plano-de-edicao.md` para ritmo e âncoras, `references/motions.md` para as cenas (inclua ao menos uma **cena própria** no momento mais importante) e `references/broll-e-direitos.md` para imagens reais.
4. `<py> <skill>/scripts/montar.py <peca> --tabela` mostra os tempos sem gerar vídeo.

**Parada 1:** mostre a tabela em linguagem comum (o que aparece em cada momento) e as imagens escolhidas com a origem. Siga se a pessoa aprovar, ou direto se `regras.aprovacao` dispensar.

## 3. Montagem e conferência

```
<py> <skill>/scripts/montar.py <peca> --previa
<py> <skill>/scripts/verificar.py <peca>
```

1. Abra `saida/folha-de-contato.jpg` e **olhe quadro a quadro:** rosto cortado, texto sobre o rosto, cena vazia, imagem que não combina com a fala, crédito ausente.
2. Leia todas as legendas em `saida/relatorio.md`.
3. Corrija e refaça até não restar `FALHA`. Cada item `atenção` e `ler` precisa de uma decisão sua.
4. Problemas e soluções: `references/problemas.md`.

**Parada 2:** entregue a prévia. Diga o que mediu e o que não pode julgar: você não assiste nem ouve. Peça que a pessoa assista **com som** e aponte por segundo.

## 4. Final e capa

```
<py> <skill>/scripts/montar.py <peca>
<py> <skill>/scripts/verificar.py <peca>
<py> <skill>/scripts/capa.py <peca> --candidatos
<py> <skill>/scripts/capa.py <peca> --em <segundo> [--topo broll/imagem.jpg --credito "..."]
```

Confira a capa também no recorte da grade (`capa-grade.jpg`). Entregue o MP4, a `capa.jpg` e o texto de `legenda.txt`, com as fontes e os créditos das imagens usadas. Lembre os rótulos (IA, publicidade), se houver. **Você não publica:** quem publica é a pessoa.

A pessoa prefere terminar no CapCut? `<py> <skill>/scripts/capcut.py <peca> --nome "Nome v1"` cria o projeto com trilhas separadas (`references/narracao-e-capcut.md`).

Se ela corrigiu algo que vale para as próximas peças, registre em `aprendizados.md`.

## Regras que valem sempre

- **Fique na pasta de trabalho.** Não procure vídeo, marca ou dado da pessoa em outras pastas do computador. Faltou algo? Pergunte onde está.
- **Nunca altere nem apague os originais** de `gravacao/`. O que é gerado fica em `trabalho/` e `saida/`.
- **Nunca mude o sentido da fala** com corte ou emenda. Não junte metades de frases diferentes para criar uma que não foi dita.
- **Só edite gravação de quem autorizou.** Nada de trocar rosto, corpo, voz ou lugar para enganar. Trocar o fundo por cenário neutro pode; simular presença num lugar ou evento real, não.
- **Toda imagem tem origem registrada** em `broll/creditos.json`; `montar.py` recusa a que não tem.
- **Imagem realista feita com IA** precisa de aviso no post. Prefira imagem real ou cena desenhada.
- **Nada importante nos 20% de baixo da tela** (y acima de 1536) nem colado na direita.
- **Diga o custo antes** de refazer: trocar texto ou imagem leva poucos minutos; trocar o fundo pode levar mais de uma hora.
- Serviço pago ou envio da gravação para a internet, só com autorização para aquele caso.

## Referências

| Arquivo | Quando ler |
|---|---|
| `references/onboarding.md` | perfil ausente ou incompleto |
| `references/receber-material.md` | ao receber gravação ou roteiro |
| `references/plano-de-edicao.md` | ao editar o `plano.json` |
| `references/estilos-de-animacao.md` | antes de criar cenas: padrão, 3D simples ou 3D premium |
| `references/motions.md` | ao criar ou ajustar cenas |
| `references/3d-realista.md` | antes de qualquer cena 3D com objeto, lugar ou pessoa em ação |
| `references/broll-e-direitos.md` | ao buscar imagem, vídeo ou print |
| `references/narracao-e-capcut.md` | reel sem rosto, voz sintética, terminar no CapCut |
| `references/25d-depth-system.md` | antes de qualquer cena 2.5D |
| `references/25d-camera-and-motion.md` | câmera virtual e movimento |
| `references/25d-text-and-reveals.md` | texto de impacto e revelações |
| `references/25d-game-techniques.md` | isométrico, Mode 7, raycasting, sprites |
| `references/problemas.md` | quando algo falha ou a pessoa reclama |
| `assets/exemplo/` | roteiro, plano e cena própria (`cenas/lente.tsx` e, em 3D, `cenas/lente3d.tsx`) fictícios completos |
