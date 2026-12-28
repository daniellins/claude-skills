#!/usr/bin/env python3
"""Etapa 7. Capa 1080x1920. Tudo que importa fica no recorte 3:4 da grade do perfil (y de 240 a 1680), sem cobrir o rosto.

Uso: python capa.py <peca> --candidatos                      9 quadros do rosto para escolher (saida/capa-candidatos.jpg)
     python capa.py <peca> --em 12.4 [--topo broll/x.jpg]    gera saida/capa.jpg e saida/capa-grade.jpg (prévia do recorte)
Com --topo a capa fica dividida: imagem do assunto em cima, rosto embaixo. A frase vem de roteiro.json, em capa.frase;
[palavra] entre colchetes recebe o destaque. Escolha um quadro de boca fechada e olhar na lente.
"""
import io
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from comum import FONTES, VIDEOS, H, W, Peca, argumentos, narrado

TOPO = 920                                    # altura da imagem do assunto na capa dividida


def quadro(arq, t):
    b = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{t:.3f}", "-i", str(arq), "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"],
                       capture_output=True).stdout
    if not b:
        sys.exit(f"não há quadro em {t} s")
    return Image.open(io.BytesIO(b)).convert("RGB")


def rosto(im):
    import cv2
    g = cv2.cvtColor(np.asarray(im.resize((540, 960))), cv2.COLOR_RGB2GRAY)
    r = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml").detectMultiScale(g, 1.1, 6, minSize=(60, 60))
    if not len(r):
        return None
    x, y, w, h = max(r, key=lambda q: q[2])
    return (x + w / 2) / 540, y / 960, h / 960


def cobrir(im, w, h):
    s = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def main():
    a = argumentos(__doc__, [("--candidatos", dict(action="store_true")), ("--em", dict(type=float)), ("--topo", {}), ("--credito", dict(default=""))])
    pc = Peca(a.peca)
    c = pc.json("cortes.json", "Rode cortar.py antes.")
    video = pc.trab / "rosto_fundo.mp4"
    video = video if video.exists() else pc.trab / "rosto.mp4"
    if narrado(pc):                                        # sem rosto, a capa sai de um quadro do vídeo pronto
        video = Path(pc.json("planos.json", "Rode montar.py antes.")["arquivo"])
    if a.candidatos or a.em is None:
        # fim de cada trecho: é onde a boca fecha
        ts = [t["saida"] + t["quadros"] / 30 - 0.08 for t in c["trechos"]]
        ts = [ts[i] for i in sorted({round(x) for x in np.linspace(0, len(ts) - 1, min(9, len(ts)))})]
        folha = Image.new("RGB", (3 * 366, (len(ts) + 2) // 3 * 676), (20, 20, 24))
        d, f = ImageDraw.Draw(folha), ImageFont.truetype(str(FONTES / "Montserrat.ttf"), 26)
        for i, t in enumerate(ts):
            folha.paste(quadro(video, t).resize((360, 640)), (i % 3 * 366, i // 3 * 676 + 34))
            d.text((i % 3 * 366 + 8, i // 3 * 676 + 2), f"--em {t:.2f}", font=f, fill=(255, 255, 255))
        folha.save(pc.saida / "capa-candidatos.jpg", quality=88)
        print("saida/capa-candidatos.jpg")
        return
    frase = (pc.roteiro.get("capa") or {}).get("frase") or sys.exit("roteiro.json sem capa.frase")
    cor = lambda k, p: tuple(int(pc.cfg(k, p)[i:i + 2], 16) for i in (1, 3, 5))
    fundo, texto = cor("marca.cor_fundo", "#14141A"), cor("marca.cor_texto", "#FFFFFF")
    dest, sobre = cor("marca.cor_destaque", "#FFC247"), cor("marca.cor_texto_destaque", "#14141A")
    im = quadro(video, a.em).resize((W, H), Image.LANCZOS)
    r = rosto(im)
    capa = im
    partes = [[(t.strip("[]"), t.startswith("[")) for t in re.split(r"(\[[^\]]+\])", l) if t] for l in frase]
    tam = 100
    while True:
        f = ImageFont.truetype(str(FONTES / "Montserrat.ttf"), tam)
        f.set_variation_by_axes([800])
        larg = [sum(f.getlength(t) for t, _ in ps) for ps in partes]
        if max(larg) <= 860 or tam <= 44:
            break
        tam -= 4
    lh = int(tam * 1.28)
    bw, bh = max(larg) + 110, lh * len(partes) + 84
    if a.topo:
        meio = 880
    elif r and (r[1] + r[2] * 1.08) * H + 40 + bh <= 1660:
        meio = (r[1] + r[2] * 1.08) * H + 40 + bh / 2      # abaixo do queixo
    elif r and (r[1] - r[2] * 0.35) * H - bh >= 330:
        meio = (r[1] - r[2] * 0.35) * H - bh / 2           # acima da cabeça
    else:
        meio = 960
        print("aviso: não achei espaço livre fora do rosto; escolha outro quadro (--em) ou use --topo")
    if a.topo:
        arq = pc.arquivo(a.topo)
        topo = cobrir(quadro(arq, 1.0) if arq.suffix.lower() in VIDEOS else Image.open(arq).convert("RGB"), W, TOPO)
        cx, y0, alt = r or (0.5, 0.25, 0.25)
        esc = min(1.4, max(1.0, 560 / (alt * H)))          # nunca menor que a tela: sobraria faixa vazia dos lados
        p = im.resize((round(W * esc), round(H * esc)), Image.LANCZOS)
        capa = Image.new("RGB", (W, H), fundo)
        py = min(int(meio + bh / 2 + 10 - y0 * H * esc), TOPO - 160)       # testa logo abaixo da caixa da frase
        py = max(py, H - p.height)
        capa.paste(p, (min(0, max(W - p.width, int(W / 2 - cx * W * esc))), py))
        m = Image.fromarray((np.clip((TOPO - np.arange(TOPO)) / 160, 0, 1) * 255).astype(np.uint8)[:, None].repeat(W, 1))
        capa.paste(topo, (0, 0), m)
    d = ImageDraw.Draw(capa, "RGBA")
    x0, y0 = (W - bw) / 2, meio - bh / 2
    d.rounded_rectangle((x0, y0, x0 + bw, y0 + bh), 36, fill=fundo + (240,))
    for i, ps in enumerate(partes):
        x, y = (W - larg[i]) / 2, y0 + 42 + lh * i + lh / 2
        for t, eh in ps:
            w = d.textlength(t, font=f)
            if eh:
                d.rounded_rectangle((x - 14, y - lh * 0.46, x + w + 14, y + lh * 0.46), 16, fill=dest)
            d.text((x, y), t, font=f, fill=sobre if eh else texto, anchor="lm")
            x += w
    selo = pc.roteiro.get("selo")
    if selo:
        g = ImageFont.truetype(str(FONTES / "Montserrat.ttf"), 38)
        g.set_variation_by_axes([700])
        w = d.textlength(selo, font=g)
        d.rounded_rectangle(((W - w) / 2 - 28, y0 - 82, (W + w) / 2 + 28, y0 - 18), 32, fill=dest)
        d.text((W / 2, y0 - 50), selo, font=g, fill=sobre, anchor="mm")
    if a.credito:
        g = ImageFont.truetype(str(FONTES / "Montserrat.ttf"), 24)
        d.text((W - 30, 262), a.credito, font=g, fill=(255, 255, 255, 220), anchor="rt", stroke_width=1, stroke_fill=(0, 0, 0, 160))
    capa.save(pc.saida / "capa.jpg", quality=95)
    capa.crop((0, 240, W, 1680)).resize((540, 720)).save(pc.saida / "capa-grade.jpg", quality=90)
    print("saida/capa.jpg (envie esta) e saida/capa-grade.jpg (só para conferir o recorte da grade)")


if __name__ == "__main__":
    main()
