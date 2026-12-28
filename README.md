# claude-skills

Skills em português para o [Claude Code](https://claude.com/claude-code), criadas por **[Daniel Lins da Silva](https://github.com/daniellins)**.

## Plugin `reels`: do tema ao vídeo pronto

| Skill | Recebe | Entrega |
|---|---|---|
| **reels-roteiro** | um tema, ou nada | pauta com fonte verificada, 3 ganchos, roteiro por blocos, teleprompter, guia de gravação, capa e legenda do post |
| **reels-edicao** | o roteiro e a sua gravação (ou só a voz) | vídeo 1080x1920 com cortes, legendas, motions, imagens com crédito, trilha, capa e relatório de conferência; ou o projeto aberto no CapCut |
| **reels-preparar** | nada | computador conferido, com o que falta instalado e testado |

Roteiro e edição se ligam por um arquivo, o `roteiro.json`. Dá para usar só uma delas.

**O primeiro uso é um onboarding.** Antes de qualquer roteiro ou edição, o Claude levanta quem você é, seu objetivo, público, jeito de falar e marca, e pede a sua confirmação. Leva de 10 a 15 minutos, uma vez só. O perfil fica em `reels-perfil.json`, na sua pasta de trabalho, e não sai do seu computador por conta da skill.

## Instalar

**Primeira vez?** Siga o manual, da instalação ao vídeo publicado:

- **[Manual ilustrado](https://daniellins.github.io/claude-skills/reels-manual.html)**, para quem nunca usou o Claude Code. Abre direto no navegador.
- **[Manual em texto](MANUAL.md)**, para ler aqui mesmo.

No Claude Code:

```
/plugin marketplace add daniellins/claude-skills
/plugin install reels@claude-skills
```

Depois, abra uma pasta para os seus vídeos e peça, por exemplo:

- "Confere se o meu computador está pronto para editar."
- "Quero começar a gravar Reels sobre o meu trabalho."
- "Me dá 5 pautas para esta semana."
- "Está aqui a gravação do roteiro da lente. Edita para mim."

### Em outro programa

As skills seguem o [formato aberto Agent Skills](https://agentskills.io). O roteiro também funciona no Claude do navegador e no Cowork. Codex, Cursor, Antigravity e GitHub Copilot leem o mesmo formato, mas as skills ainda não foram testadas neles. Veja [como instalar em cada um](MANUAL.md#usar-fora-do-claude-code).

## O que a edição precisa

Mac, Windows ou Linux, com 5 GB livres, mais três programas do sistema: [ffmpeg](https://ffmpeg.org) com libass, Python 3.10 a 3.13 e [Node](https://nodejs.org) 18 ou mais novo. O resto a skill **reels-preparar** instala com a sua autorização, em `~/.reels-kit/`, e testa. Ela também diz a qualquer momento o que está pronto e o que está pendente.

| Ferramenta | Para quê | |
|---|---|---|
| [Remotion](https://www.remotion.dev), Three.js, Lottie, Lucide | motions, 2.5D, 3D | essencial |
| Whisper (mlx-whisper ou faster-whisper) | tempo de cada palavra | essencial |
| ffmpeg, OpenCV, NumPy | corte, montagem, trilha e som | essencial |
| Playwright, PyMuPDF, yt-dlp | print com grifo, PDF, vídeo próprio ou autorizado | essencial |
| Robust Video Matting, BiRefNet | troca de fundo | opcional |
| MediaPipe | medir olhar, gesto e tom | opcional |
| [VectCutAPI](https://github.com/sun-guannan/VectCutAPI) | abrir a edição no CapCut | opcional |
| Pexels | fotos e vídeos de banco | opcional, chave grátis |
| Codex | imagem gerada pelo plano do ChatGPT | opcional |
| ElevenLabs, fal.ai | voz, trilha, imagem e vídeo gerados | opcional, pago por uso |

O roteiro não precisa de nada além do Claude Code e do Python.

A edição roda no seu computador e a gravação não é enviada a serviços de edição. Saem para a internet as buscas de pauta e de imagem, os downloads da instalação, o que o Claude lê durante a conversa (textos e quadros do vídeo) e, se você usar os serviços opcionais, o pedido enviado a eles.

## Limites

- Vídeo vertical, de uma pessoa falando para a câmera ou narrado sem rosto, até cerca de 90 segundos. Corte de podcast e cobertura de evento ainda não têm processo próprio.
- O Claude mede o vídeo e olha quadros parados, mas não assiste nem ouve. A aprovação final é sua, com som.
- Nenhum modelo de gancho garante resultado. As regras são hipóteses a comparar com os números do seu perfil.
- Os sinais das plataformas foram pesquisados em dezembro de 2026 e mudam.
- Os serviços pagos (ElevenLabs e fal.ai) e a geração pelo Codex ainda não foram testados de ponta a ponta nesta versão.
- A edição foi testada no Mac. Windows e Linux ainda não foram testados de ponta a ponta.

## Desenvolvimento

```
python3 -m unittest discover -s testes
python3 ferramentas/verificar_repo.py
```

`verificar_repo.py` também procura termos pessoais listados em `ferramentas/termos-privados.txt`, um por linha. Esse arquivo é local e não vai para o repositório.

## Autor

Criado e mantido por **Daniel Lins da Silva** ([@daniellins](https://github.com/daniellins)). Encontrou um problema? Abra uma [issue](https://github.com/daniellins/claude-skills/issues).

## Licença

Código e textos deste repositório em MIT. O que vem de terceiros mantém a própria licença, e **cabe a quem usa conferir se ela serve ao seu caso**:

- **Dentro do repositório:** fontes Montserrat, Baloo 2, Inter e Fraunces (SIL OFL), sons de motion (CC0) e o sistema 2.5D, adaptado da skill epic-design (MIT). Detalhes em `plugins/reels/skills/reels-edicao/assets/motions/LICENCAS.md` e `assets/fontes/`.
- **Instalado no seu computador:** Remotion ([licença própria](https://www.remotion.dev/license): grátis para pessoas e empresas pequenas, paga para empresas maiores), PyMuPDF (AGPL ou comercial), VectCutAPI (Apache-2.0), Robust Video Matting (GPL-3.0) e os demais pacotes.
