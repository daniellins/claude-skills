#!/usr/bin/env python3
"""Etapa 3. Corta a fala, tira as pausas longas, acelera e junta -> trabalho/rosto.mp4, voz.wav, palavras.json, cortes.json

As bordas saem do nível do áudio, não do tempo da transcrição, que come o começo de palavras suaves.
Cada trecho tem um número inteiro de quadros e o áudio exato desses quadros: imagem e voz não saem de sincronia.
Uso: python cortar.py <peca> [--pausa 0.5] [--limpar] [--espelhar]
  --pausa     silêncio dentro do bloco, em segundos, a partir do qual a pausa é encurtada
  --limpar    redução leve de ruído (só se a gravação tiver chiado; compare com e sem)
  --espelhar  desfaz a imagem espelhada da câmera frontal (confira texto na roupa e no fundo)
"""
import subprocess
import sys
from difflib import SequenceMatcher

import numpy as np
import scipy.io.wavfile as wf

from comum import COR, FPS, SR, TAGS, Peca, argumentos, ff, gravar_json, info, ler_json, norm, tomadas

PASSO = 0.01


class Audio:
    """nível do áudio de uma tomada em janelas de 10 ms"""

    def __init__(self, wav):
        sr, x = wf.read(wav)
        x = x.astype(np.float64) / 32768
        h = int(sr * PASSO)
        n = len(x) // h
        self.e = 20 * np.log10(np.sqrt((x[: n * h].reshape(n, h) ** 2).mean(1)) + 1e-6)
        fala = np.percentile(self.e, 95)
        self.lim = min(max(np.percentile(self.e, 10) + 6, fala - 45), fala - 25)
        self.dur = n * PASSO

    def quieto(self, i, n):
        t = self.e[max(0, i): max(0, i) + n]
        return len(t) == n and (t < self.lim).all()

    def vale(self, a, b, lado):
        """ponto baixo do som entre duas palavras coladas; `lado` -1 é o começo desse vale e 1 é o fim, junto da palavra que fica"""
        i, j = max(0, int(a / PASSO)), min(len(self.e), int(b / PASSO) + 1)
        if j - i < 3:
            return max(0, (a + b) / 2)
        m = np.convolve(np.pad(self.e[i:j], 1, mode="edge"), np.ones(3) / 3, "valid")
        k = n = int(np.argmin(m))
        while 0 <= k + lado < len(m) and m[k + lado] < m[n] + 4:
            k += lado
        return (i + k + 0.5) * PASSO

    def inicio(self, t, antes=None, folga=0.4):
        """`antes`: fim da palavra anterior, que ficou de fora. Sem ela, "que um" vira um pedaço de "que" no começo"""
        colada, i = antes is not None and t - antes < folga, int(t / PASSO)
        limite = min(antes, t) - 0.05 if colada else t - folga
        for j in range(i, max(12, int(limite / PASSO)), -1):
            if self.quieto(j - 12, 12):
                return max(j * PASSO - 0.08, limite, 0)
        return self.vale(limite, t + 0.05, 1) if colada and t - antes < 0.3 else max(0, t - 0.12)

    def fim(self, t, depois=None, folga=0.4):
        """`depois`: começo da palavra seguinte, que ficou de fora"""
        colada, i = depois is not None and depois - t < folga, int(t / PASSO)
        limite = max(depois, t) + 0.05 if colada else t + folga
        for j in range(i, int(limite / PASSO)):
            if self.quieto(j, 15):
                return min(j * PASSO + 0.10, limite, self.dur)
        return self.vale(t - 0.05, limite, -1) if colada and depois - t < 0.3 else min(t + 0.2, self.dur)

    def pausas(self, a, b, minimo):
        """silêncios de pelo menos `minimo` s dentro de [a, b]"""
        out, k = [], None
        for i in range(int(a / PASSO), int(b / PASSO) + 1):
            q = i < len(self.e) and self.e[i] < self.lim
            if q and k is None:
                k = i
            if not q and k is not None:
                if (i - k) * PASSO >= minimo:
                    out.append((k * PASSO, i * PASSO))
                k = None
        return out


def casar_texto(fala, ws):
    """Dá às palavras ouvidas a grafia do roteiro. Devolve ([{p, ini, fim}], faltou, sobrou)"""
    rot = fala.split()
    a, b = [norm(x) for x in rot], [norm(w["p"]) for w in ws]
    out, faltou, sobrou = [], [], []
    for op, i1, i2, j1, j2 in SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == "equal":
            out += [dict(p=rot[i], ini=ws[j]["ini"], fim=ws[j]["fim"]) for i, j in zip(range(i1, i2), range(j1, j2))]
        elif op == "delete":
            # travessão ou pontuação solta não é palavra que faltou
            faltou += [x for x in rot[i1:i2] if norm(x)]
        elif op == "insert":
            sobrou += [w["p"] for w in ws[j1:j2]]
            out += [dict(w) for w in ws[j1:j2]]
        else:
            ta, tb = "".join(a[i1:i2]), "".join(b[j1:j2])
            parecido = SequenceMatcher(None, ta, tb).ratio() >= 0.4 or any(c.isdigit() for c in ta + tb)
            if parecido:                                    # erro de reconhecimento: vale o roteiro
                t0, t1, n = ws[j1]["ini"], ws[j2 - 1]["fim"], i2 - i1
                out += [dict(p=rot[i1 + k], ini=t0 + (t1 - t0) * k / n, fim=t0 + (t1 - t0) * (k + 1) / n) for k in range(n)]
            else:                                           # a pessoa disse outra coisa: vale o que foi dito
                faltou += rot[i1:i2]
                sobrou += [w["p"] for w in ws[j1:j2]]
                out += [dict(w) for w in ws[j1:j2]]
    return out, faltou, sobrou


def rosto_centro(video, dur):
    """centro e altura do rosto (0 a 1) na tomada; None se não achar"""
    import cv2
    det = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    achados = []
    for t in np.linspace(dur * 0.08, dur * 0.92, 9):
        b = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{t:.2f}", "-i", str(video), "-frames:v", "1", "-vf",
                            "scale=720:-2", "-f", "image2pipe", "-c:v", "png", "-"], capture_output=True).stdout
        im = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_GRAYSCALE) if b else None
        if im is None:
            continue
        r = det.detectMultiScale(im, 1.1, 6, minSize=(70, 70))
        if len(r):
            x, y, w, h = max(r, key=lambda q: q[2])
            achados.append(((x + w / 2) / im.shape[1], (y + h / 2) / im.shape[0], h / im.shape[0]))
    return [float(v) for v in np.median(achados, axis=0)] if len(achados) >= 3 else None


def main():
    a = argumentos(__doc__, [("--pausa", dict(type=float, default=0.5)), ("--limpar", dict(action="store_true")),
                             ("--espelhar", dict(action="store_true"))])
    pc = Peca(a.peca)
    sel = pc.json("selecao.json", "Rode alinhar.py antes.")
    vel = float(pc.cfg("formato.velocidade", 1.0))
    videos = {t.stem: t for t in tomadas(pc)}
    falas = {b["id"]: b["fala"] for b in pc.roteiro["blocos"]}
    usadas = sorted({s["tomada"] for s in sel})
    aud, voz, inf, centro = {}, {}, {}, {}
    for k in usadas:
        if k not in videos:
            sys.exit(f"tomada '{k}' não está em gravacao/")
        aud[k] = Audio(pc.trab / "tomadas" / f"{k}.wav")
        w48 = pc.trab / "tomadas" / f"{k}-48k.wav"
        ff("-i", videos[k], "-vn", "-ac", "1", "-ar", SR, "-af", "highpass=f=80" + (",afftdn=nr=10" if a.limpar else ""), w48)
        voz[k] = wf.read(w48)[1].astype(np.float32) / 32768
        inf[k] = info(videos[k])
        c = rosto_centro(videos[k], inf[k]["dur"])
        if c is None:
            print(f"aviso: rosto não detectado em {k}; usando o centro do quadro")
        centro[k] = c or [0.5, 0.42, 0.25]

    # trechos: bloco -> pedaços sem pausa longa
    trechos = []
    for s in sel:
        A = aud[s["tomada"]]
        ws = ler_json(pc.trab / "tomadas" / f"{s['tomada']}.json")
        antes = max((w["fim"] for w in ws if w["ini"] < s["ini"] - 0.03), default=None)
        depois = min((w["ini"] for w in ws if w["fim"] > s["fim"] + 0.03), default=None)
        ini, fim = A.inicio(s["ini"], antes), A.fim(s["fim"], depois)
        pontos = [ini]
        for p0, p1 in A.pausas(s["ini"], s["fim"], a.pausa):
            pontos += [p0 + 0.12, p1 - 0.10]
        pontos.append(fim)
        for x, y in zip(pontos[::2], pontos[1::2]):
            if y - x > 0.15:
                trechos.append(dict(bloco=s["bloco"], tomada=s["tomada"], ini=round(x, 3), fim=round(y, 3)))

    # saída do rosto: 9:16, na maior resolução da gravação até 2160x3840, para o zoom não perder nitidez
    lado = min(min(i["w"] if i["w"] < i["h"] else i["h"] * 9 / 16 for i in inf.values()), 2160)
    LW = max(1080, int(lado) // 2 * 2)
    LH = LW * 16 // 9 // 2 * 2
    pasta = pc.trab / "trechos"
    pasta.mkdir(exist_ok=True)
    for f in pasta.glob("t*.mp4"):
        f.unlink()
    lista, audio, q0 = [], [], 0
    for n, t in enumerate(trechos):
        k, i = t["tomada"], inf[t["tomada"]]
        nq = max(1, round((t["fim"] - t["ini"]) / vel * FPS))
        t.update(quadro=q0, quadros=nq, saida=round(q0 / FPS, 4))
        q0 += nq
        vf = []
        if i["trc"] in ("arib-std-b67", "smpte2084"):        # gravação em HDR
            vf.append("setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709,format=yuv420p,eq=saturation=1.15:contrast=1.03")
        if a.espelhar:
            vf.append("hflip")
        cx = 1 - centro[k][0] if a.espelhar else centro[k][0]
        if i["w"] / i["h"] > 9 / 16 + 0.01:                  # gravação deitada: recorta em volta do rosto
            cw = i["h"] * 9 / 16
            vf.append(f"crop={int(cw)}:{i['h']}:{int(min(max(cx * i['w'] - cw / 2, 0), i['w'] - cw))}:0")
        vf += [f"scale={LW}:{LH}:force_original_aspect_ratio=increase:flags=lanczos,crop={LW}:{LH}",
               f"setpts=(PTS-STARTPTS)/{vel},fps={FPS},tpad=stop_mode=clone:stop_duration=1", COR]
        arq = pasta / f"t{n:03d}.mp4"
        ff("-ss", t["ini"], "-t", t["fim"] - t["ini"] + 0.3, "-i", videos[k], "-an", "-vf", ",".join(vf), "-frames:v", nq,
           "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-bf", "0", "-g", "15", *TAGS, arq)
        lista.append(f"file 'trechos/{arq.name}'")
        x = voz[k][int(t["ini"] * SR): int(t["fim"] * SR)]
        if abs(vel - 1) > 0.001:
            r = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0", "-af",
                                f"atempo={vel}", "-f", "f32le", "pipe:1"], input=x.tobytes(), capture_output=True)
            x = np.frombuffer(r.stdout, np.float32)
        alvo = nq * SR // FPS
        x = np.pad(x[:alvo], (0, max(0, alvo - len(x)))).copy()
        e, s_ = int(0.02 * SR), int(0.03 * SR)
        x[:e] *= np.linspace(0, 1, e)
        x[-s_:] *= np.linspace(1, 0, s_)
        audio.append(x)
    (pc.trab / "trechos.txt").write_text("\n".join(lista) + "\n", encoding="utf-8")
    ff("-f", "concat", "-safe", "0", "-i", "trechos.txt", "-c", "copy", "rosto.mp4", cwd=pc.trab)
    v = np.concatenate(audio)
    wf.write(pc.trab / "voz.wav", SR, (np.clip(v, -1, 1) * 32767).astype(np.int16))

    # palavras no tempo do vídeo cortado, com a grafia do roteiro
    pal, diverg = [], []
    for s in sel:
        ws = [w for w in ler_json(pc.trab / "tomadas" / f"{s['tomada']}.json") if s["ini"] - 0.02 <= w["ini"] and w["fim"] <= s["fim"] + 0.02]
        novas, faltou, sobrou = casar_texto(falas[s["bloco"]], ws)
        if faltou or sobrou:
            diverg.append(dict(bloco=s["bloco"], faltou=" ".join(faltou), sobrou=" ".join(sobrou)))
        meus = [t for t in trechos if t["bloco"] == s["bloco"]]

        def mapa(t0):
            for t in meus:
                if t0 <= t["fim"]:
                    return t["saida"] + max(0, t0 - t["ini"]) / vel
            return meus[-1]["saida"] + meus[-1]["quadros"] / FPS
        for w in novas:
            i_, f_ = mapa(w["ini"]), mapa(w["fim"])
            pal.append(dict(p=w["p"], bloco=s["bloco"], ini=round(i_, 3), fim=round(max(f_, i_ + 0.05), 3)))
    gravar_json(pc.trab / "palavras.json", pal)
    gravar_json(pc.trab / "cortes.json", dict(velocidade=vel, largura=LW, altura=LH, quadros=q0, dur=round(q0 / FPS, 3),
                                              centro={k: ([1 - c[0]] + c[1:] if a.espelhar else c) for k, c in centro.items()},
                                              trechos=trechos, divergencias=diverg))
    real = info(pc.trab / "rosto.mp4")
    print(f"{len(trechos)} trechos, {q0 / FPS:.1f} s em {vel}x, rosto em {LW}x{LH}")
    if real["quadros"] != q0:
        sys.exit(f"ERRO: rosto.mp4 tem {real['quadros']} quadros, esperado {q0}")
    for d in diverg:
        print(f"diferença em {d['bloco']}: " + (f"não foi dito: {d['faltou']}. " if d["faltou"] else "") + (f"dito a mais: {d['sobrou']}." if d["sobrou"] else ""))
    teto = pc.cfg("formato.duracao_maxima", 90)
    if q0 / FPS > teto:
        print(f"ATENÇÃO: a fala passa do teto de {teto} s. Proponha qual bloco sai antes de montar.")


if __name__ == "__main__":
    main()
