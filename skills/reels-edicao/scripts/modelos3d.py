#!/usr/bin/env python3
"""Baixa e prepara as pessoas usadas nas cenas 3D (cerca de 170 MB baixados, 15 MB guardados em ~/.reels-kit/3d).

Uso: python modelos3d.py               baixa o que falta e confere
     python modelos3d.py --conferir    só confere: sai com 0 se está pronto
Origem: Microsoft Rocketbox, licença MIT (github.com/microsoft/Microsoft-Rocketbox): dois atletas com esqueleto e movimentos
captados de pessoas reais. A versão é fixa e cada arquivo é conferido pela assinatura. As máscaras separam camisa, calção,
meias e detalhes, para a cena vestir a pessoa com as cores do perfil, sem marca nem patrocinador.
"""
import concurrent.futures as cf
import hashlib
import io
import json
import sys
import urllib.request
from pathlib import Path

DEST = Path.home() / ".reels-kit" / "3d"
VERSAO = "0943055db6ec570bcef9f2c8b41c9e5467c808f9"
BASE = f"https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/{VERSAO}/"
AV, XY, PARADO = "Assets/Avatars/Professions/", "Assets/Animations/all_animations_max_motextr_xy/", "Assets/Animations/all_animations_max_motextr_static/"
MODELOS = {
    "atleta-a.fbx": (AV + "Sports_Male_02/Export/Sports_Male_02.fbx", "0f49c77aef3d53e7cc37e7b8261f64541e7fa05b"),
    "atleta-b.fbx": (AV + "Sports_Male_03/Export/Sports_Male_03.fbx", "6e1a3e6cb6bb5a52a5fc17968c70ef64132e3a9f"),
    "correr-rapido.fbx": (XY + "m_run_fast_01.max.fbx", "3c07e032de09173b6d9e0ffd6218943bc6ebcefd"),
    "correr.fbx": (XY + "m_run_neutral.max.fbx", "f6346c68a30da9b89b4d561de885818c0e2f4080"),
    "trotar.fbx": (XY + "m_run_slow_01.max.fbx", "9ed8f785c6263bac000ea34caec497a1d6c36128"),
    "andar.fbx": (XY + "m_walk_neutral.max.fbx", "f8816638330d02fb31920d46851188b920d66ab1"),
    "parado.fbx": (PARADO + "m_idle_neutral_01.max.fbx", "a2d92c3326a9c503af677c9fa6082387f060d6c4"),
    "agachado.fbx": (PARADO + "m_crouch_idle.max.fbx", "cded1a52cd9e0683a3fdcda768ac70617a78d88f"),
    "comemorar.fbx": (PARADO + "m_cheer_03.max.fbx", "4dedcaf78e8ba0c81d45b0c076e8d2226f1cb39f"),
    "comemorar-2.fbx": (PARADO + "m_cheer_04.max.fbx", "49b4f42a8000dfccc51346ee204cde4e62bb8031"),
}
T2, T3 = AV + "Sports_Male_02/Textures/m301_", AV + "Sports_Male_03/Textures/m300_"
TEXTURAS = {
    "atleta-a-corpo": (T2 + "body_color.tga", "88777511e802c39a97701393aca916c8ca7b3ff8"),
    "atleta-a-corpo-relevo": (T2 + "body_normal.tga", "3e998be40cc7a0d438ad8808ffe1b333d275bb71"),
    "atleta-a-rosto": (T2 + "head_color.tga", "27b77586c21bb0920a26fc0f0796ea595177cdff"),
    "atleta-a-rosto-relevo": (T2 + "head_normal.tga", "ecc0ba2e994653f931bb6ddfd90de26cd41a3727"),
    "atleta-b-corpo": (T3 + "body_color.tga", "6c4920e8c657e9e829326fce37c6e65447922259"),
    "atleta-b-corpo-relevo": (T3 + "body_normal.tga", "c8ef0c2fa3dd3503cb3b573c4d49a069b16268a3"),
    "atleta-b-rosto": (T3 + "head_color.tga", "8acd8ddcbc5d2ede2756d30afcc1d84c75b299c5"),
    "atleta-b-rosto-relevo": (T3 + "head_normal.tga", "465b2f0a2b877006486bed46e13631ea93d7469c"),
    "atleta-b-cabelo": (T3 + "opacity_color.tga", "7cc874572152015161e98069bd1400dc301b6ebd"),
}
LADO = 1024


def baixar(caminho, sha):
    for tentativa in range(3):
        try:
            b = urllib.request.urlopen(urllib.request.Request(BASE + caminho, headers={"User-Agent": "reels-kit"}), timeout=120).read()
            break
        except OSError:
            if tentativa == 2:
                raise
    if hashlib.sha1(b"blob %d\0" % len(b) + b).hexdigest() != sha:                 # a mesma assinatura que o git usa
        raise ValueError(f"{caminho}: o arquivo baixado não é o esperado")
    return b


def mascara(rgb, barra):
    """R: camisa; G: calção; B: meias; alfa: 0 onde há detalhe (gola e barras). Regiões medidas no mapa da Rocketbox. `barra`: fim da camisa."""
    import numpy as np
    from PIL import Image, ImageDraw
    n = rgb.shape[0]

    def area(*pols):
        m = Image.new("L", (n, n))
        for p in pols:
            ImageDraw.Draw(m).polygon([(x / 800 * n, y / 800 * n) for x, y in p], fill=255)
        return np.asarray(m) > 0
    c = rgb.astype(int)
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    detalhe = (r > 120) & (g < 95) & (b < 70) & (r - g > 90)
    camisa = area([(255, 0), (545, 0), (545, 240), (596, 240), (596, 505), (540, 505), (540, 675), (490, barra), (330, barra), (258, 675), (258, 505), (190, 505), (190, 240), (255, 240)])
    calcao = area([(0, 0), (250, 0), (250, 162), (0, 162)], [(560, 0), (800, 0), (800, 162), (560, 162)], [(222, 0), (278, 0), (278, 240), (222, 240)], [(522, 0), (580, 0), (580, 240), (522, 240)])
    meias = area([(0, 247), (212, 247), (212, 458), (0, 458)], [(590, 247), (800, 247), (800, 458), (590, 458)])
    pele = (r - b > 38) & (r > 70) & ~detalhe
    meias &= ~pele
    # só o decote e os ombros da camisa podem ter detalhe; a marca do peito some
    peito = area([(330, 470), (470, 470), (470, 545), (330, 545)], [(330, 60), (470, 60), (470, 330), (330, 330)])
    out = np.zeros((n, n, 4), np.uint8)
    out[..., 0] = 255 * (camisa & ~calcao)
    out[..., 1] = 255 * calcao
    out[..., 2] = 255 * meias
    out[..., 3] = 255 - 255 * (detalhe & (camisa | calcao) & ~peito)
    return out


def textura(nome):
    import numpy as np
    from PIL import Image
    caminho, sha = TEXTURAS[nome]
    im = Image.open(io.BytesIO(baixar(caminho, sha)))
    if nome.endswith("cabelo"):
        im.convert("RGBA").resize((LADO, LADO), Image.LANCZOS).save(DEST / f"{nome}.png")
        return
    im = im.convert("RGB")
    if nome.endswith("corpo"):
        m = Image.fromarray(mascara(np.asarray(im), 676 if "-a-" in nome else 740), "RGBA")
        canais = [x.resize((LADO, LADO), Image.LANCZOS) for x in m.split()]
        Image.merge("RGB", canais[:3]).save(DEST / f"{nome}-mascara.png")
        canais[3].save(DEST / f"{nome}-detalhe.png")
    im.resize((LADO, LADO), Image.LANCZOS).save(DEST / f"{nome}.jpg", quality=92)


def esperados():
    f = [*MODELOS]
    for n in TEXTURAS:
        f += [f"{n}.png"] if n.endswith("cabelo") else [f"{n}.jpg"]
        f += [f"{n}-mascara.png", f"{n}-detalhe.png"] if n.endswith("corpo") else []
    return f


def pronto():
    v = DEST / "versao.json"
    return v.exists() and json.loads(v.read_text(encoding="utf-8")).get("versao") == VERSAO and all((DEST / f).exists() for f in esperados())


def main():
    if set(sys.argv[1:]) - {"--conferir"}:
        sys.exit(__doc__)
    if "--conferir" in sys.argv or pronto():
        print("modelos 3D prontos em" if pronto() else "faltam os modelos 3D. Rode: python modelos3d.py. Pasta:", DEST)
        sys.exit(not pronto())
    DEST.mkdir(parents=True, exist_ok=True)
    print("baixando cerca de 170 MB da Microsoft Rocketbox (licença MIT)...", flush=True)
    with cf.ThreadPoolExecutor(6) as ex:
        fs = {ex.submit(lambda n=n, c=c, s=s: (DEST / n).write_bytes(baixar(c, s))): n for n, (c, s) in MODELOS.items()}
        fs |= {ex.submit(textura, n): n for n in TEXTURAS}
        for f in cf.as_completed(fs):
            f.result()
            print("  ok", fs[f], flush=True)
    lic = urllib.request.urlopen(BASE + "LICENSE.md", timeout=60).read()
    (DEST / "LICENCA-rocketbox.md").write_bytes(lic)
    (DEST / "versao.json").write_text(json.dumps(dict(versao=VERSAO, origem="https://github.com/microsoft/Microsoft-Rocketbox", licenca="MIT")) + "\n", encoding="utf-8")
    print("prontos em", DEST)


if __name__ == "__main__":
    main()
