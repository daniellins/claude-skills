#!/usr/bin/env python3
"""Etapa 6. Mede o vídeo pronto -> saida/relatorio.md e saida/folha-de-contato.jpg

Confere formato, duração, volume, sincronia, congelamentos, piscadas e se toda palavra do roteiro continua audível.
O que ele não faz: assistir. Olhe a folha de contato e peça para a pessoa assistir com som.
Uso: python verificar.py <peca> [--arquivo saida/x.mp4] [--sem-transcricao] [--modelo medium]
"""
import subprocess
import sys
from difflib import SequenceMatcher

import numpy as np

import som
from comum import FPS, Peca, argumentos, ff, info, ler_json, narrado, norm


NUMEROS = dict(zip("zero um dois tres quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove vinte "
                   "trinta quarenta cinquenta sessenta setenta oitenta noventa cem".split(), [*range(21), *range(30, 101, 10)]))


def igual(p):
    """a mesma palavra escrita de dois jeitos (quinze e 15, pra e para) não é divergência"""
    n = norm(p)
    return str(NUMEROS.get(n, "para" if n == "pra" else n))


def atraso(jan, ref):
    """onde `ref` está dentro de `jan`, em amostras. Compensa o volume: sem isso, uma fala alta perto de uma pausa ganha do lugar certo"""
    c = np.correlate(jan, ref, "valid")
    s = np.concatenate([[0], np.cumsum(jan.astype(np.float64) ** 2)])
    return int(np.argmax(c / np.sqrt(np.maximum(s[len(ref):] - s[:-len(ref)], 1e-9))))


def sobra_no_comeco(ouvidas, esperadas):
    """palavras ouvidas antes da primeira do roteiro: sobra de corte. "" se começa certo"""
    o, e = [igual(x) for x in ouvidas[:6]], [igual(x) for x in esperadas[:3]]
    for n in range(1, len(o)):
        if e and o[0] != e[0] and o[n:n + len(e)] == e[:len(o) - n]:
            return " ".join(ouvidas[:n])
    return ""


def comeco(video, esperadas, pasta, modelo="medium"):
    """sobra confirmada antes da primeira palavra. O reconhecimento inventa um "que" ou "e" quando a fala começa colada: sobra de verdade
    continua lá quando o trecho começa 40 ms depois"""
    from transcrever import transcrever
    achadas = []
    for ini in (0, 0.04):
        wav = pasta / "comeco.wav"
        ff("-ss", ini, "-i", video, "-t", "4", "-vn", "-ac", "1", "-ar", "16000", wav)
        achadas.append(sobra_no_comeco([w["p"] for w in transcrever(wav, modelo)], esperadas))
        if not achadas[-1]:
            return ""
    return achadas[0]


def mesmo_quadro(q, r, p, reg):
    """Plano curto com rosto quase parado engana a medida de movimento. Tira a dúvida pela imagem: o quadro certo é o que mais se parece?"""
    import cv2
    pontos = np.linspace(p["q0"] + 3, min(p["q1"] - 3, len(r) - 14), 6).astype(int)
    molde = lambda n: q[n][reg.start + 8:reg.stop - 8, 38:98]
    nota = lambda n, d, z: cv2.matchTemplate(cv2.resize(r[n + d], None, fx=z, fy=z, interpolation=cv2.INTER_AREA if z < 1 else cv2.INTER_LINEAR), molde(n), cv2.TM_CCOEFF_NORMED).max()
    z = max(np.arange(0.9, 1.42, 0.02), key=lambda z: nota(pontos[2], 0, z))
    n = {d: np.mean([nota(k, d, z) for k in pontos if k + d >= 0]) for d in (-12, -8, -5, -3, -2, 0, 2, 3, 5, 8, 12)}
    return bool(n[0] > 0.95 and n[0] >= max(n.values()) - 1e-6)


def main():
    a = argumentos(__doc__, [("--arquivo", {}), ("--sem-transcricao", dict(action="store_true")), ("--modelo", dict(default="medium"))])
    pc = Peca(a.peca)
    pl = pc.json("planos.json", "Rode montar.py antes.")
    v = pc.arquivo(a.arquivo) if a.arquivo else __import__("pathlib").Path(pl["arquivo"])
    previa, L = v.name.startswith("previa"), []
    ok = lambda cond, nome, det, grave=True: L.append(("ok" if cond else "FALHA" if grave else "atenção", nome, det))
    i = info(v)
    ok((i["w"], i["h"]) == ((540, 960) if previa else (1080, 1920)) and abs(i["fps"] - FPS) < 0.01, "formato", f"{i['w']}x{i['h']}, {i['fps']:.0f} fps")
    ok(i["quadros"] == pl["total"], "quadros", f"{i['quadros']} de {pl['total']}")
    teto = pc.cfg("formato.duracao_maxima", 90)
    ok(i["dur"] <= teto + 0.5, "duração", f"{i['dur']:.1f} s (teto {teto} s)")
    vol, pico = som.lufs(v)
    ok(-17.5 <= vol <= -14.5, "volume", f"{vol:.1f} LUFS (alvo -16)")
    ok(pico <= -0.8, "pico", f"{pico:.1f} dBTP")

    # sincronia: o som do arquivo final contra a mixagem, em vários pontos
    def pcm(arq):
        b = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(arq), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout
        return np.frombuffer(b, np.float32)
    x, y, atrasos = pcm(v), pcm(pc.trab / "som_final.wav"), []
    for t in np.arange(1, min(len(x), len(y)) / 16000 - 2, 3):
        s = int(t * 16000)
        ref, jan = y[s:s + 8000], x[s - 3200:s + 11200]
        if ref.std() > max(1e-3, y.std() * 0.15) and len(jan) == 14400:
            atrasos.append((atraso(jan, ref) - 3200) / 16)
    if atrasos:
        ok(max(atrasos) - min(atrasos) < 12 and abs(np.median(atrasos)) < 60, "sincronia", f"desvio de {min(atrasos):.0f} a {max(atrasos):.0f} ms em {len(atrasos)} pontos")

    # imagem: diferença entre quadros vizinhos
    cz = lambda arq: np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(arq), "-vf", "scale=135:240", "-f", "rawvideo", "-pix_fmt",
                                                   "gray", "-"], capture_output=True).stdout, np.uint8).reshape(-1, 240, 135).astype(np.float32)
    q = cz(v)
    d = np.abs(np.diff(q, axis=0)).mean(axis=(1, 2))
    # boca e voz: o movimento do rosto no vídeo pronto precisa acontecer no mesmo quadro que no rosto já cortado
    org = pc.trab / "rosto_fundo.mp4" if pl.get("fundo_trocado") else pc.trab / "rosto.mp4"
    r = cz(org)
    m = np.abs(np.diff(r, axis=0)).mean(axis=(1, 2))
    fora, vistos = [], 0
    for p in pl["planos"] if not narrado(pc) else []:
        a0, a1 = p["q0"] + 1, min(p["q1"] - 2, len(m) - 13)
        if p["estado"] == "C" or a1 - a0 < 25:
            continue
        reg = slice(140, 240) if p["estado"] == "B" else slice(60, 140)              # longe da legenda e do selo com o nome, que também se mexem
        x_ = np.abs(np.diff(q[a0:a1 + 1, reg], axis=0)).mean(axis=(1, 2))
        x_ = np.minimum(x_, np.percentile(x_, 95))
        c = {}
        for at in range(-12, 13):
            if a0 + at >= 0:
                y_ = np.minimum(m[a0 + at:a1 + at], np.percentile(m[a0:a1], 95))
                c[at] = np.corrcoef(x_, y_)[0, 1] if y_.std() > 1e-6 and x_.std() > 1e-6 else 0
        vistos += 1
        melhor = max(c, key=c.get)
        if (c[melhor] < 0.4 or (abs(melhor) > 1 and c[melhor] - c.get(0, 0) > 0.05)) and not mesmo_quadro(q, r, p, reg):
            fora.append(f"{p['q0'] / FPS:.1f} s")
    ok(not fora, "boca e voz", (f"no mesmo quadro em {vistos} planos de rosto" if vistos else "sem plano de rosto") if not fora else "movimento não confere nos planos de " + ", ".join(fora) + ": assista a esses pontos")
    # quadro solto: a imagem salta e volta logo em seguida
    soltos = [k for k in range(1, len(d)) if d[k - 1] > 8 and d[k] > 8 and np.abs(q[k + 1] - q[k - 1]).mean() < 4]
    ok(not soltos, "piscadas", "nenhuma" if not soltos else "em " + ", ".join(f"{k / FPS:.2f} s" for k in soltos[:8]))
    parados, k0 = [], None
    for p in pl["planos"]:
        if p["estado"] == "A":                                                     # rosto imóvel parece travado
            k0 = None
            for k in range(p["q0"], min(p["q1"] - 1, len(d))):
                if d[k] < 0.05:
                    k0 = k if k0 is None else k0
                    if k - k0 == 14:
                        parados.append(k0 / FPS)
                else:
                    k0 = None
    ok(not parados, "rosto parado", "nenhum" if not parados else "a partir de " + ", ".join(f"{t:.2f} s" for t in parados[:8]), False)
    escuros = [k for k in range(len(q)) if q[k].mean() < 4]
    ok(not escuros, "quadros pretos", "nenhum" if not escuros else f"{len(escuros)}, o primeiro em {escuros[0] / FPS:.2f} s")
    # texto ou desenho encostado no topo fica embaixo da barra do aplicativo (110 px = 14 das 240 linhas medidas)
    topo = [p for p in pl["planos"] if p["estado"] != "A" and p.get("animado") and p.get("tipo") not in ("documento", "foto ou vídeo real")
            and ((np.abs(np.diff(q[p["q0"]:p["q1"], :14], axis=2)) > 30).sum(axis=(1, 2)) >= 12).sum() >= 6]
    ok(not topo, "margem do topo", "livre nas cenas" if not topo else "há algo colado na borda de cima nas cenas de " + ", ".join(f"{p['q0'] / FPS:.1f} s" for p in topo) + ": olhe e desça", False)
    longos = [p for p in pl["planos"] if (p["q1"] - p["q0"]) / FPS > 7]
    ok(not longos, "ritmo", f"{len(pl['planos'])} planos" + ("" if not longos else "; mais de 7 s sem troca em " + ", ".join(f"{p['q0'] / FPS:.0f} s" for p in longos)), False)

    if not a.sem_transcricao:
        from transcrever import transcrever
        wav = pc.trab / "conferir.wav"
        ff("-i", v, "-ac", "1", "-ar", "16000", wav)
        ouv = [igual(w["p"]) for w in transcrever(wav, a.modelo)]
        rot = [w["p"] for w in pc.json("palavras.json")]
        ops = SequenceMatcher(None, [igual(w) for w in rot], ouv, autojunk=False).get_opcodes()
        sumiu = [(" ".join(rot[i1:i2]), " ".join(ouv[j1:j2])) for op, i1, i2, j1, j2 in ops if op in ("delete", "replace")]
        nota = 100 * sum(i2 - i1 for op, i1, i2, *_ in ops if op == "equal") / max(len(rot), 1)
        ok(nota >= 88, "fala audível", f"{nota:.0f}% das palavras reconhecidas no vídeo pronto")
        sobra = comeco(v, [w["p"] for w in pc.json("palavras.json")], pc.trab, a.modelo)
        ok(not sobra, "começo da fala", "na primeira palavra do roteiro" if not sobra else f"ouvi \"{sobra}\" antes da primeira palavra: parece sobra de corte. Ajuste o início em selecao.json", False)
        for r, o in sumiu[:15]:
            L.append(("ler", "legenda x ouvido", f"\"{r}\" foi ouvido como \"{o}\""))
    div = pc.json("cortes.json").get("divergencias", [])
    for x_ in div:
        L.append(("ler", f"roteiro x gravação ({x_['bloco']})", f"não dito: \"{x_['faltou']}\"; dito a mais: \"{x_['sobrou']}\""))

    # folha de contato: começo e fim de cada plano
    qs = sorted({k for p in pl["planos"] for k in (p["q0"] + min(8, (p["q1"] - p["q0"]) // 3), p["q1"] - 3)} | {0})
    from PIL import Image, ImageDraw, ImageFont
    from comum import FONTES
    sel = "+".join(f"eq(n\\,{k})" for k in qs)
    b = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(v), "-vf", f"select='{sel}',scale=270:480", "-fps_mode", "passthrough", "-f", "rawvideo",
                        "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    fr = np.frombuffer(b, np.uint8).reshape(-1, 480, 270, 3)
    col = 8
    folha = Image.new("RGB", (col * 274, (len(fr) + col - 1) // col * 510), (20, 20, 24))
    dr, fnt = ImageDraw.Draw(folha), ImageFont.truetype(str(FONTES / "Montserrat.ttf"), 20)
    for n, (k, f) in enumerate(zip(qs, fr)):
        folha.paste(Image.fromarray(f), (n % col * 274, n // col * 510 + 28))
        dr.text((n % col * 274 + 6, n // col * 510 + 3), f"{k / FPS:.2f} s", font=fnt, fill=(255, 255, 255))
    folha.save(pc.saida / "folha-de-contato.jpg", quality=88)

    txt = [f"# Conferência de {v.name}", "", "Medido por script. Ninguém assistiu ainda: veja a folha de contato e assista com som.", "",
           "| Situação | Item | Detalhe |", "|---|---|---|"] + [f"| {s} | {n} | {t} |" for s, n, t in L]
    txt += ["", "## Texto de todas as legendas", "", "```", (pc.trab / "legenda.txt").read_text(encoding="utf-8").rstrip(), "```", ""]
    (pc.saida / "relatorio.md").write_text("\n".join(txt), encoding="utf-8")
    for s, n, t in L:
        print(f"{s:8s} {n}: {t}")
    print("\nsaida/relatorio.md e saida/folha-de-contato.jpg")
    if any(s == "FALHA" for s, *_ in L):
        sys.exit(1)


if __name__ == "__main__":
    main()
