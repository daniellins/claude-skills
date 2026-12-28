#!/usr/bin/env python3
"""Estilo de animação do Reel: padrao, 3d-simples ou 3d-premium. Mostra o que já está decidido e quanto cada um demora.

Uso: python estilo.py <peca> [--acao 12]        fatos para a pergunta; --acao: segundos das cenas que mostram uma ação ou um objeto
     python estilo.py <peca> --total 25 --acao 12          sem a fala cortada ainda: informe os segundos de motion previstos
     python estilo.py <peca> --usar 3d-simples             grava a escolha no plano.json deste Reel
     python estilo.py <peca> --usar 3d-simples --sempre    grava também no perfil: os próximos Reels não perguntam mais
     python estilo.py <peca> --perguntar                   apaga a preferência do perfil: volta a perguntar a cada Reel
Quando sugerir cada um: references/estilos-de-animacao.md
"""
import sys

import modelos3d
import montar
import motion
import perfil as pf
from comum import FPS, Peca, argumentos, gravar_json, ler_json


def tempo(seg):
    return f"{seg:.0f} s" if seg < 90 else f"{seg / 60:.0f} min"


def cenas_do_plano(pc, plano):
    """segundos de motion no plano, sem o cartão final, ou None se a fala ainda não foi cortada"""
    if not all((pc.trab / n).exists() for n in ("palavras.json", "cortes.json")):
        return None
    ps, _, _, sobre = montar.resolver(pc, plano, montar.Tempo(pc.json("palavras.json")), pc.json("cortes.json"))
    cenas = [p for p in ps if montar.eh_motion(p)]
    return sum(p["q1"] - p["q0"] for p in cenas) / FPS + sum(s["q1"] - s["q0"] for s in sobre) / FPS


def main():
    a = argumentos(__doc__, [("--acao", dict(type=float)), ("--total", dict(type=float)), ("--usar", dict(choices=motion.ESTILOS)), ("--sempre", dict(action="store_true")),
                             ("--perguntar", dict(action="store_true"))])
    if a.sempre and not a.usar:
        sys.exit("--sempre acompanha --usar <estilo>")
    if a.usar and a.perguntar:
        sys.exit("escolha --usar ou --perguntar, não os dois")
    pc = Peca(a.peca)
    arq = pc.dir / "plano.json"
    if a.usar or a.perguntar:
        if a.usar:
            if not arq.exists():
                sys.exit("falta plano.json. Rode planejar.py antes.")
            gravar_json(arq, {"animacao": a.usar, **{k: v for k, v in ler_json(arq).items() if k != "animacao"}})
            print(f"este Reel: {a.usar}")
        if a.sempre or a.perguntar:
            pc.perfil.setdefault("producao", {})["animacao"] = a.usar or "perguntar"
            pf.salvar(pc.perfil, pc.perfil_arq)
            print(f"perfil: {a.usar + ', sem perguntar de novo' if a.usar else 'pergunta a cada Reel'} ({pc.perfil_arq})")
        if a.usar and a.usar != "padrao" and not modelos3d.pronto():
            print("cena com pessoa em ação precisa dos modelos, uma vez só (baixa 230 MB, guarda 22 MB): python modelos3d.py")
        return
    plano = ler_json(arq) if arq.exists() else None
    pref = pc.cfg("producao.animacao") or "perguntar"
    total = a.total or (cenas_do_plano(pc, plano) if plano else None)
    print("no plano:", (plano or {}).get("animacao", "não definido"), "| no perfil:", pref)
    if total == 0:
        print("este Reel não tem motion além do cartão final: não pergunte o estilo")
        return
    acao = a.acao if a.acao is not None else total
    if total:
        print(f"motion neste Reel: {total:.1f} s" + (f", {min(acao, total):.1f} s de ação ou objeto" if a.acao is not None else ""))
    else:
        total, acao = 10.0, 10.0
        print("sem plano cortado ainda: conta para 10 s de motion")
    acao = min(acao, total)
    custo = motion.custos()
    print("tempo para desenhar as cenas (a montagem do vídeo é igual nos três):")
    for e in motion.ESTILOS:
        c3, base = custo[e], custo["padrao"]
        s = total * base["fator"] if e == "padrao" else acao * c3["fator"] + (total - acao) * base["fator"]
        origem = "medido neste computador" if c3["medido"] else "referência: Apple M4, pode ser bem mais lento em computador sem placa de vídeo"
        print(f"  {e:11s} {tempo(s):>7s}   ({origem})")
    print("pessoas em 3D:", "instaladas" if modelos3d.pronto() else "faltam (baixa 230 MB, guarda 22 MB): python modelos3d.py")
    print("custo em dinheiro: zero nos três")


if __name__ == "__main__":
    main()
