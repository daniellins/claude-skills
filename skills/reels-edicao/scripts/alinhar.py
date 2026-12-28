#!/usr/bin/env python3
"""Etapa 2. Acha cada bloco do roteiro nas tomadas e escolhe a melhor leitura -> trabalho/selecao.json

A nota (0 a 100) mede quantas palavras do bloco foram ditas, na ordem. Em empate vence a leitura mais recente,
porque quem erra costuma repetir a frase logo depois.
Uso: python alinhar.py <peca>     depois confira a tabela e, se quiser, edite selecao.json (tomada, ini, fim)
"""
import sys
from difflib import SequenceMatcher

from comum import Peca, argumentos, gravar_json, ler_json, norm


def candidatos(bloco, ws):
    """leituras possíveis do bloco dentro de uma tomada: (nota, i, j)"""
    alvo = [norm(x) for x in bloco.split() if norm(x)]
    toks = [norm(w["p"]) for w in ws]
    n, out = len(alvo), []
    if not n:
        return out
    inicio = set(alvo[: min(4, n)])
    for i, t in enumerate(toks):
        if t not in inicio:
            continue
        melhor = (0, i, i)
        for tam in {max(1, int(n * f)) for f in (0.85, 0.95, 1.0, 1.08, 1.2, 1.35)}:
            j = min(len(toks), i + tam)
            m = SequenceMatcher(None, alvo, toks[i:j], autojunk=False).get_matching_blocks()
            iguais = sum(x.size for x in m)
            if not iguais:
                continue
            j = i + max(x.b + x.size for x in m if x.size)          # termina na última palavra do bloco
            # recupera uma última palavra que o reconhecimento ouviu diferente
            fim_a = max(x.a + x.size for x in m if x.size)
            if fim_a < n and n - fim_a <= 2 and j < len(toks) and toks[j] not in inicio:
                if j + (n - fim_a) <= len(ws) and ws[j]["ini"] - ws[j - 1]["fim"] < 0.6:
                    j += n - fim_a
            nota = 200 * iguais / (n + (j - i))
            melhor = max(melhor, (nota, i, j))
        out.append(melhor)
    return out


def main():
    pc = Peca(argumentos(__doc__).peca)
    arqs = sorted((pc.trab / "tomadas").glob("*.json"))
    if not arqs:
        sys.exit("rode transcrever.py antes")
    tom = {a.stem: ler_json(a) for a in arqs}
    sel, ruins = [], []
    for b in pc.roteiro["blocos"]:
        c = [(nota, ws[i]["ini"], k, i, j) for k, ws in tom.items() for nota, i, j in candidatos(b["fala"], ws) if j > i]
        if not c:
            ruins.append(b["id"])
            print(f"{b['id']:16s} NÃO ENCONTRADO em nenhuma tomada")
            continue
        topo = max(x[0] for x in c)
        # entre as leituras a até 2 pontos da melhor, fica a mais recente da mesma tomada da melhor nota
        base = max(c)
        nota, _, k, i, j = max((x for x in c if x[0] >= topo - 2 and x[2] == base[2]), key=lambda x: x[1])
        ws = tom[k]
        outras = sorted({(x[2], round(x[1], 1), round(x[0])) for x in c if x[0] > 70 and (x[2], x[3]) != (k, i)}, key=lambda x: -x[2])[:4]
        sel.append(dict(bloco=b["id"], tomada=k, ini=ws[i]["ini"], fim=ws[j - 1]["fim"], nota=round(nota),
                        ouvido=" ".join(w["p"] for w in ws[i:j]),
                        outras=[dict(tomada=x[0], ini=x[1], nota=x[2]) for x in outras]))
        aviso = "" if nota >= 85 else "   <- confira"
        print(f"{b['id']:16s} {k:12s} {ws[i]['ini']:7.2f} a {ws[j-1]['fim']:7.2f}  nota {nota:3.0f}{aviso}")
        if nota < 85:
            print(f"{'':16s} roteiro: {b['fala']}\n{'':16s} ouvido:  {sel[-1]['ouvido']}")
    gravar_json(pc.trab / "selecao.json", sel)
    if ruins:
        sys.exit(f"\nBlocos sem gravação: {', '.join(ruins)}. Regrave só essas frases ou tire do roteiro.")
    print("\nok: trabalho/selecao.json")


if __name__ == "__main__":
    main()
