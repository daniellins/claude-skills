#!/usr/bin/env python3
"""Reel narrado, sem rosto: prepara a voz e cria gravacao/narracao.mp4 (tela lisa com o áudio). O resto do processo é igual.

Uso:
  python narrar.py <peca> --audio voz.m4a [--limpar]      a pessoa gravou só a voz (o melhor resultado)
  python narrar.py <peca> --voz eleven --pago-ok          voz do ElevenLabs (chaves em chaves.py)
  python narrar.py <peca> --voz say                       voz do Mac, só para testar tempo e cenas: nunca publicar
Opções do ElevenLabs: --modelo eleven_v3, --velocidade 1.0, --estabilidade 0.5

O texto vem das falas do roteiro.json, numa tomada só, para a entonação não quebrar entre os blocos. Escreva para o ouvido.
Voz clonada: só a da própria pessoa, ou de quem autorizou por escrito. Voz sintética é avisada na legenda do post.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

from comum import FPS, SR, H, TAGS, W, Peca, argumentos, ff, info


def eleven(texto, saida, a):
    from chaves import chave
    from gerar import http
    voz = chave("ELEVENLABS_VOICE_ID")
    ajuste = dict(stability=a.estabilidade, similarity_boost=0.9, style=0.3 if a.modelo == "eleven_v3" else 0, use_speaker_boost=True, speed=a.velocidade)
    saida.write_bytes(http(f"https://api.elevenlabs.io/v1/text-to-speech/{voz}?output_format=mp3_44100_128", {"xi-api-key": chave("ELEVENLABS_API_KEY")},
                           dict(text=texto, model_id=a.modelo, language_code="pt", voice_settings=ajuste)))


def main():
    a = argumentos(__doc__, [("--audio", {}), ("--limpar", dict(action="store_true")), ("--voz", dict(choices=["eleven", "say"])), ("--pago-ok", dict(action="store_true")),
                             ("--modelo", dict(default="eleven_v3")), ("--velocidade", dict(type=float, default=1.0)), ("--estabilidade", dict(type=float, default=0.5))])
    pc = Peca(a.peca)
    destino = pc.dir / "gravacao" / "narracao.mp4"
    if destino.exists():
        sys.exit("gravacao/narracao.mp4 já existe. Renomeie ou mova antes de criar outra.")
    texto = "\n\n".join(b["fala"] for b in pc.roteiro["blocos"])
    with tempfile.TemporaryDirectory() as d:
        if a.audio:
            origem = pc.arquivo(a.audio)
        elif a.voz == "eleven":
            if not a.pago_ok:
                sys.exit(f"são {len(texto)} caracteres no ElevenLabs, que cobra por uso. Peça autorização e rode com --pago-ok")
            origem = Path(d) / "v.mp3"
            eleven(texto, origem, a)
        elif a.voz == "say":
            if sys.platform != "darwin":
                sys.exit("a voz 'say' só existe no Mac")
            origem = Path(d) / "v.aiff"
            subprocess.run(["say", "-v", "Luciana", "-r", "185", "-o", str(origem), texto], check=True)
        else:
            sys.exit("diga de onde vem a voz: --audio arquivo, --voz eleven ou --voz say")
        filtro = ("highpass=f=80,afftdn=nf=-25," if a.limpar else "") + f"loudnorm=I=-16:TP=-1.5:LRA=11,aresample={SR},apad=pad_dur=1.2"
        cor = pc.cfg("marca.cor_fundo", "#14141A").replace("#", "0x")
        ff("-f", "lavfi", "-i", f"color=c={cor}:s={W}x{H}:r={FPS}", "-i", origem, "-map", "0:v", "-map", "1:a", "-af", filtro, "-shortest", "-c:v", "libx264", "-preset", "veryfast",
           "-pix_fmt", "yuv420p", *TAGS, "-c:a", "aac", "-b:a", "192k", destino)
    print(f"ok gravacao/narracao.mp4, {info(destino)['dur']:.1f} s. Siga com transcrever.py. No plano, todos os quadros são C.")


if __name__ == "__main__":
    main()
