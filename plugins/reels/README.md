# Plugin `reels`

Do tema ao vídeo vertical pronto para Instagram, TikTok e YouTube Shorts. Você escolhe o assunto, aprova e grava. O Claude pesquisa, escreve, edita e confere.

[Manual ilustrado](https://daniellins.github.io/claude-skills/reels/) · [Manual em texto](../../docs/reels/manual.md) · [Histórico de versões](../../CHANGELOG.md)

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

O plugin está em **beta**.

- **Testado:** edição completa no Mac, com gravação real de celular e com narração sintética; instalação do zero e desenho de motions no Linux; testes automáticos nos três sistemas.
- **Ainda não testado de ponta a ponta:** edição completa no Windows e no Linux, ElevenLabs, fal.ai, Pexels, geração de imagem pelo Codex e abertura do projeto no aplicativo do CapCut.
- **Formato:** uma pessoa falando para a câmera, ou narração sem rosto, até cerca de 90 segundos. Corte de podcast e cobertura de evento ainda não têm processo próprio.
- **Revisão humana:** o Claude mede o vídeo e olha quadros parados, mas não assiste nem ouve. A aprovação final é sua, com som.
- **Resultado:** nenhum modelo de gancho garante alcance. As regras são hipóteses a comparar com os números do seu perfil. Os sinais das plataformas foram pesquisados em dezembro de 2026 e mudam.

## Privacidade

A edição roda no seu computador, e a gravação não é enviada a serviços de edição. Saem para a internet:

- as buscas de pauta e de imagem e os downloads da instalação;
- o que o Claude lê durante a conversa, como textos e quadros do vídeo;
- os pedidos aos serviços opcionais, se você os usar.

As chaves desses serviços são digitadas no seu terminal, nunca na conversa, e ficam em `~/.reels-kit/chaves.env`.

## Licenças de terceiros

Cabe a quem usa conferir se cada licença serve ao seu caso.

- **No repositório:** fontes Montserrat, Baloo 2, Inter e Fraunces (SIL OFL), sons de motion (CC0 e MIT) e o sistema 2.5D, adaptado da skill epic-design (MIT). Detalhes em [LICENCAS.md](skills/reels-edicao/assets/motions/LICENCAS.md) e em [assets/fontes](skills/reels-edicao/assets/fontes).
- **Instalado no seu computador:** Remotion ([licença própria](https://www.remotion.dev/license): grátis para pessoas e empresas pequenas, paga para as maiores), PyMuPDF (AGPL ou comercial), VectCutAPI (Apache-2.0), Robust Video Matting (GPL-3.0) e os demais pacotes.
