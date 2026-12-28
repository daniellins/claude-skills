# Pesquisa e pauta

## Sumário
1. Radar
2. Triagem (nota de 0 a 20)
3. Verificação na origem
4. Teste de força
5. Backlog e mistura da semana

## 1. Radar

Comece por `conteudo.fontes` e `conteudo.pilares` do perfil. Faça uma busca por camada, todas juntas:

| Camada | Onde | Para quê |
|---|---|---|
| Origem | sala de imprensa das marcas do nicho, órgãos públicos, artigos científicos, pesquisas com metodologia, quem fez a coisa | ter o número certo e chegar cedo |
| Agregador do nicho | portais e newsletters especializados | ver o que está ganhando força e voltar à origem |
| Fora do eixo | imprensa de outros países e regiões | pauta que ainda não circulou em português |
| Público | comentários e mensagens recebidos, perguntas repetidas, avaliações, fóruns, sugestões da busca | dor nas palavras da pessoa |
| Experiência própria | atendimentos, erros, bastidores e testes de quem grava | o que ninguém mais pode contar |

- As duas últimas camadas valem tanto quanto notícia. Para quem ensina ou vende serviço, costumam ser a melhor fonte.
- Vídeos que foram bem no nicho mostram **estrutura**: que tipo de gancho, quando vem a resposta, para quem se envia. Compare cada um com a mediana do próprio perfil dele, não com o número absoluto. Não copie texto.
- **Conectores, se a pessoa já tiver:** Apify (dados públicos de perfis e vídeos), Windsor.ai (métricas da conta dela), Canva ou Figma (marca e capa), ManyChat ou parecido (resposta por palavra-chave). São opcionais e usam a conta dela; peça autorização antes de consulta que gaste crédito.
- Tenha uma lista de datas do nicho (feiras, prazos legais, sazonalidade) e prepare a pauta na véspera.

## 2. Triagem (0, 1 ou 2 em cada critério)

| Critério | 0 | 1 | 2 |
|---|---|---|---|
| Dor ou desejo do público do perfil | não toca | indireto | está em `publico.dores` ou nos comentários |
| Concretude | abstrato | parcial | objeto, pessoa ou cena que dá para filmar |
| Número, preço ou escala que surpreende | não | sim | sim, e traduzível para o dia a dia |
| Tensão | nenhuma | leve | contraste, disputa, mito ou mistério real |
| Frescor | velho, sem fato novo | de 8 a 30 dias, ou tema permanente | até 7 dias, ou data próxima |
| Fonte | nenhuma | secundária confiável | primária com data, ou experiência própria |
| Leitura que só esta pessoa dá | nenhuma | genérica | específica, ligada a `identidade.autoridade` |
| "Eu mandaria para quem?" | ninguém | genérico | uma pessoa específica |
| Imagem possível | nenhuma | foto | vídeo real, documento ou demonstração |
| Serve ao objetivo do perfil | não | em parte | diretamente |

- **Fonte com nota 0 elimina.** Abaixo de 12, só entra se fizer parte de uma série ou tiver data marcada.
- **Também elimina:** assunto proibido no perfil, pauta reciclada sem nada novo e tema que exija vender o que a pessoa não quer vender.
- A nota ordena, não decide. Se a melhor nota não empolga a pessoa, pergunte por quê.

## 3. Verificação na origem

1. Do portal, siga o link até quem disse primeiro (comunicado, artigo, órgão, entrevista). **Abra a página.** O resumo da busca erra datas e números.
2. Anote fato, fonte, data e URL em `fontes`.
3. Confira cada número na origem. Preço e contagem envelhecem: atualize e date.
4. Procure a palavra exata. Se a fonte não diz "primeiro", "maior" ou "comprovado", você também não diz.
5. Diga o estágio certo: anúncio, protótipo, pré-venda ou à venda; estudo revisado ou versão preliminar; teste ou uso real.
6. Converta moeda com a cotação oficial do dia (`python3 <skill>/scripts/ptax.py 395 449 --data 2026-03-10` consulta o Banco Central) e diga a data ("cerca de R$ 2.300, cotação de 19/11, sem impostos").
7. Só achou fonte secundária? O gancho fica **provisório** até você ler a origem.
8. Não fechou? Vai para `nao_verificado`, fora da fala.

Página com login, bloqueio ou verificação humana: não contorne. Peça à pessoa um print ou use outra fonte.

## 4. Teste de força

Antes de escrever, responda: **a versão correta segura a atenção sem o exagero?** Se a história só funcionava por causa de um fato errado, avise e recomende trocar. Pauta fraca não se salva com reescrita.

Depois complete a frase: "Eu mandaria este vídeo para ___ porque ___". Não completou, mude o ângulo.

## 5. Backlog e mistura da semana

Guarde em `backlog/AAAA-sNN.md` (semana ISO). Tabela no topo: pauta, modelo, nota, prazo e situação (ideia, verificada, roteirizada, gravada, publicada). Para cada uma: gancho, fonte com data, ângulo próprio, para quem se envia, imagem disponível. No fim, as eliminadas e o motivo, para não reavaliar a mesma pauta.

Com `formato.por_semana` vídeos, varie a função:

| Função | Modelos que costumam servir |
|---|---|
| Alcance (gente nova) | 1, 2, 4 |
| Envio e salvamento | 5, 6, 9 |
| Autoridade e conversa | 3, 7, 8 |

- No máximo 1 peça de crítica ou desmistificação por semana. As outras informam, mostram ou ajudam.
- Nenhuma candidata boa para uma função? Diga isso, não force.
- A pessoa aprova a lista antes de qualquer roteiro.
