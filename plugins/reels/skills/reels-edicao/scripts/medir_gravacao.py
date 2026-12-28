#!/usr/bin/env python3
"""Mede uma gravação (ou o teste de 10 s) e diz o que ajustar antes de gravar tudo.

Uso: python medir_gravacao.py video.mp4
As faixas são pontos de partida, vindas de poucas gravações de celular: valem como alerta, não como nota.
"""
import subprocess
import sys

import cv2
import numpy as np

import som
from comum import info


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    v, dicas = sys.argv[1], []
    i = info(v)
    print(f"{i['w']}x{i['h']}, {i['fps']:.0f} fps, {i['dur']:.0f} s")
    if i["w"] > i["h"]:
        dicas.append("está na horizontal: grave na vertical, senão o recorte perde mais da metade da imagem")
    if min(i["w"], i["h"]) < 1080:
        dicas.append("resolução abaixo de 1080: mude nas configurações da câmera")
    if i["trc"] in ("arib-std-b67", "smpte2084"):
        dicas.append("HDR ligado: desligue, porque a conversão lava os pretos e muda a cor da pele")
    det = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    med = []
    for t in np.linspace(i["dur"] * 0.1, i["dur"] * 0.9, 8):
        b = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{t:.2f}", "-i", v, "-frames:v", "1", "-vf", "scale=1080:-2", "-f", "image2pipe",
                            "-c:v", "png", "-"], capture_output=True).stdout
        im = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR) if b else None
        if im is None:
            continue
        r = det.detectMultiScale(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), 1.1, 6, minSize=(120, 120))
        if not len(r):
            continue
        x, y, w, h = max(r, key=lambda q: q[2])
        L = cv2.cvtColor(im[y:y + h, x:x + w], cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32) / 2.55
        e, d = L[:, : w // 2].mean(), L[:, w // 2:].mean()
        med.append((L.mean(), L.std(), max(e, d) / max(min(e, d), 1), y / im.shape[0], h / im.shape[0],
                    cv2.Laplacian(cv2.resize(cv2.cvtColor(im[y:y + h, x:x + w], cv2.COLOR_BGR2GRAY), (400, 400)), cv2.CV_64F).var()))
    if len(med) < 3:
        dicas.append("rosto pouco visível: fique de frente, do peito para cima, com luz no rosto")
    else:
        brilho, contraste, lado, topo, alt, nit = np.median(med, axis=0)
        print(f"rosto: brilho {brilho:.0f}, contraste {contraste:.0f}, luz lateral {lado:.2f}x, altura {alt * 100:.0f}% do quadro, nitidez {nit:.0f}")
        for ruim, d in [(brilho < 38, "rosto escuro: chegue mais perto da janela ou da luz"), (brilho > 82, "rosto estourado: baixe a exposição"),
                        (contraste < 13, "imagem chapada: ponha a luz de lado ou de cima, não de frente"),
                        (topo < 0.06, "cabeça colada no topo: deixe uma folga"), (alt < 0.14, "rosto pequeno: aproxime a câmera"),
                        (alt > 0.42, "rosto grande demais: afaste a câmera, a edição precisa de folga"),
                        (nit < 25, "imagem mole: limpe a lente e trave o foco no rosto")]:
            if ruim:
                dicas.append(d)
    try:
        vol, pico = som.lufs(v)
        print(f"voz: {vol:.0f} LUFS, pico {pico:.0f} dB")
        if vol < -32:
            dicas.append("voz muito baixa: aproxime o microfone ou o celular")
        if pico > -0.5:
            dicas.append("voz estourando: afaste o microfone ou fale mais baixo")
    except Exception:
        dicas.append("sem som na gravação")
    print("\n".join("- " + d for d in dicas) if dicas else "Tudo certo para gravar.")


if __name__ == "__main__":
    main()
