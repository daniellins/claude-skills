#!/usr/bin/env python3
"""Motor de motion (Remotion): cenas prontas, cenas próprias em TSX e sobreposições transparentes.

O código das cenas fica em assets/motions (na skill) e em cenas/*.tsx (na peça). Os pacotes ficam em ~/.reels-kit/motions,
instalados por ambiente.py. Uso direto, para ver sem montar o vídeo:
  python motion.py <peca> --lista                          nomes das cenas
  python motion.py <peca> --amostra '{"cena":"passos","dados":{...}}' [--alto] [--em 2.5] [--estilo 3d-premium]
  python motion.py <peca> --amostra '{"tsx":"cenas/x.tsx","dados":{}}' --tira 8 --dur 5 [--alto] [--de 1.2 --ate 2]     quadros da cena numa imagem só: é assim que se julga movimento
  python motion.py <peca> --amostra '{"tsx":"cenas/x.tsx","dados":{}}' --video --dur 5 [--alto]     só essa cena, em vídeo
  python motion.py <peca> --studio                         abre o Remotion Studio no navegador
"""
import hashlib
import json
import os
import platform
import re
import shutil
import subprocess
import sys
from pathlib import Path

import modelos3d
from comum import FPS, SKILL, Peca, argumentos, fonte_marca, gravar_json, ler_json

CODIGO = SKILL / "assets" / "motions"
KIT = Path.home() / ".reels-kit" / "motions"
CENAS = ("frase", "lista", "passos", "numero", "comparacao", "citacao", "cartao", "texto", "visual", "objeto", "fluxo", "blocos", "documento", "anotada")
SOBRE = ("gancho", "lateral", "destaque", "faixa")
ESTILOS = ("padrao", "3d-simples", "3d-premium")
CUSTOS = Path.home() / ".reels-kit" / "custos.json"
# segundos de render por segundo de cena, até este computador ter medida própria: Apple M4, 16 GB, dezembro de 2026
REFERENCIA = {"padrao": 1.7, "3d-simples": 13.6, "3d-premium": 78.0}
MIDIA = re.compile(r"\.(png|jpe?g|webp|svg|gif|mp4|mov|webm|json|ttf|otf|woff2?|wav|mp3|glb)$", re.I)


def pronto():
    return bool(shutil.which("node")) and (KIT / "node_modules" / "@remotion" / "renderer").exists()


def achar_navegador():
    """(executável, modo) para o Remotion. (None, ...) = usa ou baixa o navegador dele, que é o preferido."""
    if os.environ.get("REMOTION_BROWSER"):
        b = os.environ["REMOTION_BROWSER"]
        return b, "headless-shell" if "headless-shell" in b or "headless_shell" in b else "chrome-for-testing"
    if (KIT / "node_modules" / ".remotion" / "chrome-headless-shell").exists():
        return None, "headless-shell"
    if not (KIT / "sem-navegador-proprio").exists():              # ambiente.py cria este aviso quando o download falha
        return None, "headless-shell"
    pasta = {"Darwin": Path.home() / "Library/Caches/ms-playwright", "Windows": Path.home() / "AppData/Local/ms-playwright"}.get(
        platform.system(), Path.home() / ".cache/ms-playwright")
    for q in sorted(pasta.glob("chromium_headless_shell-*/*/*headless*shell*"), reverse=True):
        if q.is_file() and os.access(q, os.X_OK):
            return str(q), "headless-shell"
    for c in ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
              os.path.expandvars(r"%ProgramFiles%\Google\Chrome\Application\chrome.exe"), os.path.expandvars(r"%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"),
              shutil.which("google-chrome"), shutil.which("chromium"), shutil.which("microsoft-edge")):
        if c and Path(c).exists():
            return str(c), "chrome-for-testing"
    return None, "headless-shell"


def marca(pc):
    return dict(fundo=pc.cor("fundo"), texto=pc.cor("texto"), destaque=pc.cor("destaque"),
                sobre=pc.cor("texto_destaque"), fonte="marca/" + fonte_marca(pc)[0].name)


def animacao(pc):
    """estilo escolhido para este Reel: o do plano, senão o preferido do perfil; None se ainda falta perguntar"""
    arq = pc.dir / "plano.json"
    e = (ler_json(arq).get("animacao") if arq.exists() else None) or pc.cfg("producao.animacao") or "perguntar"
    if e == "perguntar":
        return None
    return e if e in ESTILOS else sys.exit(f"estilo de animação desconhecido: '{e}'. Use {', '.join(ESTILOS)}")


def usa_3d(pc, fonte):
    return bool(fonte.get("tsx")) and "@kit/3d" in pc.arquivo(fonte["tsx"]).read_text(encoding="utf-8")


def custos():
    """{estilo: {fator, medido}}: quantos segundos de render custa cada segundo de cena"""
    try:
        m = json.loads(CUSTOS.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        m = {}
    out = {}
    for e in ESTILOS:
        r = m.get(e) or []
        out[e] = dict(fator=sum(x[1] for x in r) / sum(x[0] for x in r), medido=True) if r else dict(fator=REFERENCIA[e], medido=False)
    return out


def medir(estilo, cena, render):
    """guarda as 30 últimas medidas de cada estilo neste computador"""
    try:
        m = json.loads(CUSTOS.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        m = {}
    m[estilo] = [*(m.get(estilo) or []), [round(cena, 2), round(render, 2)]][-30:]
    gravar_json(CUSTOS, m)


def ident(fonte):
    """nome da composição: cena pronta, ou 'propria-<arquivo>' para um TSX da peça"""
    if fonte.get("tsx"):
        return "propria-" + re.sub(r"[^A-Za-z0-9-]", "-", Path(fonte["tsx"]).stem)
    n = fonte.get("cena", "")
    if n not in CENAS + SOBRE:
        sys.exit(f"cena desconhecida: '{n}'. Prontas: {', '.join(CENAS)}. Sobreposições: {', '.join(SOBRE)}. Cena própria: \"tsx\": \"cenas/nome.tsx\"")
    return n


def publicar(pc, publico, d):
    """copia para a pasta pública os arquivos da peça citados nos dados e troca o caminho; devolve (dados, arquivos)"""
    usados = []

    def anda(v):
        if isinstance(v, dict):
            return {k: anda(x) for k, x in v.items()}
        if isinstance(v, list):
            return [anda(x) for x in v]
        if isinstance(v, str) and MIDIA.search(v) and not re.match(r"https?:", v):
            arq = pc.arquivo(v)
            nome = f"peca/{hashlib.sha1(str(arq).encode()).hexdigest()[:8]}-{arq.name}"
            usados.append(arq)
            alvo = publico / nome
            if not alvo.exists() or alvo.stat().st_mtime < arq.stat().st_mtime:
                alvo.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(arq, alvo)
            return nome
        return v
    return anda(d), usados


def codigo_hash(pc):
    h = hashlib.sha1()
    for p in sorted([*CODIGO.glob("src/**/*.ts*"), CODIGO / "package.json", *pc.dir.glob("cenas/**/*.ts*")]):
        h.update(p.read_bytes())
    return h.hexdigest()


def preparar(pc, tsx=()):
    """pasta pública e arquivo de entrada com as cenas próprias"""
    trab = pc.trab / "motion"
    publico = trab / "publico"
    shutil.copytree(CODIGO / "public", publico, dirs_exist_ok=True)
    (publico / "marca").mkdir(exist_ok=True)
    f = fonte_marca(pc)[0]
    shutil.copy2(f, publico / "marca" / f.name)
    if any("carregarElenco" in pc.arquivo(t).read_text(encoding="utf-8") for t in tsx):
        if not modelos3d.pronto():
            sys.exit("a cena usa pessoas em 3D e os modelos ainda não foram baixados. Rode: python modelos3d.py")
        shutil.copytree(modelos3d.DEST, publico / "3d", dirs_exist_ok=True)
    linhas = ["import {registrar} from '@kit/Root';"]
    for i, t in enumerate(tsx):
        linhas.append(f"import P{i} from {json.dumps(pc.arquivo(t).as_posix())};")
    linhas.append("registrar({" + ", ".join(f"'{ident(dict(tsx=t))}': P{i}" for i, t in enumerate(tsx)) + "});")
    (trab / "entrada.ts").write_text("\n".join(linhas) + "\n", encoding="utf-8")
    return trab, publico


def renderizar(pc, jobs):
    """jobs: [(fonte, alto, dur, modo)] com modo opaco, alfa ou verde. Devolve os arquivos, na ordem. Só refaz o que mudou."""
    if not pronto():
        sys.exit("o Remotion não está instalado. Rode: python ambiente.py --instalar")
    tsx = sorted({f["tsx"] for f, *_ in jobs if f.get("tsx")})
    trab, publico = preparar(pc, tsx)
    pasta, cod = pc.trab / "cenas", codigo_hash(pc)
    pasta.mkdir(exist_ok=True)
    saidas, cenas, estilo = [], {}, animacao(pc)
    em_3d = {t for t in tsx if usa_3d(pc, dict(tsx=t))}
    if em_3d and not estilo:
        sys.exit("há cena 3D e o estilo de animação não foi escolhido. Rode: python estilo.py <peca>")
    if em_3d and estilo == "padrao":
        print("aviso: o estilo é o padrão, mas há cena com @kit/3d:", ", ".join(sorted(em_3d)))
    for fonte, alto, dur, modo in jobs:
        dados, usados = publicar(pc, publico, fonte.get("dados", {}))
        props = {**dados, "marca": marca(pc), "exemplo": False, "segundos": round(dur, 4), "tamanho": "cheio" if alto else "metade"}
        d3 = fonte.get("tsx") in em_3d
        if d3:                                            # só a cena 3D muda com o estilo: as outras seguem no cache
            props["animacao"] = estilo
        if modo == "verde":
            props["fundo"] = "#00FF00"
        n = ident(fonte)
        base = json.dumps([n, props, modo, cod, [(str(a), a.stat().st_mtime) for a in usados]], sort_keys=True, ensure_ascii=False)
        s = pasta / f"{n}-{hashlib.sha1(base.encode()).hexdigest()[:12]}{'.mov' if modo == 'alfa' else '.mp4'}"
        saidas.append(s)
        if not s.exists():
            cenas[s] = dict(estilo=estilo if d3 else "padrao", id=n, props=props, modo=modo, saida=str(s.with_name(s.stem + ".parcial" + s.suffix)))
    if cenas:
        chamar(trab, publico, list(cenas.values()))
        for s, c in cenas.items():
            Path(c["saida"]).replace(s)
    return saidas


def chamar(trab, publico, cenas):
    nav, modo = achar_navegador()
    pedido = trab / "pedido.json"
    gravar_json(pedido, dict(kit=str(KIT), publico=str(publico), entrada=str(trab / "entrada.ts"), trabalho=str(trab), navegador=nav, modoNavegador=modo, cenas=cenas))
    p = subprocess.Popen(["node", str(CODIGO / "render.mjs"), str(pedido)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", cwd=KIT)
    log = []
    for linha in p.stdout:
        log.append(linha)
        if linha.startswith('{"medida3d"'):
            print("  " + linha.strip(), flush=True)
        if linha.startswith('{"pronta"'):
            d = json.loads(linha)
            print(f"  motion {Path(d['pronta']).name.split('.')[0]}: {d['quadros']} quadros em {d['segundos']:.0f} s", flush=True)
            if d.get("estilo"):
                medir(d["estilo"], d["quadros"] / FPS, d["segundos"])
    if p.wait():
        sys.exit("o Remotion falhou:\n" + "".join(log)[-2500:])


def testar(d):
    """desenha dois quadros fora de qualquer peça e confere que não saíram vazios (usado por ambiente.py)"""
    import numpy as np
    from PIL import Image
    t = Path(d)
    shutil.copytree(CODIGO / "public", t / "publico")
    (t / "entrada.ts").write_text("import {registrar} from '@kit/Root';\nregistrar();\n", encoding="utf-8")
    chamar(t, t / "publico", [dict(id=i, props=dict(segundos=4, tamanho="metade"), saida=str(t / f"{i}.png"), quadro=60) for i in ("texto", "visual")])
    for i in ("texto", "visual"):
        if np.asarray(Image.open(t / f"{i}.png").convert("L"), float).std() < 8:
            sys.exit(f"o quadro '{i}' saiu vazio")


def nome(f):
    return Path(f["tsx"]).stem if f.get("tsx") else f["cena"]


def tira(pc, trab, publico, f, props, n, de, ate):
    """n quadros espalhados pelo trecho, lado a lado, com o segundo de cada um"""
    from PIL import Image, ImageDraw, ImageFont
    from comum import FONTES
    ts = [round(de + (ate - de) * (i + 0.5) / n, 2) for i in range(n)]
    arqs = [pc.trab / f"tira-{i}.png" for i in range(n)]
    chamar(trab, publico, [dict(id=ident(f), props=props, saida=str(s), quadro=round(t * FPS)) for t, s in zip(ts, arqs)])
    ims = [Image.open(s).convert("RGB") for s in arqs]
    por = 4 if ims[0].height < 1500 else 8
    col = -(-n // -(-n // por))
    w = 1680 // col
    h = round(w * ims[0].height / ims[0].width)
    folha = Image.new("RGB", (col * (w + 4), -(-n // col) * (h + 26)), (20, 20, 24))
    d, fnt = ImageDraw.Draw(folha), ImageFont.truetype(str(FONTES / "Montserrat.ttf"), 18)
    for i, (t, im, s) in enumerate(zip(ts, ims, arqs)):
        x, y = i % col * (w + 4), i // col * (h + 26)
        folha.paste(im.resize((w, h)), (x, y + 24))
        d.text((x + 4, y + 2), f"{t:.2f} s", font=fnt, fill=(255, 255, 255))
        im.close()
        s.unlink()
    out = pc.trab / f"tira-{nome(f)}.jpg"
    folha.save(out, quality=90)
    return out


def main():
    if len(sys.argv) == 3 and sys.argv[1] == "--testar":
        return testar(sys.argv[2])
    a = argumentos(__doc__, [("--lista", dict(action="store_true")), ("--amostra", {}), ("--alto", dict(action="store_true")),
                             ("--em", dict(type=float, default=2.5)), ("--tira", dict(type=int, default=0)), ("--dur", dict(type=float, default=4.0)),
                             ("--de", dict(type=float, default=0.0)), ("--ate", dict(type=float)), ("--video", dict(action="store_true")), ("--estilo", dict(choices=ESTILOS[1:])), ("--studio", dict(action="store_true"))])
    pc = Peca(a.peca)
    if a.amostra:
        f = json.loads(a.amostra)
        if a.video:
            s = pc.trab / f"cena-{nome(f)}.mp4"
            shutil.copy(renderizar(pc, [(f, a.alto, a.dur, "opaco")])[0], s)
            return print(s)
        trab, publico = preparar(pc, [f["tsx"]] if f.get("tsx") else [])
        sobre = f.get("cena") in SOBRE
        dados, _ = publicar(pc, publico, f.get("dados", {}))
        s = pc.trab / "amostra.png"
        props = {**dados, "marca": marca(pc), "exemplo": not dados, "segundos": a.dur if a.tira else max(a.em + 1, 4), "tamanho": "cheio" if a.alto or sobre else "metade"}
        if usa_3d(pc, f):
            props["animacao"] = a.estilo or animacao(pc) or "3d-simples"
        if a.tira:
            return print(tira(pc, trab, publico, f, props, a.tira, a.de, min(a.ate or a.dur, a.dur)))
        chamar(trab, publico, [dict(id=ident(f), props=props, saida=str(s), quadro=round(a.em * FPS))])
        print(s)
    elif a.studio:
        trab, publico = preparar(pc, sorted(str(p.relative_to(pc.dir)) for p in pc.dir.glob("cenas/*.tsx")))
        # o Studio lê a configuração da pasta do kit, que recebe uma cópia do código
        shutil.copytree(CODIGO / "src", KIT / "src", dirs_exist_ok=True)
        subprocess.run(["node", str(KIT / "node_modules/@remotion/cli/remotion-cli.js"), "studio", str(KIT / "src/index.ts"), f"--public-dir={publico}"], cwd=KIT)
    else:
        print("prontas:", ", ".join(CENAS), "\nsobreposições:", ", ".join(SOBRE))
        print("próprias:", ", ".join(p.name for p in pc.dir.glob("cenas/*.tsx")) or "nenhuma")


if __name__ == "__main__":
    main()
