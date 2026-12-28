#!/usr/bin/env python3
"""Mídia gerada por IA, opcional: imagem, vídeo e trilha. O resultado entra com origem registrada e com o prompt guardado.

Uso:
  python gerar.py <peca> imagem "<prompt>" --bloco causa [--via codex|fal] [--proporcao 9:16]
  python gerar.py <peca> video "<movimento>" --imagem broll/causa.png --bloco causa [--seg 5] --pago-ok
  python gerar.py <peca> trilha "<estilo, clima, instrumentos>" [--seg 45] --pago-ok

--via codex usa o Codex com o login do ChatGPT (conta do plano da pessoa, sem cobrança de API). fal.ai e ElevenLabs cobram por uso:
só rodam com --pago-ok, que você põe depois de dizer o custo e a pessoa autorizar aquela geração.
Modelos: variáveis FAL_IMAGEM (padrão fal-ai/nano-banana-pro) e FAL_VIDEO (padrão fal-ai/kling-video/v3/pro/image-to-video).
Imagem realista gerada precisa de aviso no post. Nunca gere pessoa real, nem cena que se passe por registro de um fato.
"""
import argparse
import base64
import datetime as dt
import json
import mimetypes
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

from broll import registrar
from chaves import chave
from comum import Peca

CODEX_MAC = "/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex"


def http(url, cab, corpo=None, espera=180):
    req = urllib.request.Request(url, headers={"User-Agent": "reels-edicao/1.0", "Content-Type": "application/json", **cab},
                                 data=json.dumps(corpo).encode() if corpo is not None else None)
    try:
        return urllib.request.urlopen(req, timeout=espera).read()
    except urllib.error.HTTPError as e:
        sys.exit(f"o serviço respondeu {e.code}: {e.read()[:400].decode(errors='replace')}")
    except OSError as e:
        sys.exit(f"sem conexão com o serviço: {e}")


def fal(modelo, entrada):
    cab = {"Authorization": f"Key {chave('FAL_KEY')}"}
    j = json.loads(http(f"https://queue.fal.run/{modelo}", cab, entrada, 60))
    for _ in range(600):
        s = json.loads(http(j["status_url"], cab, espera=60)).get("status")
        if s == "COMPLETED":
            return json.loads(http(j["response_url"], cab, espera=60))
        if s not in ("IN_QUEUE", "IN_PROGRESS"):
            sys.exit(f"fal.ai: a geração terminou com {s}")
        time.sleep(2)
    sys.exit("fal.ai: passou de 20 minutos sem terminar")


def codex():
    return shutil.which("codex") or (CODEX_MAC if Path(CODEX_MAC).exists() else None)


def imagem_codex(prompt, proporcao, destino):
    exe = codex() or sys.exit("Codex não encontrado. Instale o app do ChatGPT ou o Codex CLI, ou use --via fal")
    st = subprocess.run([exe, "login", "status"], capture_output=True, text=True)
    if "ChatGPT" not in st.stdout + st.stderr:
        sys.exit("o Codex não está com o login do ChatGPT. A pessoa roda: codex login")
    amb = {k: v for k, v in os.environ.items() if not k.startswith("OPENAI_")}         # nunca cai na cobrança da API
    with tempfile.TemporaryDirectory() as d:
        r = subprocess.run([exe, "exec", "--skip-git-repo-check", "--sandbox", "workspace-write", "-c", "model_reasoning_effort=low",
                            f"Gere UMA imagem com sua ferramenta de geração de imagem e salve como saida.png nesta pasta. Proporção {proporcao}. "
                            f"Descrição: {prompt} Não faça mais nada."], cwd=d, env=amb, capture_output=True, text=True, stdin=subprocess.DEVNULL, timeout=600)
        g = Path(d) / "saida.png"
        if not g.exists():
            sys.exit("o Codex não gerou a imagem:\n" + (r.stdout + r.stderr)[-800:])
        shutil.copy(g, destino)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("peca")
    ap.add_argument("tipo", choices=["imagem", "video", "trilha"])
    ap.add_argument("prompt")
    ap.add_argument("--bloco", default="gerado")
    ap.add_argument("--via", choices=["codex", "fal"], default="codex")
    ap.add_argument("--proporcao", default="9:16")
    ap.add_argument("--imagem")
    ap.add_argument("--seg", type=int, default=0)
    ap.add_argument("--pago-ok", action="store_true")
    a = ap.parse_args()
    pc = Peca(a.peca)
    if (a.tipo != "imagem" or a.via == "fal") and not a.pago_ok:
        sys.exit("esta geração é paga. Diga à pessoa o serviço, o modelo e o custo estimado, peça autorização e rode de novo com --pago-ok")
    marca = f"{dt.datetime.now():%H%M%S}"
    if a.tipo == "imagem":
        s = pc.broll / f"{a.bloco}-ia-{marca}.png"
        if a.via == "codex":
            modelo = "Codex (ChatGPT)"
            imagem_codex(a.prompt, a.proporcao, s)
        else:
            modelo = os.environ.get("FAL_IMAGEM", "fal-ai/nano-banana-pro")
            r = fal(modelo, dict(prompt=a.prompt, aspect_ratio=a.proporcao, num_images=1, resolution="2K", output_format="png"))
            s.write_bytes(http(r["images"][0]["url"], {}, espera=300))
    elif a.tipo == "video":
        modelo = os.environ.get("FAL_VIDEO", "fal-ai/kling-video/v3/pro/image-to-video")
        img = pc.arquivo(a.imagem or sys.exit("o vídeo parte de uma imagem: use --imagem broll/arquivo.png"))
        uri = f"data:{mimetypes.guess_type(img.name)[0] or 'image/png'};base64," + base64.b64encode(img.read_bytes()).decode()
        r = fal(modelo, dict(prompt=a.prompt, start_image_url=uri, duration=str(a.seg or 5), generate_audio=False))
        s = pc.broll / f"{a.bloco}-ia-{marca}.mp4"
        s.write_bytes(http(r["video"]["url"], {}, espera=300))
    else:
        modelo = "ElevenLabs Music"
        s = pc.dir / "trilha" / f"trilha-ia-{marca}.mp3"
        s.parent.mkdir(exist_ok=True)
        s.write_bytes(http("https://api.elevenlabs.io/v1/music", {"xi-api-key": chave("ELEVENLABS_API_KEY")},
                           dict(prompt=a.prompt + ". Instrumental, sem voz.", music_length_ms=(a.seg or 45) * 1000), 300))
        print(f"Para usar: no plano.json, \"trilha\": \"{s.relative_to(pc.dir).as_posix()}\". Confira no plano da pessoa se o uso comercial é permitido.")
    s.with_suffix(s.suffix + ".prompt.txt").write_text(f"{modelo}\n{a.prompt}\n", encoding="utf-8")
    with open(pc.dir / "gerados.csv", "a", encoding="utf-8") as f:
        f.write(f'{dt.datetime.now():%Y-%m-%d %H:%M},"{modelo}",{a.seg or ""},{s.name}\n')
    if a.tipo != "trilha":
        registrar(pc, s.name, licenca=f"gerada por IA ({modelo})", credito="Imagem gerada por IA", origem="IA")
        print("Olhe a imagem antes de usar: mãos, letras, logotipo inventado, rosto parecido com alguém.")


if __name__ == "__main__":
    main()
