# reels-kit

[![testes](https://github.com/daniellins/reels-kit/actions/workflows/testes.yml/badge.svg)](https://github.com/daniellins/reels-kit/actions/workflows/testes.yml)
[![versão](https://img.shields.io/badge/vers%C3%A3o-0.5.0%20beta-f59e0b)](CHANGELOG.md)
[![licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)](LICENSE)
[![Agent Skills](https://img.shields.io/badge/formato-Agent%20Skills-6366f1)](https://agentskills.io)

[English](README.md) · **Português** · [Español](README.es.md)

Do tema ao vídeo vertical pronto para Instagram, TikTok e YouTube Shorts, dentro do [Claude Code](https://claude.com/claude-code). Você escolhe o assunto, aprova e grava. O Claude pesquisa, escreve, edita e confere, com a sua voz e a sua marca.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/img/reel-ia-negocios.png">
  <img src="docs/img/reel-ia-negocios.webp" alt="Quatro trechos de um Reel sobre IA para negócios: gancho com título, documento com a frase grifada, cartões conferidos um a um e chamada final com checklist, sempre com o autor falando e legenda na tela">
</picture>

<sub>Trechos de um Reel publicado em <a href="https://www.instagram.com/eudanielins/">@eudanielins</a>, feito com o processo que deu origem a este plugin. As cores são da marca do autor; nos seus vídeos, elas vêm do seu perfil.</sub>

**[Manual ilustrado](https://daniellins.github.io/reels-kit/)** · [Manual em texto](docs/manual.md) · [Histórico de versões](CHANGELOG.md)

## Começar

No terminal, com o Claude Code instalado:

```bash
claude plugin marketplace add daniellins/reels-kit
claude plugin install reels@reels-kit
```

Depois, abra o Claude Code numa pasta para os seus vídeos e peça:

```
/reels:reels-preparar Confere o meu computador e instala o que falta.
```

**Nunca usou o Claude Code?** O [manual ilustrado](https://daniellins.github.io/reels-kit/) começa do zero e vai até o vídeo publicado, para Mac, Windows e Linux.

**Usa outra ferramenta?** As skills seguem o formato aberto [Agent Skills](https://agentskills.io), lido também por Codex, Cursor, Antigravity e GitHub Copilot. Veja [o que funciona em cada uma](docs/manual.md#usar-fora-do-claude-code).

## As três skills

| Skill | Recebe | Entrega |
|---|---|---|
| [`reels-roteiro`](skills/reels-roteiro/SKILL.md) | um tema, ou nada | pautas com fonte verificada, três ganchos, roteiro por blocos, texto de teleprompter, guia de gravação e texto do post |
| [`reels-edicao`](skills/reels-edicao/SKILL.md) | o roteiro e a sua gravação, ou só a voz | vídeo 1080x1920 com cortes, legendas, motions, imagens com crédito, trilha, capa e relatório de conferência; ou o projeto aberto no CapCut |
| [`reels-preparar`](skills/reels-preparar/SKILL.md) | nada | computador conferido, com o que falta instalado e testado |

Roteiro e edição se ligam por um arquivo, o `roteiro.json`. Dá para usar só uma delas.

## Fluxo de um vídeo

1. **Tema.** Você dá o assunto, ou pede pautas e escolhe uma.
2. **Roteiro.** A `reels-roteiro` pesquisa, confere os fatos e escreve. Você aprova.
3. **Gravação.** Você grava no celular, com o texto no teleprompter.
4. **Edição.** A `reels-edicao` corta, legenda, cria os motions e monta a prévia. Você assiste e pede ajustes.
5. **Final.** Vídeo, capa e texto do post, prontos para publicar.

No primeiro uso, um onboarding de 10 a 15 minutos cria o `reels-perfil.json`, com objetivo, público, voz e as quatro cores da marca. Não há cor padrão: a escolha é de quem usa.

## Estilos de animação

Antes de criar as cenas, a skill sugere um estilo para aquele Reel, com o motivo e o tempo estimado. Você escolhe, e ela pode guardar a sua escolha.

| Estilo | Como fica | Tempo de render* |
|---|---|---|
| Padrão | ilustração em movimento na sua marca: objetos desenhados que reagem à fala, câmera, texto | cerca de 1 min |
| 3D simples | pessoas e objetos em ação, com movimento captado, expressão no rosto e foco de câmera | cerca de 6 min |
| 3D premium | a mesma cena com roupa que se mexe, luz mais suave, pele mais viva e grama mais densa | cerca de 28 min |

<sub>* Reel de 42 segundos com 21 segundos de cenas 3D, num Apple M4 com 16 GB. Computador sem placa de vídeo pode demorar muito mais. Nenhum dos três tem cobrança por uso: tudo é desenhado no seu computador.</sub>

Em qualquer estilo, as cenas se misturam com foto, vídeo e documento reais quando o conteúdo pede. Se a fala cita uma pesquisa ou notícia, a página aparece com o trecho grifado na hora em que é dito.

## Como o kit trabalha

- **O perfil vem primeiro.** Objetivo, público, voz e marca são levantados numa conversa curta antes do primeiro roteiro. Sem isso, a skill não começa.
- **A decisão é sua.** Pauta, roteiro, plano de edição e vídeo final param para aprovação. Serviço pago só roda com autorização.
- **Fato tem fonte.** Número ou afirmação sem fonte e data não entra no roteiro como certeza.
- **O trabalho é conferido.** Scripts medem o que dá para medir, e o relatório diz o que ainda depende de olhar e ouvir.

## Requisitos

| Item | O que precisa |
|---|---|
| Sistema | Mac, Windows ou Linux, com 5 GB livres (10 GB com todos os opcionais) |
| Programas | [ffmpeg](https://ffmpeg.org) com libass, Python 3.10 a 3.13 e [Node](https://nodejs.org) 18 ou mais novo |
| Conta | Claude com acesso ao Claude Code |

O restante é instalado pela `reels-preparar` em `~/.reels-kit/`, com autorização e um teste no final. O roteiro, sozinho, só precisa do Python.

## Ferramentas

| Ferramenta | Para quê | Uso |
|---|---|---|
| [Remotion](https://www.remotion.dev), Three.js, Lottie, Lucide | motions, 2.5D e 3D | essencial |
| Whisper (mlx-whisper ou faster-whisper) | tempo de cada palavra | essencial |
| ffmpeg, OpenCV, NumPy | corte, montagem, trilha e som | essencial |
| Playwright, PyMuPDF, yt-dlp | print com grifo, PDF, vídeo próprio ou autorizado | essencial |
| Robust Video Matting, BiRefNet | troca de fundo | opcional |
| MediaPipe | medir olhar, gesto e tom | opcional |
| [VectCutAPI](https://github.com/sun-guannan/VectCutAPI) | abrir a edição no CapCut | opcional |
| Pexels | fotos e vídeos de banco | opcional, chave grátis |
| Codex | imagem gerada pelo plano do ChatGPT | opcional |
| ElevenLabs, fal.ai | voz, trilha, imagem e vídeo gerados | opcional, pago |

## Estado e limites

O kit está em **beta**.

- **Testado:** edição completa no Mac, com gravação real de celular e com narração sintética; cenas 3D no Mac; instalação do zero e desenho de motions no Linux; testes automáticos nos três sistemas.
- **Ainda não testado de ponta a ponta:** edição completa e cenas 3D no Windows e no Linux, ElevenLabs, fal.ai, Pexels, geração de imagem pelo Codex e abertura do projeto no aplicativo do CapCut.
- **Formato:** uma pessoa falando para a câmera, ou narração sem rosto, até cerca de 90 segundos. Corte de podcast e cobertura de evento ainda não têm processo próprio.
- **Revisão humana:** o Claude mede o vídeo e olha quadros parados, mas não assiste nem ouve. A aprovação final é sua, com som.
- **Resultado:** nenhum modelo de gancho garante alcance. As regras são hipóteses a comparar com os números do seu perfil. Os sinais das plataformas foram pesquisados em dezembro de 2026 e mudam.

## Privacidade

O perfil e as gravações ficam na sua pasta. A edição roda no seu computador, e a gravação não é enviada a serviços de edição. Saem para a internet:

- as buscas de pauta e de imagem e os downloads da instalação;
- o que o Claude lê durante a conversa, como textos e quadros do vídeo;
- os pedidos aos serviços opcionais, se você os usar.

As chaves desses serviços são digitadas no seu terminal, nunca na conversa, e ficam em `~/.reels-kit/chaves.env`.

## Contribuir

Dúvidas, problemas e ideias são bem-vindos nas [issues](https://github.com/daniellins/reels-kit/issues). Para propor uma mudança, leia o [guia de contribuição](CONTRIBUTING.md), que também explica como o repositório é organizado.

## Autor

Criado e mantido por **[Daniel Lins da Silva](https://github.com/daniellins)**. No Instagram: [@eudanielins](https://www.instagram.com/eudanielins/).

## Licença

[MIT](LICENSE) para o código e os textos deste repositório. O material de terceiros mantém as próprias licenças, e cabe a quem usa conferir se cada uma serve ao seu caso.

- **No repositório:** fontes Montserrat, Baloo 2, Inter e Fraunces (SIL OFL), sons de motion (CC0 e MIT) e o sistema 2.5D, adaptado da skill epic-design (MIT). Detalhes em [LICENCAS.md](skills/reels-edicao/assets/motions/LICENCAS.md) e em [assets/fontes](skills/reels-edicao/assets/fontes).
- **Instalado no seu computador:** personagens Microsoft Rocketbox (MIT) e captação de movimento da CMU (uso livre), só para cenas 3D com pessoas, Remotion ([licença própria](https://www.remotion.dev/license): grátis para pessoas e empresas pequenas, paga para as maiores), PyMuPDF (AGPL ou comercial), VectCutAPI (Apache-2.0), Robust Video Matting (GPL-3.0) e os demais pacotes.
