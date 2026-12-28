#!/usr/bin/env python3
"""Opcional. Troca o fundo atrás da pessoa -> trabalho/rosto_fundo.mp4 (depois ponha "fundo_trocado": true no plano.json)

Uso: python fundo.py <peca> --imagem marca/estante.jpg --teste 12.0          4 quadros a partir de 12 s, para ver a borda
     python fundo.py <peca> --imagem marca/estante.jpg [--modelo rvm|birefnet] vídeo inteiro
  rvm       rápido, borda estável. Bom com parede lisa atrás.
  birefnet  bem mais lento, melhor quando há objeto escuro colado no corpo.
Precisa de requirements-fundo.txt. Faça o --teste no trecho mais difícil antes de rodar tudo.
O recorte fica salvo em trabalho/mascara-<modelo>.mkv: trocar só a imagem de fundo não refaz o recorte.
"""
import subprocess
import sys
import time

import cv2
import numpy as np

from comum import FPS, TAGS, Peca, argumentos, info

MW, MH = 540, 960
# versões fixas, para não executar código diferente amanhã
RVM = "PeterL1n/RobustVideoMatting:53d74c6826735f01f4406b5ca9075eee27bec094"
BIREFNET, REV = "ZhengPeng7/BiRefNet-portrait", "b6561965a70070d9143fd9e558f6ca3c481510db"


def modelo(nome):
    import torch
    disp = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
    if nome == "rvm":
        m, est = torch.hub.load(RVM, "mobilenetv3", trust_repo=True).to(disp).eval(), [None] * 4

        @torch.no_grad()
        def f(rgb):
            x = torch.from_numpy(rgb.copy()).permute(2, 0, 1)[None].float().div(255).to(disp)
            _, a, *r = m(x, *est, downsample_ratio=0.4)
            est[:] = r
            return a[0, 0].cpu().numpy()
        return f, disp
    from transformers import AutoModelForImageSegmentation
    m = AutoModelForImageSegmentation.from_pretrained(BIREFNET, revision=REV, trust_remote_code=True).to(disp).eval()
    if disp != "cpu":
        m = m.half()
    med, dp = np.array([0.485, 0.456, 0.406], np.float32), np.array([0.229, 0.224, 0.225], np.float32)

    @torch.no_grad()
    def g(rgb):
        x = (cv2.resize(rgb, (512, 512), interpolation=cv2.INTER_AREA).astype(np.float32) / 255 - med) / dp
        x = torch.from_numpy(x).permute(2, 0, 1)[None].to(disp)
        return m(x.half() if disp != "cpu" else x)[-1].sigmoid().float().cpu().numpy()[0, 0]
    return g, disp


def ler(arq, w, h, canais, extra=(), vf=None):
    p = subprocess.Popen(["ffmpeg", "-nostdin", "-v", "error", *extra, "-i", str(arq), *(["-vf", vf] if vf else []), "-f", "rawvideo", "-pix_fmt",
                          "rgb24" if canais == 3 else "gray", "-"], stdout=subprocess.PIPE)
    while len(b := p.stdout.read(w * h * canais)) == w * h * canais:
        yield np.frombuffer(b, np.uint8).reshape((h, w, 3) if canais == 3 else (h, w))


def main():
    a = argumentos(__doc__, [("--imagem", dict(required=True)), ("--modelo", dict(choices=["rvm", "birefnet"], default="rvm")), ("--teste", dict(type=float))])
    pc = Peca(a.peca)
    rosto = pc.trab / "rosto.mp4"
    i = info(rosto)
    LW, LH = i["w"], i["h"]
    im = cv2.imread(str(pc.arquivo(a.imagem)))
    if im is None:
        sys.exit("não consegui abrir a imagem de fundo")
    s = max(LW / im.shape[1], LH / im.shape[0])
    im = cv2.resize(im, (int(im.shape[1] * s + 1), int(im.shape[0] * s + 1)), interpolation=cv2.INTER_CUBIC)
    y, x = (im.shape[0] - LH) // 2, (im.shape[1] - LW) // 2
    # desfocado e um pouco mais escuro: o fundo não pode disputar com o rosto
    bg = cv2.cvtColor(cv2.GaussianBlur(im[y:y + LH, x:x + LW], (0, 0), LW / 150), cv2.COLOR_BGR2RGB).astype(np.float32) * 0.85

    def compor(fr, m, ant):
        m = cv2.resize(m.astype(np.float32), (LW, LH), interpolation=cv2.INTER_LINEAR)
        m = np.clip((m - 0.2) / 0.65, 0, 1)
        m = m if ant is None else 0.75 * m + 0.25 * ant
        k = cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3), np.uint8)), (0, 0), 1.3)[..., None]
        return (fr * k + bg * (1 - k)).astype(np.uint8), m
    red = f"scale={MW * 2}:{MH * 2}"
    if a.teste is not None:
        f, disp = modelo(a.modelo)
        ex = ["-ss", str(a.teste), "-t", "2"]
        out, t0, n = [], time.time(), 0
        for n, (pq, gr) in enumerate(zip(ler(rosto, MW * 2, MH * 2, 3, ex, red), ler(rosto, LW, LH, 3, ex))):
            m = f(pq)
            if n % 15 == 14:
                out.append(cv2.resize(compor(gr, m, None)[0], (540, 960)))
        v = (time.time() - t0) / (n + 1)
        cv2.imwrite(str(pc.trab / "teste-fundo.jpg"), cv2.cvtColor(np.hstack(out), cv2.COLOR_RGB2BGR))
        print(f"trabalho/teste-fundo.jpg | {v:.2f} s por quadro em {disp}; vídeo inteiro: cerca de {v * i['quadros'] / 60:.0f} min")
        return
    masc = pc.trab / f"mascara-{a.modelo}.mkv"
    if not masc.exists() or masc.stat().st_mtime < rosto.stat().st_mtime:
        f, disp = modelo(a.modelo)
        tmp = pc.trab / "mascara.parcial.mkv"
        e = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{MW}x{MH}", "-r", str(FPS), "-i", "-", "-c:v", "ffv1",
                              str(tmp)], stdin=subprocess.PIPE)
        for n, pq in enumerate(ler(rosto, MW * 2, MH * 2, 3, vf=red), 1):
            e.stdin.write((cv2.resize(f(pq), (MW, MH), interpolation=cv2.INTER_AREA).clip(0, 1) * 255).astype(np.uint8).tobytes())
            if n % 300 == 0:
                print(f"recorte: {n} de {i['quadros']} quadros", flush=True)
        e.stdin.close()
        e.wait()
        tmp.replace(masc)
    e = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{LW}x{LH}", "-r", str(FPS), "-i", "-", "-vf",
                          "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-bf", "0", "-g", "15",
                          *TAGS, str(pc.trab / "rosto_fundo.mp4")], stdin=subprocess.PIPE)
    ant, n = None, 0
    for fr, m in zip(ler(rosto, LW, LH, 3), ler(masc, MW, MH, 1)):
        q, ant = compor(fr, m / 255, ant)
        e.stdin.write(q.tobytes())
        n += 1
    e.stdin.close()
    e.wait()
    print(f"ok trabalho/rosto_fundo.mp4 ({n} quadros). Ponha \"fundo_trocado\": true no plano.json")


if __name__ == "__main__":
    main()
