#!/usr/bin/env python3
"""Perfil de quem usa as skills de Reels: onboarding, leitura e gravação.

O perfil fica na pasta de trabalho do usuário (reels-perfil.json), nunca dentro da skill: assim uma
atualização da skill não apaga os dados, e os dados não vão junto quando a skill é compartilhada.

Uso:
  python perfil.py checar --skill roteiro|edicao      sai com 0 se dá para começar; 1 se falta algo
  python perfil.py perguntas --skill roteiro|edicao   o que falta, com a pergunta, o porquê e um exemplo
  python perfil.py iniciar [--pasta .]                cria o perfil vazio e o aprendizados.md
  python perfil.py gravar campo.subcampo "valor"      grava um valor (texto, número, true/false ou JSON)
  python perfil.py confirmar                          marca que a pessoa leu e confirmou o perfil
  python perfil.py mostrar                            imprime o perfil em português

Onde procura o perfil: variável REELS_PERFIL, depois a pasta atual e as pastas acima dela.
Só usa a biblioteca padrão do Python. Este arquivo é idêntico nas duas skills.
"""
import argparse
import json
import os
import re
import sys
from pathlib import Path

NOME = "reels-perfil.json"
AMBAS, ROT, EDI = ("roteiro", "edicao"), ("roteiro",), ("edicao",)

# (campo, tipo, skills que exigem, padrão, pergunta, por que importa, exemplo)
# skills vazias = opcional. "padrão" diferente de None entra sozinho e aparece para a pessoa confirmar.
CAMPOS = [
    # quem fala
    ("identidade.nome", "texto", AMBAS, None, "Como você se apresenta nos vídeos?",
     "aparece na assinatura e no selo", "Ana Exemplo"),
    ("identidade.arroba", "texto", AMBAS, None, "Qual é o @ do perfil onde vai publicar?",
     "aparece no cartão final", "@perfil_exemplo"),
    ("identidade.autoridade", "texto", ROT, None,
     "Por que alguém deveria ouvir você sobre esse assunto? Conte experiência, formação ou resultados reais.",
     "define quais opiniões e histórias você pode contar em primeira pessoa", "12 anos filmando casamentos só com celular"),
    ("identidade.credencial", "texto", (), "", "Qual frase curta entra no selo embaixo do seu nome?",
     "prova de autoridade na tela, até 50 caracteres", "Videomaker, 12 anos de estrada"),
    ("identidade.assinatura", "texto", (), "", "Tem uma frase fixa de fechamento? Se não, posso sugerir três.",
     "repetição cria reconhecimento", "Eu sou a Ana e aqui você grava melhor com o que já tem."),
    ("identidade.frase_cartao", "texto", (), "", "Que promessa do perfil entra no cartão 'seguir'?",
     "diz o que a pessoa ganha seguindo, até 30 caracteres", "Vídeo bom com celular"),
    ("identidade.avatar", "texto", (), "", "Caminho de uma foto de rosto para o cartão final?",
     "sem foto, entra a inicial do nome", "marca/avatar.jpg"),
    # objetivo
    ("objetivo.principal", "opcao:alcance|autoridade|conversa|salvamento|lista|vendas", ROT, None,
     "Qual é o objetivo principal do perfil agora? Alcance, autoridade, conversa, salvamento, lista própria ou vendas.",
     "muda o modelo, o CTA e a métrica que diz se funcionou", "alcance"),
    ("objetivo.meta", "texto", ROT, None, "O que precisa acontecer em 90 dias para você dizer que valeu a pena?",
     "transforma o objetivo em algo que dá para medir", "chegar a 3 pedidos de orçamento por semana vindos do Instagram"),
    ("objetivo.oferta", "texto", (), "sem oferta nos vídeos",
     "Os vídeos podem vender algo? O quê, e com que limite?",
     "define se o CTA pode falar de produto", "posso citar a oficina no fim, no máximo 1 vez por semana"),
    ("objetivo.linha_de_base", "texto", (), "", "Tem números dos seus últimos 10 Reels (views, pulo nos 3 s, tempo médio, envios)?",
     "a comparação justa é com você mesmo, não com outros perfis", "mediana de 1.200 views, 62% de pulo, 9 s de tempo médio"),
    # público
    ("publico.quem", "texto", ROT, None, "Descreva uma pessoa real que deveria ver seus vídeos. O que ela faz? O que tenta resolver?",
     "o gancho é escrito para essa pessoa", "Dona de confeitaria que grava os próprios vídeos à noite, sozinha"),
    ("publico.nivel", "opcao:iniciante|intermediario|avancado|misto", ROT, None,
     "Quanto essa pessoa já sabe do assunto: iniciante, intermediário, avançado ou misto?",
     "define quantos conceitos e quanto jargão cabem", "iniciante"),
    ("publico.dores", "lista", ROT, None, "Quais são as 3 maiores dores ou dúvidas dessa pessoa, nas palavras dela?",
     "viram gancho", '["meu vídeo fica escuro", "travo na frente da câmera", "não sei o que postar"]'),
    ("publico.regiao", "texto", ROT, "Brasil", "Em que país ou região está o público?",
     "moeda, leis, exemplos e comparações", "Brasil"),
    # conteúdo
    ("conteudo.nicho", "texto", AMBAS, None, "Sobre o que é o perfil, em uma frase?",
     "delimita a pesquisa e o b-roll", "gravação de vídeo com celular para pequenos negócios"),
    ("conteudo.pilares", "lista", ROT, None, "Quais são os 3 a 5 assuntos que se repetem no perfil?",
     "equilibram a semana", '["luz", "áudio", "roteiro", "edição"]'),
    ("conteudo.diferencial", "texto", ROT, None, "O que você diz ou faz que os outros perfis do assunto não fazem?",
     "sem isso o vídeo vira resumo do que todos postaram", "só ensino o que dá para fazer sem comprar nada"),
    ("conteudo.proibidos", "lista", ROT, [], "Quais assuntos, marcas, clientes ou empresas não podem aparecer?",
     "evita problema com empregador, cliente ou concorrente", '["política", "nome de clientes"]'),
    ("conteudo.fontes", "lista", (), [], "Que sites, newsletters ou pessoas você já acompanha para saber das novidades?",
     "são o ponto de partida do radar de pauta", '["blog dos fabricantes", "fóruns de fotografia"]'),
    ("conteudo.referencias", "lista", (), [], "Que perfis você admira pelo formato? O que gosta em cada um?",
     "servem para entender estrutura, nunca para copiar", '["@perfil_a: ritmo dos cortes"]'),
    # voz
    ("voz.tom", "texto", ROT, None, "Como você fala: professor, amigo, jornalista, provocador? Formal ou solto?",
     "o roteiro precisa soar como você", "amiga que explica no balcão, frases curtas, sem gíria"),
    ("voz.expressoes", "lista", (), [], "Que expressões são a sua cara?", "deixam o texto reconhecível",
     '["na prática", "olha só"]'),
    ("voz.nunca", "lista", ROT, ["revolucionário", "no mundo de hoje", "isso muda tudo"],
     "O que você nunca diria?", "corta clichê e texto com cara de IA", '["fala, galera"]'),
    ("voz.amostras", "lista", (), [], "Pode me passar 3 textos seus ou transcrições de vídeos em que gosta do seu jeito de falar?",
     "é a melhor forma de acertar o tom", '["amostras/video1.txt"]'),
    # formato
    ("formato.duracao_alvo", "numero", AMBAS, 60, "Qual a duração preferida, em segundos?",
     "30 a 45 s para uma dica; 60 a 90 s para explicar uma notícia ou conceito", "45"),
    ("formato.duracao_maxima", "numero", AMBAS, 90, "Qual é o teto, em segundos?", "acima disso o texto é cortado", "90"),
    ("formato.velocidade", "numero", AMBAS, 1.2, "Aceleramos a fala na edição? 1.0 é natural; 1.2 deixa mais dinâmico.",
     "muda quantas palavras cabem no tempo", "1.2"),
    ("formato.por_semana", "numero", ROT, 3, "Quantos Reels por semana você consegue gravar de verdade?",
     "melhor pouco e constante", "3"),
    ("formato.fecho", "opcao:cartao|assinatura|ambos|nenhum", AMBAS, "cartao",
     "Como o vídeo termina: cartão 'seguir', assinatura falada, os dois ou nada?", "muda o texto e a duração", "cartao"),
    # marca
    ("marca.cor_fundo", "cor", EDI, None, "Qual a cor de fundo da sua marca (hex)? Escura ou clara, as duas funcionam.",
     "é o fundo dos motions, da legenda e da capa", "#0F2A43"),
    ("marca.cor_texto", "cor", EDI, None, "Qual a cor do texto (hex)?", "precisa contrastar com o fundo", "#FFFFFF"),
    ("marca.cor_destaque", "cor", EDI, None, "Qual a cor de destaque da sua marca (hex)?",
     "palavras-chave, ícones, selos e capa", "#FF6B4A"),
    ("marca.cor_texto_destaque", "cor", EDI, None, "Qual a cor do texto em cima do destaque (hex)?",
     "precisa ler bem em cima do destaque; em geral é a de fundo ou a de texto", "#0F2A43"),
    ("marca.fonte", "texto", (), "", "Tem um arquivo de fonte da marca (.ttf ou .otf) com licença para vídeo?",
     "sem isso uso as fontes livres que vêm com a skill", "marca/MinhaFonte.ttf"),
    # produção
    ("producao.gravacao", "texto", AMBAS, None, "Com o que e onde você grava? Celular, microfone, luz, parede atrás.",
     "o guia de gravação é escrito para o que você tem", "celular na frontal, janela de lado, parede lisa, sem microfone"),
    ("producao.trocar_fundo", "opcao:nunca|as_vezes|sempre", EDI, "nunca", "Quer trocar o fundo da gravação?",
     "é a etapa mais demorada da edição", "nunca"),
    ("producao.trilha", "opcao:calma|animada|tensa|arquivo|nenhuma", EDI, "calma",
     "Que clima de música: calma, animada, tensa, arquivo próprio ou nenhuma?",
     "a trilha padrão é composta por código, sem direito de terceiros", "calma"),
    ("producao.arquivo_trilha", "texto", (), "", "Se for arquivo próprio, qual o caminho e a licença?",
     "música sem licença derruba o vídeo", "marca/trilha.mp3 (licença comprada em 2026)"),
    ("producao.broll", "lista", EDI, ["commons", "arquivo"],
     "De onde podem vir imagens: commons (livre), pexels (grátis, exige chave), arquivo (suas), web (com permissão ou citação)?",
     "define o que posso buscar sem perguntar", '["commons", "pexels", "arquivo"]'),
    ("producao.animacao", "opcao:perguntar|padrao|3d-simples|3d-premium", (), "perguntar",
     "Qual estilo de animação usar sempre: padrão, 3D simples ou 3D premium? Ou prefere que eu pergunte a cada Reel, com uma sugestão?",
     "muda o visual das cenas de ação e o tempo para desenhar o vídeo", "perguntar"),
    # regras
    ("regras.fonte_obrigatoria", "sim_nao", ROT, True, "Todo número e fato precisa de fonte com data?",
     "recomendo que sim: um erro nos comentários custa mais que o alcance", "true"),
    ("regras.escrita", "lista", (), [], "Tem regra de escrita? Ex.: sem emoji, sem travessão, sem palavrão.",
     "vale para fala, tela e legenda", '["sem travessão", "no máximo 1 emoji"]'),
    ("regras.aprovacao", "texto", (), "roteiro antes de gravar; prévia antes do vídeo final",
     "Em que momentos você quer aprovar antes de eu seguir?", "evita retrabalho", "roteiro e capa"),
]
INDICE = {c[0]: c for c in CAMPOS}


def achar(inicio=None):
    """Caminho do perfil, ou None."""
    if os.environ.get("REELS_PERFIL"):
        p = Path(os.environ["REELS_PERFIL"]).expanduser()
        return p if p.exists() else None
    d = Path(inicio or ".").resolve()
    for pasta in [d, *d.parents]:
        if (pasta / NOME).exists():
            return pasta / NOME
    return None


def carregar(inicio=None):
    p = achar(inicio)
    if not p:
        sys.exit(f"{NOME} não encontrado. Rode o onboarding: python perfil.py iniciar")
    try:
        return json.loads(p.read_text(encoding="utf-8")), p
    except json.JSONDecodeError as e:
        sys.exit(f"{p} está com JSON inválido (linha {e.lineno}): {e.msg}")


def ler(perfil, campo, padrao=None):
    v = perfil
    for k in campo.split("."):
        if not isinstance(v, dict) or k not in v:
            return padrao
        v = v[k]
    return padrao if v is None else v


def vazio(v):
    return v is None or (isinstance(v, str) and not v.strip())


def problema(campo, tipo, v):
    """Texto do problema de um valor preenchido, ou None."""
    if tipo == "cor" and not re.fullmatch(r"#[0-9A-Fa-f]{6}", str(v)):
        return f"{campo}: '{v}' não é uma cor no formato #RRGGBB"
    if tipo == "numero" and (isinstance(v, bool) or not isinstance(v, (int, float)) or v <= 0):
        return f"{campo}: '{v}' precisa ser um número maior que zero"
    if tipo == "lista" and not isinstance(v, list):
        return f"{campo}: precisa ser uma lista"
    if tipo == "sim_nao" and not isinstance(v, bool):
        return f"{campo}: precisa ser true ou false"
    if tipo.startswith("opcao:") and v not in tipo[6:].split("|"):
        return f"{campo}: '{v}' não é uma das opções ({', '.join(tipo[6:].split('|'))})"
    return None


def contraste(a, b):
    """de 1 (iguais) a 21 (preto no branco)"""
    def luz(h):
        c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        r, g, z = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
        return 0.2126 * r + 0.7152 * g + 0.0722 * z
    x, y = sorted((luz(a), luz(b)))
    return (y + 0.05) / (x + 0.05)


def cores_ruins(fundo, texto, destaque, sobre):
    """pares de cores que não se leem na tela do celular"""
    pares = (("cor_texto", texto, "cor_fundo", fundo, 4.5), ("cor_destaque", destaque, "cor_fundo", fundo, 3), ("cor_texto_destaque", sobre, "cor_destaque", destaque, 3))
    return [f"marca.{n} sobre marca.{m}: contraste {contraste(a, b):.1f}, o mínimo é {minimo}. Sugira um tom mais claro ou mais escuro"
            for n, a, m, b, minimo in pares if contraste(a, b) < minimo]


def avaliar(perfil, skill):
    """(campos que faltam, problemas nos preenchidos)"""
    faltam, ruins = [], []
    for c in CAMPOS:
        campo, tipo, skills, padrao = c[:4]
        v = ler(perfil, campo)
        # lista vazia só é resposta válida quando o padrão também é vazio ("nada é proibido")
        if vazio(v) or (v == [] and padrao != []):
            if skill in skills:
                faltam.append(c)
            continue
        p = problema(campo, tipo, v)
        if p:
            ruins.append(p)
    alvo, teto = ler(perfil, "formato.duracao_alvo"), ler(perfil, "formato.duracao_maxima")
    if isinstance(alvo, (int, float)) and isinstance(teto, (int, float)) and alvo > teto:
        ruins.append("formato.duracao_alvo é maior que formato.duracao_maxima")
    cores = [ler(perfil, f"marca.cor_{n}") for n in ("fundo", "texto", "destaque", "texto_destaque")]
    if all(re.fullmatch(r"#[0-9A-Fa-f]{6}", str(c)) for c in cores):
        ruins += cores_ruins(*cores)
    vel = ler(perfil, "formato.velocidade")
    if isinstance(vel, (int, float)) and not isinstance(vel, bool) and not 0.8 <= vel <= 1.5:
        ruins.append("formato.velocidade fora da faixa de 0.8 a 1.5")
    return faltam, ruins


def novo():
    perfil = {"versao": 1, "confirmado": False}
    for campo, _, _, padrao, *_ in CAMPOS:
        grupo, chave = campo.split(".")
        perfil.setdefault(grupo, {})[chave] = padrao
    return perfil


def salvar(perfil, p):
    p.write_text(json.dumps(perfil, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def converter(tipo, texto):
    if tipo == "numero":
        try:
            n = float(texto.replace(",", "."))
        except ValueError:
            sys.exit(f"'{texto}' não é um número")
        return int(n) if n.is_integer() and "." not in texto else n
    if tipo == "sim_nao":
        t = texto.strip().lower()
        if t in ("true", "sim", "s", "1"):
            return True
        if t in ("false", "não", "nao", "n", "0"):
            return False
        sys.exit("use true ou false")
    if tipo == "lista":
        t = texto.strip()
        if t.startswith("["):
            try:
                return json.loads(t)
            except json.JSONDecodeError as e:
                sys.exit(f"lista em JSON inválido: {e.msg}")
        return [x.strip() for x in t.split(";") if x.strip()]
    return texto


APRENDIZADOS = """# Aprendizados do perfil

As skills leem este arquivo antes de cada peça e acrescentam uma seção quando ela é aprovada ou publicada.

## Regras aprendidas
(erros que custaram retrabalho e a regra que evita repetir)

## O que funcionou
(sugestões, não regras: outro tema pode pedir outra solução)

## Peças
(título, data, modelo, duração, abertura usada, link e métricas depois de alguns dias)
"""


def main():
    ap = argparse.ArgumentParser(description="Perfil das skills de Reels")
    sp = ap.add_subparsers(dest="cmd", required=True)
    for nome in ("checar", "perguntas"):
        s = sp.add_parser(nome)
        s.add_argument("--skill", choices=AMBAS, required=True)
        if nome == "perguntas":
            s.add_argument("--opcionais", action="store_true", help="inclui os campos opcionais vazios")
    s = sp.add_parser("iniciar")
    s.add_argument("--pasta", default=".")
    s = sp.add_parser("gravar")
    s.add_argument("campo")
    s.add_argument("valor")
    sp.add_parser("confirmar")
    sp.add_parser("mostrar")
    a = ap.parse_args()

    if a.cmd == "iniciar":
        pasta = Path(a.pasta).expanduser().resolve()
        pasta.mkdir(parents=True, exist_ok=True)
        p = pasta / NOME
        if p.exists():
            sys.exit(f"{p} já existe. Use 'gravar' para mudar um campo; nada foi alterado.")
        salvar(novo(), p)
        ap_ = pasta / "aprendizados.md"
        if not ap_.exists():
            ap_.write_text(APRENDIZADOS, encoding="utf-8")
        for d in ("backlog", "pecas", "marca"):
            (pasta / d).mkdir(exist_ok=True)
        print(f"criado: {p}\ncriado: {ap_}\nPróximo passo: python perfil.py perguntas --skill roteiro")
        return

    if a.cmd in ("checar", "perguntas") and not achar():
        print(f"ONBOARDING NECESSÁRIO: não há {NOME} nesta pasta nem nas de cima.")
        print("Pergunte onde a pessoa quer guardar o trabalho e rode: python perfil.py iniciar --pasta <pasta>")
        sys.exit(1)

    perfil, p = carregar()
    if a.cmd == "checar":
        faltam, ruins = avaliar(perfil, a.skill)
        for c in faltam:
            print(f"falta  {c[0]}")
        for r in ruins:
            print(f"erro   {r}")
        if faltam or ruins:
            print(f"\nONBOARDING INCOMPLETO em {p}. Veja: python perfil.py perguntas --skill {a.skill}")
            sys.exit(1)
        if not perfil.get("confirmado"):
            print(f"Campos completos, mas a pessoa ainda não confirmou. Mostre o perfil ('mostrar') e rode 'confirmar'.\n{p}")
            sys.exit(1)
        print(f"PERFIL PRONTO: {ler(perfil, 'identidade.nome')} ({ler(perfil, 'identidade.arroba')}) em {p}")
    elif a.cmd == "perguntas":
        faltam, ruins = avaliar(perfil, a.skill)
        if a.opcionais:
            nomes = {c[0] for c in faltam}
            faltam += [c for c in CAMPOS if c[0] not in nomes and (vazio(ler(perfil, c[0])) or ler(perfil, c[0]) == [])]
        for campo, tipo, skills, _, pergunta, porque, exemplo in faltam:
            marca = "" if a.skill in skills else " (opcional)"
            print(f"- {campo}{marca} [{tipo}]\n    pergunta: {pergunta}\n    por quê:  {porque}\n    exemplo:  {exemplo}")
        for r in ruins:
            print(f"- corrigir: {r}")
        if not faltam and not ruins:
            print("Nada falta.")
        padroes = [c for c in CAMPOS if a.skill in c[2] and c[3] not in (None, "", []) and ler(perfil, c[0]) == c[3]]
        if padroes and not perfil.get("confirmado"):
            print("\nPadrões em uso (mostre para a pessoa confirmar ou mudar):")
            for c in padroes:
                print(f"  {c[0]} = {json.dumps(c[3], ensure_ascii=False)}")
    elif a.cmd == "gravar":
        if a.campo not in INDICE:
            sys.exit(f"campo desconhecido: {a.campo}\ncampos: {', '.join(INDICE)}")
        tipo = INDICE[a.campo][1]
        v = converter(tipo, a.valor)
        erro = None if vazio(v) else problema(a.campo, tipo, v)
        if erro:
            sys.exit(erro)
        grupo, chave = a.campo.split(".")
        perfil.setdefault(grupo, {})[chave] = v
        salvar(perfil, p)
        print(f"ok {a.campo} = {json.dumps(v, ensure_ascii=False)}")
    elif a.cmd == "confirmar":
        perfil["confirmado"] = True
        salvar(perfil, p)
        print("perfil confirmado")
    else:
        grupo = None
        for campo, *_ in CAMPOS:
            g, k = campo.split(".")
            if g != grupo:
                print(f"\n{g.upper()}")
                grupo = g
            v = ler(perfil, campo)
            txt = "; ".join(map(str, v)) if isinstance(v, list) else ("sim" if v is True else "não" if v is False else v)
            print(f"  {k.replace('_', ' ')}: {'(vazio)' if vazio(v) or v == [] else txt}")


if __name__ == "__main__":
    main()
