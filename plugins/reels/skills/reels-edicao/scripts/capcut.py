#!/usr/bin/env python3
"""Leva a edição para o CapCut como projeto aberto, para a pessoa terminar lá: rosto, cenas, motions, legenda, título e som em
trilhas separadas. É uma alternativa ao MP4 pronto, não uma etapa obrigatória.

Uso: python capcut.py <peca> --nome "Lente suja v1"
Usa o plano.json da peça e o VectCutAPI (instalado por ambiente.py --instalar --capcut). Nunca sobrescreve um projeto: use nome novo.
"""
import glob
import json
import os
import platform
import subprocess
import sys
import time
import uuid
from pathlib import Path

import montar
import motion
import som
from comum import FPS, TAGS, H, W, Peca, argumentos, ff, ler_json, norm

API = Path.home() / ".reels-kit" / "VectCutAPI"
VERDE = "#00ff00"


def pasta_projetos():
    if platform.system() == "Darwin":
        return Path.home() / "Movies/CapCut/User Data/Projects/com.lveditor.draft"
    if platform.system() == "Windows":
        return Path(os.environ["LOCALAPPDATA"]) / "CapCut/User Data/Projects/com.lveditor.draft"
    sys.exit("o CapCut não tem versão para Linux")


def enquadrar(cortes, p):
    """zoom e posição do rosto no CapCut, iguais aos do MP4 (posição em meia tela)"""
    LW, LH, z = cortes["largura"], cortes["altura"], p.get("zoom", 1.0)
    alt = H // 2 if p["estado"] == "B" else H
    filtro = montar.filtro_rosto(cortes, p, W, alt)
    cw, ch, x, y = map(int, filtro.split("crop=")[1].split(",")[0].split(":"))
    e = W / cw
    dx, dy = (LW / 2 - (x + cw / 2)) * e, (LH / 2 - (y + ch / 2)) * e + (H / 4 if p["estado"] == "B" else 0)
    return dict(scale_x=LW / cw, scale_y=LW / cw, transform_x=dx / (W / 2), transform_y=-dy / (H / 2))


def main():
    a = argumentos(__doc__, [("--nome", dict(required=True)), ("--pasta", dict(help="pasta de projetos do CapCut, se for outra"))])
    if not (API / "create_draft.py").exists():
        sys.exit("falta o VectCutAPI. Rode: python ambiente.py --instalar --capcut")
    pc = Peca(a.peca)
    destino = Path(a.pasta).expanduser() if a.pasta else pasta_projetos()
    if not destino.exists():
        sys.exit(f"não achei a pasta de projetos do CapCut em {destino}. Abra o CapCut uma vez, ou use --pasta")
    final = destino / a.nome
    if final.exists():
        sys.exit(f"já existe um projeto '{a.nome}' no CapCut. Use outro nome")
    plano = ler_json(pc.dir / "plano.json")
    pal, cortes = pc.json("palavras.json", "Rode cortar.py antes."), pc.json("cortes.json", "Rode cortar.py antes.")
    ps, total, fim_fala, sobre = montar.resolver(pc, plano, montar.Tempo(pal), cortes)
    montar.fontes_visuais(pc, ps)
    tmp = pc.trab / "capcut"
    tmp.mkdir(exist_ok=True)
    ops, fim = [], total / FPS
    rosto = pc.trab / ("rosto_fundo.mp4" if plano.get("fundo_trocado") else "rosto.mp4")
    for k, p in enumerate(ps):
        t0, t1 = p["q0"] / FPS, p["q1"] / FPS
        if p["bloco"] != "(fecho)" and t0 < cortes["quadros"] / FPS:
            f = min(t1, cortes["quadros"] / FPS)
            ops.append(("video", dict(video_url=str(rosto), start=t0, end=f, target_start=t0, volume=0, **enquadrar(cortes, p))))
        if p["estado"] != "A":
            arq = p["arq"]
            if not p["animado"]:                                # vídeo de apoio: já recortado e na duração certa
                arq = tmp / f"apoio-{k:02d}.mp4"
                alt = H if p["estado"] == "C" else H // 2
                ff("-ss", p["fonte"].get("ini", 0), "-i", p["arq"], "-an", "-vf", montar.filtro_fonte(p, W, alt), "-frames:v", p["q1"] - p["q0"], "-c:v", "libx264", "-crf", "16", *TAGS, arq)
            ops.append(("video", dict(video_url=str(arq), start=0, end=t1 - t0, target_start=t0, volume=1.0, track_name="cenas", relative_index=1,
                                      transform_y=0.5 if p["estado"] == "B" else 0.0)))
            if p.get("credito"):
                ops.append(("text", dict(text=p["credito"], start=t0, end=t1, font_size=4.0, font_alpha=0.8, transform_y=0.03 if p["estado"] == "B" else -0.6, track_name="creditos")))
    # o CapCut ignora transparência de vídeo: as sobreposições vão em fundo verde, com o recorte de cor já ligado
    croma = motion.renderizar(pc, [(s["fonte"], True, (s["q1"] - s["q0"]) / FPS, "verde") for s in sobre]) if sobre else []
    for s, arq in zip(sobre, croma):
        ops.append(("video", dict(video_url=str(arq), start=0, end=(s["q1"] - s["q0"]) / FPS, target_start=s["q0"] / FPS, volume=0, track_name="motions", relative_index=2)))
    chaves = {norm(x) for y in plano.get("palavras_destaque", []) for x in y.split()}
    cor, dest = pc.cfg("marca.cor_texto", "#FFFFFF"), pc.cfg("marca.cor_destaque", "#FFC247")
    pags, est = montar.paginas(pal, ps)
    corte = next((p["q0"] / FPS for p in ps if p["bloco"] == "(fecho)"), fim)
    for i, pg in enumerate(pags):
        p = est(pg[0]["ini"])
        t0 = max(0, pg[0]["ini"] - 0.05)
        t1 = min(pags[i + 1][0]["ini"] - 0.05 if i + 1 < len(pags) else corte, pg[-1]["fim"] + 0.7, corte)
        if p.get("sem_legenda") or t1 - t0 < 0.05:
            continue
        txt, marcas, n = " ".join(w["p"] for w in pg), [], 0
        for w in pg:
            if norm(w["p"]) in chaves:
                marcas.append((n, n + len(w["p"])))
            n += len(w["p"]) + 1
        ops.append(("text", dict(text=txt, start=t0, end=t1, font_size=11.0, font_color=cor, border_color="#000000", border_width=40.0, track_name="legenda",
                                 transform_y=0.0 if p["estado"] == "B" else -0.51, marcas=marcas)))
    tit = plano.get("titulo") or {}
    if tit.get("linhas"):
        prox = next((p["q0"] / FPS for p in ps if p["estado"] != "A"), fim)
        ate = min(tit.get("segundos", 3.0), prox)
        if ate > 0.5:
            txt = "\n".join(x.replace("[", "").replace("]", "") for x in tit["linhas"])
            ops.append(("text", dict(text=txt, start=0, end=ate, font_size=17.0, font_color=cor, border_color="#000000", border_width=40.0, transform_y=0.62, track_name="titulo", marcas=[])))
    # som em trilhas separadas, já nos volumes certos
    for nome, arq, alvo in (("voz", pc.trab / "voz.wav", -16), ("trilha", montar.musica_de(pc, plano, fim, fim_fala), -30)):
        if arq:
            g = alvo - som.lufs(arq)[0]
            ff("-i", arq, "-t", fim, "-af", f"volume={g:.2f}dB,alimiter=limit=0.9:level=disabled", "-ar", 48000, tmp / f"{nome}.wav")
            d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(tmp / f"{nome}.wav")], capture_output=True, text=True).stdout)
            ops.append(("audio", dict(audio_url=str(tmp / f"{nome}.wav"), start=0, end=min(d, fim), target_start=0, volume=1.0, track_name=nome)))
    gravar(ops, a.nome, destino, final, dest, {str(x) for x in croma})
    print(f"ok projeto '{a.nome}' no CapCut, {fim:.1f} s. Feche e abra o CapCut se ele não aparecer na lista.")
    print("A legenda já está no projeto: não gere outra automática. Fonte, efeitos e transições são escolha da pessoa lá dentro.")


def gravar(ops, nome, destino, final, cor_destaque, verdes):
    aqui = os.getcwd()
    sys.path.insert(0, str(API))
    os.chdir(API)                                             # o VectCutAPI usa caminhos relativos à pasta dele
    from add_audio_track import add_audio_track
    from add_text_impl import add_text_impl
    from add_video_track import add_video_track
    from create_draft import get_or_create_draft
    from pyJianYingDraft.text_segment import Text_style, TextStyleRange
    from save_draft_impl import save_draft_impl
    from util import hex_to_rgb
    ident, _ = get_or_create_draft(width=W, height=H)
    f = dict(video=add_video_track, audio=add_audio_track, text=add_text_impl)
    for op, d in ops:
        m = d.pop("marcas", None)
        d["end"] -= 4e-6                                      # ele trunca em microssegundos, e um a mais já conta como sobreposição
        if m:
            d["text_styles"] = [TextStyleRange(start=x, end=y, style=Text_style(size=d["font_size"], bold=True, color=hex_to_rgb(cor_destaque), align=1), border=None, font_str=None) for x, y in m]
        f[op](draft_id=ident, **({"width": W, "height": H} if op != "audio" else {}), **d)
    res = save_draft_impl(ident, draft_folder=str(destino), auto_deploy=False)
    os.chdir(aqui)
    origem = destino / ident
    if not origem.is_dir():
        sys.exit(f"o rascunho não foi salvo: {res}")
    origem.rename(final)
    for j in glob.glob(str(final / "*.json")):
        t = Path(j).read_text(encoding="utf-8")
        velho, novo = (json.dumps(str(x))[1:-1] for x in (origem, final))
        Path(j).write_text(t.replace(velho, novo).replace(str(origem), str(final)), encoding="utf-8")
    ip, mp = final / "draft_info.json", final / "draft_meta_info.json"
    inf, meta, agora = ler_json(ip), ler_json(mp), int(time.time() * 1_000_000)
    tid = str(inf.get("id") or uuid.uuid4()).upper()
    inf["id"] = tid
    ligar_croma(inf, verdes)
    ip.write_text(json.dumps(inf, ensure_ascii=False), encoding="utf-8")
    meta.update(draft_name=nome, draft_fold_path=str(final), draft_root_path=str(destino), draft_id=str(uuid.uuid4()).upper(),
                tm_draft_create=agora, tm_draft_modified=agora, tm_duration=inf.get("duration", 0))
    mp.write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
    # sem este arquivo a linha do tempo abre vazia nas versões recentes
    (final / "timeline_layout.json").write_text(json.dumps(dict(dockItems=[dict(dockIndex=0, ratio=1, timelineIds=[tid], timelineNames=[tid])], layoutOrientation=1)), encoding="utf-8")


def ligar_croma(inf, verdes):
    from util import url_to_hash
    nomes = {f"video_{url_to_hash(v)}{Path(v).suffix.lower()}" for v in verdes}
    ids = {v["id"] for v in inf["materials"].get("videos", []) if v["material_name"] in nomes}
    caminho = "/Applications/CapCut.app/Contents/Resources/Chroma2" if platform.system() == "Darwin" else ""
    for t in inf.get("tracks", []):
        for s in t.get("segments", []):
            if s.get("material_id") in ids:
                c = str(uuid.uuid4()).upper()
                inf["materials"].setdefault("chromas", []).append(dict(color=VERDE + "ff", edge_smooth_value=0.1, id=c, intensity_value=0.3, path=caminho, resource_id="",
                                                                      shadow_value=0.0, should_transfer_color=True, spill_value=0.0, type="chroma", version="v2"))
                s.setdefault("extra_material_refs", []).append(c)


if __name__ == "__main__":
    main()
