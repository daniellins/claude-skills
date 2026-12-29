# reels-kit

[![pruebas](https://github.com/daniellins/reels-kit/actions/workflows/testes.yml/badge.svg)](https://github.com/daniellins/reels-kit/actions/workflows/testes.yml)
[![versión](https://img.shields.io/badge/versi%C3%B3n-0.5.2%20beta-f59e0b)](CHANGELOG.md)
[![licencia MIT](https://img.shields.io/badge/licencia-MIT-blue)](LICENSE)
[![Agent Skills](https://img.shields.io/badge/formato-Agent%20Skills-6366f1)](https://agentskills.io)

[English](README.md) · [Português](README.pt-BR.md) · **Español**

Del tema al video vertical listo para Instagram, TikTok y YouTube Shorts, dentro de [Claude Code](https://claude.com/claude-code). Tú eliges el tema, apruebas y grabas. Claude investiga, escribe, edita y revisa, con tu voz y tu marca.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/img/reel-ia-negocios.png">
  <img src="docs/img/reel-ia-negocios.webp" alt="Cuatro fragmentos de un Reel sobre IA para negocios: gancho con título, documento con la frase resaltada, tarjetas revisadas una por una y llamada final con una lista de verificación, siempre con el autor hablando y subtítulos en pantalla">
</picture>

<sub>Fragmentos de un Reel publicado en <a href="https://www.instagram.com/eudanielins/">@eudanielins</a>, hecho con el proceso que dio origen a este plugin. Los colores son de la marca del autor; en tus videos, salen de tu perfil.</sub>

> [!IMPORTANT]
> **El kit está hecho para videos en portugués.** Las skills, el manual y los mensajes están en portugués, y la transcripción, la revisión y la voz generada usan ese idioma por defecto. Otros idiomas no se han probado. Si quieres ayudar a llevar el kit a tu idioma, [abre un issue](https://github.com/daniellins/reels-kit/issues).

**[Manual ilustrado](https://daniellins.github.io/reels-kit/)** · [Manual en texto](docs/manual.md) · [Historial de versiones](CHANGELOG.md) (todo en portugués)

## Primeros pasos

En la terminal, con Claude Code instalado:

```bash
claude plugin marketplace add daniellins/reels-kit
claude plugin install reels@reels-kit
```

Después, abre Claude Code en una carpeta para tus videos y pídele que revise tu computadora e instale lo que falte:

```
/reels:reels-preparar Confere o meu computador e instala o que falta.
```

**¿Nunca usaste Claude Code?** El [manual ilustrado](https://daniellins.github.io/reels-kit/) empieza desde cero y llega hasta el video publicado, en Mac, Windows y Linux.

**¿Usas otra herramienta?** Las skills siguen el formato abierto [Agent Skills](https://agentskills.io), que también leen Codex, Cursor, Antigravity y GitHub Copilot. Mira [qué funciona en cada una](docs/manual.md#usar-fora-do-claude-code).

## Las tres skills

| Skill | Recibe | Entrega |
|---|---|---|
| [`reels-roteiro`](skills/reels-roteiro/SKILL.md) (guion) | un tema, o nada | ideas con fuente verificada, tres ganchos, guion por bloques, texto para el teleprompter, guía de grabación y texto de la publicación |
| [`reels-edicao`](skills/reels-edicao/SKILL.md) (edición) | el guion y tu grabación, o solo la voz | video 1080x1920 con cortes, subtítulos, motion graphics, imágenes con crédito, música, portada e informe de revisión; o el proyecto abierto en CapCut |
| [`reels-preparar`](skills/reels-preparar/SKILL.md) (preparación) | nada | computadora revisada, con lo que faltaba instalado y probado |

El guion y la edición se conectan con un solo archivo, `roteiro.json`. Puedes usar solo una de las dos.

## Cómo se hace un video

1. **Tema.** Das el asunto, o pides ideas y eliges una.
2. **Guion.** `reels-roteiro` investiga, verifica los datos y escribe. Tú apruebas.
3. **Grabación.** Grabas con el celular, con el texto en el teleprompter.
4. **Edición.** `reels-edicao` corta, subtitula, crea los motion graphics y arma la vista previa. Tú la miras y pides ajustes.
5. **Final.** Video, portada y texto de la publicación, listos para publicar.

En el primer uso, una conversación inicial de 10 a 15 minutos crea `reels-perfil.json`, con tu objetivo, público, voz y los cuatro colores de tu marca. No hay color por defecto: la elección es tuya.

## Estilos de animación

Antes de crear las escenas, la skill sugiere un estilo para ese Reel, con el motivo y el tiempo estimado. Tú eliges, y ella puede recordar tu elección.

| Estilo | Cómo se ve | Tiempo de render* |
|---|---|---|
| Estándar | ilustración en movimiento con tu marca: objetos dibujados que reaccionan a lo que dices, cámara, texto | cerca de 1 min |
| 3D simple | personas y objetos en acción, con movimiento capturado, expresión en el rostro y foco de cámara | cerca de 6 min |
| 3D premium | la misma escena con ropa que se mueve, luz más suave, piel más viva y césped más denso | cerca de 28 min |

<sub>* Reel de 42 segundos con 21 segundos de escenas 3D, en un Apple M4 con 16 GB. Una computadora sin tarjeta gráfica puede tardar mucho más. Ninguno de los tres cobra por uso: todo se dibuja en tu computadora.</sub>

En cualquier estilo, las escenas se mezclan con fotos, videos y documentos reales cuando el contenido lo pide. Si citas un estudio o una noticia, la página aparece con el fragmento resaltado en el momento en que lo dices.

## Cómo trabaja el kit

- **El perfil va primero.** Objetivo, público, voz y marca se definen en una conversación corta antes del primer guion. Sin eso, la skill no empieza.
- **Tú decides.** El tema, el guion, el plan de edición y el video final esperan tu aprobación. Los servicios de pago solo se usan con tu autorización.
- **Los datos tienen fuente.** Un número o una afirmación sin fuente y fecha no entra en el guion como certeza.
- **El trabajo se revisa.** Los scripts miden lo que se puede medir, y el informe dice qué falta mirar y escuchar.

## Requisitos

| Elemento | Qué necesitas |
|---|---|
| Sistema | Mac, Windows o Linux, con 5 GB libres (10 GB con todos los opcionales) |
| Programas | [ffmpeg](https://ffmpeg.org) con libass, Python 3.10 a 3.13 y [Node](https://nodejs.org) 18 o más reciente |
| Cuenta | Claude con acceso a Claude Code |

El resto lo instala `reels-preparar` en `~/.reels-kit/`, con tu autorización y una prueba al final. El guion, por sí solo, únicamente necesita Python.

## Herramientas

| Herramienta | Para qué | Uso |
|---|---|---|
| [Remotion](https://www.remotion.dev), Three.js, Lottie, Lucide | motion graphics, 2.5D y 3D | esencial |
| Whisper (mlx-whisper o faster-whisper) | tiempo de cada palabra | esencial |
| ffmpeg, OpenCV, NumPy | corte, montaje, música y sonido | esencial |
| Playwright, PyMuPDF, yt-dlp | capturas con resaltado, PDF, video propio o autorizado | esencial |
| Robust Video Matting, BiRefNet | cambio de fondo | opcional |
| MediaPipe | medir mirada, gestos y tono | opcional |
| [VectCutAPI](https://github.com/sun-guannan/VectCutAPI) | abrir la edición en CapCut | opcional |
| Pexels | fotos y videos de banco | opcional, clave gratuita |
| Codex | imágenes generadas con el plan de ChatGPT | opcional |
| ElevenLabs, fal.ai | voz, música, imágenes y video generados | opcional, de pago |

## Estado y límites

El kit está en **beta**.

- **Probado:** edición completa en Mac, con una grabación real de celular y con narración sintética; escenas 3D en Mac; instalación desde cero y renderizado de motion graphics en Linux; pruebas automáticas en los tres sistemas.
- **Aún sin probar de principio a fin:** edición completa y escenas 3D en Windows y Linux, ElevenLabs, fal.ai, Pexels, generación de imágenes con Codex y apertura del proyecto en la aplicación de CapCut.
- **Formato:** una persona hablando a la cámara, o narración sin rostro, de hasta unos 90 segundos. Los cortes de podcast y la cobertura de eventos todavía no tienen un proceso propio.
- **Revisión humana:** Claude mide el video y mira cuadros fijos, pero no lo ve ni lo escucha. La aprobación final es tuya, con sonido.
- **Resultados:** ningún modelo de gancho garantiza alcance. Las reglas son hipótesis para comparar con los números de tu perfil. Las señales de las plataformas se investigaron en diciembre de 2026 y cambian.

## Privacidad

Tu perfil y tus grabaciones se quedan en tu carpeta. La edición corre en tu computadora, y la grabación no se envía a servicios de edición. A internet salen:

- las búsquedas de temas y de imágenes, y las descargas de la instalación;
- lo que Claude lee durante la conversación, como textos y cuadros del video;
- las solicitudes a los servicios opcionales, si los usas.

Las claves de esos servicios se escriben en tu terminal, nunca en la conversación, y se guardan en `~/.reels-kit/chaves.env`.

## Contribuir

Las dudas, los problemas y las ideas son bienvenidos en los [issues](https://github.com/daniellins/reels-kit/issues), en español, portugués o inglés. Para proponer un cambio, lee la [guía de contribución](CONTRIBUTING.md) (en portugués e inglés), que también explica cómo está organizado el repositorio.

## Autor

Creado y mantenido por **[Daniel Lins da Silva](https://github.com/daniellins)**. En Instagram: [@eudanielins](https://www.instagram.com/eudanielins/).

## Licencia

[MIT](LICENSE) para el código y los textos de este repositorio. El material de terceros mantiene sus propias licencias, y a ti te corresponde comprobar si cada una sirve para tu caso.

- **En el repositorio:** fuentes Montserrat, Baloo 2, Inter y Fraunces (SIL OFL), sonidos de motion (CC0 y MIT) y el sistema 2.5D, adaptado de la skill epic-design (MIT). Detalles en [LICENCAS.md](skills/reels-edicao/assets/motions/LICENCAS.md) y en [assets/fontes](skills/reels-edicao/assets/fontes).
- **Instalado en tu computadora:** personajes Microsoft Rocketbox (MIT) y captura de movimiento de CMU (uso libre), solo para escenas 3D con personas, Remotion ([licencia propia](https://www.remotion.dev/license): gratis para personas y empresas pequeñas, de pago para las más grandes), PyMuPDF (AGPL o comercial), VectCutAPI (Apache-2.0), Robust Video Matting (GPL-3.0) y los demás paquetes.
