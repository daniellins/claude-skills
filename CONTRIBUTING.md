# Como contribuir

Obrigado pelo interesse. Relatos de uso são tão úteis quanto código, principalmente no Windows e no Linux, onde a edição completa ainda não foi testada.

## Relatar um problema ou sugerir algo

Abra uma [issue](https://github.com/daniellins/reels-kit/issues/new/choose). Antes de colar mensagens de erro ou imagens, **retire chaves de acesso, dados pessoais e o conteúdo do seu perfil**.

Encontrou uma falha de segurança? Não abra issue: use o [relato privado](https://github.com/daniellins/reels-kit/security/advisories/new).

## Propor uma mudança

Para mudanças grandes, abra uma issue antes, para combinar o caminho. Depois:

1. Faça um fork e crie um branch.
2. Teste o plugin a partir da sua cópia: `claude --plugin-dir .`.
3. Rode as conferências:

   ```bash
   python3 -m unittest discover -s testes
   python3 ferramentas/verificar_repo.py
   ```

4. Abra o pull request dizendo o que mudou, por quê e como você testou. Se mudar o visual, inclua uma imagem.

## Regras do repositório

- **Nada pessoal.** Nenhum nome, marca, cor, voz ou dado de uma pessoa real dentro das skills. O que é de quem usa vem do onboarding.
- **Português claro,** com acentuação completa, para quem não é técnico.
- **Afirmação sobre plataforma tem fonte e data.**
- **Cópias iguais.** `perfil.py` e o roteiro de exemplo existem nas duas skills e precisam ser idênticos.
- **Manuais juntos.** Todo comando que estiver em `docs/index.html` precisa estar em `docs/manual.md`, e o contrário também.
- **README em três idiomas.** `README.md` (inglês), `README.pt-BR.md` e `README.es.md` dizem a mesma coisa. Mudou um, mude os outros.
- **Material de terceiros** só entra com licença compatível e registro em `LICENCAS.md`.

O `verificar_repo.py` confere boa parte disso. Ele também procura termos pessoais listados em `ferramentas/termos-privados.txt`, um por linha. Esse arquivo é local e não vai para o repositório.

## Onde fica cada coisa

| Pasta | Conteúdo |
|---|---|
| `skills/<skill>/SKILL.md` | as instruções que o Claude segue |
| `.../references/` | detalhes lidos só quando a etapa pede |
| `.../scripts/` | o que é medido ou gerado por código |
| `.../assets/` | modelos, fontes, sons e cenas |
| `.../evals/` | pedidos de teste, com o comportamento esperado |

Ao contribuir, você concorda em licenciar a sua contribuição em [MIT](LICENSE).
