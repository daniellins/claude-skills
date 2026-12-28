#!/usr/bin/env python3
"""Chaves de serviços opcionais, em ~/.reels-kit/chaves.env (só o dono lê) ou em variável de ambiente, que tem prioridade.

Quem digita a chave é a pessoa, no terminal dela. O Claude não pede, não lê nem mostra o valor.
Uso: python chaves.py                     diz quais estão definidas, sem mostrar o valor
     python chaves.py definir FAL_KEY     pergunta o valor, sem aparecer na tela
"""
import getpass
import os
import sys
from pathlib import Path

ARQ = Path.home() / ".reels-kit" / "chaves.env"
SERVICOS = {
    "PEXELS_API_KEY": ("fotos e vídeos do Pexels (grátis)", "https://www.pexels.com/api/"),
    "ELEVENLABS_API_KEY": ("voz e trilha do ElevenLabs (pago por uso ou plano)", "https://elevenlabs.io/app/settings/api-keys"),
    "ELEVENLABS_VOICE_ID": ("a voz usada na narração", "https://elevenlabs.io/app/voice-lab"),
    "FAL_KEY": ("imagem e vídeo gerados no fal.ai (pago por uso)", "https://fal.ai/dashboard/keys"),
}


def _arquivo():
    if not ARQ.exists():
        return {}
    pares = (l.split("=", 1) for l in ARQ.read_text(encoding="utf-8").splitlines() if "=" in l and not l.lstrip().startswith("#"))
    return {k.strip(): v.strip().strip('"') for k, v in pares}


def tem(nome):
    return bool(os.environ.get(nome) or _arquivo().get(nome))


def chave(nome):
    v = os.environ.get(nome) or _arquivo().get(nome)
    if not v:
        serve, onde = SERVICOS.get(nome, ("", ""))
        sys.exit(f"falta {nome}: {serve}. Crie em {onde} e, no seu terminal, rode:\n  python \"{Path(__file__).resolve()}\" definir {nome}")
    return v


def main():
    if len(sys.argv) == 3 and sys.argv[1] == "definir":
        n = sys.argv[2]
        if n not in SERVICOS:
            sys.exit("chaves conhecidas: " + ", ".join(SERVICOS))
        if not sys.stdin.isatty():
            sys.exit("rode este comando num terminal seu: a chave não pode passar pela conversa")
        v = getpass.getpass(f"{n} (não aparece na tela): ").strip()
        if not v:
            sys.exit("nada gravado")
        d = {**_arquivo(), n: v}
        ARQ.parent.mkdir(parents=True, exist_ok=True)
        ARQ.touch(mode=0o600)
        ARQ.chmod(0o600)
        ARQ.write_text("".join(f"{k}={x}\n" for k, x in d.items()), encoding="utf-8")
        print(f"ok: {n} gravada em {ARQ}")
        return
    for n, (serve, onde) in SERVICOS.items():
        print(f"[{'ok' if tem(n) else '--'}] {n}: {serve}" + ("" if tem(n) else f"  {onde}"))


if __name__ == "__main__":
    main()
