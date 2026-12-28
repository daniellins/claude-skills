# Como contribuir

**Português** · [English](#contributing-in-english)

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

Os testes e o `verificar_repo.py` rodam sozinhos no pull request, em Mac, Windows e Linux. Se for a sua primeira contribuição aqui, eles esperam uma autorização para começar. O pull request só é aceito com tudo passando e depois de revisado.

As skills são instruções e scripts que rodam no computador de quem instala. Por isso, mudança em `SKILL.md`, em `scripts/` ou em instalação de programas passa por uma revisão mais cuidadosa: explique o motivo e prefira pull requests pequenos, com um assunto só.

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

## Contributing in English

Issues and pull requests are welcome in English or Spanish. The skills and the manual are written in Portuguese, so you may propose text in your language and we will adapt it.

- **Problem or idea:** open an [issue](https://github.com/daniellins/reels-kit/issues/new/choose). Remove access keys, personal data and your profile content first.
- **Security flaw:** do not open an issue. Use the [private report](https://github.com/daniellins/reels-kit/security/advisories/new).
- **Large change:** open an issue first so we can agree on the approach.

To send a pull request:

1. Fork the repository and create a branch.
2. Try the plugin from your copy: `claude --plugin-dir .`.
3. Run the checks:

   ```bash
   python3 -m unittest discover -s testes
   python3 ferramentas/verificar_repo.py
   ```

4. Open the pull request saying what changed, why, and how you tested it. Keep it to one subject.

The same checks run automatically on Mac, Windows and Linux. For first-time contributors, they wait for approval before starting. Changes to `SKILL.md`, `scripts/` or anything that installs software get a closer review, because they run on other people's computers.

Main rules:

- No personal data, names, branding, colors or voices of real people inside the skills. Those come from onboarding.
- Any claim about a platform needs a source and a date.
- `perfil.py` and the sample script exist in two skills and must stay identical.
- The three READMEs say the same thing, and so do the two manuals. If you change one, change the others.
- Third-party material needs a compatible license and an entry in `LICENCAS.md`.

By contributing, you agree to license your contribution under [MIT](LICENSE).
