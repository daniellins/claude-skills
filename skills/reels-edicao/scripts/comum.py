"""Funções usadas por todas as etapas da edição."""
import json
import re
import shutil
import subprocess
import sys
import unicodedata
from pathlib import Path

import perfil as pf

SKILL = Path(__file__).resolve().parents[1]
FONTES = SKILL / "assets" / "fontes"
W, H, FPS, SR = 1080, 1920, 30, 48000
VIDEOS = (".mp4", ".mov", ".m4v", ".mkv", ".webm")
IMAGENS = (".jpg", ".jpeg", ".png", ".webp")
# toda imagem passa por aqui antes de juntar: sem isso, um plano sai lavado ao lado do outro
COR = "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1"
TAGS = ["-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]


class Peca:
    """Uma pasta de peça: roteiro.json, gravacao/, broll/, cenas/, trabalho/ e saida/."""

    def __init__(self, pasta):
        self.dir = Path(pasta).expanduser().resolve()
        if not (self.dir / "roteiro.json").exists():
            sys.exit(f"{self.dir} não tem roteiro.json. Veja references/receber-material.md")
        self.roteiro = ler_json(self.dir / "roteiro.json")
        self.perfil, self.perfil_arq = pf.carregar(self.dir)
        self.trab, self.saida, self.broll = (self.dir / n for n in ("trabalho", "saida", "broll"))
        for d in (self.trab, self.saida, self.broll, self.dir / "gravacao", self.dir / "cenas"):
            d.mkdir(exist_ok=True)

    def cfg(self, campo, padrao=None):
        return pf.ler(self.perfil, campo, padrao)

    def cor(self, nome):
        """cor da marca em #RRGGBB: fundo, texto, destaque ou texto_destaque. Sem padrão: quem define é a pessoa, no onboarding"""
        return self.cfg(f"marca.cor_{nome}") or sys.exit(f"falta marca.cor_{nome} no perfil. As cores são definidas no onboarding: references/onboarding.md")

    def json(self, nome, dica=""):
        p = self.trab / nome
        if not p.exists():
            sys.exit(f"falta {p.name}. {dica}")
        return ler_json(p)

    def arquivo(self, rel):
        """caminho relativo à peça ou à pasta do perfil"""
        for base in (self.dir, self.perfil_arq.parent):
            if (base / rel).exists():
                return base / rel
        sys.exit(f"arquivo não encontrado: {rel}")


def ler_json(p):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        sys.exit(f"{p}: JSON inválido na linha {e.lineno}: {e.msg}")


def gravar_json(p, d):
    Path(p).write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def ff(*args, cwd=None):
    r = subprocess.run(["ffmpeg", "-nostdin", "-y", "-v", "error", *map(str, args)], capture_output=True, text=True,
                       encoding="utf-8", errors="replace", cwd=cwd)
    if r.returncode:
        sys.exit("ffmpeg falhou: " + r.stderr[-1500:])


def info(p):
    """largura e altura já com a rotação aplicada, fps, duração e transferência de cor"""
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                        "stream=width,height,avg_frame_rate,color_transfer,nb_frames:stream_side_data=rotation:format=duration",
                        "-of", "json", str(p)], capture_output=True, text=True)
    d = json.loads(r.stdout or "{}")
    if not d.get("streams"):
        sys.exit(f"não consegui ler o vídeo {p}")
    s = d["streams"][0]
    w, h = s["width"], s["height"]
    rot = next((x["rotation"] for x in s.get("side_data_list", []) if "rotation" in x), 0)
    if abs(int(rot)) % 180 == 90:
        w, h = h, w
    n, q = (s.get("avg_frame_rate") or "0/1").split("/")
    return dict(w=w, h=h, fps=float(n) / max(float(q), 1), dur=float(d.get("format", {}).get("duration") or 0),
                trc=s.get("color_transfer", ""), quadros=int(s.get("nb_frames") or 0))


def tomadas(peca):
    return sorted(p for p in (peca.dir / "gravacao").iterdir() if p.suffix.lower() in VIDEOS)


def narrado(peca):
    """a única gravação é a narração criada por narrar.py"""
    return [t.name for t in tomadas(peca)] == ["narracao.mp4"]


def norm(s):
    """palavra sem acento, pontuação nem maiúscula, para comparar"""
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^\w]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))


def grafar(pal, trocas):
    """aplica a grafia da legenda ({"sub-doze": "sub-12", "dois a um": "2 a 1"}) às palavras faladas, sem mudar os tempos"""
    regras = sorted((([norm(x) for x in k.split()], v) for k, v in (trocas or {}).items() if k.strip()), key=lambda r: -len(r[0]))
    out, i = [], 0
    while i < len(pal):
        for chave, novo in regras:
            n = len(chave)
            if [norm(w["p"]) for w in pal[i:i + n]] == chave:
                fim = re.search(r"[.,?!:;]*$", pal[i + n - 1]["p"])[0]
                out.append(dict(pal[i], p=novo + fim, fim=pal[i + n - 1]["fim"], fala=[w["p"] for w in pal[i:i + n]]))
                i += n
                break
        else:
            out.append(pal[i])
            i += 1
    return out


def fonte_marca(peca, pasta=None):
    """(arquivo, família) da fonte dos textos; copia para `pasta` se pedido"""
    from PIL import ImageFont
    arq = FONTES / "Baloo2-ExtraBold.ttf"
    if peca.cfg("marca.fonte"):
        arq = peca.arquivo(peca.cfg("marca.fonte"))
    fam, estilo = ImageFont.truetype(str(arq), 20).getname()
    if pasta:
        Path(pasta).mkdir(exist_ok=True)
        shutil.copy(arq, Path(pasta) / arq.name)
    nome = fam if estilo in ("Regular", "Bold") or estilo in fam else f"{fam} {estilo}"
    return arq, nome


def navegador(pw):
    """Chromium do Playwright ou, se ele não foi baixado, o Chrome ou o Edge que a pessoa já tem"""
    for canal in (None, "chrome", "msedge"):
        try:
            return pw.chromium.launch(channel=canal) if canal else pw.chromium.launch()
        except Exception:
            continue
    sys.exit("nenhum navegador para desenhar as cenas. Rode: python -m playwright install chromium, ou instale o Google Chrome")


def argumentos(doc, opcoes=()):
    """argparse curto: todas as etapas recebem a pasta da peça"""
    import argparse
    ap = argparse.ArgumentParser(description=doc, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("peca", help="pasta da peça")
    for nome, kw in opcoes:
        ap.add_argument(nome, **kw)
    return ap.parse_args()
