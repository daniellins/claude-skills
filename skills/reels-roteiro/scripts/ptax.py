#!/usr/bin/env python3
"""Converte um preço em dólar para reais pela PTAX de venda do Banco Central.

Uso:
    python ptax.py 395                 # última PTAX disponível até hoje
    python ptax.py 395 449 489 --data 2026-03-10

Imprime a cotação usada, a data dela e a linha pronta para o card e a legenda.
A PTAX sai por volta das 13h; antes disso, vale a do dia útil anterior.
"""
import argparse
import datetime as dt
import json
import ssl
import subprocess
import urllib.request

URL = ("https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/"
       "CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)"
       "?@dataInicial='{ini}'&@dataFinalCotacao='{fim}'&$format=json"
       "&$select=cotacaoVenda,dataHoraCotacao")


def baixar(url):
    try:
        with urllib.request.urlopen(url, timeout=20, context=ssl.create_default_context()) as r:
            return json.load(r)
    except Exception:
        # Em redes com inspeção de TLS o Python pode recusar o certificado; o curl usa o repositório do sistema.
        out = subprocess.run(["curl", "-s", "-m", "20", url], capture_output=True, text=True)
        if out.returncode or not out.stdout.strip():
            raise SystemExit("não consegui falar com o Banco Central agora. Tente depois, ou use só o valor em dólar.")
        return json.loads(out.stdout)


def brl(v):
    return f"R$ {v:,.0f}".replace(",", ".")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("valores", nargs="+", type=float, help="preços em dólar")
    ap.add_argument("--data", help="AAAA-MM-DD; usa a última PTAX até essa data")
    a = ap.parse_args()
    fim = dt.date.fromisoformat(a.data) if a.data else dt.date.today()
    ini = fim - dt.timedelta(days=10)
    f = lambda d: d.strftime("%m-%d-%Y")
    cot = baixar(URL.format(ini=f(ini), fim=f(fim)))["value"]
    if not cot:
        raise SystemExit("Sem PTAX no período; confira a data.")
    ult = cot[-1]
    taxa = ult["cotacaoVenda"]
    dia = dt.date.fromisoformat(ult["dataHoraCotacao"][:10]).strftime("%d/%m/%Y")
    print(f"PTAX venda de {dia}: R$ {taxa:.4f}".replace(".", ",", 1))
    for v in a.valores:
        print(f"US$ {v:,.0f} -> {brl(v * taxa)}  (card: '≈ {brl(v * taxa)}*', rodapé: '*PTAX de {dia}, sem impostos')")
    print(f"Fonte para a legenda: Banco Central do Brasil, PTAX de venda de {dia}.")


if __name__ == "__main__":
    main()
