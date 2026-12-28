"""Trilha composta por código, efeitos sonoros e mixagem (usado por montar.py).

A trilha não usa gravação nem sample de ninguém: cada nota é calculada aqui. O título da peça escolhe o tom e a
progressão, então peças diferentes soam diferentes e a mesma peça soa sempre igual.
"""
import json
import subprocess
import sys
import zlib

import numpy as np
import scipy.io.wavfile as wf
import scipy.signal as sg

from comum import SR

CLIMAS = {  # bpm, progressões (graus em semitons + tipo), bateria, filtro
    "calma": dict(bpm=84, prog=[[(0, "M"), (9, "m"), (5, "M"), (7, "M")], [(0, "M"), (4, "m"), (5, "M"), (0, "M")]], bat=0.35, fc=1300),
    "animada": dict(bpm=108, prog=[[(5, "M"), (0, "M"), (7, "M"), (9, "m")], [(0, "M"), (7, "M"), (9, "m"), (5, "M")]], bat=1.0, fc=2000),
    "tensa": dict(bpm=92, prog=[[(9, "m"), (5, "M"), (9, "m"), (4, "m")], [(9, "m"), (2, "m"), (5, "M"), (4, "m")]], bat=0.6, fc=1000),
}


def trilha(saida, dur, fim_fala, clima, semente):
    c = CLIMAS[clima]
    s = zlib.crc32(semente.encode())
    rng = np.random.default_rng(s)
    prog, tom = c["prog"][s % len(c["prog"])], 45 + s // 7 % 8
    N = int(dur * SR)
    seco, molhado = np.zeros((2, N)), np.zeros((2, N))
    beat = 60 / c["bpm"]
    hz = lambda n: 440 * 2 ** ((n - 69) / 12)

    def por(t0, x, pan=0.0, g=1.0, rev=0.3):
        i = int(t0 * SR)
        if i >= N or i < 0:
            return
        x = x[: N - i] * g
        lr = np.array([np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)])[:, None] * x
        seco[:, i:i + len(x)] += lr
        molhado[:, i:i + len(x)] += lr * rev

    def serra(f, t, n):
        return sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, n + 1) if f * k < 9000)

    def baixa(x, fc):
        return sg.lfilter(*sg.butter(2, fc / (SR / 2)), x)

    def acorde(t0, d, notas, g):
        t = np.arange(int((d + 0.9) * SR)) / SR
        e = np.minimum(1, t / 0.45) * np.clip((d + 0.9 - t) / 0.9, 0, 1)
        for i, m in enumerate(notas):
            x = baixa(serra(hz(m) * 1.004, t, 8) + serra(hz(m) * 0.996, t, 8), c["fc"])
            por(t0, x * e, -0.5 + i / 2, g, 0.5)

    bar, t0, k = 4 * beat, 0.0, 0
    while t0 < fim_fala - 0.05:
        grau, tipo = prog[k % 4]
        r = tom + grau - (12 if grau > 6 else 0)
        notas = [r + 12, r + 12 + (4 if tipo == "M" else 3), r + 19]
        d = min(bar, fim_fala - t0)
        acorde(t0, d, notas, 0.045)
        for p in range(8):
            tp = t0 + p * beat / 2
            if tp >= fim_fala - 0.05:
                break
            t = np.arange(int(0.6 * SR)) / SR
            por(tp, baixa(serra(hz(notas[[0, 1, 2, 1, 2, 0, 1, 2][p]] + 12), t, 6), c["fc"] * 1.6) * np.exp(-t * 7) * np.minimum(1, t / 0.004),
                0.35 if p % 2 else -0.35, 0.045, 0.45)
            if p % 4 == 0 and k:
                por(tp, baixa(serra(hz(r - 12), t, 5), 420) * np.exp(-t * 3) * np.minimum(1, t / 0.006), 0, 0.16, 0)
            if k and c["bat"]:
                t = np.arange(int(0.3 * SR)) / SR
                if p % 4 == 0:
                    por(tp, np.sin(2 * np.pi * np.cumsum(46 + 100 * np.exp(-t * 32)) / SR) * np.exp(-t * 11), 0, 0.3 * c["bat"], 0)
                if p % 2:
                    x = rng.standard_normal(int(0.05 * SR))
                    por(tp, sg.lfilter(*sg.butter(2, 6500 / (SR / 2), "high"), x) * np.exp(-np.arange(len(x)) / SR * 70), 0.2, 0.03 * c["bat"], 0.1)
        t0 += bar
        k += 1
    acorde(fim_fala, max(0.5, dur - fim_fala - 0.9), [tom + 12, tom + 16, tom + 19], 0.06)     # assenta no acorde final
    ti = np.arange(int(1.8 * SR)) / SR
    for ch in range(2):
        ir = rng.standard_normal(len(ti)) * np.exp(-ti * 3.6)
        seco[ch] += sg.fftconvolve(molhado[ch], ir / np.sqrt((ir ** 2).sum()))[:N] * 0.8
    fo = int(min(1.0, dur / 4) * SR)
    seco[:, -fo:] *= np.linspace(1, 0, fo)
    wf.write(saida, SR, (seco.T / np.abs(seco).max() * 0.8 * 32767).astype(np.int16))


def tem_audio(arq):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=index", "-of", "csv=p=0", str(arq)], capture_output=True, text=True)
    return bool(r.stdout.strip())


def efeitos(saida, dur, eventos, faixas=()):
    """eventos: [(tipo, segundo, volume)] com tipo passagem, clique ou sino. faixas: [(arquivo, segundo, duração)], o som das cenas"""
    x, rng = np.zeros(int(dur * SR)), np.random.default_rng(7)
    for tipo, t0, g in eventos:
        if tipo == "passagem":
            t = np.arange(int(0.45 * SR)) / SR
            s = sg.lfilter(*sg.butter(2, [500 / (SR / 2), 3200 / (SR / 2)], "band"), rng.standard_normal(len(t))) * np.sin(np.pi * t / 0.45) ** 2
        elif tipo == "clique":
            t = np.arange(int(0.08 * SR)) / SR
            s = 0.6 * np.sin(2 * np.pi * 2200 * t) * np.exp(-90 * t)
        else:
            t = np.arange(int(0.7 * SR)) / SR
            s = (0.3 * np.sin(2 * np.pi * 1318 * t) + 0.2 * np.sin(2 * np.pi * 1975 * t)) * np.exp(-5 * t)
        i = max(0, int(t0 * SR))
        s = s[: len(x) - i] * g
        x[i:i + len(s)] += s
    for arq, t0, d in faixas:
        r = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(arq), "-t", str(d), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
        s, i = np.frombuffer(r.stdout, np.float32), int(t0 * SR)
        s = s[: len(x) - i]
        x[i:i + len(s)] += s
    wf.write(saida, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))


def lufs(arq, filtro="anull"):
    r = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-i", str(arq), "-af", filtro + ",ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    pega = lambda k: float([l for l in r.splitlines() if l.strip().startswith(k)][-1].split()[1])
    return pega("I:"), pega("Peak:")


def mixar(voz, musica, efs, saida, dur, musica_lufs=-26):
    """Voz a -14 LUFS, trilha que abaixa quando há fala, tudo a -16 LUFS com pico de até -1,5 dB."""
    lim = "alimiter=limit=0.89:attack=5:release=50:level=disabled"
    g = -14 - lufs(voz)[0]
    for _ in range(3):                                     # o limitador come parte do ganho: mede e corrige
        erro = -14 - lufs(voz, f"volume={g:.2f}dB,{lim}")[0]
        if abs(erro) < 0.3:
            break
        g += erro
    tam = f"apad=whole_dur={dur},atrim=0:{dur}"
    ent = ["-i", str(voz), "-i", str(efs)]
    f = f"[0:a]volume={g:.2f}dB,{lim},{tam},pan=stereo|c0=c0|c1=c0,asplit=2[v][sc];[1:a]{tam},pan=stereo|c0=c0|c1=c0[e];"
    if musica:
        ent += ["-stream_loop", "-1", "-i", str(musica)]
        f += (f"[2:a]aresample={SR},aformat=channel_layouts=stereo,{tam},afade=t=out:st={max(0, dur - 1)}:d=1,"
              f"loudnorm=I={musica_lufs}:TP=-6:LRA=11,aresample={SR}[m];"
              f"[m][sc]sidechaincompress=threshold=0.02:ratio=5:attack=40:release=700:knee=4[md];[v][md][e]amix=inputs=3:normalize=0")
    else:
        f += "[sc]anullsink;[v][e]amix=inputs=2:normalize=0"

    def roda(fim, *arg):
        r = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-y", *ent, "-filter_complex", f + fim, "-map", "[o]", *arg],
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
        if r.returncode:
            sys.exit("mixagem falhou: " + r.stderr[-1500:])
        return r.stderr
    alvo = "loudnorm=I=-16:TP=-1.5:LRA=11"
    e = roda(f",{alvo}:print_format=json[o]", "-f", "null", "-")
    j = json.loads(e[e.rindex("{"): e.rindex("}") + 1])
    roda(f",{alvo}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}"
         f":offset={j['target_offset']}:linear=true,aresample={SR}[o]", "-c:a", "pcm_s16le", str(saida))
