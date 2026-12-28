#!/usr/bin/env python3
"""Mede a presença de quem fala para a câmera: enquadramento, olhar, expressão, gesto, tom e ritmo, por janela de 5 segundos.

Uso: python presenca.py <video> <pasta de saída> [--sem-transcricao] [--comparar outra/presenca.json] [--ignorar 12-15]
Gera presenca.json, presenca.png (linha do tempo) e alertas.jpg (um quadro de cada trecho apontado).
Precisa do mediapipe: python ambiente.py --instalar --presenca. Os modelos (9 MB) baixam na primeira vez.

O script mede e aponta onde olhar; não dá nota. Cada pessoa tem o seu jeito: compare com um vídeo dela que ela gosta
(--comparar), nunca com um apresentador ideal. Os limites abaixo são heurísticos. Expressão no rosto não prova emoção nem sinceridade.
"""
import argparse
import json
import math
import os
import subprocess
import sys
import urllib.request
import wave

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

# Limiares heurísticos (apontam onde olhar; ajuste com a linha de base do narrador)
SORRISO_ATIVO = 0.25          # blendshape mouthSmile médio acima disto conta como sorriso
SOBRANCELHA_ATIVA = 0.20      # browInnerUp ou browOuterUp
GIRO_FORA = 20.0              # graus de giro da cabeça (yaw) acima disto: rosto virado para fora da câmera
INCLINACAO_FORA = 12.0        # graus de inclinação lateral (roll)
MOV_PARADO = 0.15             # movimento da cabeça (alturas de rosto por segundo); abaixo do p5 das janelas publicadas (0,20)
TOM_PLANO = 3.0               # desvio do tom em semitons por janela; abaixo do p5 das janelas publicadas (3,07)
CENTRO_ROSTO_Y = 0.45         # altura do centro do rosto que deixa espaço para a legenda

MODELOS = {
    "face_landmarker.task": "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
    "pose_landmarker_lite.task": "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
}


def modelo(nome):
    pasta = os.path.join(os.path.expanduser("~"), ".reels-kit", "modelos")
    os.makedirs(pasta, exist_ok=True)
    caminho = os.path.join(pasta, nome)
    if not os.path.exists(caminho):
        print(f"baixando {nome}...", file=sys.stderr)
        urllib.request.urlretrieve(MODELOS[nome], caminho)
    return caminho


def angulos(matriz):
    """Giro (yaw), aceno (pitch) e inclinação (roll) em graus, a partir da matriz de transformação do rosto."""
    r = np.array(matriz)[:3, :3]
    yaw = math.degrees(math.atan2(-r[2, 0], math.hypot(r[0, 0], r[1, 0])))
    pitch = math.degrees(math.atan2(r[2, 1], r[2, 2]))
    roll = math.degrees(math.atan2(r[1, 0], r[0, 0]))
    return yaw, pitch, roll


def medir_video(video, fps_amostra):
    import mediapipe as mp
    from mediapipe.tasks.python import BaseOptions, vision

    face = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=modelo("face_landmarker.task")),
        running_mode=vision.RunningMode.VIDEO, num_faces=1,
        output_face_blendshapes=True, output_facial_transformation_matrixes=True))
    pose = vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=modelo("pose_landmarker_lite.task")),
        running_mode=vision.RunningMode.VIDEO, num_poses=1))

    cap = cv2.VideoCapture(video)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    passo = max(1, round(fps / fps_amostra))
    amostras, i = [], 0
    while True:
        ok, bgr = cap.read()
        if not ok:
            break
        if i % passo == 0:
            t = i / fps
            h, w = bgr.shape[:2]
            img = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB))
            ms = int(t * 1000)
            a = {"t": round(t, 2), "rosto": False}
            fr = face.detect_for_video(img, ms)
            if fr.face_landmarks:
                lm = fr.face_landmarks[0]
                xs = [p.x for p in lm]
                ys = [p.y for p in lm]
                bs = {b.category_name: b.score for b in fr.face_blendshapes[0]}
                yaw, pitch, roll = angulos(fr.facial_transformation_matrixes[0])
                olhos_y = (lm[33].y + lm[263].y) / 2
                a.update({
                    "rosto": True,
                    "cx": round((min(xs) + max(xs)) / 2, 3), "cy": round((min(ys) + max(ys)) / 2, 3),
                    "altura_rosto": round(max(ys) - min(ys), 3), "olhos_y": round(olhos_y, 3),
                    "nariz": (lm[1].x, lm[1].y * h / w),
                    "topo_cabeca": round(min(ys) - 0.25 * (max(ys) - min(ys)), 3),  # testa + cabelo, aproximado
                    "sorriso": round((bs.get("mouthSmileLeft", 0) + bs.get("mouthSmileRight", 0)) / 2, 3),
                    "sobrancelha": round(max(bs.get("browInnerUp", 0),
                                             (bs.get("browOuterUpLeft", 0) + bs.get("browOuterUpRight", 0)) / 2), 3),
                    "olhar_fora": round(max(bs.get("eyeLookOutLeft", 0), bs.get("eyeLookOutRight", 0),
                                            bs.get("eyeLookUpLeft", 0), bs.get("eyeLookDownLeft", 0)), 3),
                    "yaw": round(yaw, 1), "pitch": round(pitch, 1), "roll": round(roll, 1),
                    "corpo_visivel_y": None,
                })
            pr = pose.detect_for_video(img, ms)
            if pr.pose_landmarks:
                pl = pr.pose_landmarks[0]
                maos = [pl[k] for k in (15, 16) if pl[k].visibility > 0.5 and 0 <= pl[k].x <= 1 and 0 <= pl[k].y <= 1]
                a["maos_visiveis"] = len(maos)
                a["mao_na_borda"] = any(pl[k].visibility > 0.5 and 0.93 <= pl[k].y <= 1.05 for k in (15, 16))
                a["maos"] = [(m.x, m.y * h / w) for m in maos]
                ombros = [pl[k] for k in (11, 12) if pl[k].visibility > 0.5]
                if ombros:
                    a["ombros_y"] = round(sum(o.y for o in ombros) / len(ombros), 3)
            else:
                a["maos_visiveis"] = 0
            amostras.append(a)
        i += 1
    cap.release()
    return amostras, i / fps


def marcar_narrador(amostras, ignorar):
    """Separa o narrador de outros rostos (b-roll, palestra, entrevista). O narrador aparece em um ou dois modos de
    posição e tamanho (tela cheia, metade de baixo); um modo com menos de 15% dos rostos é tratado como outro rosto.
    Trechos passados em --ignorar também saem."""
    ro = [a for a in amostras if a["rosto"]]
    modos = {}
    for a in ro:
        a["modo"] = (round(a["cy"] * 5) / 5, round(a["altura_rosto"] * 10) / 10)
        modos[a["modo"]] = modos.get(a["modo"], 0) + 1
    validos = {m for m, n in modos.items() if n >= 0.15 * len(ro)}
    for a in amostras:
        fora = any(i <= a["t"] < f for i, f in ignorar)
        if a["rosto"] and (a.pop("modo") not in validos or fora):
            a["rosto"] = False
            a["outro_rosto"] = True
    return sorted(((m[0], m[1], n) for m, n in modos.items() if m in validos), key=lambda x: -x[2])


def movimento(amostras):
    """Movimento da cabeça e das mãos por amostra, em alturas de rosto por segundo; ignora saltos de corte."""
    ant = None
    for a in amostras:
        a["mov_cabeca"] = None
        a["mov_maos"] = None
        if not a["rosto"]:
            ant = None
            continue
        if ant is not None:
            dt = a["t"] - ant["t"]
            d = math.dist(a["nariz"], ant["nariz"]) / max(a["altura_rosto"], 1e-3)
            if dt > 0 and d < 0.5:  # salto maior que meia altura de rosto = corte, não movimento
                a["mov_cabeca"] = round(d / dt, 3)
                if a.get("maos") and ant.get("maos") and len(a["maos"]) == len(ant["maos"]):
                    dm = max(math.dist(p, q) for p, q in zip(a["maos"], ant["maos"])) / max(a["altura_rosto"], 1e-3)
                    a["mov_maos"] = round(dm / dt, 3)
        ant = a
    for a in amostras:
        a.pop("nariz", None)
        a.pop("maos", None)


def extrair_audio(video, destino):
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-vn", "-ac", "1", "-ar", "16000", destino],
                       capture_output=True)
    if r.returncode != 0 or not os.path.exists(destino):
        print("aviso: vídeo sem áudio; voz não medida", file=sys.stderr)
        return np.zeros(0, dtype=np.float32), 16000
    with wave.open(destino) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768, w.getframerate()


def tom(sinal, sr, quadro=0.04, salto=0.01):
    """Frequência fundamental por autocorrelação (70 a 400 Hz), quadros de 40 ms. Retorna lista (t, hz ou None)."""
    n, p = int(quadro * sr), int(salto * sr)
    rms_lim = np.percentile(np.sqrt(np.convolve(sinal ** 2, np.ones(n) / n, "valid")), 60) if len(sinal) > n else 0
    lo, hi = int(sr / 400), int(sr / 70)
    saida = []
    for ini in range(0, len(sinal) - n, p):
        q = sinal[ini:ini + n]
        q = q - q.mean()
        rms = math.sqrt(float(np.mean(q ** 2)))
        f0 = None
        if rms > rms_lim:
            ac = np.correlate(q, q, "full")[n - 1:]
            if ac[0] > 0:
                ac = ac / ac[0]
                k = lo + int(np.argmax(ac[lo:hi]))
                if ac[k] > 0.45:
                    f0 = sr / k
        saida.append((ini / sr, f0))
    return saida


def palavras(video, modelo_whisper):
    from transcrever import transcrever
    return [(w["ini"], w["fim"]) for w in transcrever(video, modelo_whisper)]


def media(v):
    v = [x for x in v if x is not None]
    return round(sum(v) / len(v), 3) if v else None


def janelas(amostras, f0, pal, dur, tam):
    saida = []
    mediana_hz = np.median([h for _, h in f0 if h]) if any(h for _, h in f0) else None
    for ini in np.arange(0, dur, tam):
        fim = min(dur, ini + tam)
        am = [a for a in amostras if ini <= a["t"] < fim]
        ro = [a for a in am if a["rosto"]]
        hz = [h for t, h in f0 if ini <= t < fim and h]
        st = [12 * math.log2(h / mediana_hz) for h in hz] if mediana_hz else []
        j = {
            "ini": round(float(ini), 1), "fim": round(float(fim), 1),
            "rosto_pct": round(100 * len(ro) / len(am)) if am else 0,
            "sorriso": media([a["sorriso"] for a in ro]),
            "sobrancelha": media([a["sobrancelha"] for a in ro]),
            "mov_cabeca": media([a["mov_cabeca"] for a in ro]),
            "maos_pct": round(100 * sum(1 for a in ro if a.get("maos_visiveis")) / len(ro)) if ro else None,
            "mov_maos": media([a["mov_maos"] for a in ro]),
            "yaw_max": max((abs(a["yaw"]) for a in ro), default=None),
            "tom_desvio_st": round(float(np.std(st)), 2) if len(st) > 20 else None,
            "fala_pct": round(100 * len(hz) / max(1, sum(1 for t, _ in f0 if ini <= t < fim))),
        }
        if pal is not None:
            n = sum(1 for s, _ in pal if ini <= s < fim)
            j["palavras_s"] = round(n / (fim - ini), 2) if fim > ini else None
        saida.append(j)
    return saida


def alertas(amostras, jan):
    out = []
    ro = [a for a in amostras if a["rosto"]]
    cheio = [a for a in ro if a["cy"] < 0.6]  # tela cheia; na metade de baixo o enquadramento é da montagem
    if cheio:
        cy = media([a["cy"] for a in cheio])
        if cy is not None and abs(cy - CENTRO_ROSTO_Y) > 0.08:
            out.append({"tipo": "enquadramento", "t": None,
                        "msg": f"centro do rosto em média a {cy:.0%} da altura; o ideal é perto de {CENTRO_ROSTO_Y:.0%}"})
        cortado = [a for a in cheio if a["topo_cabeca"] < 0]
        if cortado:
            out.append({"tipo": "enquadramento", "t": cortado[0]["t"],
                        "msg": f"topo da cabeça provavelmente cortado em {round(100 * len(cortado) / len(cheio))}% dos planos de tela cheia"})
    borda = [a for a in ro if a.get("mao_na_borda")]
    if borda:
        out.append({"tipo": "maos", "t": borda[0]["t"],
                    "msg": f"mão na borda de baixo do quadro em {len(borda)} amostras (meio dentro, meio fora; também atrapalha o recorte)"})
    primeiro = next((a["t"] for a in amostras if a["rosto"]), None)
    if primeiro is not None and primeiro > 0.2:
        out.append({"tipo": "abertura", "t": 0.0, "msg": f"primeiro rosto do narrador só aos {primeiro:.1f} s (regra: rosto e fala no quadro 1)"})
    for a in ro:
        if abs(a["yaw"]) > GIRO_FORA:
            out.append({"tipo": "olhar", "t": a["t"], "msg": f"cabeça girada {a['yaw']:.0f} graus para fora da câmera"})
        elif abs(a["roll"]) > INCLINACAO_FORA:
            out.append({"tipo": "postura", "t": a["t"], "msg": f"cabeça inclinada {a['roll']:.0f} graus"})
    for j in jan:
        if j["rosto_pct"] < 60:
            continue
        parado = (j["mov_cabeca"] is not None and j["mov_cabeca"] < MOV_PARADO and (j["maos_pct"] or 0) < 20)
        plano = j["tom_desvio_st"] is not None and j["tom_desvio_st"] < TOM_PLANO
        serio = (j["sorriso"] or 0) < SORRISO_ATIVO * 0.4 and (j["sobrancelha"] or 0) < SOBRANCELHA_ATIVA * 0.5
        if parado and plano:
            out.append({"tipo": "energia", "t": j["ini"], "msg": f"{j['ini']:.0f} a {j['fim']:.0f} s: cabeça parada, sem mãos e tom plano"})
        elif parado and serio:
            out.append({"tipo": "energia", "t": j["ini"], "msg": f"{j['ini']:.0f} a {j['fim']:.0f} s: cabeça parada, sem mãos e rosto neutro"})
        elif plano:
            out.append({"tipo": "voz", "t": j["ini"], "msg": f"{j['ini']:.0f} a {j['fim']:.0f} s: tom plano ({j['tom_desvio_st']} semitons)"})
    # agrupa alertas pontuais repetidos (olhar, postura) em trechos
    agrupado, ult = [], {}
    for x in out:
        k = x["tipo"]
        if x["t"] is not None and k in ("olhar", "postura") and k in ult and x["t"] - ult[k]["fim"] <= 1.0:
            ult[k]["fim"] = x["t"]
            continue
        if x["t"] is not None and k in ("olhar", "postura"):
            x["fim"] = x["t"]
            ult[k] = x
        agrupado.append(x)
    for x in agrupado:
        if "fim" in x and x["fim"] != x["t"]:
            x["msg"] += f" (de {x['t']:.1f} a {x['fim']:.1f} s)"
    return agrupado


def resumo(amostras, jan, f0, pal, dur):
    ro = [a for a in amostras if a["rosto"]]
    mediana_hz = np.median([h for _, h in f0 if h]) if any(h for _, h in f0) else None
    st = [12 * math.log2(h / mediana_hz) for _, h in f0 if h] if mediana_hz else []
    r = {
        "duracao_s": round(dur, 2),
        "rosto_pct": round(100 * len(ro) / len(amostras)) if amostras else 0,
        "outro_rosto_pct": round(100 * sum(1 for a in amostras if a.get("outro_rosto")) / len(amostras)) if amostras else 0,
        "tela_cheia_pct": round(100 * sum(1 for a in ro if a["cy"] < 0.6) / len(ro)) if ro else None,
        "centro_rosto_y_tela_cheia": media([a["cy"] for a in ro if a["cy"] < 0.6]),
        "primeiro_rosto_s": next((a["t"] for a in amostras if a["rosto"]), None),
        "altura_rosto_media": media([a["altura_rosto"] for a in ro]),
        "sorriso_medio": media([a["sorriso"] for a in ro]),
        "sorriso_pct": round(100 * sum(1 for a in ro if a["sorriso"] > SORRISO_ATIVO) / len(ro)) if ro else None,
        "sobrancelha_pct": round(100 * sum(1 for a in ro if a["sobrancelha"] > SOBRANCELHA_ATIVA) / len(ro)) if ro else None,
        "mov_cabeca_medio": media([a["mov_cabeca"] for a in ro]),
        "maos_pct": round(100 * sum(1 for a in ro if a.get("maos_visiveis")) / len(ro)) if ro else None,
        "yaw_fora_pct": round(100 * sum(1 for a in ro if abs(a["yaw"]) > GIRO_FORA) / len(ro)) if ro else None,
        "tom_mediano_hz": round(float(mediana_hz), 1) if mediana_hz else None,
        "tom_desvio_st": round(float(np.std(st)), 2) if st else None,
        "tom_amplitude_st": round(float(np.percentile(st, 95) - np.percentile(st, 5)), 2) if st else None,
    }
    if pal:
        r["palavras_s"] = round(len(pal) / dur, 2)
        pausas = [pal[i + 1][0] - pal[i][1] for i in range(len(pal) - 1)]
        r["pausas_maiores_0_5s"] = sum(1 for p in pausas if p > 0.5)
    return r


def grafico(jan, destino):
    trilhas = [("rosto %", "rosto_pct", 100), ("sorriso", "sorriso", 0.6), ("sobrancelha", "sobrancelha", 0.5),
               ("mov. cabeça", "mov_cabeca", 0.4), ("mãos %", "maos_pct", 100), ("tom (st)", "tom_desvio_st", 6),
               ("palavras/s", "palavras_s", 5)]
    trilhas = [t for t in trilhas if any(j.get(t[1]) is not None for j in jan)]
    W, H, esq, lin = 1400, 70 * len(trilhas) + 50, 150, 70
    im = Image.new("RGB", (W, H), (20, 20, 24))
    d = ImageDraw.Draw(im)
    try:
        fonte = ImageFont.truetype("arial.ttf", 16)
    except OSError:
        fonte = ImageFont.load_default()
    larg = (W - esq - 20) / max(1, len(jan))
    for k, (nome, chave, mx) in enumerate(trilhas):
        y0 = 20 + k * lin
        d.text((10, y0 + 22), nome, fill=(220, 220, 220), font=fonte)
        for i, j in enumerate(jan):
            v = j.get(chave)
            x = esq + i * larg
            d.rectangle((x, y0, x + larg - 2, y0 + lin - 12), outline=(50, 50, 58))
            if v is None:
                continue
            h = (lin - 12) * min(1.0, v / mx)
            d.rectangle((x, y0 + lin - 12 - h, x + larg - 2, y0 + lin - 12), fill=(242, 179, 61))
    for i, j in enumerate(jan):
        if i % 2 == 0:
            d.text((esq + i * larg, H - 26), f"{j['ini']:.0f}s", fill=(160, 160, 160), font=fonte)
    im.save(destino)


def folha_alertas(video, al, destino):
    ts = [x for x in al if x.get("t") is not None][:12]
    if not ts:
        return
    cap = cv2.VideoCapture(video)
    quadros = []
    for x in ts:
        cap.set(cv2.CAP_PROP_POS_MSEC, (x["t"] + 0.5) * 1000)
        ok, bgr = cap.read()
        if not ok:
            continue
        im = Image.fromarray(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB))
        im.thumbnail((300, 534))
        ImageDraw.Draw(im).rectangle((0, 0, im.width, 24), fill=(0, 0, 0))
        ImageDraw.Draw(im).text((6, 4), f"{x['t']:.1f}s {x['tipo']}", fill=(242, 179, 61))
        quadros.append(im)
    cap.release()
    if not quadros:
        return
    cols = min(6, len(quadros))
    w, h = quadros[0].size
    folha = Image.new("RGB", (cols * w, math.ceil(len(quadros) / cols) * h), (0, 0, 0))
    for i, q in enumerate(quadros):
        folha.paste(q, ((i % cols) * w, (i // cols) * h))
    folha.save(destino, quality=85)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("saida")
    ap.add_argument("--fps", type=float, default=5)
    ap.add_argument("--janela", type=float, default=5)
    ap.add_argument("--sem-transcricao", action="store_true")
    ap.add_argument("--modelo", default="medium")
    ap.add_argument("--comparar", help="presenca.json de outra peça")
    ap.add_argument("--ignorar", nargs="*", default=[], help="trechos sem o narrador, ex.: 109-117 0-1.5")
    a = ap.parse_args()
    os.makedirs(a.saida, exist_ok=True)

    amostras, dur = medir_video(a.video, a.fps)
    ignorar = [tuple(float(x) for x in t.split("-")) for t in a.ignorar]
    marcar_narrador(amostras, ignorar)
    movimento(amostras)
    sinal, sr = extrair_audio(a.video, os.path.join(a.saida, "_audio.wav"))
    f0 = tom(sinal, sr)
    pal = None if a.sem_transcricao else palavras(a.video, a.modelo)
    jan = janelas(amostras, f0, pal, dur, a.janela)
    al = alertas(amostras, jan)
    r = resumo(amostras, jan, f0, pal, dur)
    out = {"resumo": r, "alertas": al, "janelas": jan,
           "limiares_heuristicos": {"sorriso": SORRISO_ATIVO, "sobrancelha": SOBRANCELHA_ATIVA, "giro_graus": GIRO_FORA,
                                     "inclinacao_graus": INCLINACAO_FORA, "cabeca_parada": MOV_PARADO,
                                     "tom_plano_st": TOM_PLANO}}
    out["observacao"] = ("o script aponta onde olhar; a nota vem da comparação com a linha de base e do olhar "
                         "sobre os quadros")
    if a.comparar:
        ref = json.load(open(a.comparar, encoding="utf-8"))["resumo"]
        out["comparacao"] = {k: {"esta": r[k], "referencia": ref.get(k)} for k in r
                             if isinstance(r.get(k), (int, float)) and isinstance(ref.get(k), (int, float))}
    json.dump(out, open(os.path.join(a.saida, "presenca.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    grafico(jan, os.path.join(a.saida, "presenca.png"))
    folha_alertas(a.video, al, os.path.join(a.saida, "alertas.jpg"))
    if os.path.exists(os.path.join(a.saida, "_audio.wav")):
        os.remove(os.path.join(a.saida, "_audio.wav"))
    print(json.dumps({"resumo": r, "alertas": [x["msg"] for x in al]},
                     ensure_ascii=False, indent=1))
    if r.get("tela_cheia_pct") == 0:
        print("aviso: o narrador nunca aparece em tela cheia; para o enquadramento, meça a gravação original", file=sys.stderr)


if __name__ == "__main__":
    main()
