---
name: reels-preparar
description: "Prepara o computador para editar Reels: confere cada ferramenta (ffmpeg, Python, Node, Remotion, transcrição, navegador, CapCut, chaves de API), mostra o que está pronto e o que está pendente, instala o que falta com autorização e faz um teste de verdade. Use quando a pessoa pedir para instalar, configurar, preparar ou verificar o ambiente da reels-edicao, perguntar se está tudo pronto ou o que falta, trocar de computador, atualizar a skill, ou quando uma etapa da edição falhar por ferramenta ausente. NÃO use para levantar o perfil da pessoa (o onboarding fica em reels-roteiro e reels-edicao) nem para editar vídeo."
---

# Preparar o computador

`<edicao>` é a pasta da skill `reels-edicao`, vizinha desta: `<pasta deste arquivo>/../reels-edicao`.

## 1. Conferir
```
python3 <edicao>/scripts/ambiente.py            no Windows: py <edicao>\scripts\ambiente.py
```
Mostre o resultado em três grupos, em linguagem comum: **pronto**, **pendente** (impede a edição) e **opcional** (o que ganha se instalar). Não mostre só a saída do script.

## 2. Instalar
1. Pergunte quais opcionais a pessoa quer, com o que cada um faz e o tamanho. Na dúvida, recomende só o essencial: dá para somar depois.

| Opção | Para quê |
|---|---|
| (essencial) | cortar, legendar, motions no Remotion, trilha, capa. Cerca de 2 GB |
| `--fundo` | trocar o fundo da gravação. Mais uns 2 GB |
| `--presenca` | medir olhar, gesto e tom na gravação |
| `--capcut` | abrir a edição como projeto no CapCut |
| `--3d` | pessoas com movimento real nas cenas 3D. Baixa 230 MB, guarda 22 MB |
| `--tudo` | todos acima. Cerca de 5 GB |

2. **Peça autorização** dizendo o que será baixado, o tamanho e que fica em `~/.reels-kit`.
3. Rode `python3 <edicao>/scripts/ambiente.py --instalar [opções]`. Pode levar vários minutos: rode em segundo plano e avise.
4. ffmpeg e Node são programas do sistema. O script mostra o comando: rode só com o "sim" da pessoa, ou peça que ela rode. Depois, repita o passo 3.

Rodar de novo é seguro: o que já existe é aproveitado, e o Remotion é atualizado quando a skill muda de versão.

## 3. Chaves de serviços (opcionais)
Pexels é grátis. ElevenLabs e fal.ai cobram por uso ou por plano. Nada disso é necessário para editar.

A pessoa digita a chave **num terminal dela**, nunca na conversa: `python3 <edicao>/scripts/chaves.py definir PEXELS_API_KEY`. Fica em `~/.reels-kit/chaves.env`, só para o usuário dela. Não abra nem mostre esse arquivo. Se ela colar uma chave na conversa, recomende trocar por outra.

## 4. Testar
`python3 <edicao>/scripts/ambiente.py --testar` desenha uma legenda e dois motions de verdade. "Instalado" sem esse teste não conta como pronto.

Termine com uma frase: pronto para editar, ou o que falta e quem resolve.

## Se falhar
| Sinal | O que fazer |
|---|---|
| download interrompido | rode de novo; rede de empresa pode bloquear `pypi.org`, `npmjs.org` ou `huggingface.co`: tente outra rede |
| navegador do Remotion não baixou | é usado o Chrome ou o Edge do computador; instale o Chrome se não houver |
| motion falha no Linux | faltam bibliotecas do navegador: veja a lista em remotion.dev/docs/miscellaneous/linux-dependencies |
| `ffmpeg` sem legenda (libass) | a versão instalada é reduzida: use a do comando sugerido |
| Python fora de 3.10 a 3.13 | instale o 3.12 ao lado do atual |
