# claude-skills

Skills em português para o [Claude Code](https://claude.com/claude-code).

## Plugin `reels`: do tema ao vídeo pronto

| Skill | Recebe | Entrega |
|---|---|---|
| **reels-roteiro** | um tema, ou nada | pauta com fonte verificada, 3 ganchos, roteiro por blocos, teleprompter, guia de gravação, capa e legenda do post |
| **reels-edicao** | o roteiro e a sua gravação | vídeo 1080x1920 com cortes, legendas, motions, imagens com crédito, trilha, capa e relatório de conferência |

As duas se ligam por um arquivo, o `roteiro.json`. Dá para usar só uma delas.

**O primeiro uso é um onboarding.** Antes de qualquer roteiro ou edição, o Claude levanta quem você é, seu objetivo, público, jeito de falar e marca, e pede a sua confirmação. Leva cerca de 10 minutos, uma vez só. O perfil fica em `reels-perfil.json`, na sua pasta de trabalho, e não sai do seu computador por conta da skill.

## Instalar

No Claude Code:

```
/plugin marketplace add daniellins/claude-skills
/plugin install reels@claude-skills
```

Depois, abra uma pasta para os seus vídeos e peça, por exemplo:

- "Quero começar a gravar Reels sobre o meu trabalho."
- "Me dá 5 pautas para esta semana."
- "Está aqui a gravação do roteiro da lente. Edita para mim."

## O que a edição precisa

- Mac, Windows ou Linux, com 5 GB livres
- [ffmpeg](https://ffmpeg.org) com libass e Python 3.10 a 3.13
- O resto (cerca de 1,5 GB) é instalado pela própria skill, com a sua autorização, em `~/.reels-kit/`

O roteiro não precisa de nada além do Claude Code e do Python.

A edição roda no seu computador. A gravação não é enviada a serviços externos. Saem para a internet só as buscas de pauta e de imagem e o que você conversa com o Claude.

## Limites

- Vídeo vertical, de uma pessoa falando para a câmera, até cerca de 90 segundos.
- O Claude mede o vídeo e olha quadros parados, mas não assiste nem ouve. A aprovação final é sua, com som.
- Nenhum modelo de gancho garante resultado. As regras são hipóteses a comparar com os números do seu perfil.
- Os sinais das plataformas foram pesquisados em dezembro de 2026 e mudam.
- A edição foi testada no Mac. Windows e Linux ainda não foram testados de ponta a ponta.

## Desenvolvimento

```
python3 -m unittest discover -s testes
python3 ferramentas/verificar_repo.py
```

`verificar_repo.py` também procura termos pessoais listados em `ferramentas/termos-privados.txt`, um por linha. Esse arquivo é local e não vai para o repositório.

## Licença

Código e textos em MIT. As fontes Montserrat e Baloo 2 seguem a SIL Open Font License (textos em `plugins/reels/skills/reels-edicao/assets/fontes/`). Os modelos de troca de fundo são opcionais, baixados na hora do uso, e têm licença própria.
