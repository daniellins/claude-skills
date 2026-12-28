# claude-skills

[![testes](https://github.com/daniellins/claude-skills/actions/workflows/testes.yml/badge.svg)](https://github.com/daniellins/claude-skills/actions/workflows/testes.yml)
[![licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)](LICENSE)
[![Agent Skills](https://img.shields.io/badge/formato-Agent%20Skills-6366f1)](https://agentskills.io)

Skills em português para o [Claude Code](https://claude.com/claude-code). Cada uma ensina o Claude a fazer um trabalho completo, com método, ferramentas e conferência, e começa conhecendo quem vai usar.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/img/reel-ia-negocios.png">
  <img src="docs/img/reel-ia-negocios.webp" alt="Quatro trechos de um Reel sobre IA para negócios: gancho com título, documento com a frase grifada, cartões conferidos um a um e chamada final com checklist, sempre com o autor falando e legenda na tela">
</picture>

<sub>Trechos de um Reel publicado em <a href="https://www.instagram.com/eudanielins/">@eudanielins</a>, feito com o processo que deu origem ao plugin <code>reels</code>. As cores são da marca do autor; nos seus vídeos, elas vêm do seu perfil.</sub>

## Plugins

| Plugin | O que faz | Estado | Documentação |
|---|---|---|---|
| [**reels**](plugins/reels) | Leva um vídeo curto do tema ao arquivo pronto: pesquisa, roteiro, edição, legendas, motions e capa | beta | [Manual](https://daniellins.github.io/claude-skills/reels/) · [Detalhes técnicos](plugins/reels/README.md) |

## Começar

No terminal, com o [Claude Code](https://claude.com/claude-code) instalado:

```bash
claude plugin marketplace add daniellins/claude-skills
claude plugin install reels@claude-skills
```

Depois, abra o Claude Code numa pasta para os seus vídeos e peça:

```
/reels:reels-preparar Confere o meu computador e instala o que falta.
```

**Nunca usou o Claude Code?** O [manual ilustrado](https://daniellins.github.io/claude-skills/reels/) começa do zero e vai até o vídeo publicado, para Mac, Windows e Linux. Há também a [versão em texto](docs/reels/manual.md).

**Usa outra ferramenta?** As skills seguem o formato aberto [Agent Skills](https://agentskills.io), lido também por Codex, Cursor, Antigravity e GitHub Copilot. Veja [o que funciona em cada uma](docs/reels/manual.md#usar-fora-do-claude-code).

## Como as skills são feitas

- **O perfil vem primeiro.** Objetivo, público, voz e marca são levantados numa conversa curta antes do primeiro trabalho. Sem isso, a skill não começa.
- **A decisão é da pessoa.** Pauta, roteiro, plano de edição e vídeo final param para aprovação. Serviço pago só roda com autorização.
- **Fato tem fonte.** Número ou afirmação sem fonte e data não entra no roteiro como certeza.
- **O trabalho é conferido.** Scripts medem o que dá para medir, e o relatório diz o que ainda depende de olhar e ouvir.
- **Os dados ficam com a pessoa.** O perfil e as gravações ficam na pasta dela. [O que sai do computador](plugins/reels/README.md#privacidade) está documentado.

## Estrutura do repositório

```
plugins/reels/     o plugin: três skills, scripts, cenas e exemplos
docs/              manuais e página pública
testes/            testes automáticos
ferramentas/       conferência do repositório antes de publicar
```

## Contribuir

Dúvidas, problemas e ideias são bem-vindos nas [issues](https://github.com/daniellins/claude-skills/issues). Para propor uma mudança, leia o [guia de contribuição](CONTRIBUTING.md). O que mudou em cada versão está no [CHANGELOG](CHANGELOG.md).

## Autor

Criado e mantido por **[Daniel Lins da Silva](https://github.com/daniellins)**. No Instagram: [@eudanielins](https://www.instagram.com/eudanielins/).

## Licença

[MIT](LICENSE) para o código e os textos deste repositório. Fontes, sons e ferramentas de terceiros mantêm as próprias licenças, [listadas no plugin](plugins/reels/README.md#licenças-de-terceiros).
