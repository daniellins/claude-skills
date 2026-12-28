# Onboarding para editar

O perfil (`reels-perfil.json`) fica na pasta de trabalho da pessoa e é o mesmo da `reels-roteiro`. Se ela já respondeu lá, faltam só os campos de marca e produção.

1. Diga que são cerca de 5 minutos, uma vez só, e que servem para o vídeo sair com a cara dela.
2. Combine a pasta de trabalho e rode `python3 <skill>/scripts/perfil.py iniciar --pasta <pasta>` se ainda não houver perfil.
3. Rode `perfil.py perguntas --skill edicao` e pergunte em rodadas de até 4 itens, com o porquê e um exemplo.
4. Peça o que existir de marca: cores em hexadecimal, arquivo de fonte, foto de rosto para o cartão final, um vídeo em que ela gosta da edição. Copie para `marca/`.
   - **As quatro cores são escolha dela e não têm padrão:** fundo, texto, destaque e texto em cima do destaque. Sem elas, a edição não começa. Nunca preencha por conta própria.
   - Tem logo, manual ou print do perfil? `<py> <skill>/scripts/cores.py extrair logo.png` lista as cores.
   - Só tem uma cor, ou nenhuma? Pergunte qual cor ela associa ao trabalho dela e rode `<py> <skill>/scripts/cores.py sugerir "#RRGGBB"`: saem três paletas (fundo escuro, claro e colorido).
   - **Mostre antes de gravar:** `cores.py previa` desenha título, legenda, lista e selo com cada paleta. Ela escolhe olhando, não pelo código.
   - `perfil.py checar` recusa par de cores sem contraste. Ainda não há `<py>`? Rode a skill `reels-preparar` primeiro.
5. Pergunte de onde podem vir imagens (`producao.broll`):

| Valor | Significa |
|---|---|
| `arquivo` | fotos e vídeos da própria pessoa |
| `commons` | Wikimedia Commons, licença livre com crédito, sem chave |
| `pexels` | banco gratuito, exige chave dela (`chaves.py`) |
| `web` | outros sites, só com autorização ou como citação, caso a caso |

6. Pergunte se ela quer um **estilo de animação** fixo (`producao.animacao`): `padrao`, `3d-simples`, `3d-premium` ou `perguntar`. Explique em uma frase cada (`references/estilos-de-animacao.md`) e recomende `perguntar` a quem está começando: a cada Reel com motion você sugere o melhor.
7. Grave (`perfil.py gravar campo "valor"`), mostre tudo (`mostrar`), inclusive os padrões que ela não escolheu, e só depois do "sim" rode `confirmar`.

Chave de API nunca entra no perfil, no roteiro nem na conversa: a pessoa a digita num terminal dela, com `python3 <skill>/scripts/chaves.py definir NOME`.
