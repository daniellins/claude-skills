"""Onboarding e roteiro: só biblioteca padrão, roda em segundos."""
import copy
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
SK = RAIZ / "skills" / "reels-roteiro"
PERFIL, ROTEIRO = SK / "scripts" / "perfil.py", SK / "scripts" / "roteiro.py"
EXEMPLO = json.loads((SK / "assets" / "exemplo" / "roteiro.json").read_text(encoding="utf-8"))
RESPOSTAS = {
    "identidade.nome": "Ana Exemplo", "identidade.arroba": "@perfil_exemplo", "identidade.autoridade": "12 anos filmando com celular",
    "objetivo.principal": "alcance", "objetivo.meta": "3 pedidos por semana", "publico.quem": "Dona de confeitaria", "publico.nivel": "iniciante",
    "publico.dores": '["vídeo escuro", "travo na câmera", "sem ideia"]', "conteudo.nicho": "vídeo com celular", "conteudo.pilares": '["luz", "áudio", "roteiro"]',
    "conteudo.diferencial": "sem comprar nada", "voz.tom": "amiga no balcão", "producao.gravacao": "celular na frontal",
    "marca.cor_fundo": "#0F2A43", "marca.cor_texto": "#FFFFFF", "marca.cor_destaque": "#FF6B4A", "marca.cor_texto_destaque": "#0F2A43", "regras.escrita": '["sem travessão"]', "conteudo.proibidos": '["política"]'}


class Base(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.d = Path(t.name)

    def roda(self, *a):
        amb = {k: v for k, v in os.environ.items() if k != "REELS_PERFIL"}
        r = subprocess.run([sys.executable, *map(str, a)], cwd=self.d, capture_output=True, text=True, encoding="utf-8", env={**amb, "PYTHONIOENCODING": "utf-8"})
        return r.returncode, r.stdout + r.stderr

    def preencher(self, pular=()):
        self.roda(PERFIL, "iniciar", "--pasta", ".")
        for k, v in RESPOSTAS.items():
            if k not in pular:
                c, s = self.roda(PERFIL, "gravar", k, v)
                self.assertEqual(c, 0, s)


class Onboarding(Base):
    def test_bloqueia_sem_perfil_nas_duas_skills(self):
        for s in ("roteiro", "edicao"):
            c, saida = self.roda(PERFIL, "checar", "--skill", s)
            self.assertEqual(c, 1)
            self.assertIn("ONBOARDING", saida)

    def test_bloqueia_com_campo_faltando(self):
        self.preencher(pular=("publico.quem",))
        c, s = self.roda(PERFIL, "checar", "--skill", "roteiro")
        self.assertEqual(c, 1)
        self.assertIn("publico.quem", s)

    def test_so_libera_depois_da_confirmacao(self):
        self.preencher()
        self.assertEqual(self.roda(PERFIL, "checar", "--skill", "roteiro")[0], 1)
        self.assertEqual(self.roda(PERFIL, "confirmar")[0], 0)
        for s in ("roteiro", "edicao"):
            self.assertEqual(self.roda(PERFIL, "checar", "--skill", s)[0], 0)

    def test_recusa_valor_invalido(self):
        self.roda(PERFIL, "iniciar", "--pasta", ".")
        for campo, valor in (("marca.cor_destaque", "amarelo"), ("objetivo.principal", "fama"), ("campo.inexistente", "x")):
            self.assertNotEqual(self.roda(PERFIL, "gravar", campo, valor)[0], 0, campo)

    def test_estilo_de_animacao_e_opcional(self):
        self.preencher()
        self.roda(PERFIL, "confirmar")
        arq = self.d / "reels-perfil.json"
        perfil = json.loads(arq.read_text(encoding="utf-8"))
        self.assertEqual(perfil["producao"]["animacao"], "perguntar")
        del perfil["producao"]["animacao"]                      # perfil criado antes de o campo existir
        arq.write_text(json.dumps(perfil), encoding="utf-8")
        self.assertEqual(self.roda(PERFIL, "checar", "--skill", "edicao")[0], 0)
        for estilo in ("padrao", "3d-simples", "3d-premium", "perguntar"):
            self.assertEqual(self.roda(PERFIL, "gravar", "producao.animacao", estilo)[0], 0, estilo)
        self.assertNotEqual(self.roda(PERFIL, "gravar", "producao.animacao", "4d")[0], 0)

    def test_perfil_py_igual_nas_duas_skills(self):
        self.assertEqual(PERFIL.read_bytes(), (RAIZ / "skills" / "reels-edicao" / "scripts" / "perfil.py").read_bytes())

    def test_edicao_exige_as_quatro_cores(self):
        cores = [k for k in RESPOSTAS if k.startswith("marca.cor_")]
        self.assertEqual(len(cores), 4)
        self.preencher(pular=cores)
        self.roda(PERFIL, "confirmar")
        c, s = self.roda(PERFIL, "checar", "--skill", "edicao")
        self.assertEqual(c, 1)
        for k in cores:
            self.assertIn(f"falta  {k}", s)

    def test_recusa_cores_sem_contraste(self):
        self.preencher()
        self.roda(PERFIL, "confirmar")
        self.roda(PERFIL, "gravar", "marca.cor_texto", "#20405F")
        c, s = self.roda(PERFIL, "checar", "--skill", "edicao")
        self.assertEqual(c, 1)
        self.assertIn("contraste", s)

    def test_iniciar_nao_apaga_perfil(self):
        self.preencher()
        antes = (self.d / "reels-perfil.json").read_bytes()
        self.roda(PERFIL, "iniciar", "--pasta", ".")
        self.assertEqual(antes, (self.d / "reels-perfil.json").read_bytes())


class Roteiro(Base):
    def setUp(self):
        super().setUp()
        self.preencher()
        self.roda(PERFIL, "confirmar")

    def confere(self, muda=lambda r: None, cmd="conferir"):
        r = copy.deepcopy(EXEMPLO)
        muda(r)
        p = self.d / "pecas" / "x"
        p.mkdir(parents=True, exist_ok=True)
        (p / "roteiro.json").write_text(json.dumps(r, ensure_ascii=False), encoding="utf-8")
        return self.roda(ROTEIRO, cmd, p / "roteiro.json")

    def test_exemplo_passa_e_exporta(self):
        c, s = self.confere(cmd="exportar")
        self.assertEqual(c, 0, s)
        for n in ("roteiro.md", "teleprompter.txt", "guia-de-gravacao.md", "legenda.txt"):
            self.assertTrue((self.d / "pecas" / "x" / n).stat().st_size > 50, n)
        self.assertTrue((self.d / "pecas" / "x" / "gravacao").is_dir())

    def test_modelo_vazio_reprova(self):
        self.roda(ROTEIRO, "novo", "pecas/y")
        self.assertEqual(self.roda(ROTEIRO, "conferir", "pecas/y/roteiro.json")[0], 1)

    def test_reprova_erros(self):
        def fala(t):
            return lambda r: r["blocos"][0].update(fala=t)
        casos = {"saudação": fala("Oi, gente, tudo bem?"), "travessão": fala("A lente \u2014 suja."), "nunca diz": fala("Isso muda tudo na gravação."),
                 "proibido": fala("A política do seu bairro."), "teto": fala("palavra " * 400), "estado": lambda r: r["blocos"][1].update(estado="Z"),
                 "fonte sem data": lambda r: r.update(fontes=[dict(fato="x", fonte="y", data="", url="z")]),
                 "ids": lambda r: r["blocos"][1].update(id="gancho"), "título longo": lambda r: r.update(gancho_tela=["um dois três quatro cinco", "seis sete oito nove"])}
        for nome, m in casos.items():
            with self.subTest(nome):
                self.assertEqual(self.confere(m)[0], 1)


class Legenda(unittest.TestCase):
    def test_grafia_troca_o_texto_e_mantem_o_tempo(self):
        sys.path.insert(0, str(SK.parent / "reels-edicao" / "scripts"))
        self.addCleanup(sys.path.pop, 0)
        from comum import grafar
        pal = [dict(p=x, ini=i, fim=i + 0.5) for i, x in enumerate("Final sub-doze. Dois a um, e um abraço".split())]
        r = grafar(pal, {"sub-doze": "sub-12", "dois a um": "2 a 1"})
        self.assertEqual([w["p"] for w in r], ["Final", "sub-12.", "2 a 1,", "e", "um", "abraço"])
        self.assertEqual((r[2]["ini"], r[2]["fim"]), (2, 4.5))
        self.assertEqual(grafar(pal, None), pal)


class Composicao(unittest.TestCase):
    """Os avisos perguntam; nenhum obriga uma forma"""
    def setUp(self):
        sys.path.insert(0, str(SK.parent / "reels-edicao" / "scripts"))
        self.addCleanup(sys.path.pop, 0)
        from composicao import ler
        self.ler = lambda ps, **k: ler([dict(bloco="x", q0=a * 30, q1=b * 30, **p) for a, b, p in ps], 30, **k)

    def test_so_texto_pergunta_e_mistura_passa(self):
        texto = dict(estado="C", fonte=dict(tipo="cena", cena="lista"))
        acao = dict(estado="C", fonte=dict(tipo="cena", tsx="cenas/a.tsx"))
        doc = dict(estado="B", fonte=dict(tipo="documento", arquivo="broll/a.png"))
        fonte = [dict(url="https://exemplo.org")]
        self.assertEqual(len(self.ler([(0, 5, dict(estado="A")), (5, 20, texto)], fontes=fonte)[1]), 3)
        resumo, avisos = self.ler([(0, 5, dict(estado="A")), (5, 12, acao), (12, 16, doc), (16, 20, texto)], fontes=fonte)
        self.assertEqual(avisos, [])
        self.assertIn("documento 4 s", resumo)
        self.assertIn("rosto cheio 5 s, tela dividida 4 s, imagem cheia 11 s", resumo)

    def test_video_so_de_rosto_curto_nao_reclama(self):
        self.assertEqual(self.ler([(0, 14, dict(estado="A"))])[1], [])


try:
    import numpy as np
    import scipy  # noqa: F401
except ImportError:
    np = None


@unittest.skipUnless(np, "precisa do Python da skill de edição (numpy e scipy)")
class Som(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        sys.path.insert(0, str(RAIZ / "skills" / "reels-edicao" / "scripts"))
        import cortar
        import verificar
        cls.cortar, cls.verificar = cortar, verificar

    def audio(self, niveis):
        """nível por trecho: [(segundos, dB)]"""
        a = self.cortar.Audio.__new__(self.cortar.Audio)
        a.e = np.concatenate([np.full(round(s * 100), float(db)) for s, db in niveis])
        a.lim, a.dur = -50, len(a.e) / 100
        return a

    def test_palavra_colada_nao_entra_no_corte(self):
        a = self.audio([(1, -70), (0.6, -15), (0.04, -35), (1, -15), (1, -70)])   # "que" até 1,60 e "um" a partir de 1,64
        self.assertAlmostEqual(a.inicio(1.66, 1.58), 1.62, delta=0.025)
        self.assertAlmostEqual(a.fim(1.58, 1.66), 1.62, delta=0.025)

    def test_palavra_curta_anterior_nao_entra_mesmo_com_silencio_antes_dela(self):
        a = self.audio([(1, -70), (0.15, -15), (0.04, -35), (1, -15)])
        self.assertGreater(a.inicio(1.2, 1.15), 1.1)

    def test_com_silencio_guarda_a_folga(self):
        a = self.audio([(1, -70), (1, -15), (1, -70)])
        self.assertAlmostEqual(a.inicio(1.02), 0.92, delta=0.03)
        self.assertAlmostEqual(a.fim(1.98), 2.10, delta=0.03)

    def test_sincronia_nao_se_engana_com_fala_alta_ao_lado(self):
        r = np.random.default_rng(1)
        y = r.normal(0, 1, 40000).astype(np.float32)
        y[:20000] *= 0.05
        s = 11500
        self.assertEqual(self.verificar.atraso(y[s - 3200:s + 11200], y[s:s + 8000]), 3200)

    def test_sobra_antes_da_primeira_palavra(self):
        f = self.verificar.sobra_no_comeco
        self.assertEqual(f(["que", "o", "café", "coado"], ["O", "café", "coado"]), "que")
        self.assertEqual(f(["O", "café", "coado"], ["O", "café", "coado"]), "")
        self.assertEqual(f(["Ao", "café", "coado"], ["O", "café", "coado"]), "")   # erro de reconhecimento não é sobra


class Repositorio(unittest.TestCase):
    def test_verificador(self):
        r = subprocess.run([sys.executable, RAIZ / "ferramentas" / "verificar_repo.py"], capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


if __name__ == "__main__":
    unittest.main()
