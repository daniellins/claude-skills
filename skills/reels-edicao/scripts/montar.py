#!/usr/bin/env python3
"""Etapa 5. Monta o vídeo a partir de plano.json -> saida/<slug>.mp4 (ou previa.mp4)

Uso: python montar.py <peca> --tabela     só mostra os planos com os tempos, sem gerar vídeo
     python montar.py <peca> --previa     540x960, rápida, para aprovar
     python montar.py <peca>              1080x1920, final
"""
import copy
import re
import subprocess
import sys

from PIL import ImageFont

import cenas
import composicao
import imagens
import motion
import som
from comum import COR, FPS, TAGS, VIDEOS, H, W, Peca, argumentos, ff, fonte_marca, grafar, gravar_json, info, ler_json, narrado, norm

PTS = f"settb=1/{FPS},setpts=N"                # mesmo relógio para todos: cada fonte chega com uma base de tempo diferente
MIN = 0.6                                     # plano mais curto que isso parece erro


def eh_motion(p):
    """cena desenhada, sem contar o cartão final"""
    return p["estado"] != "A" and p["bloco"] != "(fecho)" and p["fonte"]["tipo"] == "cena"


class Tempo:
    """acha o instante das palavras faladas"""

    def __init__(self, palavras):
        self.w = palavras

    def bloco(self, b):
        ws = [w for w in self.w if w["bloco"] == b]
        if not ws:
            sys.exit(f"plano.json cita o bloco '{b}', que não está na gravação cortada")
        return ws

    def achar(self, expr, b, depois=0.0):
        alvo, ws = [norm(x) for x in expr.split() if norm(x)], self.bloco(b)
        toks = [norm(w["p"]) for w in ws]
        for i in range(len(toks) - len(alvo) + 1):
            if toks[i:i + len(alvo)] == alvo and ws[i]["ini"] >= depois - 0.05:
                return ws[i]["ini"]
        sys.exit(f"bloco '{b}': não achei \"{expr}\" depois de {depois:.1f} s. Fala: {' '.join(w['p'] for w in ws)}")


def resolver(pc, plano, tempo, cortes):
    """planos com início e fim em quadros, alinhados às emendas do rosto"""
    fim_fala = tempo.w[-1]["fim"]
    emendas = [t["quadro"] for t in cortes["trechos"]][1:]
    fecho = plano.get("fecho", "cartao")
    total = cortes["quadros"]
    ps, ant = [], 0.0
    vistos = set()
    for n, p in enumerate(plano["planos"]):
        p = copy.deepcopy(p)
        if p.get("estado") not in ("A", "B", "C"):
            sys.exit(f"plano {n}: estado precisa ser A, B ou C")
        if p["estado"] != "A" and not p.get("fonte"):
            sys.exit(f"plano {n} ({p['bloco']}): estado {p['estado']} precisa de 'fonte'")
        if p.get("em"):
            t = tempo.achar(p["em"], p["bloco"], ant) - 0.1
        else:
            if p["bloco"] in vistos:
                sys.exit(f"plano {n}: o 2º plano do bloco '{p['bloco']}' precisa de 'em' (a palavra em que ele entra)")
            t = next(c["saida"] for c in cortes["trechos"] if c["bloco"] == p["bloco"])
        vistos.add(p["bloco"])
        q = round((t + p.get("ajuste", 0)) * FPS)
        perto = [e for e in emendas if abs(e - q) <= 10]
        if perto and p.get("em"):                       # troca de plano junto com a emenda: um corte só, sem piscada
            q = min(perto, key=lambda e: abs(e - q))
        p["q0"] = 0 if n == 0 else max(q, 0)
        ant = p["q0"] / FPS
        ps.append(p)
    if fecho in ("cartao", "ambos"):
        # com assinatura falada, o cartão sobe nos últimos 2 s dela
        ini = round((fim_fala + (0.25 if fecho == "cartao" else -2.0)) * FPS)
        av = pc.cfg("identidade.avatar")
        dados = dict(arroba=pc.cfg("identidade.arroba", ""), nome=pc.cfg("identidade.nome", ""), promessa=pc.cfg("identidade.frase_cartao", ""),
                     avatar=av or "", clique=1.55)
        ps.append(dict(bloco="(fecho)", estado="C", fonte=dict(tipo="cena", cena="cartao", dados=dados), q0=min(ini, total), sem_legenda=False))
        total = ps[-1]["q0"] + round(3.5 * FPS)
    for a, b in zip(ps, ps[1:] + [dict(q0=total)]):
        a["q1"] = b["q0"]
        if a["q1"] - a["q0"] < MIN * FPS:
            sys.exit(f"o plano em {a['q0'] / FPS:.1f} s ({a['bloco']}, {a.get('em', 'início')}) dura {(a['q1'] - a['q0']) / FPS:.2f} s; o mínimo é {MIN} s")
    sobre = sobreposicoes(ps, tempo)
    # emenda no meio de um plano de rosto: alterna o zoom para o pulo parecer corte de câmera
    out = []
    for p in ps:
        pontos = [e for e in emendas if p["q0"] + MIN * FPS <= e <= p["q1"] - MIN * FPS] if p["estado"] == "A" and p.get("alternar", True) else []
        z, lim = p.get("zoom", 1.0), [p["q0"], *pontos, p["q1"]]
        for i, (x, y) in enumerate(zip(lim, lim[1:])):
            out.append({**p, "q0": x, "q1": y, "zoom": z if i % 2 == 0 else (z + 0.12 if z < 1.1 else z - 0.12)})
    for p in out:
        if p["estado"] != "A" and p["fonte"]["tipo"] in ("cena", "documento"):
            ancorar(p["fonte"].get("dados", {}), p, tempo)
            if p["fonte"].get("grifosEm"):                    # a palavra em que cada trecho grifado é falado
                ancorar(p["fonte"], p, tempo)
    return out, total, fim_fala, sobre


def sobreposicoes(ps, tempo):
    """motions transparentes por cima do rosto: \"sobre\" num plano A"""
    out = []
    for p in ps:
        for s in p.get("sobre") or []:
            s = copy.deepcopy(s)
            if p["estado"] != "A":
                sys.exit(f"'sobre' só vale em plano A ({p['bloco']}); em B e C use a própria cena")
            ini = tempo.achar(s.pop("em"), p["bloco"], p["q0"] / FPS) - 0.1 if s.get("em") else p["q0"] / FPS
            q0 = max(p["q0"], round(ini * FPS))
            q1 = min(p["q1"], q0 + round(s["segundos"] * FPS)) if s.get("segundos") else p["q1"]
            if q1 - q0 < FPS:
                sys.exit(f"a sobreposição '{s.get('cena')}' em {p['bloco']} dura {(q1 - q0) / FPS:.1f} s; o mínimo é 1 s")
            ancorar(s.get("dados", {}), dict(p, q0=q0), tempo)
            out.append(dict(q0=q0, q1=q1, fonte=s))
    return out


def ancorar(d, p, tempo):
    """troca a palavra pelo segundo, contado do início do plano, em "em", "tituloEm", "linhaEm": [...]; número fica como está"""
    seg = lambda w: round(max(0.05, tempo.achar(w, p["bloco"], p["q0"] / FPS) - p["q0"] / FPS - 0.08), 3)
    if isinstance(d, list):
        for x in d:
            ancorar(x, p, tempo)
    elif isinstance(d, dict):
        for k, v in list(d.items()):
            if k == "em" or k.endswith("Em"):
                d[k] = [seg(x) if isinstance(x, str) else x for x in v] if isinstance(v, list) else seg(v) if isinstance(v, str) else v
            else:
                ancorar(v, p, tempo)
        if isinstance(d.get("em"), (int, float)):
            d["t"] = d["em"]                               # nome usado pelas cenas em HTML


def citados(d):
    """arquivos de broll/ usados dentro dos dados de uma cena"""
    if isinstance(d, dict):
        d = list(d.values())
    if isinstance(d, list):
        return [x for v in d for x in citados(v)]
    return [d.split("/", 1)[1]] if isinstance(d, str) and d.startswith("broll/") else []


def documento(arq, f):
    """página com trecho grifado vira cena, para o grifo passar na palavra falada; None se não há trecho ou Remotion"""
    lado = arq.with_suffix(".json")
    if arq.suffix.lower() in VIDEOS or not lado.exists() or not motion.pronto():
        return None
    d = ler_json(lado)
    trechos = d.get("trechos") or ([dict(caixas=d["caixas"])] if d.get("caixas") else [])
    if not trechos:
        return None
    g = f.get("grifosEm") or []
    larg, alt, escuro = imagens.medidas(arq, [c for t in trechos for c in t["caixas"]])
    return dict(tipo="cena", cena="documento", dados=dict(src=str(arq), largura=larg, altura=alt, escuro=escuro,
                                                         trechos=[dict(caixas=t["caixas"]) for t in trechos], grifosEm=g if isinstance(g, list) else [g],
                                                         traducoes=[t] if isinstance(t := f.get("traducoes") or [], str) else t))


def fontes_visuais(pc, ps):
    """arquivo de imagem de cada plano B e C, com o crédito"""
    reg = ler_json(pc.broll / "creditos.json") if (pc.broll / "creditos.json").exists() else {}
    jobs, donos, sem = [], [], []
    for p in ps:
        if p["estado"] == "A":
            continue
        f, alto, dur = p["fonte"], p["estado"] == "C", (p["q1"] - p["q0"]) / FPS
        if f["tipo"] == "cena":
            usados = citados(f.get("dados", {}))
            sem += [n for n in usados if n not in reg]
            f.setdefault("credito", " · ".join(dict.fromkeys(c for n in usados if (c := (reg.get(n) or {}).get("credito")))))
            jobs.append((f, alto, dur))
            donos.append((p, f))
            continue
        arq = pc.arquivo(f["arquivo"])
        c = reg.get(arq.name)
        if not c:
            sem.append(arq.name)
            continue
        p["credito"] = f.get("credito", c.get("credito", ""))
        if cena := documento(arq, f):
            jobs.append((cena, alto, dur))
            donos.append((p, dict(credito=p["credito"])))
            continue
        p["arq"] = arq if arq.suffix.lower() in VIDEOS else imagens.animar(pc, arq, alto, dur, f.get("foco"))
        p["animado"] = p["arq"] != arq
    if sem:
        sys.exit("imagem sem origem registrada: " + ", ".join(sorted(set(sem))) + "\nRegistre com: python broll.py <peca> registrar <arquivo> "
                 "--credito \"...\" --licenca \"...\"")
    for (p, f), s in zip(donos, cenas.desenhar(pc, jobs) if jobs else []):
        p["arq"], p["animado"], p["credito"] = s, True, f.get("credito", "")


def filtro_rosto(cortes, p, larg, alt):
    """recorte do rosto: zoom em volta do rosto, sem nunca ampliar além da gravação quando há sobra de resolução"""
    LW, LH, z = cortes["largura"], cortes["altura"], p.get("zoom", 1.0)
    tom = next(t["tomada"] for t in reversed(cortes["trechos"]) if t["quadro"] <= p["q0"])
    cx, cy, _ = cortes["centro"][tom]
    cw = LW / z
    ch = cw * alt / larg
    # em tela cheia o rosto fica no terço de cima; na metade de baixo, no meio do bloco
    y = cy * LH - ch * (0.42 if alt > larg else 0.52)
    x = (cx * LW - cw / 2) if z > 1.01 else (LW - cw) / 2
    x, y = min(max(x, 0), LW - cw), min(max(y, 0), LH - ch)
    return f"crop={int(cw) // 2 * 2}:{int(ch) // 2 * 2}:{int(x)}:{int(y)},scale={larg}:{alt}:flags=lanczos,{COR}"


def filtro_fonte(p, larg, alt):
    if p["animado"]:
        return f"scale={larg}:{alt},{COR}"
    f, i, d = p["fonte"], info(p["arq"]), (p["q1"] - p["q0"]) / FPS
    lento = min(max(d / max(i["dur"] - f.get("ini", 0), 0.1), 1.0), 2.0)          # estica até 2x; o resto congela
    fx, fy = f.get("foco") or (0.5, 0.5)
    return (f"scale={larg}:{alt}:force_original_aspect_ratio=increase:flags=lanczos,crop={larg}:{alt}:(iw-{larg})*{fx}:(ih-{alt})*{fy},"
            f"setpts=(PTS-STARTPTS)*{lento:.4f},fps={FPS},tpad=stop_mode=clone:stop_duration={d + 1:.2f},{COR}")


def comando(pc, cortes, p, rosto):
    """ffmpeg que entrega os quadros crus do plano"""
    n = p["q1"] - p["q0"]
    r = ["-ss", f"{max(0, (p['q0'] - 0.5) / FPS):.5f}", "-i", str(rosto)]
    s = ["-ss", str(p["fonte"].get("ini", 0)), "-i", str(p["arq"])] if p["estado"] != "A" else []
    if p["estado"] == "A":
        ent, fc = r, f"[0:v]{filtro_rosto(cortes, p, W, H)}[v]"
    elif p["estado"] == "C":
        ent, fc = s, f"[0:v]{filtro_fonte(p, W, H)}[v]"
    else:
        # os dois lados com o mesmo relógio: com carimbos desalinhados, o vstack repete quadros e a boca atrasa
        ent, fc = s + r, (f"[0:v]{filtro_fonte(p, W, H // 2)},{PTS}[a];[1:v]{filtro_rosto(cortes, p, W, H // 2)},{PTS}[b];[a][b]vstack=shortest=0[v]")
    return ["ffmpeg", "-nostdin", "-v", "error", *ent, "-filter_complex", fc + f";[v]tpad=stop_mode=clone:stop_duration=1,trim=end_frame={n},{PTS}[o]",
            "-map", "[o]", "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "yuv420p", "-"], n


# ---------- legenda ----------
def ass_cor(h):
    return f"&H00{h[5:7]}{h[3:5]}{h[1:3]}".upper()


def ts(t):
    t = max(0, t)
    return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


def paginas(pal, ps):
    """grupos de até 3 palavras, que nunca atravessam uma troca de posição da legenda"""
    est = lambda t: next((p for p in ps if p["q0"] / FPS <= t + 0.05 < p["q1"] / FPS), ps[-1])
    out, cur = [], []
    for w in pal:
        if cur and (len(cur) >= 3 or w["ini"] - cur[-1]["fim"] > 0.6 or re.search(r"[.,?!:;]$", cur[-1]["p"])
                    or len(" ".join(x["p"] for x in cur + [w])) > 20
                    or (est(w["ini"])["estado"] == "B") != (est(cur[0]["ini"])["estado"] == "B")):
            out.append(cur)
            cur = []
        cur.append(w)
    return out + ([cur] if cur else []), est


def falas(plano, ps, pal, fim):
    """cada legenda com começo, fim e o plano dela; troca de enquadramento ou de cena corta a legenda junto"""
    pags, est = paginas(grafar(pal, plano.get("grafia")), ps)
    corte = next((p["q0"] / FPS for p in ps if p["bloco"] == "(fecho)"), None)
    for i, pg in enumerate(pags):
        p, dita = est(pg[0]["ini"]), pg[-1]["fim"]
        a = max(0, pg[0]["ini"] - 0.05)
        b = min(pags[i + 1][0]["ini"] - 0.05 if i + 1 < len(pags) else fim, dita + 0.7)
        if p["q0"] / FPS - a < 0.12:
            a = max(a, p["q0"] / FPS)                      # não aparece antes da cena a que pertence
        troca = next((x["q0"] / FPS for x in ps if x["q0"] / FPS > pg[-1]["ini"] and x["q0"] > p["q0"]
                      and (x["estado"] != "A" or p["estado"] != "A")), None)
        if troca and troca >= dita - 0.12:
            b = min(b, troca - 0.01)                       # nem sobra em cima da cena seguinte (o ASS arredonda para 0,01 s)
        if corte and pg[0]["ini"] < corte - 0.1:
            b = min(b, corte)                              # a última legenda não sobra em cima do cartão
        if not p.get("sem_legenda") and b - a >= 0.05:
            yield a, b, p, pg


def legenda(pc, plano, ps, pal, fim, cortes):
    arq_f, fam = fonte_marca(pc, pc.trab / "fontes")
    fundo, texto = ass_cor(pc.cor("fundo")), ass_cor(pc.cor("texto"))
    dest, sobre = ass_cor(pc.cor("destaque")), ass_cor(pc.cor("texto_destaque"))
    chaves = {norm(x) for y in plano.get("palavras_destaque", []) for x in y.split()}
    limpa = lambda s: s.replace("\\", "").replace("{", "(").replace("}", ")")
    # tamanhos em pixels de letra: o ASS conta a altura da linha, que muda de fonte para fonte
    regua = ImageFont.truetype(str(arq_f), 1000)
    alt_f = sum(regua.getmetrics()) / 1000
    px = lambda tam: round(tam * alt_f)
    cabe = lambda s, tam, larg: min(tam, int(larg * 1000 / max(regua.getlength(s), 1)))
    est_ = lambda nome, tam, cor, borda, larg, estilo, alin: (f"Style: {nome},{fam},{tam},{cor},{cor},{borda},{borda},0,0,0,0,100,100,0,0,"
                                                             f"{estilo},{larg},0,{alin},60,60,0,1")
    L = ["[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "WrapStyle: 2", "ScaledBorderAndShadow: yes", "",
         "[V4+ Styles]", "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, "
         "StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
         est_("Fala", px(74), texto, fundo, 16, 3, 5), est_("Titulo", px(110), texto, fundo, 8, 1, 5), est_("Selo", px(40), sobre, dest, 18, 3, 5),
         est_("Credito", 26, "&H30FFFFFF", "&H80000000", 2, 1, 3), est_("Nome", px(46), texto, fundo, 14, 3, 1), est_("Cargo", px(32), sobre, dest, 10, 3, 1),
         "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    ev = lambda cam, a, b, est, txt: L.append(f"Dialogue: {cam},{ts(a)},{ts(b)},{est},,0,0,0,,{txt}")
    texto_leg = []
    eh_chave = lambda w: any(norm(x) in chaves for x in [w["p"], *w.get("fala", [])])
    for a, b, p, pg in falas(plano, ps, pal, fim):
        y = 960 if p["estado"] == "B" else 1450           # na tela dividida, fica sobre a divisa e livra o rosto
        tam = cabe(" ".join(w["p"] for w in pg), 74, 900)
        t = " ".join(f"{{\\c{dest}&}}{limpa(w['p'])}{{\\c{texto}&}}" if eh_chave(w) else limpa(w["p"]) for w in pg)
        ev(2, a, b, "Fala", f"{{\\pos(540,{y})\\fs{px(tam)}}}{t}")
        texto_leg.append(f"{a:6.2f}  " + " ".join(w["p"] for w in pg))
    (pc.trab / "legenda.txt").write_text("\n".join(texto_leg) + "\n", encoding="utf-8")
    # título do gancho: na tela desde o quadro 0, some antes da primeira imagem que ocuparia o lugar dele
    tit = plano.get("titulo") or {}
    if tit.get("linhas"):
        ate = tit.get("segundos", 3.0)
        prox = next((p["q0"] / FPS for p in ps if p["estado"] != "A"), fim)
        ate = min(ate, prox if prox > 0 else 0)
        if ate > 0.5:
            r = "\\N".join(re.sub(r"\[([^\]]+)\]", lambda m: f"{{\\c{dest}&}}{m[1]}{{\\c{texto}&}}", limpa(x)) for x in tit["linhas"])
            tam = min(cabe(re.sub(r"[\[\]]", "", x), 116, 900) for x in tit["linhas"])
            # se o título cobriria a cabeça, desce para baixo do queixo
            alt_t, y = len(tit["linhas"]) * px(tam), 262
            _, cy, h = cortes["centro"][cortes["trechos"][0]["tomada"]]
            if ps[0]["estado"] == "A" and y + alt_t > (cy - h * 0.85) * H and (cy + h * 0.62) * H + alt_t + 70 < 1370:
                y = 1365 - alt_t
            ev(3, 0, ate, "Titulo", f"{{\\an8\\pos(540,{y})\\fs{px(tam)}\\fad(0,120)}}{r}")
            if tit.get("selo"):
                ev(3, 0, ate, "Selo", f"{{\\pos(540,{y - 45})\\fad(0,120)}}{limpa(tit['selo'])}")
        else:
            print("aviso: o vídeo abre com imagem em cima ou em tela cheia; o título do gancho não coube e ficou de fora")
    # selo com nome e credencial, no primeiro plano de rosto depois do título
    if pc.cfg("identidade.credencial"):
        ini = tit.get("segundos", 3.0) + 0.3 if tit.get("linhas") else 1.0
        alvo = next((p for p in ps if p["estado"] == "A" and not p.get("sobre") and p["q1"] / FPS - max(p["q0"] / FPS, ini) >= 1.8), None)
        if alvo:
            a = max(alvo["q0"] / FPS, ini)
            b = min(a + 3.2, alvo["q1"] / FPS)
            ev(3, a, b, "Nome", f"{{\\move(20,1270,70,1270,0,220)\\fad(150,150)}}{limpa(pc.cfg('identidade.nome', ''))}")
            ev(3, a, b, "Cargo", f"{{\\move(20,1335,70,1335,0,220)\\fad(150,150)}}{limpa(pc.cfg('identidade.credencial'))}")
        else:
            print("aviso: nenhum plano de rosto sem motion por cima e com 1,8 s livres para o selo da credencial")
    for p in ps:
        if p.get("credito"):
            ev(1, p["q0"] / FPS, p["q1"] / FPS, "Credito", f"{{\\pos(1050,{930 if p['estado'] == 'B' else 1530})}}{limpa(p['credito'])}")
    (pc.trab / "legenda.ass").write_text("\n".join(L) + "\n", encoding="utf-8")
    return len(texto_leg)


def musica_de(pc, plano, fim, fim_fala):
    """trilha composta pela skill, arquivo do perfil, arquivo da peça ou nenhuma"""
    tr = plano.get("trilha", "calma")
    if tr == "nenhuma":
        return None
    if tr == "arquivo":
        nome = (pc.cfg("producao.arquivo_trilha") or "").split(" (")[0]
        return pc.arquivo(nome or sys.exit("trilha 'arquivo' sem producao.arquivo_trilha no perfil"))
    if tr in som.CLIMAS:
        musica = pc.trab / "trilha.wav"
        som.trilha(musica, fim, min(fim_fala + 0.2, fim - 0.5), tr, pc.roteiro.get("slug") or pc.roteiro["titulo"])
        return musica
    if "." in tr:
        return pc.arquivo(tr)
    sys.exit(f"trilha '{tr}' não existe. Use {', '.join(som.CLIMAS)}, arquivo, nenhuma ou o caminho de um arquivo da peça")


def main():
    a = argumentos(__doc__, [("--tabela", dict(action="store_true")), ("--previa", dict(action="store_true"))])
    pc = Peca(a.peca)
    if not (pc.dir / "plano.json").exists():
        sys.exit("falta plano.json. Rode planejar.py antes.")
    plano = ler_json(pc.dir / "plano.json")
    pal, cortes = pc.json("palavras.json", "Rode cortar.py antes."), pc.json("cortes.json", "Rode cortar.py antes.")
    if narrado(pc) and any(p.get("estado") != "C" for p in plano["planos"]):
        sys.exit("reel narrado não tem rosto: todos os planos precisam ser C")
    ps, total, fim_fala, sobre = resolver(pc, plano, Tempo(pal), cortes)
    fim = total / FPS
    for p in ps:
        f = p.get("fonte") or {}
        print(f"{p['q0'] / FPS:6.2f} a {p['q1'] / FPS:6.2f}  {p['estado']}  {p['bloco']:14s} "
              + (f"zoom {p['zoom']:.2f}" if p["estado"] == "A" else f"{f['tipo']}: {f.get('cena') or f.get('tsx') or f.get('arquivo') or f.get('html')}"))
    for s in sobre:
        print(f"{s['q0'] / FPS:6.2f} a {s['q1'] / FPS:6.2f}  +  por cima: {s['fonte'].get('cena') or s['fonte'].get('tsx')}")
    print(f"total {fim:.1f} s")
    teto = pc.cfg("formato.duracao_maxima", 90)
    if fim > teto:
        print(f"ATENÇÃO: passa do teto de {teto} s")
    tem_motion, estilo = bool(sobre) or any(map(eh_motion, ps)), motion.animacao(pc)
    if tem_motion:
        print("estilo de animação:", estilo or "não escolhido")
    resumo, avisos = composicao.ler(ps, FPS, pc.roteiro.get("fontes") or [], narrado(pc), bool(pc.cfg("producao.broll", [])))
    print("composição:", resumo)
    for x in avisos:
        print("ATENÇÃO:", x)
    if a.tabela:
        return
    if tem_motion and not estilo:
        sys.exit("falta escolher o estilo de animação deste Reel (padrao, 3d-simples ou 3d-premium). Veja os tempos com: python estilo.py <peca>\n"
                 "e grave a escolha da pessoa com: python estilo.py <peca> --usar <estilo>")
    if not a.previa and any(p.get("provisoria") for p in ps):
        sys.exit("o plano ainda tem cena provisória do rascunho. Troque por ação desenhada ou material real; se a cena pronta for mesmo a melhor escolha, "
                 "apague a linha \"provisoria\" desse plano.")
    fontes_visuais(pc, ps)
    arqs = motion.renderizar(pc, [(s["fonte"], True, (s["q1"] - s["q0"]) / FPS, "alfa") for s in sobre]) if sobre else []
    print(legenda(pc, plano, ps, pal, fim, cortes), "páginas de legenda")

    # som pronto antes da imagem: juntar os dois no mesmo filtro já fez o ffmpeg descartar pedaços da voz
    evs = [("passagem", p["q0"] / FPS - 0.2, 0.10) for p, q in zip(ps[1:], ps) if p["estado"] != "A" and p["fonte"]["tipo"] == "cena" and q["estado"] == "A"
           and not som.tem_audio(p["arq"])]                # as cenas do Remotion já trazem o próprio som
    faixas = [(p["arq"], p["q0"] / FPS, (p["q1"] - p["q0"]) / FPS) for p in ps if p["estado"] != "A" and p["animado"] and som.tem_audio(p["arq"])]
    if ps[-1]["bloco"] == "(fecho)":
        t = ps[-1]["q0"] / FPS + 1.55
        evs += [("clique", t, 0.5), ("sino", t + 0.05, 0.22)]
    som.efeitos(pc.trab / "efeitos.wav", fim, evs, faixas)
    musica = musica_de(pc, plano, fim, fim_fala)
    som.mixar(pc.trab / "voz.wav", musica, pc.trab / "efeitos.wav", pc.trab / "som_final.wav", fim)

    rosto = pc.trab / ("rosto_fundo.mp4" if plano.get("fundo_trocado") else "rosto.mp4")
    if not rosto.exists():
        sys.exit(f"falta {rosto.name}. Rode fundo.py antes, ou tire 'fundo_trocado' do plano.")
    slug = re.sub(r"[^\w-]", "", pc.roteiro.get("slug") or "reel")
    destino = pc.saida / ("previa.mp4" if a.previa else f"{slug}.mp4")
    # sobreposições transparentes entram antes da legenda, cada uma no seu instante
    fc, base, ent = "", "0:v", []
    for k, (s, arq) in enumerate(zip(sobre, arqs)):
        ent += ["-i", str(arq)]
        fc += f"[{k + 2}:v]setpts=PTS-STARTPTS+{s['q0'] / FPS:.5f}/TB[s{k}];[{base}][s{k}]overlay=eof_action=pass:format=yuv420[b{k}];"
        base = f"b{k}"
    fc += f"[{base}]ass=legenda.ass:fontsdir=fontes" + (",scale=540:960" if a.previa else "") + "[v]"
    enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", f"{W}x{H}", "-r", str(FPS), *TAGS, "-i", "-",
                            "-i", "som_final.wav", *ent, "-filter_complex", fc, "-map", "[v]", "-map", "1:a", "-c:v", "libx264", "-pix_fmt", "yuv420p",
                            "-crf", "27" if a.previa else "17", "-preset", "veryfast" if a.previa else "medium", *TAGS, "-c:a", "aac", "-b:a", "192k",
                            "-frames:v", str(total), "-movflags", "+faststart", str(destino)], stdin=subprocess.PIPE, cwd=pc.trab)
    tam = W * H * 3 // 2
    for k, p in enumerate(ps):
        cmd, n = comando(pc, cortes, p, rosto)
        dec, lidos = subprocess.Popen(cmd, stdout=subprocess.PIPE), 0
        while lidos < n:
            b = dec.stdout.read(tam)
            if len(b) < tam:
                break
            enc.stdin.write(b)
            lidos += 1
        dec.stdout.close()
        dec.wait()
        if lidos != n:
            enc.kill()
            sys.exit(f"plano {k} ({p['bloco']}) entregou {lidos} de {n} quadros")
    enc.stdin.close()
    if enc.wait():
        sys.exit("ffmpeg falhou ao gravar o vídeo final")
    gravar_json(pc.trab / "planos.json", dict(total=total, fim_fala=fim_fala, fundo_trocado=bool(plano.get("fundo_trocado")), arquivo=str(destino), planos=[
        dict(tipo=composicao.tipo_de(p), q0=p["q0"], q1=p["q1"], estado=p["estado"], bloco=p["bloco"], animado=bool(p.get("animado"))) for p in ps]))
    print("ok", destino)


if __name__ == "__main__":
    main()
