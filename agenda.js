// Central Management, celular: lê a Google Agenda e o Gmail do dono, só leitura. Nada disso vai para o GitHub.
// Agenda: a cópia fica neste aparelho. Gmail: assunto e nome de quem mandou vão para o Drive do dono (registro correio-pess),
// para o painel do computador; corpo, trecho e endereço de e-mail nunca são guardados.
var Agenda = (function () {
  'use strict';
  var CAL = 'https://www.googleapis.com/calendar/v3/', GM = 'https://gmail.googleapis.com/gmail/v1/users/me/', VALE = 10 * 60000;
  var d = { ev: [], tr: {}, quando: 0, erroA: '', erroG: '' }, indo = null, vez = 0, avisa = function () { };
  function quer(k) { return !!((Dados.meta() || {}).goo || {})[k]; }
  function limpo(s, n) { return String(s || '').replace(/&#(\d+);/g, function (x, c) { return c < 65536 ? String.fromCharCode(c) : ''; }).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e\u2060-\u2064\u034f\u00ad\ufeff]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
  function linkCal(u) { return /^https:\/\/(www\.google\.com\/calendar|calendar\.google\.com)\//.test(u || '') ? u : ''; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function texto(e) { return { apioff: 'Falta ativar esta leitura no projeto do Google.', semperm: 'Falta marcar a permissão na janela do Google.', rede: 'Sem internet. Fica o que já tinha chegado.', renovar: 'Renove o acesso do Google para atualizar.' }[e.tipo] || 'O Google não respondeu. Tento de novo depois.'; }

  // evento do Google -> como o app mostra. Hora no fuso do aparelho; o fim do dia inteiro no Google é o dia seguinte
  function evento(x, cal) {
    var s = x.start || {}, f = x.end || {}, eu = (x.attendees || []).filter(function (a) { return a.self; })[0], a, b, o;
    if (x.status === 'cancelled' || x.eventType === 'workingLocation' || (eu && eu.responseStatus === 'declined')) return null;
    o = { id: 'goo-' + x.id, tipo: 'goo', area: 'pess', t: limpo(x.summary, 160) || 'Sem título', nota: limpo([x.location, cal].filter(Boolean).join(' · '), 200), link: linkCal(x.htmlLink) };
    if (Nucleo.isoValido(s.date)) { o.dia = s.date; o.ate = Nucleo.isoValido(f.date) ? Nucleo.somaDias(f.date, -1) : s.date; }
    else {
      a = new Date(s.dateTime); b = new Date(f.dateTime || s.dateTime); if (isNaN(a.getTime())) return null; if (isNaN(b.getTime())) b = a;
      o.dia = Nucleo.iso(a); o.hora = p2(a.getHours()) + ':' + p2(a.getMinutes()); o.ate = Nucleo.iso(b > a ? new Date(b.getTime() - 1) : a);
    }
    if (o.ate < o.dia) o.ate = o.dia; return o;
  }
  async function lerAgenda() {
    var h = Nucleo.iso(new Date()), de = Nucleo.data(Nucleo.somaDias(h, -40)).toISOString(), ate = Nucleo.data(Nucleo.somaDias(h, 100)).toISOString();
    var l = await Nuvem.chama(CAL + 'users/me/calendarList?maxResults=50&fields=' + encodeURIComponent('items(id,summary,summaryOverride,selected,primary,hidden)')), todos = [], ja = {};
    l = (l.items || []).filter(function (c) { return !c.hidden && (c.primary || c.selected); }).slice(0, 12);
    await Promise.all(l.map(async function (c) {
      var p = '', r, n = 0, nome = c.primary ? '' : c.summaryOverride || c.summary;
      do {
        r = await Nuvem.chama(CAL + 'calendars/' + encodeURIComponent(c.id) + '/events?singleEvents=true&orderBy=startTime&maxResults=250&timeMin=' + encodeURIComponent(de) + '&timeMax=' + encodeURIComponent(ate) + '&fields=' + encodeURIComponent('nextPageToken,items(id,status,eventType,summary,location,start,end,htmlLink,attendees(self,responseStatus))') + (p ? '&pageToken=' + encodeURIComponent(p) : ''));
        (r.items || []).forEach(function (x) { x = evento(x, nome); if (x) todos.push(x); }); p = r.nextPageToken;
      } while (p && ++n < 4);
    }));
    // o mesmo compromisso em duas agendas aparece uma vez
    return todos.filter(function (x) { var k = [x.dia, x.hora || '', x.t.toLowerCase()].join('|'); if (ja[k]) return false; ja[k] = 1; return true; }).sort(function (a, b) { return (a.dia + (a.hora || '')).localeCompare(b.dia + (b.hora || '')); });
  }
  // ---------- Gmail ----------
  // a regra dos grupos é a mesma do computador (app\dia.js): copiada igual, e o teste confere
  var AUTOMATICO = /(^|[^a-z])(no-?reply|nao-?responda|nao_responda|do-?not-?reply|mailer-daemon|newsletter|news@|marketing|notifications?|notificac(ao|oes)|promoc(ao|oes)|ofertas)/;
  var PEDIDO = /\?|\b(pode|poderia|consegue|conseguiria|preciso|precisamos|precisa|favor|por gentileza|me envie|envie|mande|confirme|confirmar|responda|retorne|aguardo|aguardamos|prazo|vence|vencimento|vencid[oa]|urgente|cobranca|pendencia|em atraso|assine|assinar|ate (hoje|amanha|segunda|terca|quarta|quinta|sexta|sabado|domingo|o dia|dia [0-9]|[0-9])|please|could you|can you|deadline|due)\b/;
  function semAcento(s) { return String(s || '').toLowerCase().replace(/[áàâã]/g, 'a').replace(/[éê]/g, 'e').replace(/í/g, 'i').replace(/[óôõ]/g, 'o').replace(/ú/g, 'u').replace(/ç/g, 'c'); }
  function classificar(m) {
    m = m || {};
    if (m.cls === 'voce' || m.cls === 'pendente' || m.cls === 'saber') return m.cls;   // o Claude já leu: vale o que ele disse
    if (m.minha) return 'pendente';
    if (m.auto || m.lista || AUTOMATICO.test(semAcento(m.de) + ' ' + semAcento(m.email))) return 'saber';
    if (m.copia) return 'saber';   // só em cópia: não foi dirigido a você
    return m.pede || PEDIDO.test(semAcento(m.t) + ' ' + semAcento(m.x)) ? 'voce' : 'saber';
  }
  function idOk(x) { return 'correio-ok-' + String(x.conversa || x.id); }
  function resolvido(x) { var r = Dados.pega(idOk(x)); return !!r && (+r.em || 0) >= (+x.em || 0); }   // chegou mensagem nova: volta
  function separar(itens) {
    var o = { voce: [], pendente: [], saber: [], feitos: [] }, k;
    (Array.isArray(itens) ? itens : []).forEach(function (x) { if (x && (x.id || x.conversa)) (resolvido(x) ? o.feitos : o[classificar(x)]).push(x); });
    for (k in o) o[k].sort(function (a, b) { return (+b.em || 0) - (+a.em || 0); });
    return o;
  }
  var ENDERECO = /[^\s<>"'(),;:]+@[^\s<>"'(),;:]+/g, ABERTO = /^(gmail|googlemail|hotmail|outlook|live|yahoo|icloud|me|uol|bol|terra)\./;
  function enderecos(s) { return (String(s || '').toLowerCase().match(ENDERECO) || []).map(function (x) { var p = x.split('@'); return (/^(gmail|googlemail)\.com$/.test(p[1]) ? p[0].replace(/\+.*/, '').replace(/\./g, '') : p[0]) + '@' + p[1]; }); }
  // só o nome vai adiante. Sem nome: o site da empresa, ou o que vem antes do @ em provedor aberto
  function nome(s) {
    var n = limpo(String(s || '').replace(/<[^>]*>/g, ' ').replace(ENDERECO, ' ').replace(/["()]/g, ' '), 80), p; if (n) return n;
    p = (String(s || '').match(ENDERECO) || [''])[0].split('@'); return limpo(p[1] ? ABERTO.test(p[1].toLowerCase()) ? p[0] : p[1] : '', 80);
  }
  // conversa do Gmail -> item do registro. O trecho só serve para saber se pedem algo, e fica por aqui
  function conversa(c) {
    var l = (c.messages || []).filter(function (m) { return !(m.labelIds || []).some(function (x) { return /^(DRAFT|TRASH|SPAM)$/.test(x); }); }).sort(function (a, b) { return Number(a.internalDate) - Number(b.internalDate); }), u = l[l.length - 1], eu = enderecos((Dados.meta() || {}).email)[0] || '', o, t, r; if (!u) return null;
    function cab(m, n) { return ((m.payload && m.payload.headers || []).filter(function (h) { return String(h.name).toLowerCase() === n; })[0] || {}).value || ''; }
    function tem(m, n) { return !!eu && enderecos(cab(m, n)).indexOf(eu) >= 0; }
    function minha(m) { return (m.labelIds || []).indexOf('SENT') >= 0 || tem(m, 'from'); }
    o = l.filter(function (m) { return !minha(m); }).pop(); t = limpo(limpo(cab(u, 'subject'), 400).replace(ENDERECO, '(e-mail)'), 160) || 'Sem assunto';
    r = { id: String(u.id), conversa: /^[0-9a-f]+$/i.test(c.id || '') ? c.id : '', de: (o ? nome(cab(o, 'from')) : nome(cab(u, 'to').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)[0])) || 'Sem remetente', t: t, em: Number(u.internalDate) || 0 };
    r.novo = l.some(function (m) { return (m.labelIds || []).indexOf('UNREAD') >= 0; }) ? 1 : 0; r.minha = minha(u) ? 1 : 0;
    r.auto = o && (cab(o, 'list-unsubscribe') || AUTOMATICO.test(semAcento(cab(o, 'from')))) ? 1 : 0;
    r.copia = !r.minha && !tem(u, 'to') && tem(u, 'cc') ? 1 : 0; r.pede = !r.minha && PEDIDO.test(semAcento(t) + ' ' + semAcento(limpo(u.snippet, 400))) ? 1 : 0;
    return r;
  }
  // só pergunta de novo pela conversa que mudou (historyId); seis por vez, para o Google não reclamar do ritmo
  async function lerGmail() {
    var cx = await Nuvem.chama(GM + 'labels/INBOX?fields=messagesTotal,messagesUnread'), r = await Nuvem.chama(GM + 'threads?maxResults=40&fields=' + encodeURIComponent('threads(id,historyId)') + '&q=' + encodeURIComponent('in:inbox -category:promotions -category:social'));
    var l = r.threads || [], tr = {}, i;
    async function uma(c) {
      var v = (d.tr || {})[c.id], x; if (v && c.historyId && v.h === c.historyId) { tr[c.id] = v; return; }
      try { x = await Nuvem.chama(GM + 'threads/' + encodeURIComponent(c.id) + '?format=metadata' + ['From', 'To', 'Cc', 'Subject', 'List-Unsubscribe'].map(function (h) { return '&metadataHeaders=' + h; }).join('') + '&fields=' + encodeURIComponent('id,messages(id,labelIds,snippet,internalDate,payload(headers))')); }
      catch (e) { if (e.tipo === 'sumiu') return; throw e; }   // apagada entre uma pergunta e outra
      x = conversa(x); if (x) tr[c.id] = { h: c.historyId || '', x: x };
    }
    for (i = 0; i < l.length; i += 6) await Promise.all(l.slice(i, i + 6).map(uma));
    return { tr: tr, total: Number(cx.messagesTotal) || 0, naoLidos: Number(cx.messagesUnread) || 0 };
  }
  // correio-pess vai ao Drive do dono: assunto e nome de quem mandou. Só grava quando algo mudou
  async function guardaCorreio(g) {
    var a = new Date(), r = await Dados.gravar([function (t) {
      var v = t['correio-pess'], ja = {}, l; if (!v || v.apagado) v = null;
      (v && Array.isArray(v.itens) ? v.itens : []).forEach(function (x) { if (x) ja[x.conversa || x.id] = x; });
      // sem mensagem nova, fica o que outros escreveram no item (cls, do Claude)
      l = Object.keys(g.tr).map(function (k) { var x = g.tr[k].x, o = ja[x.conversa || x.id]; return o && (+o.em || 0) >= x.em ? Object.assign({}, o, x) : x; }).sort(function (x, y) { return y.em - x.em || (x.id < y.id ? -1 : 1); });
      if (v && v.total === g.total && v.naoLidos === g.naoLidos && JSON.stringify(v.itens) === JSON.stringify(l)) return null;
      return Object.assign({}, v, { id: 'correio-pess', tipo: 'cfg', em: Nucleo.iso(a) + 'T' + p2(a.getHours()) + ':' + p2(a.getMinutes()), total: g.total, naoLidos: g.naoLidos, itens: l });
    }]);
    if (r[0]) Nuvem.mudou();
  }
  function correio() { var r = Dados.pega('correio-pess'); return r && Array.isArray(r.itens) ? r : null; }
  async function tiraCorreio() { if (Dados.pega('correio-pess')) { await Dados.apagar('correio-pess'); Nuvem.mudou(); } }
  // um falhar não atrapalha o outro, e o que já tinha chegado continua na tela
  function buscar(forca) {
    if (indo) return indo; if (!quer('a') && !quer('g')) return Promise.resolve(false);
    if (!forca && new Date().getTime() - d.quando < VALE) return Promise.resolve(false);
    if (!Nuvem.vale() || navigator.onLine === false || !(Dados.meta() || {}).conta) return Promise.resolve(false);
    var minha = vez;
    indo = Promise.all([quer('a') ? lerAgenda().then(function (l) { return { ev: l, erroA: '' }; }, function (e) { return { erroA: texto(e) }; }) : {}, quer('g') ? lerGmail().then(function (l) { return { gm: l, tr: l.tr, erroG: '' }; }, function (e) { return { erroG: texto(e) }; }) : {}]).then(async function (r) {
      indo = null; if (minha !== vez) return false;   // desligou ou trocou de conta no meio: joga fora
      if (r[1].gm) { try { await guardaCorreio(r[1].gm); } catch (e) { r[1] = { erroG: 'Li o Gmail, mas não consegui gravar neste aparelho.' }; } delete r[1].gm; }
      if (minha !== vez) { if (!quer('g')) await tiraCorreio(); return false; }
      d = Object.assign({}, d, r[0], r[1], { quando: new Date().getTime() }); await Banco.por('goo', d).catch(function () { }); avisa(); return true;
    });
    return indo;
  }
  return {
    iniciar: async function (f) { avisa = f; try { d = Object.assign(d, await Banco.ler('goo')); if (d.em) { delete d.em; d.quando = 0; } } catch (e) { } },
    buscar: buscar, quer: quer, dados: function () { return d; }, evento: evento,
    dia: function (iso) { return quer('a') ? d.ev.filter(function (x) { return x.dia <= iso && x.ate >= iso; }) : []; },
    correio: correio, emails: function () { var r = correio(); return r ? r.itens : []; }, classificar: classificar, separar: separar, idOk: idOk, conversa: conversa,
    // desligar apaga a cópia deste aparelho e, no Gmail, também a lista que estava no Drive
    ligar: async function (k, on) { var g = Object.assign({}, (Dados.meta() || {}).goo); g[k] = on ? 1 : 0; vez++; indo = null; if (!on) { d = Object.assign({}, d, k === 'a' ? { ev: [], erroA: '' } : { tr: {}, erroG: '' }); await Banco.por('goo', d); } d.quando = 0; await Dados.ajustar({ goo: g }); if (k === 'g' && !on) await tiraCorreio(); },
    limpar: async function () { vez++; indo = null; d = { ev: [], tr: {}, quando: 0, erroA: '', erroG: '' }; await Banco.por('goo', d); await Dados.ajustar({ goo: {} }); await tiraCorreio(); }
  };
})();
