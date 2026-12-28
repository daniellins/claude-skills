#!/usr/bin/env python3
"""Desenha as cenas de motion (assets/cenas.html ou um HTML próprio da peça) em MP4, quadro a quadro.

Só refaz o que mudou: o nome do arquivo depende do conteúdo, da marca e da duração.
Para ver uma cena parada, sem montar o vídeo:
  python cenas.py <peca> --amostra '{"tipo":"cena","cena":"lista","dados":{"titulo":"Três passos","itens":["um","dois"]}}' [--alto]
"""
import hashlib
import json
import subprocess
import sys

from comum import COR, FONTES, FPS, SKILL, TAGS, H, W, Peca, argumentos, fonte_marca, navegador

PADRAO = SKILL / "assets" / "cenas.html"


def marca(peca):
    return dict(fundo=peca.cfg("marca.cor_fundo", "#14141A"), texto=peca.cfg("marca.cor_texto", "#FFFFFF"),
                destaque=peca.cfg("marca.cor_destaque", "#FFC247"), sobre=peca.cfg("marca.cor_texto_destaque", "#14141A"))


def html_de(peca, fonte):
    return peca.arquivo(fonte["html"]) if fonte.get("html") else PADRAO


def nome(peca, fonte, alto, dur):
    base = json.dumps([fonte, marca(peca), alto, round(dur, 3), str(fonte_marca(peca)[0])], sort_keys=True, ensure_ascii=False)
    return "cena-" + hashlib.sha1(base.encode() + html_de(peca, fonte).read_bytes()).hexdigest()[:12] + ".mp4"


def abrir(nav, peca, fonte, alto):
    pag = nav.new_page(viewport={"width": W, "height": H if alto else H // 2})
    erros = []
    pag.on("pageerror", lambda e: erros.append(str(e)))
    pag.goto(html_de(peca, fonte).as_uri())
    arq, _ = fonte_marca(peca)
    pag.add_style_tag(content=f'@font-face{{font-family:"Marca";src:url("{arq.as_uri()}")}}'
                              f'@font-face{{font-family:"Texto";src:url("{(FONTES / "Montserrat.ttf").as_uri()}");font-weight:100 900}}')
    pag.evaluate('Promise.all([document.fonts.load("40px Marca"),document.fonts.load("600 40px Texto")])')
    try:
        pag.evaluate("([a,b,c,d])=>iniciar(a,b,c,d)", [fonte.get("cena", ""), fonte.get("dados", {}), marca(peca), alto])
    except Exception as e:
        sys.exit(f"cena {fonte.get('cena') or fonte.get('html')}: {str(e).splitlines()[0]}")
    if erros:
        sys.exit("erro na cena: " + erros[0])
    return pag


def desenhar(peca, jobs):
    """jobs: [(fonte, alto, dur)]. Devolve o caminho de cada MP4, na ordem."""
    pasta = peca.trab / "cenas"
    pasta.mkdir(exist_ok=True)
    saidas = [pasta / nome(peca, *j) for j in jobs]
    fazer = {s: j for s, j in zip(saidas, jobs) if not s.exists()}
    if not fazer:
        return saidas
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        nav = navegador(pw)
        for s, (fonte, alto, dur) in fazer.items():
            pag, n = abrir(nav, peca, fonte, alto), round(dur * FPS)
            tmp = s.with_suffix(".parcial.mp4")
            enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
                                    "-vf", COR, "-c:v", "libx264", "-crf", "15", "-preset", "fast", "-bf", "0", *TAGS, str(tmp)],
                                   stdin=subprocess.PIPE)
            for k in range(n):
                pag.evaluate("([t,d])=>render(t,d)", [k / FPS, dur])
                enc.stdin.write(pag.screenshot(type="jpeg", quality=94))
            enc.stdin.close()
            if enc.wait():
                sys.exit("ffmpeg falhou ao gravar a cena")
            pag.close()
            tmp.rename(s)
            print(f"  cena {fonte.get('cena') or fonte.get('html')}: {n} quadros", flush=True)
        nav.close()
    return saidas


def main():
    a = argumentos(__doc__, [("--amostra", dict(required=True)), ("--alto", dict(action="store_true")), ("--em", dict(type=float, default=6.0))])
    pc = Peca(a.peca)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        nav = navegador(pw)
        pag = abrir(nav, pc, json.loads(a.amostra), a.alto)
        pag.evaluate("([t,d])=>render(t,d)", [a.em, max(a.em, 1)])
        s = pc.trab / "amostra.jpg"
        pag.screenshot(path=str(s), type="jpeg", quality=92)
        nav.close()
    print(s)


if __name__ == "__main__":
    main()
