# Orbit — recriação da interface do Discord

Cópia funcional da tela principal do Discord: barra de servidores, lista de
canais, conversa, campo de escrita e lista de membros. Estudo de interface —
sem vínculo com a Discord Inc.

O nome, a marca e os ícones são originais. O que foi copiado é a **estrutura**:
proporções, hierarquia, estados e comportamento. É isso que se aprende
recriando um produto — não o logotipo dele.

---

## Rodar

```bash
python -m http.server 5508 --directory "discord-clone"
```

Ou pelo `.claude/launch.json`, entrada `discord-clone`.

Site estático: HTML, CSS e JavaScript sem dependências e sem build. A única
coisa vinda de fora são duas fontes do Google Fonts.

---

## A decisão central: quatro superfícies, nenhuma borda

O Discord separa as regiões por **profundidade**, não por linha. Do fundo mais
escuro ao mais claro: barra de servidores → lista de canais → conversa. O olho
lê a hierarquia sem que exista uma única borda vertical na tela.

Isso é o oposto do reflexo de quem recria a tela: quase toda cópia por aí
desenha `border-right: 1px solid #444` entre as colunas. A borda funciona, mas
achata as três regiões no mesmo plano — e aí a conversa, que é o conteúdo,
parece só mais uma coluna.

A sombra só aparece onde há sobreposição real: cabeçalho do servidor e barra do
canal projetam sombra sobre o que rola por baixo deles. Nada mais.

---

## Paleta

Escuro é o tema padrão, como no original:

| Papel | Escuro | Claro |
|---|---|---|
| Barra de servidores | `#1e1f22` | `#e3e5e8` |
| Lista de canais | `#2b2d31` | `#f2f3f5` |
| Conversa | `#313338` | `#ffffff` |
| Painel do usuário | `#232428` | `#ebedef` |
| Texto da mensagem | `#dbdee1` | `#2e3338` |

**Marca** `#5865f2` · **Estado**: online `#23a559` · ausente `#f0b232` ·
não perturbe `#f23f43`

O tema claro é escolhido, não invertido: a conversa passa a ser a superfície
**mais clara** das quatro, o que obriga a reordenar as outras três em vez de
trocar o sinal de cada valor.

### Estado não fica só na cor

O ponto de presença tem forma além de cor — cheio (online), com meia-lua
recortada (ausente), com traço no meio (não perturbe) e apenas anel (offline).
Quem não distingue verde de vermelho continua lendo os quatro estados.

Mesma regra no microfone e no fone: silenciado não é "ficou vermelho", é uma
barra diagonal desenhada por cima do ícone.

---

## O que faz a tela parecer o Discord

Cinco detalhes carregam quase todo o reconhecimento:

**1. A pílula da barra de servidores.** A barrinha branca à esquerda do ícone
tem três alturas: 8px quando há mensagem não lida, 20px no hover, 40px no
servidor aberto. É animação de altura, não de opacidade.

**2. O ícone que deixa de ser círculo.** Raio de 24px (círculo perfeito) que vai
a 16px (quadrado arredondado) quando o servidor está aberto ou sob o cursor.

**3. Agrupamento de mensagens.** Mensagens seguidas da mesma pessoa dentro de
7 minutos perdem avatar e cabeçalho e viram uma linha só de texto. O horário
delas existe, mas fica escondido na coluna do avatar até o cursor passar.
Sem isso, a conversa vira uma lista de cartões e a densidade se perde.

**4. A barra de ações que flutua.** Reagir, responder e "mais" aparecem no canto
superior direito da mensagem, ancorados 16px acima dela — invadindo de
propósito o espaço da mensagem anterior.

**5. Menção com faixa lateral.** Mensagem que cita você ganha fundo azulado e
uma faixa de 2px na borda esquerda. Achar a própria menção rolando rápido é o
trabalho desse detalhe.

---

## Funciona de verdade

Não é maquete: o estado é real e as ações alteram os mesmos dados que a tela
lê de volta.

- **Trocar de servidor e canal**, com o último canal de cada servidor lembrado
- **Enviar mensagem** — com `**negrito**`, `*itálico*`, `` `código` ``,
  bloco de código com três crases, citação com `>`, link e menção com `@`
- **Resposta encenada**: quem recebe a mensagem aparece digitando e responde
  poucos segundos depois. Se você trocar de canal no meio, a resposta chega
  como não lida e a barra lateral marca
- **Reagir** — clicar soma e marca com borda; clicar de novo desfaz e some se
  zerar. O seletor de emoji serve tanto para reagir quanto para escrever
- **Responder** a uma mensagem, com o conector curvo e a linha de contexto
- **Editar e apagar** a própria mensagem pelo menu "mais" (editar substitui no
  lugar e marca *(editada)*, não empilha uma nova)
- **Entrar num canal de voz** — painel verde de conexão, seu nome entrando na
  lista sob o canal, botão de desconectar
- **Buscar** na conversa, com os trechos encontrados destacados
- **Não lidas**: contorno claro no canal, ponto na barra de servidores, contador
  vermelho para menções, e a linha vermelha *Novas mensagens* no ponto exato
  onde você parou
- **Silenciar / ensurdecer** (ensurdecer silencia junto, como no original)
- **Recolher categoria** — canal aberto e canal com novidade continuam visíveis
- **Tema claro/escuro**, guardado entre visitas

---

## Acessibilidade

- Toda a interface funciona por teclado; foco visível em tudo que recebe foco
- `Enter` envia, `Shift+Enter` quebra linha, `Esc` cancela resposta ou edição
- Digitar com nada focado joga o texto no campo de mensagem — mas **espaço e
  teclas com um controle focado pertencem ao controle**, senão a navegação por
  teclado quebra
- A conversa é uma região viva (`role="log"`): mensagem que chega é anunciada,
  e a região emudece durante a remontagem para a troca de canal não despejar o
  histórico inteiro no leitor de tela
- Reação é `aria-pressed`, com rótulo que inclui emoji, contagem e se foi você
- Dicas flutuantes são posicionadas fora de qualquer caixa de rolagem, então
  não são cortadas pela barra de servidores
- `prefers-reduced-motion` desliga as transições

---

## Responsivo

| Largura | O que muda |
|---|---|
| acima de 1100px | três colunas mais a lista de membros |
| até 1100px | a lista de membros vira sobreposição |
| até 900px | ações secundárias do cabeçalho somem, busca encolhe |
| até 768px | servidores e canais viram gaveta com menu e fundo escurecido |

---

## Verificado

- Sem erros de console
- Os 34 canais dos 5 servidores e as 4 conversas diretas abrem sem erro
- Nenhum scroll na página: só a conversa rola (a linha do grid é travada em
  `minmax(0, 1fr)` — com linha automática a página inteira é que rolaria)
- Sem scroll horizontal em 1280px nem em 375px
- Gaveta abre e fecha em 375px, sem vazar layout
- Ciclo completo de envio: mensagem entra, indicador de digitação aparece,
  resposta chega e é anunciada
- Reagir com a conversa rolada para cima **não** joga a leitura para o topo
- Editar substitui a mensagem no lugar, sem criar outra
- Espaço num botão focado não rouba o foco para o campo de mensagem
- Troca de tema leva as quatro superfícies junto

---

## Pendente

- Sem backend e sem rede: nada é persistido além da preferência de tema, e um
  recarregamento devolve a conversa ao estado inicial
- As respostas encenadas são roteiro fixo por canal e acabam depois de algumas
  mensagens
- Canal de voz conecta na interface, mas não há áudio: vídeo e tela são
  decorativos
- Vários controles secundários (tópicos, fixadas, caixa de entrada, criar
  servidor) estão desenhados e não levam a lugar nenhum

---

Projeto e desenvolvimento: Luiz Henrique.
