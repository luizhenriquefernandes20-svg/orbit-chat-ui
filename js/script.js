/* ==========================================================================
   Orbit — chat em comunidade
   Sem backend. Todo o estado vive nesta página: trocar de canal, enviar,
   reagir e responder alteram os mesmos objetos que a tela lê de volta.
   ========================================================================== */

(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --------------------------------------------------------------- Utilitários */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }
  function icon(id, cls) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#i-' + id);
    svg.appendChild(use);
    return svg;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ago(min) { return new Date(Date.now() - min * 60000); }
  function sameDay(a, b) { return a.toDateString() === b.toDateString(); }

  var hhmm = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });
  var longDate = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

  function dayLabel(d) {
    var now = new Date();
    if (sameDay(d, now)) return 'Hoje';
    if (sameDay(d, new Date(now.getTime() - 864e5))) return 'Ontem';
    return longDate.format(d);
  }
  function stamp(d) {
    var now = new Date();
    if (sameDay(d, now)) return 'Hoje às ' + hhmm.format(d);
    if (sameDay(d, new Date(now.getTime() - 864e5))) return 'Ontem às ' + hhmm.format(d);
    return longDate.format(d) + ' às ' + hhmm.format(d);
  }
  function initials(name) {
    var parts = name.replace(/[^\wÀ-ú ]/g, '').split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* modo privado */ } }
  };

  /* -------------------------------------------------------------------- Dados */

  var ME = { name: 'luizhenrique', color: 6, role: '', status: 'online' };

  /* Pessoas são declaradas uma vez e referenciadas por nome nas mensagens:
     assim cargo, cor e estado nunca divergem entre a conversa e a lista. */
  function person(name, color, role, status, note, bot) {
    return { name: name, color: color, role: role || '', status: status || 'offline', note: note || '', bot: !!bot, initials: initials(name) };
  }

  var GUILDS = [
    {
      id: 'devbr', name: 'Dev Brasil', short: 'DB', color: 1,
      members: [
        person('Camila Reis', 4, 'admin', 'online', 'Editando VS Code'),
        person('Rafa Tanaka', 5, 'mod', 'online', 'Revisando PR #482'),
        person('Orbit', 1, 'bot', 'online', '', true),
        person('Bia Nogueira', 2, 'dev', 'idle', 'Ausente'),
        person('Léo Furtado', 3, 'dev', 'dnd', 'Foco até as 18h'),
        person('Marina Alves', 6, 'vip', 'online', 'Ouvindo lo-fi'),
        person('Diego Prado', 7, '', 'online'),
        person('Sofia Lima', 8, '', 'online'),
        person('Tiago Nunes', 5, '', 'idle'),
        person('Ana Beatriz', 3, '', 'offline'),
        person('Pedro Rocha', 2, '', 'offline'),
        person('Vitor Hugo', 4, '', 'offline')
      ],
      cats: [
        {
          name: 'Boas-vindas', channels: [
            { id: 'regras', name: 'regras', lock: true, topic: 'Leia antes de participar. Vale para todos os canais.', msgs: [
              { a: 'Camila Reis', t: 14400, text: '**1.** Respeito acima de tudo — sem ataque pessoal, sem preconceito.\n**2.** Pergunta técnica vai no canal de ajuda certo.\n**3.** Vaga só em #vagas, com faixa salarial e modelo de contratação.\n**4.** Divulgação de projeto próprio: uma vez por semana, em #off-topic.', reactions: [{ e: '👍', n: 42 }, { e: '❤️', n: 17 }] }
            ] },
            { id: 'avisos', name: 'avisos', topic: 'Comunicados da moderação.', msgs: [
              { a: 'Rafa Tanaka', t: 2880, text: 'Encontro mensal marcado: quinta, 20h, no canal de voz Lounge. Tema é *migração de bundler sem parar a esteira de deploy*.', reactions: [{ e: '🎉', n: 23 }, { e: '👀', n: 8 }] },
              { a: 'Orbit', t: 1500, text: 'Lembrete automático: o encontro começa em 2 dias. Reaja com 🔔 para receber aviso 15 minutos antes.', reactions: [{ e: '🔔', n: 31, me: true }] }
            ] }
          ]
        },
        {
          name: 'Geral', channels: [
            { id: 'geral', name: 'geral', topic: 'Conversa livre sobre desenvolvimento. Dúvida específica vai nos canais de ajuda.', msgs: [
              { sys: 'join', a: 'Sofia Lima', t: 1580 },
              { a: 'Diego Prado', t: 1560, text: 'bom dia, gente. alguém já colocou container queries em produção ou ainda é cedo?' },
              { a: 'Camila Reis', t: 1552, text: 'Aqui já está em produção desde março. O suporte hoje é o mesmo de flexbox na prática, o que trava é build antigo com autoprefixer velho.', reactions: [{ e: '👍', n: 6 }] },
              { a: 'Camila Reis', t: 1551, text: 'O que eu faria: começa por um componente só, de preferência um card que aparece em três larguras diferentes. Dá para medir o ganho antes de espalhar.' },
              { a: 'Bia Nogueira', t: 1544, text: 'concordo. e por favor não misture com media query no mesmo componente, vira dois sistemas de layout brigando pelo mesmo elemento' },
              { a: 'Léo Furtado', t: 900, text: 'gente, esse trecho tá me deixando maluco:\n```\n.card { container-type: inline-size; }\n@container (min-width: 400px) {\n  .card__title { font-size: 1.5rem; }\n}\n```\no título não muda de tamanho nunca. o que eu tô esquecendo?' },
              { a: 'Rafa Tanaka', t: 896, text: 'O container não pode ser o próprio elemento que você consulta pelo mesmo seletor. `.card` vira o container, então a regra tem que valer para um **filho** dele — e `.card__title` precisa estar dentro de `.card` no HTML, não ser irmão.', reply: { a: 'Léo Furtado', text: 'gente, esse trecho tá me deixando maluco:' }, reactions: [{ e: '🙏', n: 3 }, { e: '💡', n: 5 }] },
              { a: 'Léo Furtado', t: 890, text: 'era exatamente isso. o título tava fora da div. obrigado 🙏', reactions: [{ e: '😂', n: 4 }] },
              { a: 'Marina Alves', t: 300, text: 'compartilhando uma leitura boa sobre o assunto, achei ontem: https://web.dev/container-queries', embed: { site: 'web.dev', title: 'Container queries na prática', desc: 'Quando o componente decide o próprio layout a partir do espaço que recebeu, e não do tamanho da janela.' } },
              { a: 'Orbit', t: 240, text: 'Resumo do dia em **#geral**: 24 mensagens, 6 pessoas, assunto dominante `container queries`.', reactions: [{ e: '🤖', n: 2 }] },
              { a: 'Camila Reis', t: 12, text: '@luizhenrique dá uma olhada no card do portfólio quando puder — acho que ele é o candidato perfeito para o primeiro container query de vocês.', mentionsMe: true }
            ], replies: [
              { a: 'Camila Reis', text: 'boa, faz sentido. manda o print quando tiver rodando 👀' },
              { a: 'Rafa Tanaka', text: 'se der ruim no Safari antigo me chama que eu já apanhei bastante disso' },
              { a: 'Bia Nogueira', text: 'anotado aqui. depois eu levo pro canal de ajuda pra não perder' }
            ] },
            { id: 'apresentacoes', name: 'apresentações', topic: 'Chegou agora? Conta quem é você e o que está construindo.', msgs: [
              { a: 'Sofia Lima', t: 1575, text: 'Oi! Sou Sofia, back-end há 4 anos, migrando pra full-stack. Entrei aqui pra parar de aprender front sozinha no YouTube 😅', reactions: [{ e: '👋', n: 14 }, { e: '🔥', n: 5 }] },
              { a: 'Marina Alves', t: 1570, text: 'bem-vinda, Sofia! qualquer dúvida de CSS pode jogar em #ajuda-css que a galera responde rápido' }
            ], replies: [{ a: 'Sofia Lima', text: 'obrigada pelas boas-vindas! já tô no #ajuda-css hehe' }] },
            { id: 'vagas', name: 'vagas', topic: 'Só vaga real, com faixa salarial e modelo de contratação. Sem "envie seu currículo".', msgs: [
              { a: 'Tiago Nunes', t: 4300, text: '**Front-end pleno** — remoto Brasil, CLT, R$ 9.000 a R$ 12.000.\nStack: React, TypeScript, testes em Vitest. Time de 6 pessoas, produto próprio.\nInteressados, me chamem no direct.', reactions: [{ e: '🚀', n: 11 }] }
            ] },
            { id: 'off-topic', name: 'off-topic', topic: 'Qualquer coisa que não seja código.', msgs: [
              { a: 'Diego Prado', t: 620, text: 'café ou chá pra virar a madrugada? preciso de argumentos técnicos', reactions: [{ e: '☕', n: 9 }, { e: '🍵', n: 4 }] },
              { a: 'Bia Nogueira', t: 610, text: 'dormir. essa é a resposta técnica.', reactions: [{ e: '💯', n: 15 }, { e: '😂', n: 7 }] }
            ], replies: [{ a: 'Diego Prado', text: 'não era a resposta que eu queria mas é a que eu precisava 😔' }] }
          ]
        },
        {
          name: 'Ajuda', channels: [
            { id: 'ajuda-js', name: 'ajuda-js', topic: 'Dúvidas de JavaScript e TypeScript. Traga o código, não só a descrição.', msgs: [
              { a: 'Pedro Rocha', t: 3000, text: 'alguém sabe por que `[1,2,3].map(parseInt)` devolve `[1, NaN, NaN]`?' },
              { a: 'Rafa Tanaka', t: 2995, text: '`map` passa três argumentos: valor, índice e array. O `parseInt` lê o segundo como base numérica. Então você pediu `parseInt("2", 1)` e `parseInt("3", 2)`, que são inválidos.\nCorreção: `[1,2,3].map(Number)` ou `[1,2,3].map(function (v) { return parseInt(v, 10); })`', reactions: [{ e: '🤯', n: 12 }, { e: '🙏', n: 6 }] }
            ], replies: [{ a: 'Rafa Tanaka', text: 'manda o erro completo do console que fica mais fácil' }] },
            { id: 'ajuda-css', name: 'ajuda-css', topic: 'Layout, cascata, especificidade e as três horas perdidas com um z-index.', msgs: [
              { a: 'Sofia Lima', t: 180, text: 'meu `position: sticky` simplesmente não gruda. já coloquei `top: 0`, já conferi mil vezes' },
              { a: 'Bia Nogueira', t: 176, text: 'Na quase totalidade dos casos é um ancestral com `overflow: hidden` ou `overflow: auto`. Sticky para de funcionar dentro de qualquer caixa de rolagem que não seja a que você espera.', reactions: [{ e: '🎯', n: 8 }] },
              { a: 'Sofia Lima', t: 170, text: 'ERA ISSO. um `overflow: hidden` três níveis acima que eu nem lembrava de ter escrito 🫠' }
            ], replies: [{ a: 'Bia Nogueira', text: 'clássico. eu perdi uma tarde inteira nesse mesmo detalhe ano passado' }] },
            { id: 'ajuda-carreira', name: 'ajuda-carreira', topic: 'Transição, entrevista, portfólio e negociação.', msgs: [] }
          ]
        },
        {
          name: 'Voz', channels: [
            { id: 'v-lounge', name: 'Lounge', type: 'voice', connected: ['Marina Alves', 'Diego Prado'] },
            { id: 'v-pair', name: 'Pair Programming', type: 'voice', connected: ['Rafa Tanaka'] },
            { id: 'v-foco', name: 'Foco', type: 'voice', connected: [] }
          ]
        }
      ]
    },

    {
      id: 'aurora', name: 'Aurora Studio', short: 'AS', color: 5,
      members: [
        person('Helena Braga', 5, 'admin', 'online', 'Figma'),
        person('Caio Sartori', 7, 'dev', 'online'),
        person('Nina Prado', 6, '', 'idle'),
        person('Otávio Mendes', 8, '', 'dnd', 'Em call com cliente'),
        person('Lara Campos', 4, '', 'offline')
      ],
      cats: [
        {
          name: 'Projetos', channels: [
            { id: 'briefing', name: 'briefing', topic: 'Entrada de demanda. Um projeto por linha de assunto.', msgs: [
              { a: 'Helena Braga', t: 2000, text: 'Chegou o briefing da pizzaria. Três páginas, cardápio dinâmico e pedido pelo WhatsApp. Prazo apertado: duas semanas.', reactions: [{ e: '🍕', n: 6 }, { e: '⏳', n: 3 }] },
              { a: 'Caio Sartori', t: 1990, text: 'duas semanas dá, desde que o cardápio venha em planilha e não em foto de papel 🙏' }
            ], replies: [{ a: 'Helena Braga', text: 'vou pedir a planilha hoje ainda. sem ela nem começamos.' }] },
            { id: 'referencias', name: 'referências', topic: 'Só imagem e link. Discussão vai em #briefing.', msgs: [
              { a: 'Nina Prado', t: 800, text: 'referência de tipografia pro projeto novo — pesada no título, quase invisível no corpo', embed: { site: 'fonts.google.com', title: 'Instrument Serif + Inter', desc: 'Contraste alto entre título e texto, sem terceira família. Funciona bem em tela escura.' }, reactions: [{ e: '😍', n: 4 }] }
            ] },
            { id: 'entregas', name: 'entregas', topic: 'Link final, versão e data. Nada mais.', msgs: [] }
          ]
        },
        { name: 'Voz', channels: [{ id: 'v-critica', name: 'Sala de Crítica', type: 'voice', connected: ['Helena Braga'] }] }
      ]
    },

    {
      id: 'pixel', name: 'Pixel Party', emoji: '🎮', color: 3,
      members: [
        person('Gabi Tavares', 3, 'admin', 'online', 'Jogando Hollow Knight'),
        person('Zé Mineiro', 7, 'mod', 'online', 'Jogando Celeste'),
        person('Duda Freitas', 6, '', 'online'),
        person('Renan Alves', 1, '', 'idle'),
        person('Iris Kubo', 4, '', 'offline')
      ],
      cats: [
        {
          name: 'Comunidade', channels: [
            { id: 'p-geral', name: 'geral', topic: 'Sala principal. Spoiler só com aviso.', msgs: [
              { a: 'Gabi Tavares', t: 95, text: 'terminei Hollow Knight com 106%. levei 71 horas e três crises existenciais', reactions: [{ e: '🏆', n: 12 }, { e: '😭', n: 5 }] },
              { a: 'Duda Freitas', t: 90, text: 'o Path of Pain sozinho já vale metade dessas crises' }
            ], replies: [{ a: 'Zé Mineiro', text: 'e ainda falta o Godmaster, boa sorte 😈' }] },
            { id: 'speedrun', name: 'speedrun', topic: 'Tempos, rotas e vergonha alheia.', msgs: [] },
            { id: 'memes', name: 'memes', topic: 'Sem limite, dentro das regras.', msgs: [] }
          ]
        },
        { name: 'Salas', channels: [
          { id: 'v-lobby', name: 'Lobby', type: 'voice', connected: ['Gabi Tavares', 'Duda Freitas', 'Zé Mineiro'] },
          { id: 'v-partida', name: 'Partida 1', type: 'voice', connected: [] }
        ] }
      ]
    },

    {
      id: 'vinyl', name: 'Vinyl Club', emoji: '🎧', color: 7,
      members: [
        person('Bruno Sales', 7, 'admin', 'online', 'Ouvindo Milton Nascimento'),
        person('Clara Vidal', 2, '', 'online'),
        person('Ivo Meireles', 5, '', 'offline')
      ],
      cats: [
        { name: 'Bolacha', channels: [
          { id: 'agulha', name: 'agulha-no-sulco', topic: 'O que está tocando agora na sua vitrola.', msgs: [
            { a: 'Bruno Sales', t: 400, text: 'Clube da Esquina, lado B, num prensado de 1972 que eu achei por 40 reais numa feira. A agulha nem reclamou.', reactions: [{ e: '🔥', n: 7 }, { e: '🎶', n: 4 }] }
          ], replies: [{ a: 'Clara Vidal', text: 'quarenta reais?? me leva nessa feira' }] },
          { id: 'lancamentos', name: 'lançamentos', topic: 'Novidades e reedições.', msgs: [] }
        ] },
        { name: 'Voz', channels: [{ id: 'v-escuta', name: 'Escuta coletiva', type: 'voice', connected: [] }] }
      ]
    },

    {
      id: 'ufmg', name: 'UFMG — Sistemas', short: 'US', color: 8,
      members: [
        person('Prof. Amaral', 8, 'admin', 'idle'),
        person('Júlia Sanches', 6, 'mod', 'online'),
        person('Erick Damasceno', 3, '', 'online'),
        person('Manu Ribeiro', 4, '', 'offline')
      ],
      cats: [
        { name: 'Disciplina', channels: [
          { id: 'u-avisos', name: 'avisos', lock: true, topic: 'Somente monitoria e professor publicam aqui.', msgs: [
            { a: 'Prof. Amaral', t: 2600, text: 'A entrega do trabalho 2 foi adiada para sexta, 23h59. O critério de avaliação está no arquivo fixado.', reactions: [{ e: '🙏', n: 28 }] }
          ] },
          { id: 'trabalhos', name: 'trabalhos', topic: 'Dúvidas sobre os trabalhos da disciplina.', msgs: [
            { a: 'Erick Damasceno', t: 130, text: 'a especificação pede complexidade O(n log n) mas o exemplo do enunciado é O(n²). vale qual?' },
            { a: 'Júlia Sanches', t: 125, text: 'Vale a especificação. O exemplo é ilustrativo, serve só para você conferir a saída — a nota olha a complexidade pedida no texto.', reactions: [{ e: '✅', n: 9 }] }
          ], replies: [{ a: 'Júlia Sanches', text: 'se ficar em dúvida em outro ponto, pergunta aqui mesmo que eu respondo até de noite' }] },
          { id: 'monitoria', name: 'monitoria', topic: 'Plantão de dúvidas: terças e quintas, 17h.', msgs: [] }
        ] }
      ]
    }
  ];

  var DMS = [
    { id: 'dm-camila', name: 'Camila Reis', color: 4, status: 'online', note: 'Editando VS Code', msgs: [
      { a: 'Camila Reis', t: 320, text: 'ei, viu o card que eu comentei no #geral?' },
      { a: 'você', t: 315, text: 'vi sim! vou testar container query nele hoje à noite' },
      { a: 'Camila Reis', t: 300, text: 'perfeito. se der certo me manda que eu levo pro encontro de quinta como exemplo 🙌', reactions: [{ e: '👍', n: 1, me: true }] }
    ], replies: [{ a: 'Camila Reis', text: 'boa! qualquer coisa me chama que a gente vê junto' }] },
    { id: 'dm-rafa', name: 'Rafa Tanaka', color: 5, status: 'online', note: 'Revisando PR #482', msgs: [
      { a: 'Rafa Tanaka', t: 1400, text: 'aquele bug de sticky que a Sofia tinha era o mesmo do seu projeto antigo, lembra?' },
      { a: 'você', t: 1395, text: 'lembro bem demais. perdi uma tarde inteira nisso 😅' }
    ], replies: [{ a: 'Rafa Tanaka', text: 'a gente devia escrever isso num canal fixo, aposto que salva umas 10 pessoas por mês' }] },
    { id: 'dm-orbit', name: 'Orbit', color: 1, status: 'online', bot: true, msgs: [
      { a: 'Orbit', t: 60, text: 'Você tem **3 menções** não lidas em **Dev Brasil** e 1 convite pendente. Responda `ok` para marcar tudo como lido.' }
    ], replies: [{ a: 'Orbit', text: 'Pronto. Tudo marcado como lido. 🤖' }] },
    { id: 'dm-marina', name: 'Marina Alves', color: 6, status: 'idle', note: 'Ouvindo lo-fi', msgs: [
      { a: 'Marina Alves', t: 5000, text: 'te mandei a referência de tipografia no direct pra não poluir o canal' }
    ], replies: [{ a: 'Marina Alves', text: 'chegou aí? qualquer coisa eu mando de novo' }] }
  ];

  var EMOJIS = ['👍', '❤️', '😂', '🎉', '🔥', '👀', '🙏', '💯', '😅', '🤔', '😭', '🚀', '✅', '💡', '🤯', '☕', '🍕', '🎧', '🎮', '🏆', '😍', '🫠', '👋', '🤖', '💀', '✨', '🐛', '📌', '⏳', '🎯', '🍵', '😈', '🎶', '😴', '👏'];

  /* ------------------------------------------------------------- Preparação */

  var seq = 0;
  var peopleByName = {};

  function indexPeople() {
    GUILDS.forEach(function (g) {
      g.members.forEach(function (m) { peopleByName[m.name] = m; });
    });
    DMS.forEach(function (d) {
      if (!peopleByName[d.name]) peopleByName[d.name] = person(d.name, d.color, d.bot ? 'bot' : '', d.status, d.note, d.bot);
    });
    peopleByName['você'] = { name: 'você', initials: 'LH', color: ME.color, role: '', status: 'online', bot: false, isMe: true };
  }

  function prepMsg(m) {
    m.id = 'm' + (++seq);
    m.date = m.date || ago(m.t);
    m.reactions = (m.reactions || []).map(function (r) { return { e: r.e, n: r.n, me: !!r.me }; });
    return m;
  }

  function prepChannel(ch, guild) {
    ch.type = ch.type || 'text';
    ch.msgs = ch.msgs || [];
    ch.replies = ch.replies || [];
    ch.connected = ch.connected || [];
    ch.guildId = guild ? guild.id : null;
    ch.msgs.forEach(prepMsg);
    /* Não lidas: quem tem mensagem recente de outra pessoa entra com marcador. */
    var last = ch.msgs[ch.msgs.length - 1];
    ch.unread = 0; ch.mentions = 0;
    if (ch.type === 'text' && last && last.t < 700) {
      var count = 0, mentions = 0;
      for (var i = ch.msgs.length - 1; i >= 0; i--) {
        if (ch.msgs[i].t > 700) break;
        count++;
        if (ch.msgs[i].mentionsMe) mentions++;
      }
      ch.unread = count;
      ch.mentions = mentions;
    }
    return ch;
  }

  function prepare() {
    indexPeople();
    GUILDS.forEach(function (g) {
      g.channels = [];
      g.cats.forEach(function (cat) {
        cat.key = g.id + ':' + cat.name;
        cat.channels.forEach(function (ch) {
          prepChannel(ch, g);
          ch.cat = cat;
          g.channels.push(ch);
        });
      });
      g.firstText = g.channels.filter(function (c) { return c.type === 'text'; })[0];
    });
    DMS.forEach(function (d) {
      prepChannel(d, null);
      d.isDM = true;
      d.initials = initials(d.name);
    });
  }

  /* -------------------------------------------------------------- Referências */

  var app = $('#app');
  var railList = $('#rail-list');
  var channelsBox = $('#channels');
  var messagesBox = $('#messages');
  var membersBox = $('#members');
  var scroller = $('#scroller');
  var input = $('#input');
  var typingBox = $('#typing');
  var live = $('#live');
  var searchInput = $('#search');

  var state = {
    view: 'guild',
    guildId: 'devbr',
    channelId: 'geral',
    dmId: 'dm-camila',
    lastChannel: {},
    collapsed: {},
    voice: null,
    muted: false,
    deafened: false,
    members: true,
    replyTo: null,
    editing: null,
    search: '',
    drawer: false
  };

  var timers = [];
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  function guild() { return GUILDS.filter(function (g) { return g.id === state.guildId; })[0]; }
  function channel() {
    if (state.view === 'dm') return DMS.filter(function (d) { return d.id === state.dmId; })[0];
    var g = guild();
    return g.channels.filter(function (c) { return c.id === state.channelId; })[0] || g.firstText;
  }
  function who(name) { return peopleByName[name] || person(name, 1); }

  /* ------------------------------------------------------------------- Rail */

  function railSlot(opts) {
    var li = el('li', 'rail-slot' + (opts.active ? ' is-active' : '') + (opts.unread ? ' is-unread' : ''));
    li.appendChild(el('span', 'rail-pill'));

    var btn = el('button', 'rail-btn' + (opts.btnClass ? ' ' + opts.btnClass : ''));
    btn.type = 'button';
    btn.setAttribute('data-tip', opts.tip);
    btn.setAttribute('aria-label', opts.tip);
    if (opts.active) btn.setAttribute('aria-current', 'true');

    if (opts.icon) btn.appendChild(icon(opts.icon));
    else if (opts.emoji) btn.appendChild(el('span', 'rail-emoji', opts.emoji));
    else btn.appendChild(el('span', null, opts.short));

    if (opts.badge) {
      var b = el('span', 'rail-badge', String(opts.badge));
      btn.appendChild(b);
    }
    btn.addEventListener('click', opts.onClick);
    li.appendChild(btn);
    return li;
  }

  function renderRail() {
    railList.textContent = '';

    var dmUnread = DMS.reduce(function (n, d) { return n + d.unread; }, 0);
    railList.appendChild(railSlot({
      tip: 'Conversas diretas', icon: 'emoji', btnClass: 'rail-btn-home',
      active: state.view === 'dm', unread: dmUnread > 0, badge: dmUnread,
      onClick: function () { openDM(state.dmId); }
    }));

    railList.appendChild(el('hr', 'rail-sep'));

    GUILDS.forEach(function (g) {
      var unread = g.channels.some(function (c) { return c.unread > 0; });
      var mentions = g.channels.reduce(function (n, c) { return n + c.mentions; }, 0);
      railList.appendChild(railSlot({
        tip: g.name, short: g.short, emoji: g.emoji,
        active: state.view === 'guild' && state.guildId === g.id,
        unread: unread, badge: mentions,
        onClick: function () { openGuild(g.id); }
      }));
    });

    railList.appendChild(railSlot({ tip: 'Criar servidor', icon: 'plus', btnClass: 'rail-btn-plain', onClick: nudge }));
    railList.appendChild(railSlot({ tip: 'Explorar servidores', icon: 'compass', btnClass: 'rail-btn-plain', onClick: nudge }));
  }

  /* ---------------------------------------------------------------- Sidebar */

  function channelRow(ch) {
    var btn = el('button', 'ch');
    btn.type = 'button';
    var active = state.view === 'guild' && ch.id === state.channelId;
    if (active) { btn.classList.add('is-active'); btn.setAttribute('aria-current', 'true'); }
    if (ch.unread && !active) btn.classList.add('is-unread');

    btn.appendChild(icon(ch.type === 'voice' ? 'volume' : ch.lock ? 'lock' : 'hash', 'ch-icon'));
    btn.appendChild(el('span', 'ch-name', ch.name));

    if (ch.mentions) btn.appendChild(el('span', 'ch-badge', String(ch.mentions)));
    else if (ch.type === 'voice' && ch.connected.length) {
      btn.appendChild(el('span', 'ch-badge', String(ch.connected.length)));
    }

    btn.addEventListener('click', function () {
      if (ch.type === 'voice') joinVoice(ch);
      else openChannel(ch.id);
    });
    return btn;
  }

  function voiceMembers(ch) {
    var wrap = el('div', 'voice-members');
    var names = ch.connected.slice();
    if (state.voice && state.voice.channelId === ch.id) names = names.concat(['você']);
    names.forEach(function (name, i) {
      var p = who(name);
      var row = el('div', 'voice-member' + (i === 0 && names.length > 1 ? ' is-speaking' : ''));
      var av = el('span', 'avatar avatar-20', p.initials);
      av.setAttribute('data-color', String(p.color));
      row.appendChild(av);
      row.appendChild(el('span', null, p.isMe ? 'luizhenrique' : name));
      wrap.appendChild(row);
    });
    return wrap;
  }

  function renderSidebar() {
    channelsBox.textContent = '';

    if (state.view === 'dm') {
      $('#guild-title').textContent = 'Conversas diretas';

      ['Amigos', 'Nitro', 'Loja'].forEach(function (label, i) {
        var b = el('button', 'ch');
        b.type = 'button';
        b.appendChild(icon(['users', 'gift', 'sticker'][i], 'ch-icon'));
        b.appendChild(el('span', 'ch-name', label));
        b.addEventListener('click', nudge);
        channelsBox.appendChild(b);
      });

      var head = el('div', 'cat');
      head.appendChild(el('span', 'cat-name', 'Mensagens diretas'));
      var add = el('span', 'cat-add');
      add.appendChild(icon('plus'));
      head.appendChild(add);
      channelsBox.appendChild(head);

      DMS.forEach(function (d) {
        var btn = el('button', 'ch');
        btn.type = 'button';
        if (d.id === state.dmId) { btn.classList.add('is-active'); btn.setAttribute('aria-current', 'true'); }
        else if (d.unread) btn.classList.add('is-unread');

        var av = el('span', 'avatar avatar-32', d.initials);
        av.setAttribute('data-color', String(d.color));
        av.appendChild(el('i', 'dot dot-' + d.status));
        btn.appendChild(av);
        btn.appendChild(el('span', 'ch-name', d.name));
        if (d.unread) btn.appendChild(el('span', 'ch-badge', String(d.unread)));
        btn.addEventListener('click', function () { openDM(d.id); });
        channelsBox.appendChild(btn);
      });
      return;
    }

    var g = guild();
    $('#guild-title').textContent = g.name;

    g.cats.forEach(function (cat) {
      var collapsed = !!state.collapsed[cat.key];

      var head = el('button', 'cat');
      head.type = 'button';
      head.setAttribute('aria-expanded', String(!collapsed));
      head.appendChild(icon('chevron', 'cat-chevron'));
      head.appendChild(el('span', 'cat-name', cat.name));
      var add = el('span', 'cat-add');
      add.appendChild(icon('plus'));
      head.appendChild(add);
      head.addEventListener('click', function () {
        state.collapsed[cat.key] = !collapsed;
        renderSidebar();
      });
      channelsBox.appendChild(head);

      cat.channels.forEach(function (ch) {
        var active = ch.id === state.channelId;
        var joined = state.voice && state.voice.channelId === ch.id;
        /* Categoria fechada esconde o que está lido — o resto continua visível */
        if (collapsed && !active && !ch.unread && !joined && !ch.connected.length) return;
        channelsBox.appendChild(channelRow(ch));
        if (ch.type === 'voice' && (ch.connected.length || joined)) {
          channelsBox.appendChild(voiceMembers(ch));
        }
      });
    });
  }

  /* ----------------------------------------------------------------- Topbar */

  function renderTopbar() {
    var ch = channel();
    var titleIcon = $('#topbar-title .ic use');
    var isDM = state.view === 'dm';

    titleIcon.setAttribute('href', '#i-' + (isDM ? 'emoji' : ch.lock ? 'lock' : 'hash'));
    $('#topbar-name').textContent = ch.name;
    $('#topbar-topic').textContent = isDM ? (ch.note || '') : (ch.topic || '');
    input.placeholder = isDM ? 'Conversar com @' + ch.name : 'Conversar em #' + ch.name;
    document.title = (isDM ? '@' + ch.name : '#' + ch.name) + ' — Orbit';

    app.classList.toggle('no-members', !state.members || isDM);
    $('#btn-members').setAttribute('aria-pressed', String(state.members && !isDM));
  }

  /* -------------------------------------------------------------- Mensagens */

  var mentionNames = null;
  function knownMention(word) {
    if (!mentionNames) {
      mentionNames = { everyone: 1, aqui: 1, luizhenrique: 1, aluno: 1 };
      Object.keys(peopleByName).forEach(function (n) {
        mentionNames[n.toLowerCase().split(' ')[0]] = 1;
        mentionNames[n.toLowerCase().replace(/\s+/g, '')] = 1;
      });
    }
    return mentionNames[word.toLowerCase()] === 1;
  }

  function fmt(text) {
    var s = esc(text);

    s = s.replace(/```([\s\S]+?)```/g, function (_, code) {
      return '<pre class="msg-code">' + code.replace(/^\n|\n$/g, '') + '</pre>';
    });
    s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    s = s.replace(/@([\wÀ-ú]+)/g, function (all, word) {
      return knownMention(word) ? '<span class="mention">@' + word + '</span>' : all;
    });
    s = s.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
    s = s.replace(/^&gt;\s?(.*)$/gm, '<span class="msg-quote">$1</span>');
    return s;
  }

  function highlight(text, term) {
    var out = '', low = text.toLowerCase(), t = term.toLowerCase(), i = 0;
    while (true) {
      var at = low.indexOf(t, i);
      if (at === -1) { out += esc(text.slice(i)); break; }
      out += esc(text.slice(i, at)) + '<mark class="hit">' + esc(text.slice(at, at + t.length)) + '</mark>';
      i = at + t.length;
    }
    return out;
  }

  function avatarFor(p, size) {
    var av = el('span', 'avatar' + (size ? ' avatar-' + size : ''), p.initials);
    av.setAttribute('data-color', String(p.color));
    av.setAttribute('aria-hidden', 'true');
    return av;
  }

  function toolbar(msg) {
    var bar = el('div', 'msg-tools');
    [
      { act: 'react', tip: 'Reagir', ic: 'emoji-plus' },
      { act: 'reply', tip: 'Responder', ic: 'reply' },
      { act: 'more', tip: 'Mais', ic: 'dots' }
    ].forEach(function (b) {
      var btn = el('button', 'icon-btn');
      btn.type = 'button';
      btn.setAttribute('data-act', b.act);
      btn.setAttribute('data-id', msg.id);
      btn.setAttribute('data-tip', b.tip);
      btn.setAttribute('aria-label', b.tip);
      btn.appendChild(icon(b.ic));
      bar.appendChild(btn);
    });
    return bar;
  }

  function reactionRow(msg) {
    var row = el('div', 'reactions');
    msg.reactions.forEach(function (r) {
      var btn = el('button', 'reaction');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(!!r.me));
      btn.setAttribute('data-act', 'toggle-reaction');
      btn.setAttribute('data-id', msg.id);
      btn.setAttribute('data-emoji', r.e);
      btn.setAttribute('aria-label', r.e + ', ' + r.n + (r.me ? ', você reagiu' : ''));
      btn.appendChild(el('span', 'reaction-emoji', r.e));
      btn.appendChild(el('span', null, String(r.n)));
      row.appendChild(btn);
    });
    var add = el('button', 'reaction reaction-add');
    add.type = 'button';
    add.setAttribute('data-act', 'react');
    add.setAttribute('data-id', msg.id);
    add.setAttribute('data-tip', 'Adicionar reação');
    add.setAttribute('aria-label', 'Adicionar reação');
    add.appendChild(icon('emoji-plus'));
    row.appendChild(add);
    return row;
  }

  function systemNode(msg) {
    var p = who(msg.a);
    var node = el('div', 'sysmsg');
    node.appendChild(icon('arrow'));
    var text = el('span');
    text.innerHTML = '<strong>' + esc(p.name) + '</strong> entrou no servidor. Diga oi!';
    node.appendChild(text);
    var time = el('time', null, hhmm.format(msg.date));
    time.dateTime = msg.date.toISOString();
    node.appendChild(time);
    return node;
  }

  function messageNode(msg, grouped, term) {
    var p = who(msg.a);
    var node = el('div', 'msg' + (grouped ? '' : ' is-first') + (msg.mentionsMe ? ' is-mention' : '') + (msg.pending ? ' is-pending' : ''));
    node.setAttribute('data-id', msg.id);

    if (msg.reply) {
      var ref = el('div', 'reply-ref');
      var rp = who(msg.reply.a);
      ref.appendChild(avatarFor(rp, 16));
      ref.appendChild(el('span', 'reply-ref-name', rp.name));
      ref.appendChild(el('span', 'reply-ref-text', msg.reply.text));
      node.appendChild(ref);
    }

    if (!grouped || msg.reply) {
      var av = avatarFor(p);
      av.classList.add('msg-avatar');
      node.appendChild(av);

      var head = el('div', 'msg-head');
      var name = el('span', 'msg-author' + (p.role ? ' role-' + p.role : ''), p.isMe ? 'luizhenrique' : p.name);
      head.appendChild(name);
      if (p.bot) {
        var tag = el('span', 'bot-tag');
        tag.appendChild(icon('check'));
        tag.appendChild(document.createTextNode('APP'));
        head.appendChild(tag);
      }
      var t = el('time', 'msg-time', stamp(msg.date));
      t.dateTime = msg.date.toISOString();
      head.appendChild(t);
      node.appendChild(head);
    } else {
      var aside = el('span', 'msg-aside', hhmm.format(msg.date));
      aside.setAttribute('aria-hidden', 'true');
      node.appendChild(aside);
    }

    var body = el('div', 'msg-text');
    body.innerHTML = term ? highlight(msg.text, term) : fmt(msg.text);
    if (msg.edited) {
      var ed = el('span', 'msg-edited', '(editada)');
      body.appendChild(ed);
    }
    node.appendChild(body);

    if (msg.embed) {
      var em = el('div', 'embed');
      em.appendChild(el('span', 'embed-bar'));
      var eb = el('div', 'embed-body');
      eb.appendChild(el('div', 'embed-site', msg.embed.site));
      eb.appendChild(el('div', 'embed-title', msg.embed.title));
      eb.appendChild(el('div', 'embed-desc', msg.embed.desc));
      em.appendChild(eb);
      node.appendChild(em);
    }

    if (msg.reactions.length) node.appendChild(reactionRow(msg));
    node.appendChild(toolbar(msg));
    return node;
  }

  function introNode(ch) {
    var wrap = el('div', 'intro');
    var mark = el('div', 'intro-mark');
    mark.appendChild(icon(state.view === 'dm' ? 'emoji' : ch.lock ? 'lock' : 'hash'));
    wrap.appendChild(mark);

    if (state.view === 'dm') {
      wrap.appendChild(el('h2', null, ch.name));
      wrap.appendChild(el('p', null, 'Este é o começo da sua conversa direta com ' + ch.name + '.'));
    } else {
      wrap.appendChild(el('h2', null, 'Bem-vindo a #' + ch.name + '!'));
      wrap.appendChild(el('p', null, 'Este é o começo do canal #' + ch.name + '.' + (ch.topic ? ' ' + ch.topic : '')));
    }
    return wrap;
  }

  function renderMessages(keepScroll) {
    var ch = channel();
    var term = state.search.trim();
    var atBottom = !keepScroll || nearBottom();
    /* Remontar a lista zera a rolagem: quem estava lendo mais acima
       (reagindo a uma mensagem antiga) tem que voltar ao mesmo ponto. */
    var keepAt = keepScroll && !atBottom ? scroller.scrollTop : null;

    /* A região viva fica muda durante a remontagem: só o que chega depois anuncia */
    messagesBox.setAttribute('aria-live', 'off');
    messagesBox.textContent = '';

    var list = ch.msgs;
    if (term) {
      list = list.filter(function (m) {
        return !m.sys && ((m.text || '').toLowerCase().indexOf(term.toLowerCase()) > -1 || m.a.toLowerCase().indexOf(term.toLowerCase()) > -1);
      });
      if (!list.length) {
        messagesBox.appendChild(el('p', 'empty-search', 'Nada encontrado para "' + term + '" nesta conversa.'));
        messagesBox.setAttribute('aria-live', 'polite');
        return;
      }
    } else {
      messagesBox.appendChild(introNode(ch));
    }

    var prev = null;
    var unreadAt = ch.unreadAt;

    list.forEach(function (msg, i) {
      if (!term && (!prev || !sameDay(prev.date, msg.date))) {
        var day = el('div', 'day');
        day.appendChild(el('span', null, dayLabel(msg.date)));
        messagesBox.appendChild(day);
        prev = null;
      }

      if (!term && unreadAt !== undefined && i === unreadAt) {
        var line = el('div', 'unread-line');
        line.appendChild(el('span', null, 'Novas mensagens'));
        messagesBox.appendChild(line);
        prev = null;
      }

      if (msg.sys) {
        messagesBox.appendChild(systemNode(msg));
        prev = null;
        return;
      }

      var grouped = !term && !!prev && prev.a === msg.a && !msg.reply &&
        (msg.date - prev.date) < 7 * 60000;
      messagesBox.appendChild(messageNode(msg, grouped, term));
      prev = msg;
    });

    messagesBox.setAttribute('aria-live', 'polite');
    if (atBottom) toBottom();
    else if (keepAt !== null) scroller.scrollTop = keepAt;
  }

  function nearBottom() {
    return scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 160;
  }
  function toBottom() {
    scroller.scrollTop = scroller.scrollHeight;
    $('#jump').hidden = true;
  }

  /* ---------------------------------------------------------------- Membros */

  var ROLE_LABEL = { admin: 'Administração', mod: 'Moderação', bot: 'Bots', dev: 'Colaboradores', vip: 'Apoiadores' };

  function renderMembers() {
    membersBox.textContent = '';
    if (state.view === 'dm') return;

    var g = guild();
    var online = g.members.filter(function (m) { return m.status !== 'offline'; });
    var offline = g.members.filter(function (m) { return m.status === 'offline'; });

    /* Ordem: cargos com destaque primeiro, depois o resto — como no original */
    var order = ['admin', 'mod', 'bot', 'dev', 'vip'];
    var groups = [];
    order.forEach(function (role) {
      var list = online.filter(function (m) { return m.role === role; });
      if (list.length) groups.push({ label: ROLE_LABEL[role], list: list });
    });
    var plain = online.filter(function (m) { return order.indexOf(m.role) === -1; });
    if (plain.length) groups.push({ label: 'Online', list: plain });
    if (offline.length) groups.push({ label: 'Offline', list: offline, off: true });

    groups.forEach(function (grp) {
      membersBox.appendChild(el('h2', 'members-head', grp.label + ' — ' + grp.list.length));
      grp.list.forEach(function (m) {
        var btn = el('button', 'member' + (grp.off ? ' is-offline' : ''));
        btn.type = 'button';
        var av = avatarFor(m, 32);
        av.appendChild(el('i', 'dot dot-' + m.status));
        btn.appendChild(av);
        var text = el('div', 'member-text');
        var nm = el('span', 'member-name' + (m.role ? ' role-' + m.role : ''), m.name);
        text.appendChild(nm);
        if (m.note && !grp.off) text.appendChild(el('span', 'member-note', m.note));
        btn.appendChild(text);
        btn.addEventListener('click', function () { mentionPerson(m.name); });
        membersBox.appendChild(btn);
      });
    });
  }

  /* --------------------------------------------------------------- Navegação */

  function markRead(ch) {
    ch.unreadAt = ch.unread ? ch.msgs.length - ch.unread : undefined;
    ch.unread = 0;
    ch.mentions = 0;
  }

  function renderAll() {
    renderRail();
    renderSidebar();
    renderTopbar();
    renderMembers();
    renderMessages();
  }

  function openGuild(id) {
    clearTimers();
    hideTyping();
    state.view = 'guild';
    state.guildId = id;
    var g = guild();
    var remembered = state.lastChannel[id];
    var ch = g.channels.filter(function (c) { return c.id === remembered && c.type === 'text'; })[0] || g.firstText;
    state.channelId = ch.id;
    resetChannelUI();
    markRead(ch);
    renderAll();
    closeDrawer();
  }

  function openChannel(id) {
    clearTimers();
    hideTyping();
    state.channelId = id;
    state.lastChannel[state.guildId] = id;
    var ch = channel();
    resetChannelUI();
    markRead(ch);
    renderAll();
    closeDrawer();
    input.focus();
  }

  function openDM(id) {
    clearTimers();
    hideTyping();
    state.view = 'dm';
    state.dmId = id;
    var d = channel();
    resetChannelUI();
    markRead(d);
    renderAll();
    closeDrawer();
  }

  function resetChannelUI() {
    state.replyTo = null;
    state.editing = null;
    state.search = '';
    searchInput.value = '';
    $('#reply-bar').hidden = true;
    closePopovers();
  }

  function joinVoice(ch) {
    if (state.voice && state.voice.channelId === ch.id) return;
    state.voice = { guildId: state.guildId, channelId: ch.id, name: ch.name, guildName: guild().name };
    $('#voice-status').hidden = false;
    $('#voice-status-where').textContent = ch.name + ' / ' + guild().name;
    renderSidebar();
    say('Conectado ao canal de voz ' + ch.name);
  }

  function leaveVoice() {
    state.voice = null;
    $('#voice-status').hidden = true;
    renderSidebar();
    say('Desconectado da voz');
  }

  /* ------------------------------------------------------------------ Envio */

  function send(text) {
    var ch = channel();

    /* Edição substitui no lugar e marca a mensagem — não empilha uma nova */
    if (state.editing && ch.msgs.indexOf(state.editing) > -1) {
      state.editing.text = text;
      state.editing.edited = true;
      state.editing = null;
      renderMessages(true);
      say('Mensagem editada');
      return;
    }
    state.editing = null;

    var msg = prepMsg({ a: 'você', t: 0, date: new Date(), text: text, reply: state.replyTo });
    ch.msgs.push(msg);
    ch.unreadAt = undefined;

    state.replyTo = null;
    $('#reply-bar').hidden = true;
    state.search = '';
    searchInput.value = '';

    renderMessages();
    toBottom();
    queueReply(ch);
  }

  /* A resposta encenada existe para a tela mostrar o ciclo completo —
     digitando, chegada, agrupamento. Cada canal traz as suas, em ordem. */
  function queueReply(ch) {
    if (!ch.replies.length) return;
    var next = ch.replies.shift();
    var target = ch;

    later(function () {
      if (channel() !== target) return;
      showTyping(next.a);
    }, reduced ? 200 : 700);

    later(function () {
      if (channel() !== target) { pushReply(target, next, true); return; }
      hideTyping();
      pushReply(target, next, false);
      renderMessages(true);
      if (nearBottom()) toBottom();
      say(next.a + ' disse: ' + next.text);
    }, reduced ? 600 : 2400);
  }

  function pushReply(ch, next, unread) {
    ch.msgs.push(prepMsg({ a: next.a, t: 0, date: new Date(), text: next.text }));
    if (unread) { ch.unread++; renderRail(); renderSidebar(); }
  }

  function showTyping(name) {
    typingBox.textContent = '';
    var dots = el('span', 'typing-dots');
    dots.appendChild(el('i')); dots.appendChild(el('i')); dots.appendChild(el('i'));
    typingBox.appendChild(dots);
    var strong = el('strong', null, name);
    typingBox.appendChild(strong);
    typingBox.appendChild(document.createTextNode(' está digitando…'));
  }
  function hideTyping() { typingBox.textContent = ''; }

  function say(text) { live.textContent = text; }

  /* -------------------------------------------------------------- Interações */

  function findMsg(id) {
    var list = channel().msgs;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function toggleReaction(msg, emoji) {
    var found = null;
    msg.reactions.forEach(function (r) { if (r.e === emoji) found = r; });
    if (!found) {
      msg.reactions.push({ e: emoji, n: 1, me: true });
    } else if (found.me) {
      found.n--; found.me = false;
      if (found.n <= 0) msg.reactions = msg.reactions.filter(function (r) { return r !== found; });
    } else {
      found.n++; found.me = true;
    }
    renderMessages(true);
  }

  function startReply(msg) {
    var p = who(msg.a);
    state.replyTo = { a: msg.a, text: msg.text.split('\n')[0].slice(0, 90) };
    $('#reply-bar').hidden = false;
    $('#reply-bar-name').textContent = p.isMe ? 'luizhenrique' : p.name;
    input.focus();
  }

  function mentionPerson(name) {
    var handle = '@' + name.toLowerCase().split(' ')[0];
    input.value = (input.value ? input.value.replace(/\s*$/, ' ') : '') + handle + ' ';
    autoGrow();
    input.focus();
  }

  function nudge() { say('Este é um protótipo de interface: esta ação não leva a lugar nenhum.'); }

  /* ----------------------------------------------------------- Popovers */

  var emojiPop = $('#emoji-pop');
  var menuPop = $('#menu-pop');
  var emojiTarget = null;

  function place(pop, anchor, align) {
    pop.hidden = false;
    var r = anchor.getBoundingClientRect();
    var pr = pop.getBoundingClientRect();
    var top = r.top - pr.height - 8;
    if (top < 8) top = Math.min(r.bottom + 8, window.innerHeight - pr.height - 8);
    var left = align === 'right' ? r.right - pr.width : r.left;
    left = Math.max(8, Math.min(left, window.innerWidth - pr.width - 8));
    pop.style.top = Math.max(8, top) + 'px';
    pop.style.left = left + 'px';
  }

  function openEmoji(anchor, msg) {
    closePopovers();
    emojiTarget = msg || null;
    place(emojiPop, anchor, 'right');
    $('#btn-emoji').setAttribute('aria-expanded', String(!msg));
    var first = emojiPop.querySelector('button');
    if (first) first.focus();
  }

  function openMenu(anchor, msg) {
    closePopovers();
    menuPop.textContent = '';
    var mine = who(msg.a).isMe;

    var items = [
      { label: 'Adicionar reação', ic: 'emoji-plus', run: function () { openEmoji(anchor, msg); } },
      { label: 'Responder', ic: 'reply', run: function () { startReply(msg); } },
      { label: 'Copiar texto', ic: 'sticker', run: function () { copy(msg.text); } },
      { label: 'Fixar mensagem', ic: 'pin', run: nudge }
    ];
    if (mine) {
      items.push({ sep: true });
      items.push({ label: 'Editar', ic: 'pencil', run: function () { editMessage(msg); } });
      items.push({ label: 'Apagar', ic: 'x', danger: true, run: function () { removeMessage(msg); } });
    }

    items.forEach(function (it) {
      if (it.sep) { menuPop.appendChild(el('div', 'menu-sep')); return; }
      var b = el('button', 'menu-item' + (it.danger ? ' is-danger' : ''));
      b.type = 'button';
      b.setAttribute('role', 'menuitem');
      b.appendChild(el('span', null, it.label));
      b.appendChild(icon(it.ic));
      b.addEventListener('click', function () { closePopovers(); it.run(); });
      menuPop.appendChild(b);
    });

    place(menuPop, anchor, 'right');
    menuPop.querySelector('button').focus();
  }

  function closePopovers() {
    emojiPop.hidden = true;
    menuPop.hidden = true;
    emojiTarget = null;
    $('#btn-emoji').setAttribute('aria-expanded', 'false');
  }

  function copy(text) {
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { say('Texto copiado'); }, function () {});
    else say('Cópia indisponível neste navegador');
  }

  function editMessage(msg) {
    input.value = msg.text;
    autoGrow();
    input.focus();
    state.editing = msg;
    say('Editando a mensagem. Envie para substituir, Esc para cancelar.');
  }

  function removeMessage(msg) {
    var ch = channel();
    ch.msgs = ch.msgs.filter(function (m) { return m !== msg; });
    renderMessages(true);
    say('Mensagem apagada');
  }

  function buildEmojiGrid() {
    var grid = $('#emoji-grid');
    EMOJIS.forEach(function (e) {
      var b = el('button', null, e);
      b.type = 'button';
      b.setAttribute('aria-label', 'Emoji ' + e);
      b.addEventListener('click', function () {
        if (emojiTarget) toggleReaction(emojiTarget, e);
        else { input.value += e; autoGrow(); input.focus(); }
        closePopovers();
      });
      grid.appendChild(b);
    });
  }

  /* ------------------------------------------------------------------ Dicas */

  var tip = el('div', 'tip');
  document.body.appendChild(tip);
  var tipFor = null;

  function showTip(node) {
    var text = node.getAttribute('data-tip');
    if (!text) return;
    tipFor = node;
    tip.textContent = text;
    tip.hidden = false;
    tip.classList.remove('is-on');

    var r = node.getBoundingClientRect();
    var tr = tip.getBoundingClientRect();
    var side = node.closest('.rail') ? 'right'
      : node.closest('.user-panel') || node.closest('.composer-wrap') || node.closest('.msg-tools') ? 'top'
      : 'bottom';

    var top, left;
    if (side === 'right') { top = r.top + r.height / 2 - tr.height / 2; left = r.right + 10; }
    else if (side === 'top') { top = r.top - tr.height - 8; left = r.left + r.width / 2 - tr.width / 2; }
    else { top = r.bottom + 8; left = r.left + r.width / 2 - tr.width / 2; }

    tip.style.top = Math.max(6, Math.min(top, window.innerHeight - tr.height - 6)) + 'px';
    tip.style.left = Math.max(6, Math.min(left, window.innerWidth - tr.width - 6)) + 'px';
    requestAnimationFrame(function () { tip.classList.add('is-on'); });
  }

  function hideTip() { tipFor = null; tip.hidden = true; tip.classList.remove('is-on'); }

  document.addEventListener('mouseover', function (e) {
    var node = e.target.closest ? e.target.closest('[data-tip]') : null;
    if (node && node !== tipFor) showTip(node);
    else if (!node && tipFor) hideTip();
  });
  document.addEventListener('focusin', function (e) {
    var node = e.target.closest ? e.target.closest('[data-tip]') : null;
    if (node) showTip(node); else hideTip();
  });
  document.addEventListener('mouseleave', hideTip);
  window.addEventListener('scroll', hideTip, true);

  /* --------------------------------------------------------------- Composer */

  function autoGrow() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 240) + 'px';
  }

  input.addEventListener('input', autoGrow);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      input.value = '';
      autoGrow();
      send(text);
    }
    if (e.key === 'Escape') {
      if (state.editing) {
        state.editing = null;
        input.value = '';
        autoGrow();
        say('Edição cancelada');
      }
      if (state.replyTo) {
        state.replyTo = null;
        $('#reply-bar').hidden = true;
      }
    }
  });

  $('#composer').addEventListener('submit', function (e) { e.preventDefault(); });
  $('#reply-cancel').addEventListener('click', function () {
    state.replyTo = null;
    $('#reply-bar').hidden = true;
    input.focus();
  });

  /* ------------------------------------------------------------- Delegação */

  messagesBox.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) {
      var mention = e.target.closest('.mention');
      if (mention) mentionPerson(mention.textContent.slice(1));
      return;
    }
    var msg = findMsg(btn.getAttribute('data-id'));
    if (!msg) return;
    var act = btn.getAttribute('data-act');
    if (act === 'toggle-reaction') toggleReaction(msg, btn.getAttribute('data-emoji'));
    else if (act === 'react') openEmoji(btn, msg);
    else if (act === 'reply') startReply(msg);
    else if (act === 'more') openMenu(btn, msg);
  });

  scroller.addEventListener('scroll', function () {
    $('#jump').hidden = nearBottom();
  });
  $('#jump-btn').addEventListener('click', function () { toBottom(); input.focus(); });

  searchInput.addEventListener('input', function () {
    state.search = searchInput.value;
    renderMessages();
    if (!state.search.trim()) toBottom();
  });
  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { searchInput.value = ''; state.search = ''; renderMessages(); toBottom(); }
  });

  $('#btn-emoji').addEventListener('click', function (e) {
    if (!emojiPop.hidden && !emojiTarget) closePopovers();
    else openEmoji(e.currentTarget, null);
  });

  $('#btn-members').addEventListener('click', function () {
    state.members = !state.members;
    renderTopbar();
  });

  $('#btn-mic').addEventListener('click', function (e) {
    state.muted = !state.muted;
    e.currentTarget.setAttribute('aria-pressed', String(state.muted));
    e.currentTarget.setAttribute('data-tip', state.muted ? 'Reativar microfone' : 'Silenciar microfone');
    if (!state.muted && state.deafened) setDeaf(false);
    updateStatusLine();
  });

  function setDeaf(on) {
    state.deafened = on;
    $('#btn-deaf').setAttribute('aria-pressed', String(on));
    $('#btn-deaf').setAttribute('data-tip', on ? 'Desfazer ensurdecer' : 'Ensurdecer');
  }

  $('#btn-deaf').addEventListener('click', function () {
    setDeaf(!state.deafened);
    /* Ensurdecer implica silenciar: é o que o original faz e o usuário espera */
    if (state.deafened && !state.muted) {
      state.muted = true;
      $('#btn-mic').setAttribute('aria-pressed', 'true');
      $('#btn-mic').setAttribute('data-tip', 'Reativar microfone');
    }
    updateStatusLine();
  });

  function updateStatusLine() {
    var sub = $('#user-card-sub');
    sub.textContent = state.deafened ? 'Ensurdecido' : state.muted ? 'Microfone silenciado' : 'Disponível';
  }

  $('#voice-leave').addEventListener('click', leaveVoice);
  $('#user-card').addEventListener('click', nudge);
  $('#guild-menu').addEventListener('click', function (e) {
    var open = e.currentTarget.getAttribute('aria-expanded') === 'true';
    e.currentTarget.setAttribute('aria-expanded', String(!open));
    if (!open) nudge();
  });

  /* ------------------------------------------------------------------ Tema */

  function setTheme(next) {
    document.documentElement.setAttribute('data-theme', next);
    document.querySelector('meta[name="color-scheme"]').setAttribute('content', next === 'light' ? 'light dark' : 'dark light');
    $('.ic-theme-dark').hidden = next === 'light';
    $('.ic-theme-light').hidden = next !== 'light';
    $('#btn-theme').setAttribute('data-tip', next === 'light' ? 'Tema escuro' : 'Tema claro');
    store.set('orbit-theme', next);
  }

  $('#btn-theme').addEventListener('click', function () {
    setTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  });

  /* --------------------------------------------------------------- Gaveta */

  function openDrawer() { state.drawer = true; app.classList.add('drawer'); $('#scrim').hidden = false; $('#btn-drawer').setAttribute('aria-expanded', 'true'); }
  function closeDrawer() { state.drawer = false; app.classList.remove('drawer'); $('#scrim').hidden = true; $('#btn-drawer').setAttribute('aria-expanded', 'false'); }

  $('#btn-drawer').addEventListener('click', function () { state.drawer ? closeDrawer() : openDrawer(); });
  $('#scrim').addEventListener('click', function () {
    closeDrawer();
    if (window.innerWidth <= 1100 && state.members) { state.members = false; renderTopbar(); }
  });

  document.addEventListener('click', function (e) {
    if (e.target.closest('.popover') || e.target.closest('[data-act]') || e.target.closest('#btn-emoji')) return;
    if (!emojiPop.hidden || !menuPop.hidden) closePopovers();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!emojiPop.hidden || !menuPop.hidden) { closePopovers(); return; }
      if (state.drawer) { closeDrawer(); return; }
    }
    /* Escrever de qualquer lugar cai no campo de mensagem, como no original.
       Só quando nada está focado: espaço e teclas em foco pertencem ao
       controle focado, e roubá-los quebraria a navegação por teclado. */
    if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var active = document.activeElement;
      if (!active || active === document.body || active === app) input.focus();
    }
  });

  window.addEventListener('resize', function () {
    hideTip();
    if (window.innerWidth > 768 && state.drawer) closeDrawer();
  });

  /* ---------------------------------------------------------------- Arranque */

  prepare();
  buildEmojiGrid();
  setTheme(store.get('orbit-theme') === 'light' ? 'light' : 'dark');
  updateStatusLine();

  state.lastChannel[state.guildId] = state.channelId;
  markRead(channel());
  renderAll();
  toBottom();
})();
