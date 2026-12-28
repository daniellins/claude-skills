"""Transforma foto ou página de documento em plano com movimento, em MP4 (usado por montar.py)."""
import hashlib
import json
import subprocess
import sys

from comum import COR, FPS, TAGS, H, W, ler_json


def suave(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def medidas(arq, caixas):
    """(largura, altura, a página é escura?) para o marca-texto clarear ou escurecer"""
    from PIL import Image, ImageStat
    im = Image.open(arq).convert("L")
    x0, y0, x1, y1 = (f(c[i] for c in caixas) for i, f in enumerate((min, min, max, max)))
    return *im.size, ImageStat.Stat(im.crop((int(x0), int(y0), int(x1), int(y1)))).median[0] < 110


def animar(peca, arq, alto, dur, foco=None):
    """Foto: aproximação lenta até `foco` [x, y] (0 a 1). Documento (com .json do trecho): aproxima e passa o grifo."""
    from PIL import Image, ImageDraw
    lado = arq.with_suffix(".json")
    caixas = ler_json(lado).get("caixas", []) if lado.exists() else []
    AW, AH = W, H if alto else H // 2
    dest = peca.cor("destaque")
    chave = json.dumps([str(arq), arq.stat().st_mtime, alto, round(dur, 3), foco, caixas, dest])
    pasta = peca.trab / "cenas"
    pasta.mkdir(exist_ok=True)
    s = pasta / ("img-" + hashlib.sha1(chave.encode()).hexdigest()[:12] + ".mp4")
    if s.exists():
        return s
    im = Image.open(arq).convert("RGB")
    IW, IH = im.size
    cheia = min(IW, IH * AW / AH)                                    # maior janela na proporção do plano
    if caixas:
        x0, y0 = min(c[0] for c in caixas), min(c[1] for c in caixas)
        x1, y1 = max(c[2] for c in caixas), max(c[3] for c in caixas)
        lw = min(cheia, max((x1 - x0) * 1.2, (y1 - y0) * 1.8 * AW / AH, cheia * 0.6))
        a, b = ((x0 + x1) / 2, (y0 + y1) / 2, cheia), ((x0 + x1) / 2, (y0 + y1) / 2, lw)
        cor = tuple(int(dest[i:i + 2], 16) for i in (1, 3, 5))
    else:
        fx, fy = foco or (0.5, 0.45)
        a, b = (IW * fx, IH * fy, cheia), (IW * fx, IH * fy, cheia * 0.86)
    enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{AW}x{AH}", "-r", str(FPS), "-i", "-",
                            "-vf", COR, "-c:v", "libx264", "-crf", "15", "-preset", "fast", "-bf", "0", *TAGS, str(s)], stdin=subprocess.PIPE)
    for q in range(round(dur * FPS)):
        t = q / FPS
        k = suave((t - 0.3) / 1.0) if caixas else suave(t / dur)
        cx, cy, lw = (u + (v - u) * k for u, v in zip(a, b))
        lh = lw * AH / AW
        cx, cy = min(max(cx, lw / 2), IW - lw / 2), min(max(cy, lh / 2), IH - lh / 2)
        ox, oy, z = cx - lw / 2, cy - lh / 2, AW / lw
        fr = im.resize((AW, AH), Image.LANCZOS if z > 0.5 else Image.BOX, box=(ox, oy, ox + lw, oy + lh))
        if caixas:
            cam = Image.new("RGBA", fr.size, (0, 0, 0, 0))
            d = ImageDraw.Draw(cam)
            for i, c in enumerate(caixas):
                f = min(1, max(0, (t - 1.2) / 0.9 * len(caixas) - i))
                if f > 0:
                    d.rectangle([(c[0] - ox) * z - 6, (c[1] - oy) * z - 4, (c[0] + (c[2] - c[0]) * f - ox) * z + 6, (c[3] - oy) * z + 4],
                                fill=cor + (110,))
            fr = Image.alpha_composite(fr.convert("RGBA"), cam).convert("RGB")
        enc.stdin.write(fr.tobytes())
    enc.stdin.close()
    if enc.wait():
        sys.exit(f"não consegui animar {arq}")
    return s
