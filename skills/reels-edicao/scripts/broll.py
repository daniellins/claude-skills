#!/usr/bin/env python3
"""Busca, baixa e registra imagens e vídeos de apoio em broll/, sempre com a origem em broll/creditos.json.

montar.py recusa imagem sem origem registrada. Nomeie com o id do bloco (--bloco) para o plano achar sozinho.
Uso:
  python broll.py <peca> buscar "xícara de café" [--fonte commons|pexels] [--tipo foto|video] [--n 4] [--bloco id]
  python broll.py <peca> baixar <url> --licenca "CC BY 4.0" --credito "Vídeo: Fulano" [--trecho 01:10-01:18] [--bloco id]
  python broll.py <peca> pagina <url> --trecho "frase exata da página" [--trecho "outra frase"] --credito "Site, 10/02/2026" [--bloco id]
  python broll.py <peca> pdf <arquivo.pdf> --pag 3 --trecho "frase exata" --credito "Relatório X, 2026, p. 3" [--bloco id]
  python broll.py <peca> registrar <arquivo> --licenca "gravação própria" [--credito ""] [--caixa x0,y0,x1,y1]   (grifo num print que a pessoa mandou)

--licenca diz por que você pode usar: a licença livre, "gravação própria", "autorizado por ..." ou "citação: ...".
Pexels exige a chave gratuita PEXELS_API_KEY (chaves.py). A chave nunca vai para arquivo da peça.
"""
import argparse
import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.parse
import urllib.request

from chaves import chave as segredo
from comum import IMAGENS, VIDEOS, Peca, gravar_json, ler_json, navegador

AGENTE = {"User-Agent": "reels-edicao/1.0 (Claude skill)"}


def abrir(url, cab=None):
    return urllib.request.urlopen(urllib.request.Request(url, headers={**AGENTE, **(cab or {})}), timeout=60)


def registrar(pc, nome, **k):
    arq = pc.broll / "creditos.json"
    reg = ler_json(arq) if arq.exists() else {}
    reg[nome] = {**k, "registrado_em": f"{dt.date.today():%Y-%m-%d}"}
    gravar_json(arq, reg)
    print(f"ok broll/{nome}  |  {k.get('credito') or 'sem crédito na tela'}  |  {k.get('licenca')}")


def nome_livre(pc, base, ext):
    base = re.sub(r"[^\w-]+", "-", base).strip("-")[:60] or "imagem"
    n, s = 1, f"{base}{ext}"
    while (pc.broll / s).exists():
        n += 1
        s = f"{base}-{n}{ext}"
    return s


def commons(busca, tipo, n):
    q = dict(action="query", format="json", generator="search", gsrnamespace=6, gsrlimit=n * 4, prop="imageinfo",
             gsrsearch=f"{busca} filetype:{'video' if tipo == 'video' else 'bitmap'}", iiprop="url|extmetadata|size|mime", iiurlwidth=2160)
    print("buscando no Wikimedia Commons (pode levar um minuto)", flush=True)
    for vez in range(2):                                   # a busca do Commons às vezes responde "ocupado"
        try:
            d = json.load(abrir("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(q)))
        except OSError as e:
            d = {"error": {"info": str(e)}}
        if "error" not in d:
            break
        time.sleep(3)
    else:
        sys.exit("o Wikimedia Commons não respondeu à busca agora: " + d["error"].get("info", "") + " Tente de novo em alguns minutos.")
    limpa = lambda h: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h or "")).strip()
    for p in sorted(d.get("query", {}).get("pages", {}).values(), key=lambda x: x["index"]):
        i = p["imageinfo"][0]
        m = i.get("extmetadata", {})
        lic, autor = limpa(m.get("LicenseShortName", {}).get("value")), limpa(m.get("Artist", {}).get("value"))[:60]
        if not lic or min(i["width"], i["height"]) < 700 or (tipo == "video" and i["size"] > 80e6):     # vídeo gigante trava a busca
            continue
        yield dict(baixar=i["url"] if tipo == "video" else i.get("thumburl") or i["url"], pagina=i["descriptionurl"], autor=autor or "autor não informado",
                   licenca=lic, credito=f"{'Vídeo' if tipo == 'video' else 'Foto'}: {autor or 'Wikimedia Commons'}, {lic}")


def pexels(busca, tipo, n):
    chave = segredo("PEXELS_API_KEY")
    u = "https://api.pexels.com/" + ("v1/videos/search" if tipo == "video" else "v1/search")
    d = json.load(abrir(u + "?" + urllib.parse.urlencode(dict(query=busca, per_page=n, orientation="portrait", locale="pt-BR")), {"Authorization": chave}))
    for it in d["videos" if tipo == "video" else "photos"]:
        if tipo == "video":
            fs = sorted((f for f in it["video_files"] if f.get("width")), key=lambda f: f["width"])
            link, autor = next((f for f in fs if f["width"] >= 1080), fs[-1])["link"], it["user"]["name"]
        else:
            link, autor = it["src"]["large2x"], it["photographer"]
        yield dict(baixar=link, pagina=it["url"], autor=autor, licenca="Licença Pexels", credito=f"{'Vídeo' if tipo == 'video' else 'Foto'}: {autor}, Pexels")


def buscar(pc, a):
    if a.fonte not in pc.cfg("producao.broll", []):
        sys.exit(f"o perfil não autoriza '{a.fonte}' (producao.broll). Pergunte à pessoa antes de usar.")
    achou = 0
    for it in (commons if a.fonte == "commons" else pexels)(a.alvo, a.tipo, a.n):
        ext = os.path.splitext(urllib.parse.urlparse(it["baixar"]).path)[1].lower() or ".jpg"
        if ext not in VIDEOS + IMAGENS + (".ogv",):
            continue
        nome = nome_livre(pc, f"{a.bloco or 'opcao'}-{a.alvo}", ext)
        print("baixando", it["pagina"], flush=True)
        try:
            with abrir(it["baixar"]) as r, open(pc.broll / nome, "wb") as f:
                shutil.copyfileobj(r, f)
        except Exception as e:
            print("falhou:", it["pagina"], e)
            continue
        registrar(pc, nome, credito=it["credito"], licenca=it["licenca"], url=it["pagina"], autor=it["autor"])
        achou += 1
        if achou >= a.n:
            break
    if not achou:
        sys.exit("nada encontrado. Tente em inglês, com o objeto em vez da ideia.")
    print("Veja cada arquivo antes de escolher e apague do creditos.json o que não usar.")


def baixar(pc, a):
    nome = nome_livre(pc, a.bloco or "web", ".mp4")
    cmd = [sys.executable, "-m", "yt_dlp", "-q", "--no-playlist", "-f", "bv*[height<=2160][ext=mp4]/bv*/b", "-o", str(pc.broll / nome),
           "--recode-video", "mp4"]
    if a.trecho:
        cmd += ["--download-sections", f"*{a.trecho[0]}", "--force-keyframes-at-cuts"]
    if subprocess.run(cmd + ["--", a.alvo]).returncode or not (pc.broll / nome).exists():
        sys.exit("não consegui baixar. Se o site pede login ou verificação, peça o arquivo à pessoa; não contorne.")
    registrar(pc, nome, credito=a.credito, licenca=a.licenca, url=a.alvo)


ACHAR = """(frase) => {
  const limpa = s => s.replace(/\\s+/g, ' ');
  const vis = e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > 0 && r.width > 0 && r.height > 0; };
  const els = [...document.querySelectorAll('p,li,h1,h2,h3,h4,blockquote,td,dd,figcaption,span,div,a')].filter(e => vis(e) && limpa(e.innerText || '').includes(frase));
  if (!els.length) return null;
  const el = els[els.length - 1];                       /* o menor elemento que contém a frase inteira */
  el.scrollIntoView({ block: 'center' });
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n, tudo = '', pos = [];
  while ((n = w.nextNode())) { if (/SCRIPT|STYLE|NOSCRIPT|TEMPLATE/.test(n.parentElement.tagName)) continue;
    for (let i = 0; i < n.nodeValue.length; i++) { const c = /\\s/.test(n.nodeValue[i]) ? ' ' : n.nodeValue[i]; if (c === ' ' && tudo.endsWith(' ')) continue; tudo += c; pos.push([n, i]); } }
  const k = tudo.indexOf(frase); if (k < 0) return null;
  const r = document.createRange(); r.setStart(...pos[k]); const f = pos[k + frase.length - 1]; r.setEnd(f[0], f[1] + 1);
  return [...r.getClientRects()].filter(b => b.width > 2).map(b => [b.left, b.top, b.right, b.bottom]);
}"""


def pagina(pc, a):
    from playwright.sync_api import sync_playwright
    if not a.trecho:
        sys.exit("--trecho é obrigatório: a frase exata que prova o que o vídeo diz")
    nome = nome_livre(pc, f"{a.bloco or 'pagina'}-doc", ".png")
    with sync_playwright() as pw:
        nav = navegador(pw)
        pag = nav.new_page(viewport={"width": 900, "height": 1600}, device_scale_factor=2, locale="pt-BR")
        try:
            pag.goto(a.alvo, wait_until="domcontentloaded", timeout=45000)
            pag.wait_for_timeout(2500)
        except Exception as e:
            sys.exit(f"não abriu: {str(e).splitlines()[0]}")
        if not all(pag.evaluate(ACHAR, " ".join(x.split())) for x in a.trecho):
            nav.close()
            sys.exit("frase não encontrada na página visível. Confira o texto exato; se o site pede verificação humana, peça um print à pessoa.")
        pag.wait_for_timeout(400)
        # posição na página inteira: os trechos podem estar longe um do outro
        cxs = []
        for x in a.trecho:
            r = pag.evaluate(ACHAR, " ".join(x.split()))
            dy = pag.evaluate("scrollY")
            cxs.append([[c[0], c[1] + dy, c[2], c[3] + dy] for c in r])
        y0, y1 = min(c[1] for r in cxs for c in r), max(c[3] for r in cxs for c in r)
        if y1 - y0 > 5000:
            nav.close()
            sys.exit("os trechos estão longe demais na página. Faça um print para cada um.")
        if len(cxs) == 1:
            topo = dy
            pag.screenshot(path=str(pc.broll / nome))
        else:
            fim = pag.evaluate("document.documentElement.scrollHeight")
            alt = min(max(1600, y1 - y0 + 700), fim)
            topo = min(max(0, (y0 + y1) / 2 - alt / 2), fim - alt)
            pag.screenshot(path=str(pc.broll / nome), full_page=True, clip=dict(x=0, y=topo, width=900, height=alt))
        nav.close()
    trechos = [dict(frase=x, caixas=juntar([[c[0] * 2, (c[1] - topo) * 2, c[2] * 2, (c[3] - topo) * 2] for c in r])) for x, r in zip(a.trecho, cxs)]
    lado(pc, nome, trechos)
    registrar(pc, nome, credito=a.credito, licenca=a.licenca or "citação: trecho da fonte", url=a.alvo)
    print("Olhe o print: nada de anúncio, banner de cookies nem dado pessoal no enquadramento.")


def lado(pc, nome, trechos):
    """posição de cada trecho, ao lado da imagem"""
    gravar_json((pc.broll / nome).with_suffix(".json"), dict(trechos=trechos, caixas=[c for t in trechos for c in t["caixas"]]))


def juntar(cx):
    """uma caixa por linha de texto"""
    out = []
    for c in sorted(cx, key=lambda b: (round(b[1] / 8), b[0])):
        if out and abs(out[-1][1] - c[1]) < (c[3] - c[1]) * 0.5:
            out[-1] = [min(out[-1][0], c[0]), min(out[-1][1], c[1]), max(out[-1][2], c[2]), max(out[-1][3], c[3])]
        else:
            out.append(list(c))
    return out


def pdf(pc, a):
    try:
        import pymupdf
    except ImportError:
        sys.exit("falta o pacote PyMuPDF: pip install pymupdf")
    pg = pymupdf.open(a.alvo)[a.pag - 1]
    cxs = [pg.search_for(x) for x in a.trecho]
    if not cxs or not all(cxs):
        sys.exit("frase não encontrada nessa página. A contagem é a do arquivo, não a do rodapé.")
    nome, z = nome_livre(pc, f"{a.bloco or 'pdf'}-doc", ".png"), 3
    pg.get_pixmap(matrix=pymupdf.Matrix(z, z)).save(str(pc.broll / nome))
    lado(pc, nome, [dict(frase=x, caixas=juntar([[c.x0 * z, c.y0 * z, c.x1 * z, c.y1 * z] for c in cx])) for x, cx in zip(a.trecho, cxs)])
    registrar(pc, nome, credito=a.credito, licenca=a.licenca or "citação: trecho da fonte", url=a.alvo)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("peca")
    ap.add_argument("acao", choices=["buscar", "baixar", "pagina", "pdf", "registrar"])
    ap.add_argument("alvo")
    ap.add_argument("--fonte", choices=["commons", "pexels"], default="commons")
    ap.add_argument("--tipo", choices=["foto", "video"], default="foto")
    ap.add_argument("--n", type=int, default=4)
    ap.add_argument("--pag", type=int, default=1)
    ap.add_argument("--trecho", action="append", default=[], help="repita para grifar mais de um trecho, na ordem em que são falados")
    ap.add_argument("--caixa", action="append", default=[], help="registrar um print com grifo: x0,y0,x1,y1 em pixels, uma por linha de texto")
    for o in ("--bloco", "--credito", "--licenca"):
        ap.add_argument(o, default="")
    a = ap.parse_args()
    pc = Peca(a.peca)
    if a.acao in ("baixar", "registrar") and not a.licenca.strip():
        sys.exit("--licenca é obrigatória: diga por que esta imagem pode ser usada")
    if a.acao == "baixar" and "web" not in pc.cfg("producao.broll", []):
        sys.exit("o perfil não autoriza baixar da web (producao.broll). Pergunte à pessoa antes.")
    if a.acao == "registrar":
        nome = os.path.basename(a.alvo)
        if not (pc.broll / nome).exists():
            if not os.path.exists(a.alvo):
                sys.exit(f"arquivo não encontrado: {a.alvo}")
            shutil.copy(a.alvo, pc.broll / nome)
        if a.caixa:
            lado(pc, nome, [dict(frase="", caixas=[[float(v) for v in c.split(",")] for c in a.caixa])])
        registrar(pc, nome, credito=a.credito, licenca=a.licenca)
    else:
        {"buscar": buscar, "baixar": baixar, "pagina": pagina, "pdf": pdf}[a.acao](pc, a)


if __name__ == "__main__":
    main()
