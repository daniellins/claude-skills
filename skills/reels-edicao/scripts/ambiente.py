#!/usr/bin/env python3
"""Instala e confere tudo o que a edição usa (Mac, Windows ou Linux). Só usa a biblioteca padrão.

Uso: python ambiente.py                        confere e lista pendências, com o comando que resolve cada uma
     python ambiente.py --testar               confere e ainda desenha um quadro de motion e um trecho com legenda, de verdade
     python ambiente.py --instalar             instala o essencial: Python da skill, transcrição e Remotion (cerca de 2 GB)
     python ambiente.py --instalar --fundo --presenca --capcut --3d     inclui os opcionais pedidos
     python ambiente.py --instalar --tudo      essencial e todos os opcionais (cerca de 5 GB)
     python ambiente.py --json                 o mesmo resultado, para o Claude ler
Tudo fica em ~/.reels-kit. Sai com 0 se o essencial está pronto e 1 se há pendência. O ffmpeg e o Node são programas do sistema:
o comando certo aparece na tela, e quem decide rodar é a pessoa.
"""
import io
import json
import platform
import shutil
import subprocess
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path

AQUI = Path(__file__).resolve().parent
KIT = Path.home() / ".reels-kit"
VENV, MOTIONS, CAPCUT = KIT / "venv", KIT / "motions", KIT / "VectCutAPI"
CODIGO = AQUI.parent / "assets" / "motions"
SO = platform.system()
PY = VENV / ("Scripts/python.exe" if SO == "Windows" else "bin/python")
VECTCUT = "48f8ff9155f4fae37bc8896c57c580cf91c4132a"                 # versão testada, licença Apache-2.0
FFMPEG = {"Darwin": "brew install ffmpeg-full && brew link --force ffmpeg-full", "Windows": "winget install Gyan.FFmpeg"}.get(SO, "sudo apt install ffmpeg")
NODE = {"Darwin": "brew install node", "Windows": "winget install OpenJS.NodeJS.LTS"}.get(SO, "https://nodejs.org (versão 18 ou mais nova)")
INST = "python ambiente.py --instalar"
OPCOES = {"--instalar", "--tudo", "--fundo", "--presenca", "--capcut", "--3d", "--testar", "--json"}


def roda(*a, **k):
    try:
        return subprocess.run([str(x) for x in a], capture_output=True, text=True, encoding="utf-8", errors="replace", **k)
    except (OSError, subprocess.TimeoutExpired) as e:
        return subprocess.CompletedProcess(a, 1, "", str(e))


def meu_python():
    return PY if PY.exists() else sys.executable


def importa(*mods):
    return roda(meu_python(), "-c", "import " + ",".join(mods)).returncode == 0


def python_novo():
    """um Python 3.10 a 3.13, que os pacotes suportam"""
    for c in [sys.executable, *(shutil.which(f"python3.{v}") for v in (12, 11, 13, 10))]:
        if c and roda(c, "-c", "import sys;sys.exit(not (3,10)<=sys.version_info<(3,14))").returncode == 0:
            return c
    return None


def versao_node():
    v = roda("node", "--version").stdout.strip().lstrip("v")
    return int(v.split(".")[0]) if v else 0


# ---------- instalação ----------
def etapa(nome):
    print(f"\n== {nome}", flush=True)


def pip(*pacotes):
    subprocess.run([str(PY), "-m", "pip", "install", "-q", *map(str, pacotes)], check=True)


def tentar(nome, f, *a):
    """uma etapa que falha (rede, por exemplo) não impede as outras; a conferência do fim mostra o que ficou pendente"""
    etapa(nome)
    try:
        f(*a)
    except (subprocess.CalledProcessError, OSError) as e:
        print(f"não terminou: {e}\nas outras etapas seguem; depois rode o mesmo comando de novo")


def instalar(quer):
    tentar("Python da skill e transcrição", instalar_python, quer)
    tentar("Remotion (motions)", instalar_remotion)
    if quer("capcut") and PY.exists():
        tentar("Projetos do CapCut (VectCutAPI)", instalar_vectcut)
    if quer("3d") and PY.exists():
        tentar("Pessoas para cenas 3D", lambda: subprocess.run([str(PY), str(AQUI / "modelos3d.py")], check=True))


def instalar_python(quer):
    base = python_novo() or sys.exit("preciso de um Python entre 3.10 e 3.13: https://www.python.org/downloads/")
    if not PY.exists():
        subprocess.run([base, "-m", "venv", str(VENV)], check=True)
    pacotes = ["-r", AQUI / "requirements.txt"]
    if quer("fundo"):
        pacotes += ["-r", AQUI / "requirements-fundo.txt"]
    if quer("presenca"):
        pacotes += ["mediapipe"]
    if SO == "Darwin" and platform.machine() == "arm64":
        pacotes += ["mlx-whisper"]                                  # transcrição na placa de vídeo do Mac
    pip("--upgrade", "pip")
    pip(*pacotes)
    if roda(PY, "-m", "playwright", "install", "chromium").returncode:
        print("o Chromium não baixou; os prints de página vão usar o Chrome ou o Edge deste computador")


def instalar_remotion():
    npm = shutil.which("npm")
    if not npm or versao_node() < 18:
        return print(f"pulado: falta o Node 18 ou mais novo. Rode: {NODE}\ne depois: {INST}")
    MOTIONS.mkdir(parents=True, exist_ok=True)
    for f in ("package.json", "package-lock.json", "tsconfig.json", "remotion.config.ts"):
        shutil.copy2(CODIGO / f, MOTIONS / f)
    subprocess.run([npm, "ci", "--no-fund", "--no-audit", "--loglevel=error"], cwd=MOTIONS, check=True)
    aviso = MOTIONS / "sem-navegador-proprio"
    aviso.unlink(missing_ok=True)
    r = roda("node", MOTIONS / "node_modules/@remotion/cli/remotion-cli.js", "browser", "ensure", cwd=MOTIONS, timeout=600)
    if r.returncode:
        aviso.write_text("o download do navegador do Remotion falhou; motion.py usa outro deste computador\n", encoding="utf-8")
        print("o navegador do Remotion não baixou (rede fechada?); os motions vão usar o Chrome ou o Edge deste computador")


def instalar_vectcut():
    if not (CAPCUT / "create_draft.py").exists():
        z = urllib.request.urlopen(f"https://codeload.github.com/sun-guannan/VectCutAPI/zip/{VECTCUT}", timeout=120).read()
        with tempfile.TemporaryDirectory(dir=KIT) as d:
            zipfile.ZipFile(io.BytesIO(z)).extractall(d)
            shutil.move(str(next(Path(d).iterdir())), CAPCUT)
    pip("-r", CAPCUT / "requirements.txt")
    if not (CAPCUT / "config.json").exists():
        shutil.copy(CAPCUT / "config.json.example", CAPCUT / "config.json")
    # correções locais: aceita legenda sem fonte definida e guarda a extensão original da mídia
    p = CAPCUT / "pyJianYingDraft" / "script_file.py"
    s = p.read_text(encoding="utf-8")
    i = s.find("if font:\n")
    if "font_type = None  # reels" not in s and i > 0:
        recuo = s[s.rfind("\n", 0, i) + 1:i]
        p.write_text(s[:i] + "font_type = None  # reels\n" + recuo + s[i:], encoding="utf-8")
    for arq, var, pref, ext in (("add_video_track.py", "video_url", "video", ".mp4"), ("add_audio_track.py", "audio_url", "audio", ".mp3"),
                                ("add_image_impl.py", "image_url", "image", ".png")):
        p = CAPCUT / arq
        s = p.read_text(encoding="utf-8")
        velho = f'material_name = f"{pref}_{{url_to_hash({var})}}{ext}"'
        if velho in s:
            novo = (f'material_name = f"{pref}_{{url_to_hash({var})}}" + '
                    f'(__import__("os").path.splitext({var}.split("?")[0])[1].lower() or "{ext}")')
            p.write_text(s.replace(velho, novo), encoding="utf-8")


# ---------- conferência ----------
def conferir(testar=False):
    out = []

    def item(grupo, nome, ok, resolve="", serve=""):
        out.append(dict(grupo=grupo, nome=nome, ok=bool(ok), resolve=resolve, serve=serve))
    filtros = roda("ffmpeg", "-hide_banner", "-filters").stdout
    item("essencial", "ffmpeg e ffprobe", shutil.which("ffmpeg") and shutil.which("ffprobe"), FFMPEG, "corte, montagem e som")
    item("essencial", "ffmpeg com legenda (libass)", " ass " in filtros, FFMPEG, "legenda na tela")
    item("essencial", "Python da skill", importa("numpy", "scipy", "cv2", "PIL", "pymupdf"), INST, "todas as etapas")
    item("essencial", "transcrição (mlx-whisper ou faster-whisper)", importa("mlx_whisper") or importa("faster_whisper"), INST, "tempo de cada palavra")
    item("essencial", "Node 18 ou mais novo", versao_node() >= 18, NODE, "roda o Remotion")
    trava, remo = MOTIONS / "package-lock.json", (MOTIONS / "node_modules" / "@remotion" / "renderer").exists()
    igual = remo and trava.exists() and trava.read_bytes() == (CODIGO / "package-lock.json").read_bytes()
    item("essencial", "Remotion" + (" (versão antiga)" if remo and not igual else ""), igual, INST, "motions, 2.5D, 3D e cartão final")
    abre = ("import sys; sys.path.insert(0, sys.argv[1])\nfrom comum import navegador\nfrom playwright.sync_api import sync_playwright as s\n"
            "with s() as p: navegador(p).close()")
    item("essencial", "navegador para prints de página", roda(meu_python(), "-c", abre, AQUI).returncode == 0, f"{INST}, ou instale o Google Chrome",
         "print com grifo e cena em HTML")
    item("essencial", "yt-dlp", importa("yt_dlp"), INST, "baixar vídeo próprio, livre ou autorizado")
    livre = shutil.disk_usage(Path.home()).free / 1e9
    item("essencial", f"espaço em disco ({livre:.0f} GB livres)", livre > 5, "libere espaço", "um vídeo usa de 1 a 3 GB durante a edição")
    item("opcional", "troca de fundo", importa("torch", "transformers"), INST + " --fundo", "recorta a pessoa e troca o cenário (2 GB)")
    item("opcional", "medição de presença (mediapipe)", importa("mediapipe"), INST + " --presenca", "mede olhar, gesto e tom na gravação")
    item("opcional", "projetos do CapCut (VectCutAPI)", (CAPCUT / "create_draft.py").exists() and importa("flask", "json5"), INST + " --capcut",
         "abre a edição no CapCut em trilhas")
    item("opcional", "pessoas para cenas 3D", roda(meu_python(), AQUI / "modelos3d.py", "--conferir").returncode == 0, INST + " --3d",
         "jogador e figurante com movimento real nas cenas 3D (baixa 230 MB, guarda 22 MB)")
    sys.path.insert(0, str(AQUI))
    from chaves import SERVICOS, tem
    for n, (serve, onde) in SERVICOS.items():
        item("opcional", n, tem(n), f"crie em {onde} e, num terminal seu: python \"{AQUI / 'chaves.py'}\" definir {n}", serve)
    from gerar import codex
    item("opcional", "Codex", codex(), "instale o app do ChatGPT ou o Codex CLI e entre na conta", "imagem gerada pelo plano do ChatGPT, sem cobrança de API")
    if testar:
        item("teste", "legenda desenhada pelo ffmpeg", *teste_ffmpeg())
        item("teste", "motion desenhado pelo Remotion", *(teste_motion() if igual else (False, "instale o Remotion antes")))
    return out


def teste_ffmpeg():
    with tempfile.TemporaryDirectory() as d:
        (Path(d) / "l.srt").write_text("1\n00:00:00,000 --> 00:00:01,000\nteste\n", encoding="utf-8")
        r = roda("ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=black:s=270x480:d=1", "-vf", "subtitles=l.srt", "-c:v", "libx264", "s.mp4", cwd=d)
        return r.returncode == 0 and (Path(d) / "s.mp4").exists(), r.stderr[-300:]


def teste_motion():
    """dois quadros com efeito de placa de vídeo, desfoque e ícone 3D: se estes saem, os outros saem"""
    with tempfile.TemporaryDirectory() as d:
        r = roda(meu_python(), AQUI / "motion.py", "--testar", d, timeout=300)
        return r.returncode == 0, (r.stderr or r.stdout)[-600:]


def main():
    arg = set(sys.argv[1:])
    if arg - OPCOES:
        sys.exit(__doc__)
    if "--instalar" in arg:
        KIT.mkdir(exist_ok=True)
        instalar(lambda x: f"--{x}" in arg or "--tudo" in arg)
        print()
    testou = bool(arg & {"--testar", "--instalar"})
    itens = conferir(testou)
    pend = [i for i in itens if not i["ok"] and i["grupo"] != "opcional"]
    if "--json" in arg:
        print(json.dumps(dict(pronto=not pend, python=str(meu_python()), itens=itens), ensure_ascii=False, indent=1))
        sys.exit(bool(pend))
    for g, tit in (("essencial", "ESSENCIAL"), ("teste", "TESTE DE VERDADE"), ("opcional", "OPCIONAL (só se for usar)")):
        do = [i for i in itens if i["grupo"] == g]
        if do:
            print(tit)
        for i in do:
            print(f"  [{'ok' if i['ok'] else '--' if g == 'opcional' else 'PENDENTE'}] {i['nome']}" + (f": {i['serve']}" if i["serve"] else ""))
            if not i["ok"]:
                print(f"       como resolver: {i['resolve']}")
    print(f"\nPython para rodar as etapas: {meu_python()}")
    if pend:
        print(f"PENDENTE: {', '.join(i['nome'] for i in pend)}")
        sys.exit(1)
    print("Tudo pronto para editar. O modelo de voz (1,5 GB) baixa sozinho na primeira transcrição." + ("" if testou else " Para um teste de verdade: --testar"))


if __name__ == "__main__":
    main()
