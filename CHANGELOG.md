# Histórico de versões

As versões são do plugin `reels`. O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## Contribuições, 28/12/2026

- Modelo de pull request, e guia de contribuição e formulários também em inglês.
- `verificar_repo.py` roda sozinho em todo pull request, junto com os testes.

## Documentação, 28/12/2026 (idiomas)

- README em inglês, português e espanhol. As skills e o manual continuam em português.

## 0.3.0, 28/12/2026

- **Mudou de nome:** o repositório `claude-skills` agora é `reels-kit`, só deste plugin. Os comandos `/reels:...` continuam iguais.
- **Mudou de lugar:** as skills ficam em `skills/`, e o manual em <https://daniellins.github.io/reels-kit/>.
- **Quem instalou antes** precisa trocar a origem: `claude plugin marketplace remove claude-skills` e depois a instalação do README. O perfil e os vídeos não são afetados.

## 0.2.4, 28/12/2026

Ajustes do primeiro teste completo com gravação real.

- **Novo:** campo `grafia` no plano de edição, para a legenda mostrar "sub-12", "15" e "2 a 1" enquanto a fala continua por extenso.
- **Corrigido:** a legenda some junto com a troca de cena, sem sobrar alguns quadros em cima da cena seguinte.
- **Corrigido:** a capa usa a mesma fonte do vídeo.
- **Mudou:** o relatório não aponta mais como divergência "quinze" e "15", nem "pra" e "para".
- **Mudou:** o onboarding orienta como conduzir o perfil de uma pessoa menor de idade, com o responsável presente.

## Documentação, 28/12/2026

- Repositório público, com página do manual, README por plugin, guia de contribuição e modelos de issue.
- Como usar as skills fora do Claude Code.

## 0.2.3, 28/12/2026

- **Novo:** manual ilustrado para quem nunca usou o Claude Code, com escolha de sistema, botões de copiar e passo a passo de publicação no Instagram, no TikTok e no YouTube.
- **Corrigido:** a pasta `gravacao/` agora é criada junto com o roteiro.

## 0.2.2, 28/12/2026

- **Novo:** manual em texto, da instalação ao vídeo publicado.
- **Mudou:** as skills trabalham só na pasta aberta, sem procurar arquivos em outras pastas do computador.

## 0.2.1, 28/12/2026

- **Mudou:** as cores da marca vêm sempre do perfil, sem valor padrão, com conferência de contraste e prévia.
- **Corrigido:** motions em fundo claro e margem de segurança no topo do vídeo.

## 0.2.0, 27/12/2026

- **Novo:** motions em Remotion, com cenas próprias por vídeo, 2.5D e 3D.
- **Novo:** skill `reels-preparar`, que confere, instala e testa as ferramentas.
- **Novo:** ferramentas opcionais: CapCut, troca de fundo, medição de presença, narração, Pexels e geração de mídia.

## 0.1.0, 27/12/2026

- Primeira versão: `reels-roteiro` e `reels-edicao`, com onboarding do perfil.
