#!/usr/bin/env python3
"""Confere o repositório antes de publicar: privacidade, cópias iguais, links, escrita e manifestos."""
import json
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
SK = RAIZ / "skills"
AUTOR = "Daniel Lins da Silva"      # a autoria só aparece nestes arquivos; dentro das skills, nenhuma menção
LEIAME = ("README.md", "README.pt-BR.md", "README.es.md")
CREDITO = {*LEIAME, "docs/manual.md", "docs/index.html", ".claude-plugin/marketplace.json", ".claude-plugin/plugin.json",
           "ferramentas/verificar_repo.py"}
REDE = "eudanielins"                # o perfil do autor só aparece nos READMEs
TEXTO = {".md", ".py", ".json", ".html", ".txt", ".yml", ".ts", ".tsx", ".mjs"}


def arquivos():
    """o que está ou entraria no git"""
    r = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=RAIZ, capture_output=True, text=True, check=True).stdout
    return [RAIZ / x for x in r.splitlines() if (RAIZ / x).is_file()]


def main():
    erros, fs = [], arquivos()
    lista = RAIZ / "ferramentas" / "termos-privados.txt"
    termos = [t.strip() for t in lista.read_text(encoding="utf-8").splitlines() if t.strip()] if lista.exists() else []
    for f in fs:
        rel = f.relative_to(RAIZ)
        if f.suffix not in TEXTO:
            continue
        s = f.read_text(encoding="utf-8")
        privado = s.replace(AUTOR, "") if rel.as_posix() in CREDITO else s
        if rel.as_posix() in (*LEIAME, "ferramentas/verificar_repo.py"):
            privado = privado.replace(REDE, "")
        for t in termos:
            if re.search(r"(?<!\w)" + re.escape(t) + r"(?!\w)", privado, re.I):
                erros.append(f"{rel}: termo privado '{t}'")
        if re.search(r"/Users/[a-z]|/home/[a-z]|C:\\\\Users", s):
            erros.append(f"{rel}: caminho de um computador específico")
        if re.search(r"[\w.+-]+@(?:gmail|hotmail|outlook|yahoo)\.\w+", s):
            erros.append(f"{rel}: e-mail pessoal")
        if re.search(r"(sk-[A-Za-z0-9]{20}|gh[pousr]_[A-Za-z0-9]{20}|AKIA[A-Z0-9]{16})", s):
            erros.append(f"{rel}: parece chave de acesso")
        if f.name != "verificar_repo.py" and re.search(r"#(FFC247|14141A)", s, re.I):
            erros.append(f"{rel}: cor de marca fixa; use as do perfil")
        if "\u2014" in s:
            erros.append(f"{rel}: travessão")
    a, b = (SK / k / "scripts" / "perfil.py" for k in ("reels-roteiro", "reels-edicao"))
    if a.read_bytes() != b.read_bytes():
        erros.append("perfil.py está diferente nas duas skills: copie um sobre o outro")
    a, b = (SK / k / "assets" / "exemplo" / "roteiro.json" for k in ("reels-roteiro", "reels-edicao"))
    if a.read_bytes() != b.read_bytes():
        erros.append("o roteiro de exemplo está diferente nas duas skills")
    for sk in SK.iterdir():
        md = sk / "SKILL.md"
        if not md.exists():
            continue
        s = md.read_text(encoding="utf-8")
        cab = re.match(r"---\nname: ([\w-]+)\ndescription: \"(.+)\"\n---\n", s)
        if not cab or cab[1] != sk.name or len(cab[2]) > 1024:
            erros.append(f"{sk.name}: cabeçalho do SKILL.md inválido ou descrição com mais de 1024 caracteres")
        todos = "\n".join(p.read_text(encoding="utf-8") for p in [md, *sk.glob("references/*.md")])
        for c in set(re.findall(r"`((?:references|assets)/[\w./-]+)`", todos)):
            if not (sk / c).exists():
                erros.append(f"{sk.name}: cita {c}, que não existe")
        for c in set(re.findall(r"<skill>/scripts/(\w+\.(?:py|mjs))", todos)):
            if not (sk / "scripts" / c).exists():
                erros.append(f"{sk.name}: cita scripts/{c}, que não existe")
        for c in set(re.findall(r"<edicao>/scripts/(\w+\.py)", todos)):
            if not (SK / "reels-edicao" / "scripts" / c).exists():
                erros.append(f"{sk.name}: cita scripts/{c} da reels-edicao, que não existe")
        for p in sk.glob("references/*.md"):
            if p.name not in s:
                erros.append(f"{sk.name}: references/{p.name} não é citado no SKILL.md")
    man = (RAIZ / "docs/manual.md").read_text(encoding="utf-8")
    for c in set(re.findall(r"/reels:([\w-]+)", man)):
        if not (SK / c / "SKILL.md").exists():
            erros.append(f"docs/manual.md: cita a skill {c}, que não existe")
    pag = (RAIZ / "docs/index.html").read_text(encoding="utf-8")
    pedidos = lambda s: set(re.findall(r"(?:^\s*|`)((?:/reels:[\w-]+|claude plugin (?:marketplace|install|update)) [^`\n]+?)\s*(?:`|$)", s, re.M))
    a, b = pedidos(re.sub(r"</?pre>", "\n", pag)), pedidos(man)
    for c in a ^ b:
        erros.append(f"{'docs/manual.md' if c in a else 'docs/index.html'}: falta o comando que está no outro manual: {c}")
    for c in set(re.findall(r'href="#([\w-]+)"', pag)) - set(re.findall(r'id="([^"]+)"', pag)):
        erros.append(f"docs/index.html: link para #{c}, que não existe")
    v = json.loads((RAIZ / ".claude-plugin/plugin.json").read_text(encoding="utf-8"))["version"]
    if set(re.findall(r"\b\d+\.\d+\.\d+\b", pag)) != {v}:
        erros.append(f"docs/index.html: a versão citada não é a do plugin ({v})")
    titulos = {re.sub(r"[^\w\s-]", "", x.lower()).strip().replace(" ", "-") for x in re.findall(r"^#+ (.+)$", man, re.M)}
    for c in set(re.findall(r"\]\(#([^)]+)\)", man)) - titulos:
        erros.append(f"docs/manual.md: link para #{c}, que não existe")
    forma = lambda s: (re.findall(r"```.*?```", s, re.S), [len(x) for x in re.findall(r"^#+(?= )", s, re.M)], len(re.findall(r"^\|", s, re.M)), len(re.findall(r"^(?:-|\d\.) ", s, re.M)))
    ler = {k: (RAIZ / k).read_text(encoding="utf-8") for k in LEIAME}
    for k, s in ler.items():
        if f"-{v}%20" not in s:
            erros.append(f"{k}: a versão do selo não é a do plugin ({v})")
        if forma(s) != forma(ler["README.md"]):
            erros.append(f"{k}: comandos, seções, tabelas ou listas diferentes do README.md")
    for f in [f for f in fs if f.suffix == ".md" and "skills" not in f.relative_to(RAIZ).parts]:
        t = f.read_text(encoding="utf-8")
        for c in re.findall(r"\]\((?!https?:|#)([^)#]+)", t) + re.findall(r'(?:src|srcset)="(?!https?:)([^"]+)"', t):
            if not (f.parent / c).exists():
                erros.append(f"{f.relative_to(RAIZ)}: link para {c}, que não existe")
    for j in [f for f in fs if f.suffix == ".json"]:
        try:
            json.loads(j.read_text(encoding="utf-8"))
        except ValueError as e:
            erros.append(f"{j.relative_to(RAIZ)}: JSON inválido ({e})")
    print("\n".join(erros) if erros else f"ok: {len(fs)} arquivos, {len(termos)} termos privados procurados")
    sys.exit(bool(erros))


if __name__ == "__main__":
    main()
