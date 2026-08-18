# Registro de desenvolvimento — Orbit

Como o projeto foi construído: o que foi criado, o que foi decidido, o que
quebrou no caminho e o que foi medido no fim.

O `README.md` responde *o que é e por que se parece com isso*. Este arquivo
responde *como foi feito*.

Data: 17 de agosto de 2026.

---

## 1. Pedido

> "crie uma copia do discord"

Sem mais especificação. Duas leituras possíveis: um chat funcional com backend
e rede, ou uma recriação da interface. A pasta decidiu — os vizinhos
(`sushi-nami`, `pizzaria-capannone`, `dashboard-kiln`) são todos peças de
portfólio estáticas, com README longo justificando decisões de projeto. Este
seguiu o mesmo formato.

---

## 2. Levantamento antes de escrever qualquer linha

Li o que já existia para não inventar convenção nova:

| Onde olhei | O que aprendi |
|---|---|
| `sushi-nami/`, `pizzaria-capannone/`, `dashboard-kiln/` | Estrutura fixa: `index.html` + `css/styles.css` + `js/script.js` + `README.md` |
| `dashboard-kiln/css/styles.css` | Tokens em `:root`, tema por `[data-theme]`, comentários de seção em faixa |
| `dashboard-kiln/js/script.js` | IIFE com `'use strict'`, `var`, comentários em português, zero dependências |
| `dashboard-kiln/README.md` | README explica decisões, tem tabela de paleta, seção "Verificado" e seção "Pendente" |
| `.claude/launch.json` | Cada projeto tem entrada própria; as portas iam até 5507 |

Decisão: seguir tudo isso à risca. Porta livre seguinte: **5508**.

---

## 3. Arquivos criados

| Arquivo | Linhas | O que tem |
|---|---:|---|
| `index.html` | 209 | Esqueleto estático e o sprite de ícones |
| `css/styles.css` | 924 | Tokens, layout, componentes, dois temas, responsivo |
| `js/script.js` | 1373 | Dados, renderização e todas as interações |
| `README.md` | 184 | Documentação de projeto |
| `DESENVOLVIMENTO.md` | — | Este arquivo |

Alterado: `.claude/launch.json` — entrada `discord-clone` na porta 5508.

Nada mais no repositório foi tocado.

---

## 4. Decisões tomadas

### 4.1 Marca própria, estrutura copiada

O produto se chama **Orbit**. Nome, símbolo e ícones são originais; o que foi
recriado é a estrutura — proporções, hierarquia, estados e comportamento.

Motivo prático, não jurídico-defensivo: a parte que ensina alguma coisa ao
recriar um produto é a estrutura. O logotipo é só um arquivo. E uma página com
o nome e a marca de uma empresa real, hospedada em qualquer lugar, deixa de ser
estudo e passa a ser algo que pode enganar alguém.

### 4.2 Ícones de traço, desenhados à mão

O original usa ícones sólidos. Aqui todos são traço de 2px, caixa 24×24, em um
`<symbol>` por ícone dentro de um sprite SVG no topo do `index.html` — 33
símbolos usados via `<use href="#i-...">`.

Só quem precisa de preenchimento (os três pontos do menu, os olhos do emoji)
carrega a classe `.fill`. Assim o conjunto inteiro herda `currentColor` e uma
única regra `.ic` controla espessura, tamanho e junção.

### 4.3 HTML é esqueleto, JS é conteúdo

O `index.html` tem só o que nunca muda: as três colunas, a barra superior, o
compositor e os popovers vazios. Barra de servidores, lista de canais,
mensagens e lista de membros são todas renderizadas pelo JavaScript a partir do
objeto de dados.

Era o caminho obrigatório: trocar de servidor troca canais, membros, cor de
cargo e histórico ao mesmo tempo. Fazer isso com HTML estático significaria
cinco cópias da tela.

### 4.4 Avatar é inicial, não imagem

Sem nenhum arquivo de imagem no projeto. Todo avatar é um círculo colorido com
as iniciais da pessoa, sorteado entre oito cores de identidade. Zero requisição
de rede, zero placeholder cinza, e funciona offline.

### 4.5 As pessoas são declaradas uma vez

Cada pessoa existe uma única vez, com cor, cargo, estado e recado. As mensagens
referenciam **pelo nome**, e a renderização resolve. Consequência: é impossível
o autor de uma mensagem ter cor de cargo diferente da que ele tem na lista de
membros — um erro que aparece em quase toda cópia feita com HTML colado.

---

## 5. Mapa do código

### `js/script.js` — seções, na ordem do arquivo

| Linha | Seção | Responsabilidade |
|---:|---|---|
| 12 | Utilitários | `$`, `el`, `icon`, `esc`, datas em pt-BR, iniciais, `localStorage` protegido |
| 65 | Dados | 5 servidores, 34 canais, 4 conversas diretas, pessoas, emojis |
| 274 | Preparação | Atribui ids, converte "minutos atrás" em data, calcula não lidas |
| 340 | Referências | Nós do DOM e o objeto `state` |
| 382 | Rail | Barra de servidores, pílula, contadores |
| 434 | Sidebar | Categorias, canais, canais de voz, lista de conversas diretas |
| 547 | Topbar | Título, tópico, ícone conforme o tipo de canal |
| 564 | Mensagens | Formatação de texto, agrupamento, divisores, reações, prévia |
| 817 | Membros | Agrupamento por cargo e por presença |
| 859 | Navegação | Trocar servidor/canal/conversa, marcar lido, voz |
| 940 | Envio | Enviar, editar no lugar, resposta encenada, indicador de digitação |
| 1010 | Interações | Reagir, responder, mencionar |
| 1049 | Popovers | Seletor de emoji e menu da mensagem, com posicionamento |
| 1150 | Dicas | Balão único posicionado por JS |
| 1194 | Compositor | Campo que cresce, Enter/Shift+Enter/Esc |
| 1232 | Delegação | Um ouvinte para toda a lista de mensagens |
| 1312 | Tema | Alternância e persistência |
| 1327 | Gaveta | Comportamento estreito |
| 1362 | Arranque | Ordem de inicialização |

### `css/styles.css` — seções

Tokens (7) · Estrutura (173) · Botão de ícone (189) · Rail (231) ·
Barra de canais (295) · Painel de voz e usuário (389) · Avatar (431) ·
Topo (473) · Mensagens (518) · Compositor (731) · Membros (790) ·
Popovers (836) · Scrim (867) · Responsivo (874)

---

## 6. Detalhes que exigiram cuidado

**Agrupamento de mensagens.** Agrupa se: mesmo autor, menos de 7 minutos de
diferença, não é resposta a ninguém e não é mensagem de sistema. Qualquer
divisor no meio (dia, "novas mensagens") zera o encadeamento, senão a primeira
mensagem depois do divisor apareceria sem avatar.

**Dicas flutuantes.** A primeira tentativa foi `::after` com `content:
attr(data-tip)`. Não funciona: a barra de servidores rola, e `overflow-y: auto`
força `overflow-x: hidden`, então a dica saía cortada. Trocado por um único
elemento `.tip` no `<body>`, posicionado por `getBoundingClientRect`, com o
lado escolhido a partir do ancestral (barra de servidores → direita; painel do
usuário e compositor → cima; resto → baixo).

**Região viva.** A lista de mensagens é `role="log"` com `aria-live="polite"`.
Sem cuidado, trocar de canal despejaria o histórico inteiro no leitor de tela.
Solução: a região é emudecida (`aria-live="off"`) durante a remontagem e volta
a `polite` no fim — só o que chega depois é anunciado.

**Ponto de presença.** Quatro estados que não podem depender só de matiz: cheio
(online), meia-lua recortada com `inset box-shadow` (ausente), traço central
(não perturbe), apenas anel (offline).

**Marcar não lidas.** O ponto onde a linha vermelha entra é capturado *antes*
de zerar o contador (`unreadAt = total - naoLidas`), senão a informação se
perderia no mesmo instante em que é necessária.

---

## 7. Problemas encontrados na verificação e corrigidos

Todos apareceram testando, não lendo o código.

### 7.1 A página inteira rolava, não a conversa

**Sintoma.** Medindo os retângulos: `.main` com 1793px de altura numa janela de
720px, e `.app` com altura calculada de 0.

**Causa.** `.app` era `display: grid` com `height: 100dvh`, mas sem
`grid-template-rows`. A linha implícita é `auto` — e linha automática cresce
até o conteúdo. Com a conversa mais alta que a janela, a folga vira negativa, a
linha para em `max-content` e vaza para fora do container.

**Correção.** `grid-template-rows: minmax(0, 1fr)` em `.app`. A linha passa a
valer exatamente a altura da janela, e a rolagem volta para onde devia estar:
dentro do `.scroller`.

**Depois.** rail 72×720 · canais 240×720 · conversa 968×720 · membros 240×672 ·
página sem rolagem em nenhum dos dois eixos.

### 7.2 Barra de espaço roubava o foco dos botões

**Sintoma.** Com um botão focado, apertar espaço movia o foco para o campo de
mensagem — e o botão nunca era acionado.

**Causa.** O atalho "digitar de qualquer lugar cai no campo de mensagem" testava
`e.key.length === 1`, o que inclui `' '`. Espaço em botão focado pertence ao
botão.

**Correção.** Excluído o espaço, e o desvio só acontece quando **nada** está
focado (`activeElement` é o `body` ou o container). Navegação por teclado
preservada, atalho preservado.

### 7.3 "Editar" empilhava uma mensagem nova

**Sintoma.** O menu carregava o texto no compositor, mas enviar criava outra
mensagem. A antiga continuava lá.

**Causa.** A intenção de editar era marcada no objeto da mensagem
(`msg.editing = true`) e nunca lida no envio.

**Correção.** A intenção passou para `state.editing`. No envio, se existir e a
mensagem ainda estiver no canal, o texto é substituído no lugar e marcado
*(editada)*. `Esc` cancela. Trocar de canal também cancela.

### 7.4 Reagir com a conversa rolada para cima jogava a leitura para o topo

**Sintoma.** Lendo mensagem antiga, reagir devolvia a rolagem ao começo.

**Causa.** Reagir remonta a lista inteira, e remontar zera o `scrollTop`.

**Correção.** A posição é guardada antes da remontagem e devolvida depois —
mas só quem já estava no fim continua sendo levado ao fim. Quem estava lendo
mais acima fica onde estava.

---

## 8. Verificação

Feita com o servidor rodando em `localhost:5508`, medindo o DOM e disparando as
interações de verdade.

### Layout — janela de 1280×720

| Região | Posição e tamanho |
|---|---|
| Barra de servidores | x=0, 72×720 |
| Lista de canais | x=72, 240×720 |
| Conversa | x=312, 968×720 |
| Lista de membros | x=1040, 240×672 |
| Barra superior | 48px de altura |
| Painel do usuário | y=668, 52px |

Rolagem da página: **0** nos dois eixos. Rolagem interna da conversa: 1677px de
conteúdo em 604px de janela, aberta já no fim.

### Cobertura

- **34 canais** em 5 servidores + **4 conversas diretas** abertos um a um:
  nenhum erro, todos com título, tópico e histórico corretos
- **Console limpo** em todas as passagens

### Interações testadas

| O que | Resultado |
|---|---|
| Reagir | 👍6 → 👍7, `aria-pressed="true"`; clicar de novo desfaz |
| Trocar de canal | Título, tópico, placeholder e histórico trocam; não lida vira ativa |
| Linha "novas mensagens" | Aparece no ponto certo ao abrir canal com pendência |
| Enviar | Autor, `@menção`, `` `código` `` e `**negrito**` renderizados; campo limpo; rolagem no fim |
| Ciclo completo | Envio → "Bia Nogueira está digitando…" → resposta em ~2,4s → anunciada na região viva |
| Responder | Barra de contexto com o nome certo; `Esc` e o × cancelam |
| Editar | Substitui no lugar, marca *(editada)*, total de mensagens inalterado |
| Buscar | "sticky" → 2 mensagens, 2 trechos destacados; limpar restaura as 3 |
| Recolher categoria | 12 → 10 canais; o canal aberto e os com novidade continuam visíveis |
| Voz | Painel abre com "Pair Programming / Dev Brasil", nome entra na lista, desconectar limpa |
| Tema | Claro: conversa `#ffffff`, canais `#f2f3f5`, servidores `#e3e5e8` · Escuro: `#313338`, `#2b2d31`, `#1e1f22` |
| Lista de membros | Alterna e reordena por cargo: Administração 1 · Moderação 1 · Bots 1 · Colaboradores 2 · Apoiadores 1 · Online 3 · Offline 3 |
| Conversas diretas | Barra lateral troca, lista de membros some, conversa carrega |
| Voltar ao servidor | Último canal lembrado (voltou em `ajuda-css`) |

### Estreito — 375×812

- Barra de servidores e canais fora da tela, conversa ocupando 375px
- Menu abre a gaveta (servidores em x=0, canais em x=72) e o fundo escurece
- Clicar no fundo escurecido fecha
- Sem rolagem horizontal, sem palavra vazando da mensagem

---

## 9. O que ficou de fora, e por quê

- **Backend e rede.** O pedido não mencionou; o formato da pasta é site
  estático. As respostas são roteiro fixo por canal e acabam depois de algumas
  mensagens.
- **Persistência.** Só o tema sobrevive ao recarregamento. Guardar a conversa
  inteira exigiria decidir quando invalidar — trabalho sem retorno numa peça de
  portfólio.
- **Áudio de verdade.** O canal de voz conecta na interface; vídeo e
  compartilhamento de tela são decorativos.
- **Controles secundários.** Tópicos, fixadas, caixa de entrada, criar servidor
  e explorar estão desenhados e anunciam, por leitor de tela, que não levam a
  lugar nenhum.

---

## 10. Como rodar

```bash
python -m http.server 5508 --directory "discord-clone"
```

Ou pelo `.claude/launch.json`, entrada `discord-clone`.

---

Projeto e desenvolvimento: Luiz Henrique.
