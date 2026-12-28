# Onboarding para editar

O perfil (`reels-perfil.json`) fica na pasta de trabalho da pessoa e é o mesmo da `reels-roteiro`. Se ela já respondeu lá, faltam só os campos de marca e produção.

1. Diga que são cerca de 5 minutos, uma vez só, e que servem para o vídeo sair com a cara dela.
2. Combine a pasta de trabalho e rode `python3 <skill>/scripts/perfil.py iniciar --pasta <pasta>` se ainda não houver perfil.
3. Rode `perfil.py perguntas --skill edicao` e pergunte em rodadas de até 4 itens, com o porquê e um exemplo.
4. Peça o que existir de marca: cores em hexadecimal, arquivo de fonte, foto de rosto para o cartão final, um vídeo em que ela gosta da edição. Copie para `marca/`.
   - Só tem o logo ou o perfil? Peça um print, sugira as cores e confirme.
   - Confira o contraste: texto claro sobre fundo escuro, ou o contrário. O texto sobre o destaque também precisa ler bem.
5. Pergunte de onde podem vir imagens (`producao.broll`):

| Valor | Significa |
|---|---|
| `arquivo` | fotos e vídeos da própria pessoa |
| `commons` | Wikimedia Commons, licença livre com crédito, sem chave |
| `pexels` | banco gratuito, exige chave dela (`chaves.py`) |
| `web` | outros sites, só com autorização ou como citação, caso a caso |

6. Grave (`perfil.py gravar campo "valor"`), mostre tudo (`mostrar`), inclusive os padrões que ela não escolheu, e só depois do "sim" rode `confirmar`.

Chave de API nunca entra no perfil, no roteiro nem na conversa: a pessoa a digita num terminal dela, com `python3 <skill>/scripts/chaves.py definir NOME`.
