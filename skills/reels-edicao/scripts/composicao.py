"""Lê o plano como quem assiste: quanto tempo há de rosto, cena desenhada, cena de texto, material real.
Os avisos são perguntas para conferir a escolha, não regras: a forma depende do conteúdo. Só biblioteca padrão."""
TEXTO = ("frase", "lista", "passos", "numero", "comparacao", "citacao", "texto", "fluxo")      # cenas que são sobretudo texto
REAL = ("documento", "anotada")


def tipo_de(p):
    f = p.get("fonte") or {}
    if p["estado"] == "A":
        return "rosto"
    if p["bloco"] == "(fecho)":
        return "cartão final"
    if f["tipo"] in ("broll", "documento") or f.get("cena") in REAL:
        return "documento" if "documento" in (f["tipo"], f.get("cena")) else "foto ou vídeo real"
    if f.get("cena") == "visual" and ((f.get("dados") or {}).get("visual") or {}).get("tipo") in ("imagem", "video"):
        return "foto ou vídeo real"
    return "cena de texto" if f.get("cena") in TEXTO else "cena desenhada"


def ler(planos, fps, fontes=(), sem_rosto=False, busca=True):
    """(resumo, avisos). planos já resolvidos, com q0 e q1"""
    seg = {}
    for p in planos:
        k = tipo_de(p)
        seg[k] = seg.get(k, 0) + (p["q1"] - p["q0"]) / fps
    total = sum(v for k, v in seg.items() if k != "cartão final") or 1
    motion = seg.get("cena de texto", 0) + seg.get("cena desenhada", 0)
    avisos = []
    if any(p.get("provisoria") for p in planos):
        avisos.append("há cena provisória do rascunho: " + ", ".join(sorted({p["bloco"] for p in planos if p.get("provisoria")})) + ". Troque por ação desenhada ou material real")
    if motion and not seg.get("cena desenhada"):
        avisos.append("todo motion deste vídeo é texto. É escolha? Há alguma ação ou ideia na fala que ficaria melhor vista do que lida?")
    elif motion > 6 and seg.get("cena de texto", 0) > motion * 0.4:
        avisos.append(f"{seg['cena de texto']:.0f} s dos {motion:.0f} s de motion são só texto. O texto é mesmo o conteúdo nesses trechos?")
    real = seg.get("documento", 0) + seg.get("foto ou vídeo real", 0)
    if busca and total > 15 and not real:
        avisos.append("nenhuma foto, vídeo ou documento real. Existe a coisa, o lugar, a tela ou a página do que é dito, e cabe mostrar?")
    if any((f.get("url") or "").strip() for f in fontes) and not seg.get("documento"):
        avisos.append("o roteiro cita fonte com link e nenhum plano mostra o documento. Cabe a página, com o trecho grifado na hora da fala?")
    if sem_rosto and total > 20 and real > total * 0.8:
        avisos.append("quase tudo é imagem pronta. Alguma ideia ficaria mais clara desenhada?")
    # como a tela foi dividida: quem julga é o roteiro e o objetivo, não a conta de segundos
    tela = {n: sum((p["q1"] - p["q0"]) / fps for p in planos if p["estado"] == e and p["bloco"] != "(fecho)") for e, n in (("A", "rosto cheio"), ("B", "tela dividida"), ("C", "imagem cheia"))}
    resumo_tela = "tela: " + ", ".join(f"{n} {v:.0f} s" for n, v in tela.items() if v)
    return resumo_tela + ". Conteúdo: " + ", ".join(f"{k} {v:.0f} s" for k, v in sorted(seg.items(), key=lambda x: -x[1])), avisos
