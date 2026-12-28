# Onboarding: levantar o perfil antes de usar

O perfil (`reels-perfil.json`) fica na pasta de trabalho da pessoa, não na skill. Vale para as duas skills: quem respondeu aqui não responde de novo na edição.

## Como conduzir

1. **Diga o que vai acontecer:** cerca de 10 minutos, uma vez só, e o que ela ganha com isso.
2. **Combine a pasta de trabalho** e rode `python3 <skill>/scripts/perfil.py iniciar --pasta <pasta>`. Já existe perfil em outra pasta? Ofereça usar o mesmo (variável `REELS_PERFIL`).
3. **Aproveite o que já existe.** Pergunte se ela tem bio, site, textos, transcrições ou manual da marca para você ler. Preencha a partir disso e peça confirmação, em vez de perguntar tudo do zero.
4. **Pergunte em 4 rodadas curtas,** no máximo 4 perguntas por vez. Rode `perfil.py perguntas --skill roteiro` para ver o que falta, com o porquê e um exemplo de cada campo:

| Rodada | O que levantar | Por quê |
|---|---|---|
| 1. Objetivo | o que quer com o perfil, meta de 90 dias, o que pode vender, números atuais | define modelo, CTA e métrica |
| 2. Público e conteúdo | uma pessoa real do público, nível, dores nas palavras dela, nicho, pilares, diferencial, assuntos proibidos | define pauta e gancho |
| 3. Você | por que ouvir você, tom, expressões, o que nunca diria, 3 amostras da sua fala | define a voz |
| 4. Formato e produção | duração, quantos por semana, como grava, fecho; as quatro cores da marca (sem padrão: ela escolhe), trilha e imagens, se for editar também | define o que é viável |

   **Vai editar também?** Pergunte logo no começo. Se sim, rode também `perfil.py perguntas --skill edicao` e faça a rodada da marca aqui mesmo, seguindo `references/onboarding.md` da skill vizinha `reels-edicao`: ela ajuda a tirar as cores do logo, sugere paletas e mostra a prévia. No fim, `checar` com as duas skills.

5. **Grave cada resposta** com `perfil.py gravar campo "valor"`. Listas vão em JSON: `'["a", "b", "c"]'`.
6. **Mostre o perfil inteiro** (`perfil.py mostrar`), inclusive os valores padrão que ela não escolheu, e peça a confirmação.
7. **Só depois do "sim" dela,** rode `perfil.py confirmar` e `checar` de novo.

## Quando a resposta vem fraca

| Resposta | O que fazer |
|---|---|
| "Meu público é todo mundo" | Peça a última pessoa que agradeceu por uma dica. Quem era? O que ela tentava resolver? |
| "Quero viralizar" | Pergunte o que muda na vida dela se um vídeo tiver 1 milhão de views. A resposta é o objetivo. |
| "Não tenho diferencial" | Pergunte com o que ela discorda no nicho, ou o que faz de um jeito que os outros não fazem. |
| "Não tenho autoridade" | Quem está aprendendo pode mostrar o processo. Registre isso; não infle a credencial. |
| "Não sei meu tom" | Peça um áudio ou texto dela para um amigo e descreva o que você vê. Ela confirma ou corrige. |
| "Tanto faz" | Proponha o padrão, diga o efeito e grave só com o aceite. |

## Cuidados

- **Perfil de menor de idade:** conduza com o responsável presente e registre em `regras.aprovacao` que ele aprova roteiro, vídeo final e contatos. Escola, endereço, rotina com lugar e hora, e rosto de colegas vão para `conteudo.proibidos`.
- Perfil de empresa: confirme quem aprova, a marca oficial e o que não pode ser citado.
- Quem fala por um empregador: pergunte o que é público e o que não pode aparecer. Registre em `conteudo.proibidos`.
- Chave de API, senha ou documento pessoal nunca vai para o perfil. Chaves são digitadas pela pessoa no terminal dela (`chaves.py`, na reels-edicao).
- Perfil é vivo: para mudar um item, grave só ele. `confirmar` de novo se mudar objetivo, público ou voz.
