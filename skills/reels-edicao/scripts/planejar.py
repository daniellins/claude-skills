#!/usr/bin/env python3
"""Etapa 4. Cria o plano de edição a partir do roteiro -> plano.json (na pasta da peça)

É um rascunho para você editar: troque cenas, imagens, palavras-âncora e zoom. Não sobrescreve um plano existente.
Uso: python planejar.py <peca> [--refazer]      (--refazer guarda o anterior em trabalho/plano-anterior.json)
"""
import re
import shutil
import sys

from comum import IMAGENS, VIDEOS, Peca, argumentos, gravar_json, narrado, norm


def frases(fala):
    return [f.strip() for f in re.split(r"(?<=[.!?:])\s+", fala) if f.strip()]


def cena_padrao(b):
    """cena simples a partir do texto de tela; a melhor cena é a que você escrever"""
    tela = (b.get("texto_tela") or "").strip()
    itens = [x.strip() for x in tela.split(";") if x.strip()]
    if len(itens) > 1:
        ditas = [norm(x) for x in b["fala"].split()]
        out = []
        for it in itens:
            chave = next((w for w in sorted(it.split(), key=len, reverse=True) if norm(w) in ditas), None)
            out.append(dict(texto=it, em=re.sub(r"[^\w-]", "", chave)) if chave else it)
        passos = "passo" in (b.get("visual") or {}).get("descricao", "").lower()
        return dict(tipo="cena", cena="passos" if passos and len(out) <= 4 else "lista", dados=dict(titulo="", itens=out))
    return dict(tipo="cena", cena="frase", dados=dict(linhas=[tela or frases(b["fala"])[0]]))


def main():
    a = argumentos(__doc__, [("--refazer", dict(action="store_true"))])
    pc = Peca(a.peca)
    destino = pc.dir / "plano.json"
    if destino.exists():
        if not a.refazer:
            sys.exit("plano.json já existe. Edite o arquivo, ou use --refazer para começar de novo.")
        shutil.copy(destino, pc.trab / "plano-anterior.json")
    r, planos, falta = pc.roteiro, [], []
    midias = sorted(p for p in pc.broll.iterdir() if p.suffix.lower() in VIDEOS + IMAGENS)
    zoom = 0
    for b in r["blocos"]:
        v = b.get("visual") or {}
        estado, fonte = "C" if narrado(pc) else b.get("estado", "A"), None
        if estado != "A":
            prov = False
            if v.get("tipo") == "cena":
                fonte = v.get("cena_pronta") or cena_padrao(b)
                prov = not v.get("cena_pronta")
            else:
                meu = [m for m in midias if m.stem.startswith(b["id"])]          # broll/<id do bloco>-*.mp4
                if meu:
                    fonte = dict(tipo=v["tipo"], arquivo=f"broll/{meu[0].name}")
                else:
                    falta.append(f"{b['id']}: {v.get('tipo')} ({v.get('descricao') or v.get('busca')})")
                    fonte, prov = cena_padrao(b), True
            planos.append(dict(bloco=b["id"], estado=estado, fonte=fonte, **(dict(provisoria=True) if prov else {})))
        else:                                              # rosto: aproxima de leve a cada frase
            for i, f in enumerate(frases(b["fala"])):
                if i and len(f.split()) < 4:
                    continue
                zoom += 1
                p = dict(bloco=b["id"], estado="A", zoom=1.0 if zoom % 2 else 1.12)
                if i:
                    p["em"] = " ".join(f.split()[:3])
                planos.append(p)
    plano = dict(titulo=dict(linhas=r.get("gancho_tela", []), selo=r.get("selo", ""), segundos=3.0),
                 trilha=pc.cfg("producao.trilha", "calma"), fecho=r.get("fecho") or pc.cfg("formato.fecho", "cartao"),
                 palavras_destaque=r.get("palavras_destaque", []), grafia={}, planos=planos)
    if (pc.cfg("producao.animacao") or "perguntar") != "perguntar":
        plano = dict(animacao=pc.cfg("producao.animacao"), **plano)
    gravar_json(destino, plano)
    print(f"plano.json criado com {len(planos)} planos")
    for f in falta:
        print("sem imagem ainda, entrou cena provisória:", f)
    if any(p.get("provisoria") for p in planos):
        print("Cenas marcadas como provisórias são só um lugar guardado. Troque cada uma por ação desenhada ou material real: references/motions.md")
    if "animacao" not in plano:
        print("Estilo de animação ainda não escolhido: python estilo.py <peca>")
    print("Confira os tempos com: python montar.py <peca> --tabela")


if __name__ == "__main__":
    main()
