# reels-kit

[![tests](https://github.com/daniellins/reels-kit/actions/workflows/testes.yml/badge.svg)](https://github.com/daniellins/reels-kit/actions/workflows/testes.yml)
[![version](https://img.shields.io/badge/version-0.5.0%20beta-f59e0b)](CHANGELOG.md)
[![MIT license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Agent Skills](https://img.shields.io/badge/format-Agent%20Skills-6366f1)](https://agentskills.io)

**English** · [Português](README.pt-BR.md) · [Español](README.es.md)

From topic to finished vertical video for Instagram, TikTok and YouTube Shorts, inside [Claude Code](https://claude.com/claude-code). You pick the subject, approve and record. Claude researches, writes, edits and checks, in your voice and with your brand.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/img/reel-ia-negocios.png">
  <img src="docs/img/reel-ia-negocios.webp" alt="Four clips from a Reel about AI for business: opening hook with a title, a document with the key sentence highlighted, cards checked one by one, and a closing call with a checklist, always with the author speaking and captions on screen">
</picture>

<sub>Clips from a Reel published on <a href="https://www.instagram.com/eudanielins/">@eudanielins</a>, made with the process this plugin grew out of. The colors belong to the author's brand; in your videos they come from your own profile.</sub>

> [!IMPORTANT]
> **The kit is made for videos in Portuguese.** The skills, the manual and the messages are in Portuguese, and transcription, checking and generated voice default to it. Other languages have not been tested. If you want to help bring the kit to your language, [open an issue](https://github.com/daniellins/reels-kit/issues).

**[Illustrated manual](https://daniellins.github.io/reels-kit/)** · [Text manual](docs/manual.md) · [Changelog](CHANGELOG.md) (all in Portuguese)

## Getting started

In the terminal, with Claude Code installed:

```bash
claude plugin marketplace add daniellins/reels-kit
claude plugin install reels@reels-kit
```

Then open Claude Code in a folder for your videos and ask it to check your computer and install what is missing:

```
/reels:reels-preparar Confere o meu computador e instala o que falta.
```

**New to Claude Code?** The [illustrated manual](https://daniellins.github.io/reels-kit/) starts from zero and goes all the way to the published video, on Mac, Windows and Linux.

**Using another tool?** The skills follow the open [Agent Skills](https://agentskills.io) format, also read by Codex, Cursor, Antigravity and GitHub Copilot. See [what works in each one](docs/manual.md#usar-fora-do-claude-code).

## The three skills

| Skill | Takes | Delivers |
|---|---|---|
| [`reels-roteiro`](skills/reels-roteiro/SKILL.md) (script) | a topic, or nothing | topic ideas with verified sources, three hooks, a script in blocks, teleprompter text, a recording guide and the post caption |
| [`reels-edicao`](skills/reels-edicao/SKILL.md) (editing) | the script and your recording, or just the voice | a 1080x1920 video with cuts, captions, motion graphics, credited images, music, cover and a check report; or the project open in CapCut |
| [`reels-preparar`](skills/reels-preparar/SKILL.md) (setup) | nothing | a checked computer, with anything missing installed and tested |

Script and editing are connected by a single file, `roteiro.json`. You can use just one of them.

## How a video is made

1. **Topic.** You give the subject, or ask for ideas and choose one.
2. **Script.** `reels-roteiro` researches, checks the facts and writes. You approve.
3. **Recording.** You record on your phone, with the text on a teleprompter.
4. **Editing.** `reels-edicao` cuts, captions, creates the motion graphics and builds a preview. You watch it and ask for changes.
5. **Final.** Video, cover and post caption, ready to publish.

On first use, a 10 to 15 minute onboarding creates `reels-perfil.json`, with your goal, audience, voice and the four colors of your brand. There is no default color: the choice is yours.

## Animation styles

Before creating the scenes, the skill suggests a style for that Reel, with the reason and the estimated time. You choose, and it can remember your choice.

| Style | What it looks like | Render time* |
|---|---|---|
| Standard | illustration in motion in your brand: drawn objects that react to your words, camera moves, text | about 1 min |
| Simple 3D | people and objects in action, with captured movement, facial expression and camera focus | about 6 min |
| Premium 3D | the same scene with moving clothes, softer light, livelier skin and denser grass | about 28 min |

<sub>* A 42-second Reel with 21 seconds of 3D scenes, on an Apple M4 with 16 GB. A computer without a graphics card can take much longer. None of the three has a usage fee: everything is drawn on your computer.</sub>

In any style, scenes are mixed with real photos, videos and documents when the content calls for it. If you quote a study or a news story, the page appears with the passage highlighted as you say it.

## How the kit works

- **The profile comes first.** Goal, audience, voice and brand are gathered in a short conversation before the first script. Without it, the skill does not start.
- **You decide.** Topic, script, editing plan and final video all stop for approval. Paid services only run with your authorization.
- **Facts have sources.** A number or claim without a source and date does not enter the script as certain.
- **The work is checked.** Scripts measure what can be measured, and the report says what still needs your eyes and ears.

## Requirements

| Item | What you need |
|---|---|
| System | Mac, Windows or Linux, with 5 GB free (10 GB with every optional item) |
| Programs | [ffmpeg](https://ffmpeg.org) with libass, Python 3.10 to 3.13 and [Node](https://nodejs.org) 18 or newer |
| Account | Claude with access to Claude Code |

Everything else is installed by `reels-preparar` in `~/.reels-kit/`, with your authorization and a test at the end. The script skill alone only needs Python.

## Tools

| Tool | What for | Use |
|---|---|---|
| [Remotion](https://www.remotion.dev), Three.js, Lottie, Lucide | motion graphics, 2.5D and 3D | essential |
| Whisper (mlx-whisper or faster-whisper) | timing of each word | essential |
| ffmpeg, OpenCV, NumPy | cutting, assembly, music and sound | essential |
| Playwright, PyMuPDF, yt-dlp | highlighted screenshots, PDFs, your own or authorized video | essential |
| Robust Video Matting, BiRefNet | background replacement | optional |
| MediaPipe | measuring gaze, gesture and tone | optional |
| [VectCutAPI](https://github.com/sun-guannan/VectCutAPI) | opening the edit in CapCut | optional |
| Pexels | stock photos and videos | optional, free key |
| Codex | images generated through a ChatGPT plan | optional |
| ElevenLabs, fal.ai | generated voice, music, images and video | optional, paid |

## Status and limits

The kit is in **beta**.

- **Tested:** full editing on Mac, with a real phone recording and with synthetic narration; 3D scenes on Mac; clean install and motion rendering on Linux; automated tests on all three systems.
- **Not yet tested end to end:** full editing and 3D scenes on Windows and Linux, ElevenLabs, fal.ai, Pexels, image generation through Codex, and opening the project in the CapCut app.
- **Format:** one person speaking to the camera, or faceless narration, up to about 90 seconds. Podcast clips and event coverage do not have their own process yet.
- **Human review:** Claude measures the video and looks at still frames, but does not watch or listen. The final approval is yours, with the sound on.
- **Results:** no hook template guarantees reach. The rules are hypotheses to compare with your own numbers. Platform signals were researched in December 2026 and change over time.

## Privacy

Your profile and recordings stay in your folder. Editing runs on your computer, and the recording is not sent to editing services. What goes out to the internet:

- topic and image searches, and installation downloads;
- what Claude reads during the conversation, such as texts and video frames;
- requests to the optional services, if you use them.

The keys for those services are typed in your terminal, never in the conversation, and are stored in `~/.reels-kit/chaves.env`.

## Contributing

Questions, problems and ideas are welcome in the [issues](https://github.com/daniellins/reels-kit/issues), in English, Portuguese or Spanish. To propose a change, read the [contribution guide](CONTRIBUTING.md#contributing-in-english). Its Portuguese section also explains how the repository is organized.

## Author

Created and maintained by **[Daniel Lins da Silva](https://github.com/daniellins)**. On Instagram: [@eudanielins](https://www.instagram.com/eudanielins/).

## License

[MIT](LICENSE) for the code and texts in this repository. Third-party material keeps its own licenses, and it is up to you to check whether each one fits your case.

- **In the repository:** Montserrat, Baloo 2, Inter and Fraunces fonts (SIL OFL), motion sounds (CC0 and MIT) and the 2.5D system, adapted from the epic-design skill (MIT). Details in [LICENCAS.md](skills/reels-edicao/assets/motions/LICENCAS.md) and [assets/fontes](skills/reels-edicao/assets/fontes).
- **Installed on your computer:** Microsoft Rocketbox characters (MIT) and CMU motion capture (free use), only for 3D scenes with people, Remotion ([its own license](https://www.remotion.dev/license): free for individuals and small companies, paid for larger ones), PyMuPDF (AGPL or commercial), VectCutAPI (Apache-2.0), Robust Video Matting (GPL-3.0) and the other packages.
