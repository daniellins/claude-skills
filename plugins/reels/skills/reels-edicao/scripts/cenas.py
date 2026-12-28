#!/usr/bin/env python3
"""Entrega cada cena de motion em MP4. O motor é o Remotion (motion.py); cenas em HTML próprio da peça vão pelo navegador, quadro a quadro.

Sem o Remotion instalado, as sete cenas básicas saem de assets/cenas.html, uma versão mais simples.
Para ver uma cena HTML parada (as do Remotion: motion.py --amostra):
  python cenas.py <peca> --amostra '{"tipo":"cena","cena":"lista","dados":{"titulo":"Três passos","itens":["um","dois"]}}' [--alto]
"""
import hashlib
import json
import subprocess
import sys

import motion
from comum import COR, FONTES, FPS, SKILL, TAGS, H, W, Peca, argumentos, fonte_marca, navegador

PADRAO = SKILL / "assets" / "cenas.html"
BASICAS = ("frase", "lista", "passos", "numero", "comparacao", "citacao", "cartao")
marca = motion.marca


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
    dados = dict(fonte.get("dados", {}))
    if dados.get("avatar"):
        dados["avatar"] = peca.arquivo(dados["avatar"]).as_uri()
    try:
        pag.evaluate("([a,b,c,d])=>iniciar(a,b,c,d)", [fonte.get("cena", ""), dados, marca(peca), alto])
    except Exception as e:
        sys.exit(f"cena {fonte.get('cena') or fonte.get('html')}: {str(e).splitlines()[0]}")
    if erros:
        sys.exit("erro na cena: " + erros[0])
    return pag


def desenhar(peca, jobs):
    """jobs: [(fonte, alto, dur)]. Devolve o caminho de cada MP4, na ordem."""
    tem = motion.pronto()
    if not tem and (falta := [j[0] for j in jobs if not j[0].get("html") and j[0].get("cena") not in BASICAS]):
        sys.exit(f"a cena {falta[0].get('cena') or falta[0].get('tsx')} precisa do Remotion. Rode: python ambiente.py --instalar")
    if not tem and any(not j[0].get("html") for j in jobs):
        print("AVISO: Remotion não instalado; usando as cenas simples em HTML. Para a qualidade completa: python ambiente.py --instalar")
    por_html = [bool(j[0].get("html")) or not tem for j in jobs]
    a = iter(desenhar_html(peca, [j for j, h in zip(jobs, por_html) if h]))
    b = iter(motion.renderizar(peca, [(*j, "opaco") for j, h in zip(jobs, por_html) if not h]) if not all(por_html) else [])
    return [next(a) if h else next(b) for h in por_html]


def desenhar_html(peca, jobs):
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
