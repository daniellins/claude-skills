#!/usr/bin/env python3
"""Ajuda a pessoa a escolher as cores da marca no onboarding. Só mostra: quem grava é perfil.py, depois que ela escolher.

Uso:
  python cores.py extrair logo.png [--saida cores.png]            cores que aparecem no logo ou no print, com a proporção
  python cores.py sugerir "#2F6FED" [--saida paletas.png]         três paletas a partir de uma cor: fundo escuro, claro e colorido
  python cores.py previa ["fundo,texto,destaque,sobre" ...]       desenha título, lista, selo e legenda com cada paleta
Sem paleta, previa usa a do perfil. Cores em #RRGGBB.
"""
import argparse
import colorsys
import re
import sys

from PIL import Image, ImageDraw, ImageFont

import perfil as pf
from comum import FONTES

hexa = lambda c: "#%02X%02X%02X" % tuple(int(round(v)) for v in c)
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
mistura = lambda a, b, t: hexa([x + (y - x) * t for x, y in zip(rgb(a), rgb(b))])


def cor(h):
    if not re.fullmatch(r"#[0-9A-Fa-f]{6}", h):
        sys.exit(f"'{h}' não é uma cor no formato #RRGGBB")
    return h.upper()


def extrair(arq, saida):
    im = Image.open(arq).convert("RGBA").resize((200, 200))
    b = im.tobytes()
    px = [tuple(b[i:i + 3]) for i in range(0, len(b), 4) if b[i + 3] > 200]
    if not px:
        sys.exit("a imagem é toda transparente")
    faixa = Image.new("RGB", (len(px), 1))
    faixa.putdata(px)
    q = faixa.quantize(8, kmeans=2)
    pal, tons = q.getpalette(), []
    for n, i in sorted(q.getcolors(), reverse=True):
        h = hexa(pal[3 * i:3 * i + 3])
        if n / len(px) >= 0.005 and all(sum(abs(a - b) for a, b in zip(rgb(h), rgb(o))) > 36 for o, _ in tons):
            tons.append((h, n / len(px)))
    f = ImageFont.truetype(str(FONTES / "Montserrat.ttf"), 26)
    out = Image.new("RGB", (190 * len(tons), 200), "white")
    d = ImageDraw.Draw(out)
    for i, (h, p) in enumerate(tons):
        d.rectangle((190 * i, 0, 190 * i + 189, 150), fill=h)
        d.text((190 * i + 95, 176), h, font=f, fill="black", anchor="mm")
        print(f"{h}  {p:.0%}")
    out.save(saida)
    print(saida)


def legivel(base, sobre, minimo):
    """aproxima a cor do branco ou do preto até ler bem em cima de `sobre`"""
    alvo = "#FFFFFF" if pf.contraste("#FFFFFF", sobre) > pf.contraste("#000000", sobre) else "#000000"
    for i in range(21):
        c = mistura(base, alvo, i / 20)
        if pf.contraste(c, sobre) >= minimo:
            return c
    return alvo


def sugerir(c):
    m, _, s = colorsys.rgb_to_hls(*(v / 255 for v in rgb(c)))
    tom = lambda luz, sat: hexa([v * 255 for v in colorsys.hls_to_rgb(m, luz, min(s, sat))])
    out = []
    for nome, fundo in (("fundo escuro", tom(0.08, 0.35)), ("fundo claro", tom(0.96, 0.5)), ("fundo colorido", tom(0.2, 0.75))):
        texto = max((tom(0.09, 0.4), "#FFFFFF"), key=lambda x: pf.contraste(x, fundo))
        dest = legivel(c, fundo, 4.5 if "colorido" in nome else 3.2)
        sobre = max((fundo, texto, tom(0.05, 0.4), "#FFFFFF"), key=lambda x: pf.contraste(x, dest))
        out.append((nome, (fundo, texto, dest, sobre)))
    return out


def previa(paletas, saida):
    fn = lambda t: ImageFont.truetype(str(FONTES / "Baloo2-ExtraBold.ttf"), t)
    W, H = 540, 960
    out = Image.new("RGB", (len(paletas) * (W + 20) - 20, H + 64), "white")
    d = ImageDraw.Draw(out)
    for i, (nome, p) in enumerate(paletas):
        fundo, texto, dest, sobre = p
        x = i * (W + 20)
        d.text((x + W / 2, 32), f"{i + 1}. {nome}", font=fn(32), fill="black", anchor="mm")
        y = 64
        d.rectangle((x, y, x + W - 1, y + H), fill=fundo)
        d.text((x + W / 2, y + 170), "Título do vídeo", font=fn(58), fill=texto, anchor="mm")
        d.text((x + W / 2, y + 232), "com destaque", font=fn(58), fill=dest, anchor="mm")
        for k, t in enumerate(("Primeiro item", "Segundo item", "Terceiro item")):
            yy = y + 310 + k * 92
            d.rounded_rectangle((x + 50, yy, x + W - 50, yy + 74), 20, fill=mistura(fundo, texto, 0.08), outline=dest if k < 2 else mistura(fundo, texto, 0.2), width=3)
            d.ellipse((x + 74, yy + 29, x + 90, yy + 45), fill=dest)
            d.text((x + 110, yy + 38), t, font=fn(32), fill=texto, anchor="lm")
        d.rounded_rectangle((x + 150, y + 610, x + W - 150, y + 672), 31, fill=dest)
        d.text((x + W / 2, y + 642), "Selo ou número", font=fn(28), fill=sobre, anchor="mm")
        w1, w2 = fn(40).getlength("legenda com "), fn(40).getlength("destaque")
        x0 = x + (W - w1 - w2) / 2
        d.rectangle((x0 - 14, y + 712, x0 + w1 + w2 + 14, y + 768), fill=fundo, outline=mistura(fundo, texto, 0.12))
        d.text((x0, y + 741), "legenda com ", font=fn(40), fill=texto, anchor="lm")
        d.text((x0 + w1, y + 741), "destaque", font=fn(40), fill=dest, anchor="lm")
        ruins = pf.cores_ruins(*p)
        print(f"{i + 1}. {nome}: fundo {fundo}, texto {texto}, destaque {dest}, texto no destaque {sobre}" + ("" if not ruins else "\n   " + "\n   ".join(ruins)))
    out.save(saida)
    print(saida)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("acao", choices=("extrair", "sugerir", "previa"))
    ap.add_argument("valores", nargs="*")
    ap.add_argument("--saida", default="cores.png")
    a = ap.parse_args()
    if a.acao != "previa" and len(a.valores) != 1:
        sys.exit(__doc__)
    if a.acao == "extrair":
        return extrair(a.valores[0], a.saida)
    if a.acao == "sugerir":
        return previa(sugerir(cor(a.valores[0])), a.saida)
    if a.valores:
        ps = [(f"opção {i + 1}", tuple(cor(c.strip()) for c in v.split(","))) for i, v in enumerate(a.valores)]
    else:
        perfil, _ = pf.carregar()
        ps = [("cores do perfil", tuple(cor(str(pf.ler(perfil, f"marca.cor_{n}"))) for n in ("fundo", "texto", "destaque", "texto_destaque")))]
    if any(len(p) != 4 for _, p in ps):
        sys.exit("cada paleta tem 4 cores: fundo,texto,destaque,sobre")
    previa(ps, a.saida)


if __name__ == "__main__":
    main()
