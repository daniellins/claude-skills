# Imagens de apoio e direitos

Isto é orientação prática, não parecer jurídico. Na dúvida, não use, ou peça autorização.

## Buscar
Comece pelo campo `visual.busca` de cada bloco. Dê o `--bloco` para o plano achar o arquivo sozinho.

```
<py> <skill>/scripts/broll.py <peca> buscar "phone camera lens" --bloco causa [--fonte commons|pexels] [--tipo foto|video] [--n 4]
<py> <skill>/scripts/broll.py <peca> pagina <url> --trecho "frase exata" [--trecho "outra"] --credito "Veículo, 10/02/2026" --bloco prova
<py> <skill>/scripts/broll.py <peca> pdf relatorio.pdf --pag 3 --trecho "frase exata" --credito "Instituto, 2026, p. 3" --bloco prova
<py> <skill>/scripts/broll.py <peca> baixar <url> --trecho 01:10-01:18 --licenca "autorizado por ..." --credito "Vídeo: ..." --bloco prova
<py> <skill>/scripts/broll.py <peca> registrar foto.jpg --licenca "foto própria" --credito ""
```

- Busque o **objeto**, não a ideia ("chave de fenda", não "solução"). Em inglês há mais resultado.
- **Olhe cada arquivo** antes de usar. O nome engana. Procure marca d'água, logotipo, rosto de criança e dado pessoal.
- Prefira 1080 de largura ou mais. Vídeo curto é esticado até 2 vezes e depois congela: escolha trecho mais longo que o plano.
- `pagina` e `pdf` guardam a página e a posição do trecho. No vídeo, ela entra inteira, a câmera vai ao trecho e o marca-texto passa na palavra falada (`grifosEm` no plano). É a melhor prova para notícia, pesquisa, lei e contrato: **se a fala cita, mostre.**
- Mais de um trecho da mesma página: repita `--trecho`, na ordem da fala, e dê uma âncora para cada um. Escolha o pedaço que prova o que é dito, com as palavras próximas da fala. Página em outro idioma: grife o original e ponha a tradução curta de cada trecho em `traducoes`, na mesma ordem dos grifos, com `[destaque]`. Traduza o que está escrito, sem melhorar.
- A pessoa mandou o print pronto? `registrar print.png --caixa x0,y0,x1,y1`, em pixels da imagem, uma `--caixa` por linha de texto.
- Faltou imagem? Peça à pessoa um vídeo de 5 segundos do celular. Quase sempre é melhor que banco.

## O que pode

| Origem | Pode | Cuidado |
|---|---|---|
| Própria | sim | pessoas que aparecem precisam ter autorizado |
| Domínio público, CC0 | sim | dê o crédito mesmo assim |
| CC BY, CC BY-SA | sim, com crédito na tela e no post | BY-SA pode exigir a mesma licença no material derivado; prefira BY |
| CC com NC ou ND | não em perfil que vende ou anuncia (NC); não se for recortar (ND) | |
| Pexels | sim | não sugira que a pessoa da foto apoia algo |
| Imprensa, trailer, site oficial | só trecho curto, para comentar ou provar o que se diz, com crédito | nada de usar como enfeite; sem o áudio original |
| Outro criador | só com autorização | crédito não é autorização |
| Música comercial | não | a trilha padrão é composta pela skill |

- `montar.py` recusa arquivo sem registro e põe o crédito na tela. Repita os créditos na legenda do post.
- Não contorne login, bloqueio ou verificação humana de site. Peça o arquivo ou troque a imagem.
- No print, nada de anúncio, banner de cookies, logotipo grande ou nome de terceiros sem relação.
- Logotipo de marca na tela pode parecer parceria. Evite, ou deixe claro que não há.

## Mídia gerada por IA
Última opção, para o que não dá para filmar nem achar. Nunca é a base do vídeo.

```
<py> <skill>/scripts/gerar.py <peca> imagem "<descrição>" --bloco causa --via codex            usa o plano do ChatGPT da pessoa
<py> <skill>/scripts/gerar.py <peca> imagem "<descrição>" --bloco causa --via fal --pago-ok
<py> <skill>/scripts/gerar.py <peca> video "<movimento>" --imagem broll/causa.png --bloco causa --pago-ok
<py> <skill>/scripts/gerar.py <peca> trilha "<clima, instrumentos>" --seg 45 --pago-ok
```

- **Diga o custo e espere a autorização** antes de cada `--pago-ok`. Combine um teto por vídeo.
- O pedido é enviado ao serviço: nada de dado pessoal, nome de cliente ou foto de terceiro.
- Nunca gere pessoa real nem cena que pareça registro de um fato. Imagem realista leva aviso no post.
- Para recorte em motion, peça fundo liso e um objeto só. Olhe mãos, texto e proporção antes de usar.
