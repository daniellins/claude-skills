#!/usr/bin/env python3
"""Confere e prepara o computador (Mac, Windows ou Linux). Só usa a biblioteca padrão.

Uso: python ambiente.py               diz o que falta
     python ambiente.py --instalar    cria ~/.reels-kit/venv e instala os pacotes nela (cerca de 1,5 GB com navegador e modelo de voz)
     python ambiente.py --instalar --fundo   inclui a troca de fundo (mais uns 2 GB)
O ffmpeg não é instalado aqui: o comando certo para cada sistema aparece na tela.
"""
import platform
import shutil
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
VENV = Path.home() / ".reels-kit" / "venv"
PY = VENV / ("Scripts/python.exe" if platform.system() == "Windows" else "bin/python")
DICA = {"Darwin": "brew install ffmpeg-full && brew link --force ffmpeg-full   (o ffmpeg comum do Homebrew pode vir sem legenda)",
        "Windows": "winget install Gyan.FFmpeg", "Linux": "sudo apt install ffmpeg"}


def python_novo():
    """um Python 3.10 a 3.13, que os pacotes suportam"""
    for c in [sys.executable, *(shutil.which(f"python3.{v}") for v in (12, 11, 13, 10))]:
        if c and subprocess.run([c, "-c", "import sys;sys.exit(not (3,10)<=sys.version_info<(3,14))"]).returncode == 0:
            return c
    return None


def main():
    falta = []

    def linha(ok, nome, dica=""):
        print(f"[{'ok   ' if ok else 'FALTA'}] {nome}" + ("" if ok or not dica else f"\n         {dica}"))
        if not ok:
            falta.append(nome)
    if "--instalar" in sys.argv:
        base = python_novo() or sys.exit("preciso de um Python entre 3.10 e 3.13: https://www.python.org/downloads/")
        if not PY.exists():
            subprocess.run([base, "-m", "venv", str(VENV)], check=True)
        reqs = ["-r", str(AQUI / "requirements.txt")] + (["-r", str(AQUI / "requirements-fundo.txt")] if "--fundo" in sys.argv else [])
        subprocess.run([str(PY), "-m", "pip", "install", "-q", "--upgrade", "pip"], check=True)
        subprocess.run([str(PY), "-m", "pip", "install", "-q", *reqs], check=True)
        if platform.system() == "Darwin" and platform.machine() == "arm64":
            subprocess.run([str(PY), "-m", "pip", "install", "-q", "mlx-whisper"])         # transcrição mais rápida
        if subprocess.run([str(PY), "-m", "playwright", "install", "chromium"], stderr=subprocess.DEVNULL).returncode:
            print("o Chromium não baixou; vou usar o Chrome ou o Edge deste computador, se houver")
    dica = DICA.get(platform.system(), DICA["Linux"])
    linha(bool(shutil.which("ffmpeg") and shutil.which("ffprobe")), "ffmpeg e ffprobe", dica)
    if shutil.which("ffmpeg"):
        f = subprocess.run(["ffmpeg", "-hide_banner", "-filters"], capture_output=True, text=True).stdout
        linha(" ass " in f, "ffmpeg com legenda (libass)", dica)
    # o ambiente próprio, se existir; senão o Python que está rodando
    py = str(PY) if PY.exists() else sys.executable
    for mod, nome in [("numpy", "numpy"), ("scipy", "scipy"), ("cv2", "opencv"), ("PIL", "Pillow"), ("playwright", "playwright"), ("yt_dlp", "yt-dlp"),
                      ("pymupdf", "pymupdf")]:
        linha(subprocess.run([py, "-c", f"import {mod}"], capture_output=True).returncode == 0, nome, "python ambiente.py --instalar")
    linha(any(subprocess.run([py, "-c", f"import {m}"], capture_output=True).returncode == 0 for m in ("faster_whisper", "mlx_whisper")),
          "transcrição (faster-whisper ou mlx-whisper)", "python ambiente.py --instalar")
    linha(subprocess.run([py, "-c", "import sys; sys.path.insert(0, sys.argv[1])\nfrom comum import navegador\n"
                          "from playwright.sync_api import sync_playwright as s\nwith s() as p: navegador(p).close()", str(AQUI)], capture_output=True).returncode == 0, "navegador das cenas (Chromium, Chrome ou Edge)", f'"{py}" -m playwright install chromium')
    print(f"\nPython para rodar as etapas: {py}")
    if falta:
        sys.exit(1)
    print("Tudo pronto. O modelo de voz (1,5 GB) baixa sozinho na primeira transcrição.")


if __name__ == "__main__":
    main()
