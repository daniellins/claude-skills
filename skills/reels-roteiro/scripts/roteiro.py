#!/usr/bin/env python3
"""Confere o roteiro.json e gera os arquivos de leitura a partir dele.

Uso:
  python roteiro.py novo <pasta-da-peca>        copia o modelo de roteiro.json
  python roteiro.py conferir <roteiro.json>     duração, fontes, gancho, CTA e escrita (sai com 1 se reprovar)
  python roteiro.py exportar <roteiro.json>     roteiro.md, teleprompter.txt, guia-de-gravacao.md e legenda.txt

O roteiro.json é a única fonte: os textos de leitura saem dele, então a fala da tabela e a do
teleprompter nunca ficam diferentes. É também o arquivo que a skill reels-edicao recebe.
"""
import datetime as dt
import json
import re
import shutil
import sys
from pathlib import Path

import perfil as pf

AQUI = Path(__file__).resolve().parent
PALAVRAS_S = 2.2          # palavras por segundo em velocidade 1.0 (fala clara para a câmera)
FECHO_S = {"cartao": 3.5, "assinatura": 0.0, "ambos": 1.5, "nenhum": 0.0}
ESTADOS = {"A": "rosto em tela cheia", "B": "imagem em cima, rosto embaixo", "C": "imagem em tela cheia, só a voz"}
VISUAIS = ("rosto", "cena", "broll", "documento")


def palavras(t):
    return len(re.findall(r"\w[\w'’%-]*", t))


def tempos(r, perfil):
    vel = pf.ler(perfil, "formato.velocidade", 1.0)
    t, out = 0.0, []
    for b in r["blocos"]:
        d = palavras(b["fala"]) / (PALAVRAS_S * vel)
        out.append((t, t + d))
        t += d
    return out, t + FECHO_S.get(r.get("fecho") or pf.ler(perfil, "formato.fecho", "cartao"), 0)


def conferir(r, perfil):
    """(erros, avisos, resumo)"""
    erros, avisos = [], []
    for k in ("titulo", "slug", "objetivo", "modelo", "gancho_tela", "blocos", "cta", "legenda_post", "capa"):
        if not r.get(k):
            erros.append(f"falta '{k}'")
    if not r.get("blocos"):
        return erros, avisos, ""
    ids = [b.get("id") for b in r["blocos"]]
    if len(set(ids)) != len(ids) or not all(ids):
        erros.append("todo bloco precisa de um 'id' único")
    for b in r["blocos"]:
        n = b.get("id", "?")
        if not (b.get("fala") or "").strip():
            erros.append(f"bloco {n}: sem fala")
            b["fala"] = ""
        if b.get("estado") not in ESTADOS:
            erros.append(f"bloco {n}: estado precisa ser A, B ou C")
        tipo = (b.get("visual") or {}).get("tipo")
        if tipo not in VISUAIS:
            erros.append(f"bloco {n}: visual.tipo precisa ser um de {', '.join(VISUAIS)}")
        elif b.get("estado") in ("B", "C") and tipo == "rosto":
            erros.append(f"bloco {n}: estado {b['estado']} precisa de cena, broll ou documento")
        elif b.get("estado") in ("B", "C") and not (b["visual"].get("descricao") or "").strip():
            erros.append(f"bloco {n}: descreva o que aparece (visual.descricao)")

    # duração
    alvo, teto = pf.ler(perfil, "formato.duracao_alvo", 60), pf.ler(perfil, "formato.duracao_maxima", 90)
    marcas, total = tempos(r, perfil)
    n = sum(palavras(b["fala"]) for b in r["blocos"])
    resumo = f"{n} palavras, perto de {total:.0f} s (alvo {alvo} s, teto {teto} s)"
    if total > teto:
        erros.append(f"duração estimada de {total:.0f} s passa do teto de {teto} s: corte o contexto, nunca a fonte")
    elif total > alvo * 1.2:
        avisos.append(f"duração estimada de {total:.0f} s está acima do alvo de {alvo} s")
    elif total < alvo * 0.6:
        avisos.append(f"duração estimada de {total:.0f} s está bem abaixo do alvo: o porquê e o exemplo entraram?")

    # gancho
    b0 = r["blocos"][0]
    if b0.get("estado") == "C":
        avisos.append("o vídeo abre sem rosto: prefira A ou B no primeiro bloco, com a fala começando no quadro 1")
    gt = " ".join(r.get("gancho_tela") or []).replace("[", "").replace("]", "")
    if palavras(gt) > 8:
        erros.append(f"gancho_tela tem {palavras(gt)} palavras: o máximo é 8, em até 3 linhas")
    primeira = re.split(r"(?<=[.!?])\s", b0["fala"].strip())[0]
    if palavras(primeira) > 24:
        avisos.append(f"a primeira frase tem {palavras(primeira)} palavras: até 24 para caber num fôlego")
    if re.match(r"(?i)\s*(oi|olá|ola|fala|e aí|bom dia|boa tarde|boa noite|hoje eu vou)\b", b0["fala"]):
        erros.append("o gancho começa com saudação ou anúncio: comece pelo fato, pela dor ou pela pergunta")

    # fatos
    fatos = r.get("fontes") or []
    for i, f in enumerate(fatos, 1):
        faltam = [k for k in ("fato", "fonte", "data", "url") if not (f.get(k) or "").strip()]
        if faltam and pf.ler(perfil, "regras.fonte_obrigatoria", True):
            erros.append(f"fonte {i}: falta {', '.join(faltam)}")
    fala = " ".join(b["fala"] for b in r["blocos"])
    if re.search(r"\d", fala) and not fatos:
        avisos.append("há número na fala e nenhuma fonte: se for dado externo, registre em 'fontes'")
    forte = re.findall(r"(?i)\b(primeir[oa] do mundo|maior do mundo|melhor do mundo|comprovad[oa]|garantid[oa])\b", fala)
    if forte:
        avisos.append(f"palavra forte: {', '.join(sorted(set(forte)))}. Só fica se a fonte usar essa palavra")

    # escrita
    tudo = " ".join([fala, gt, r.get("cta") or "", r.get("legenda_post") or "",
                     " ".join((r.get("capa") or {}).get("frase") or [])])
    for termo in pf.ler(perfil, "voz.nunca", []):
        if re.search(r"(?<!\w)" + re.escape(termo) + r"(?!\w)", tudo, re.I):
            erros.append(f"usa '{termo}', que está na lista do que a pessoa nunca diz")
    for termo in pf.ler(perfil, "conteudo.proibidos", []):
        if re.search(r"(?<!\w)" + re.escape(termo) + r"(?!\w)", tudo, re.I):
            erros.append(f"cita '{termo}', que está nos assuntos proibidos")
    if any("travessão" in x.lower() for x in pf.ler(perfil, "regras.escrita", [])) and "\u2014" in tudo:
        erros.append("há travessão no texto, e o perfil pede sem")
    if re.search(r"\[[A-ZÀ-Ú ]{3,}\]", re.sub(r"\s+", " ", fala + " " + (r.get("legenda_post") or ""))):
        erros.append("sobrou marcador [EM MAIÚSCULAS] do modelo sem preencher")
    if len(re.findall(r"#\w+", r.get("legenda_post") or "")) > 5:
        avisos.append("mais de 5 hashtags na legenda")
    if palavras(" ".join((r.get("capa") or {}).get("frase") or [])) > 8:
        avisos.append("a frase da capa passa de 8 palavras")
    if any((f.get("url") or "").strip() for f in fatos) and not any((b.get("visual") or {}).get("tipo") == "documento" for b in r["blocos"]):
        avisos.append("há fonte com link e nenhum bloco mostra o documento: cabe a página, com o trecho grifado enquanto é falado?")
    if len([b for b in r["blocos"] if b.get("estado") == "A"]) == len(r["blocos"]) and len(r["blocos"]) > 3:
        avisos.append("todos os blocos são só rosto: planeje ao menos uma imagem real ou cena")
    return erros, avisos, resumo


def exportar(r, perfil, pasta):
    marcas, total = tempos(r, perfil)
    L = [f"# {r['titulo']}", "",
         f"- **Objetivo:** {r['objetivo']}  ", f"- **Modelo:** {r['modelo']}  ", f"- **Tom:** {r.get('tom', '')}  ",
         f"- **Duração estimada:** {total:.0f} s  ", f"- **Gerado em:** {dt.date.today():%d/%m/%Y}", "",
         "## Texto na tela desde o primeiro quadro", "", " / ".join(r["gancho_tela"]), "", "## Roteiro", "",
         "| Tempo | Fala | Texto na tela | O que aparece |", "|---|---|---|---|"]
    cel = lambda s: (s or "").replace("|", "/").replace("\n", " ")
    for b, (i, f) in zip(r["blocos"], marcas):
        v = b.get("visual") or {}
        L.append(f"| {i:.0f} a {f:.0f} s | {cel(b['fala'])} | {cel(b.get('texto_tela'))} | "
                 f"**{b['estado']}**, {ESTADOS[b['estado']]}. {cel(v.get('descricao'))} |")
    L += ["", f"**CTA:** {r['cta']}", "", "## Fatos usados", ""]
    if r.get("fontes"):
        L += ["| Fato | Fonte | Data | Link |", "|---|---|---|---|"]
        L += [f"| {cel(f.get('fato'))} | {cel(f.get('fonte'))} | {f.get('data', '')} | {f.get('url', '')} |" for f in r["fontes"]]
    else:
        L.append("Nenhum fato externo: a peça fala da experiência de quem apresenta.")
    if r.get("nao_verificado"):
        L += ["", "## Não verificado, por isso fora da fala", ""] + [f"- {x}" for x in r["nao_verificado"]]
    L += ["", "## Capa", "", " / ".join(r["capa"]["frase"]), "", r["capa"].get("imagem", ""), "", "## Legenda do post", "",
          r["legenda_post"], ""]
    (pasta / "roteiro.md").write_text("\n".join(L), encoding="utf-8")
    (pasta / "teleprompter.txt").write_text("\n\n".join(b["fala"].strip() for b in r["blocos"]) + "\n", encoding="utf-8")
    (pasta / "legenda.txt").write_text(r["legenda_post"].strip() + "\n", encoding="utf-8")
    G = [f"# Guia de gravação: {r['titulo']}", "",
         f"Seu equipamento, segundo o perfil: {pf.ler(perfil, 'producao.gravacao', '')}", "",
         "1. Câmera na vertical, 30 quadros por segundo, HDR desligado, foco e exposição travados no rosto.",
         "2. Do peito para cima, com uma folga acima da cabeça. Luz de lado ou de cima, nunca só de frente.",
         "3. Grave 10 segundos de teste, assista com som e só depois grave tudo.",
         "4. Fale todos os blocos olhando para a lente, inclusive os que vão ter só a sua voz.",
         "5. Faça 2 segundos de silêncio entre os blocos. Errou? Pare, respire e repita a frase inteira.",
         "6. Grave o texto completo de 2 a 3 vezes. A edição escolhe o melhor trecho de cada uma.", ""]
    nota = {"A": "seu rosto aparece", "B": "seu rosto aparece embaixo", "C": "só a voz, mas grave de frente"}
    for k, b in enumerate(r["blocos"], 1):
        G += [f"## Bloco {k} ({nota[b['estado']]})", "", b["fala"].strip(), ""]
        if b.get("intencao"):
            G += [f"*Intenção: {b['intencao']}*", ""]
    (pasta / "guia-de-gravacao.md").write_text("\n".join(G), encoding="utf-8")


def main():
    if len(sys.argv) != 3 or sys.argv[1] not in ("novo", "conferir", "exportar"):
        sys.exit(__doc__)
    cmd, alvo = sys.argv[1], Path(sys.argv[2])
    if cmd == "novo":
        alvo.mkdir(parents=True, exist_ok=True)
        if (alvo / "roteiro.json").exists():
            sys.exit(f"{alvo / 'roteiro.json'} já existe; nada foi alterado")
        shutil.copy(AQUI.parent / "assets" / "roteiro-modelo.json", alvo / "roteiro.json")
        print("criado", alvo / "roteiro.json")
        return
    perfil, _ = pf.carregar(alvo.resolve().parent)
    try:
        r = json.loads(alvo.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        sys.exit(f"JSON inválido na linha {e.lineno}: {e.msg}")
    erros, avisos, resumo = conferir(r, perfil)
    print(resumo)
    for e in erros:
        print("ERRO ", e)
    for a in avisos:
        print("aviso", a)
    if erros:
        sys.exit("\nReprovado: corrija os erros antes de mostrar o roteiro.")
    if cmd == "exportar":
        exportar(r, perfil, alvo.parent)
        (alvo.parent / "gravacao").mkdir(exist_ok=True)               # onde a pessoa põe os vídeos
        print("gerados: roteiro.md, teleprompter.txt, guia-de-gravacao.md, legenda.txt em", alvo.parent)
    else:
        print("Aprovado na conferência automática. Falta a revisão de conteúdo (references/revisao.md).")


if __name__ == "__main__":
    main()
