#!/usr/bin/env python3
"""Etapa 1. Transcreve cada tomada de gravacao/ com o tempo de cada palavra -> trabalho/tomadas/<nome>.json

Usa mlx-whisper se estiver instalado (Mac com Apple Silicon, mais rápido) e faster-whisper nos demais.
Uso: python transcrever.py <peca> [--modelo medium|large-v3|small] [--idioma pt]
"""
import sys

from comum import Peca, argumentos, ff, gravar_json, tomadas


def transcrever(wav, modelo="medium", idioma="pt"):
    """[{p, ini, fim}] de um arquivo de áudio"""
    try:
        import mlx_whisper
        repo = {"large-v3": "whisper-large-v3-mlx"}.get(modelo, f"whisper-{modelo}-mlx")
        from huggingface_hub import snapshot_download
        try:                                 # modelo já baixado: não consulta a internet, que pode travar numa rede ruim
            local = snapshot_download(f"mlx-community/{repo}", local_files_only=True)
        except Exception:
            print("baixando o modelo de voz (só na primeira vez)", flush=True)
            local = snapshot_download(f"mlx-community/{repo}")
        r = mlx_whisper.transcribe(str(wav), path_or_hf_repo=local, language=idioma, word_timestamps=True,
                                   condition_on_previous_text=False)
        return [dict(p=w["word"].strip(), ini=round(float(w["start"]), 3), fim=round(float(w["end"]), 3))
                for s in r["segments"] for w in s.get("words", [])]
    except ImportError:
        pass
    from faster_whisper import WhisperModel
    try:                                     # usa o que já foi baixado; na primeira vez, baixa
        m = WhisperModel(modelo, device="auto", compute_type="int8", local_files_only=True)
    except Exception:
        m = WhisperModel(modelo, device="auto", compute_type="int8")
    segs, _ = m.transcribe(str(wav), language=idioma, word_timestamps=True, vad_filter=True,
                           vad_parameters=dict(min_silence_duration_ms=300), condition_on_previous_text=False)
    return [dict(p=w.word.strip(), ini=round(w.start, 3), fim=round(w.end, 3)) for s in segs for w in s.words or []]


def main():
    a = argumentos(__doc__, [("--modelo", dict(default="medium")), ("--idioma", dict(default="pt"))])
    pc = Peca(a.peca)
    ts = tomadas(pc)
    if not ts:
        sys.exit(f"nenhum vídeo em {pc.dir / 'gravacao'}")
    pasta = pc.trab / "tomadas"
    pasta.mkdir(exist_ok=True)
    for t in ts:
        js, wav = pasta / f"{t.stem}.json", pasta / f"{t.stem}.wav"
        if js.exists() and js.stat().st_mtime > t.stat().st_mtime:
            print(f"{t.name}: já transcrito")
            continue
        ff("-i", t, "-vn", "-ac", "1", "-ar", "16000", wav)
        ws = transcrever(wav, a.modelo, a.idioma)
        gravar_json(js, ws)
        print(f"{t.name}: {len(ws)} palavras")


if __name__ == "__main__":
    main()
