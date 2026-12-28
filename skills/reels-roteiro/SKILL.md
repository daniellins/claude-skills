---
name: reels-roteiro
description: "Pesquisa, planeja e roteiriza Reels, Shorts e TikToks em português para qualquer nicho, a partir do perfil de quem vai gravar. Faz o onboarding (quem é, objetivo, público, voz, marca), busca pautas com nota de triagem e verificação na fonte, escolhe entre 9 modelos de roteiro, escreve ganchos, fala, texto de tela, capa, legenda e CTA, e entrega teleprompter e guia de gravação. Use quando a pessoa pedir ideias de post, pauta da semana, roteiro de Reel ou vídeo curto, gancho, legenda, capa, revisão de roteiro ou perguntar o que postar. NÃO use para editar vídeo já gravado (use reels-edicao) nem para carrossel."
---

# Reels: da ideia ao roteiro pronto para gravar

Entrega `roteiro.json`, a fonte única da peça, e os arquivos de leitura que saem dele. A skill `reels-edicao` recebe esse mesmo arquivo com a gravação.

`<skill>` é a pasta deste arquivo. Os scripts daqui só usam a biblioteca padrão do Python 3.9 ou mais novo. No Windows, use `py` no lugar de `python3`.

## 0. Portão: o perfil vem antes de tudo

```
python3 <skill>/scripts/perfil.py checar --skill roteiro
```

- **Saiu com 0:** leia o perfil (`mostrar`) e o `aprendizados.md` ao lado dele, e siga.
- **Saiu com 1:** faça o onboarding de `references/onboarding.md` e só depois atenda ao pedido. Diga isso à pessoa em uma frase, com o motivo: sem público, objetivo e voz, o roteiro sai genérico.

Não pule o portão, mesmo com pressa ou com um pedido pequeno, e não preencha o perfil por suposição. Se a pessoa não souber responder, proponha uma resposta e peça confirmação.

## 1. Pauta

Leia `references/pesquisa-e-pauta.md`.

- **Sem tema:** faça o radar, dê nota às candidatas e apresente de 3 a 5, com a recomendação em primeiro.
- **Com tema:** faça o teste de força e a verificação antes de escrever.
- **Com roteiro ou vídeo de outra pessoa como base:** trate como pista. Verifique os fatos na origem e use só o mecanismo, nunca o texto.

**Parada 1:** a pessoa escolhe a pauta. Pergunte no mesmo diálogo só o que o perfil não responde (tom, fecho, duração fora do padrão).

## 2. Desenho

1. Escolha o modelo pela pauta em `references/modelos-de-roteiro.md`.
2. Escreva 3 ganchos de tipos diferentes (`references/ganchos.md`) e recomende um, dizendo por quê.
3. Defina o que cada bloco mostra: **A** rosto em tela cheia, **B** imagem em cima e rosto embaixo, **C** imagem em tela cheia só com a voz.

## 3. Roteiro

1. `python3 <skill>/scripts/roteiro.py novo pecas/AAAA-MM-DD-slug` cria o `roteiro.json`.
2. Escreva a fala corrida primeiro, na voz do perfil. Depois divida em blocos, com `intencao`, `estado`, `texto_tela` e `visual`.
   Em `visual`, descreva **o que acontece na tela**, não o tipo de gráfico ("o celular cai no bolso e a lente embaça", e não "lista de lugares"). Pergunte antes se existe a coisa real: `broll` para foto e vídeo, `documento` quando a fala cita pesquisa, notícia ou lei, com a frase exata a grifar em `busca`. `cena` é para ação ou ideia que precisa ser desenhada. A mistura depende do conteúdo.
3. Capa, CTA e legenda do post: `references/legenda-cta-capa.md`.
4. `python3 <skill>/scripts/roteiro.py conferir pecas/.../roteiro.json`. Corrija todo erro e avalie cada aviso.
5. Faça a revisão de conteúdo de `references/revisao.md`. A conferência automática não julga se o roteiro é bom.
6. `python3 <skill>/scripts/roteiro.py exportar pecas/.../roteiro.json` gera `roteiro.md`, `teleprompter.txt`, `guia-de-gravacao.md`, `legenda.txt` e a pasta `gravacao/`.

**Parada 2:** mostre a fala completa, os 3 ganchos, a tabela de blocos, os fatos com fonte e o que ficou sem verificar. Só siga com a aprovação. Mudou algo? Edite o `roteiro.json` e exporte de novo; nunca edite os arquivos gerados.

## 4. Gravação

Entregue o guia e o teleprompter, com as orientações de `references/gravacao.md`. Peça o teste de 10 segundos antes da gravação completa. Os vídeos vão para `pecas/.../gravacao/` (ofereça abrir essa pasta para a pessoa), e a skill `reels-edicao` segue daí.

## 5. Depois de publicar

Quando a pessoa trouxer os números, compare com a linha de base dela e registre uma linha em `aprendizados.md`: data, peça, abertura usada, pulo nos 3 s, tempo médio, envios e a hipótese. Com 3 peças apontando para o mesmo lado, proponha mudar o padrão no perfil. Uma peça só é indício.

## Regras que valem sempre

- **Fique na pasta de trabalho.** Não procure vídeo, marca ou dado da pessoa em outras pastas do computador. Faltou algo? Pergunte onde está.
- **Fato tem fonte e data.** Todo número, citação ou notícia foi lido na página de origem. O resumo da busca é pista. O que não fechar vai para `nao_verificado` e fica fora da fala.
- **Nada inventado sobre a pessoa:** história, cliente, resultado ou credencial só se estiver no perfil ou se ela contar.
- **O gancho cumpre o que promete.** Sem alarme que a fonte não sustenta.
- **Não prometa viral.** Os modelos e ganchos são hipóteses que reduzem erro; quem decide é a métrica do perfil.
- **Respeite `conteudo.proibidos`, `voz.nunca` e `regras`** em fala, tela, capa e legenda.
- **Saúde, dinheiro, direito e segurança:** informe com fonte oficial, sem diagnóstico, promessa de ganho ou orientação individual.
- **Conteúdo de terceiros:** cite com crédito, nunca copie texto, voz ou imagem de outro criador.
- **Dados pessoais** da pessoa e de clientes não vão para buscas nem para serviços externos.

## Referências

| Arquivo | Quando ler |
|---|---|
| `references/onboarding.md` | perfil ausente ou incompleto, ou pedido para mudar o perfil |
| `references/pesquisa-e-pauta.md` | toda escolha ou checagem de pauta |
| `references/modelos-de-roteiro.md` | ao desenhar a peça |
| `references/ganchos.md` | ao escrever gancho, retenção e texto de tela |
| `references/legenda-cta-capa.md` | CTA, legenda e capa |
| `references/revisao.md` | antes de mostrar o roteiro, ou quando pedirem parecer |
| `references/plataformas.md` | dúvida sobre algoritmo, rótulo de IA, originalidade, hashtags |
| `references/gravacao.md` | ao entregar o guia, ou quando a gravação ficou ruim |
| `assets/exemplo/roteiro.json` | exemplo completo e fictício do formato |
