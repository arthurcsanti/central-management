// Central Management, celular: lê a Google Agenda e o Gmail do dono, só leitura. Nada disso vai para o Drive nem para o GitHub:
// a cópia fica neste aparelho. Vira tarefa (e aí sim vai ao Drive) só quando a pessoa toca.
var Agenda = (function () {
  'use strict';
  var CAL = 'https://www.googleapis.com/calendar/v3/', GM = 'https://gmail.googleapis.com/gmail/v1/users/me/messages', VALE = 10 * 60000;
  var d = { ev: [], em: [], quando: 0, erroA: '', erroG: '' }, indo = null, vez = 0, avisa = function () { };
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
  async function lerGmail() {
    var r = await Nuvem.chama(GM + '?maxResults=15&fields=' + encodeURIComponent('messages(id)') + '&q=' + encodeURIComponent('in:inbox category:primary newer_than:7d'));
    var l = await Promise.all((r.messages || []).map(function (m) {
      return Nuvem.chama(GM + '/' + encodeURIComponent(m.id) + '?format=metadata&metadataHeaders=From&metadataHeaders=Subject&fields=' + encodeURIComponent('id,threadId,labelIds,snippet,internalDate,payload(headers)'));
    }));
    return l.map(function (m) {
      function cab(n) { return ((m.payload && m.payload.headers || []).filter(function (h) { return String(h.name).toLowerCase() === n; })[0] || {}).value || ''; }
      return { id: m.id, conversa: /^[0-9a-f]+$/i.test(m.threadId || '') ? m.threadId : '', de: limpo(cab('from').replace(/\s*<[^>]*>\s*$/, '').replace(/^"|"$/g, ''), 80), t: limpo(cab('subject'), 160) || 'Sem assunto', x: limpo(m.snippet, 160), novo: (m.labelIds || []).indexOf('UNREAD') >= 0 ? 1 : 0, em: Number(m.internalDate) || 0 };
    }).sort(function (a, b) { return b.em - a.em; });
  }
  // um falhar não atrapalha o outro, e o que já tinha chegado continua na tela
  function buscar(forca) {
    if (indo) return indo; if (!quer('a') && !quer('g')) return Promise.resolve(false);
    if (!forca && new Date().getTime() - d.quando < VALE) return Promise.resolve(false);
    if (!Nuvem.vale() || navigator.onLine === false || !(Dados.meta() || {}).conta) return Promise.resolve(false);
    var minha = vez;
    indo = Promise.all([quer('a') ? lerAgenda().then(function (l) { return { ev: l, erroA: '' }; }, function (e) { return { erroA: texto(e) }; }) : {}, quer('g') ? lerGmail().then(function (l) { return { em: l, erroG: '' }; }, function (e) { return { erroG: texto(e) }; }) : {}]).then(async function (r) {
      indo = null; if (minha !== vez) return false;   // desligou ou trocou de conta no meio: joga fora
      d = Object.assign({}, d, r[0], r[1], { quando: new Date().getTime() }); await Banco.por('goo', d).catch(function () { }); avisa(); return true;
    });
    return indo;
  }
  return {
    iniciar: async function (f) { avisa = f; try { d = Object.assign(d, await Banco.ler('goo')); } catch (e) { } },
    buscar: buscar, quer: quer, dados: function () { return d; }, evento: evento,
    dia: function (iso) { return quer('a') ? d.ev.filter(function (x) { return x.dia <= iso && x.ate >= iso; }) : []; },
    emails: function () { return quer('g') ? d.em : []; },
    // desligar apaga a cópia deste aparelho
    ligar: async function (k, on) { var g = Object.assign({}, (Dados.meta() || {}).goo); g[k] = on ? 1 : 0; vez++; indo = null; if (!on) { d = Object.assign({}, d, k === 'a' ? { ev: [], erroA: '' } : { em: [], erroG: '' }); await Banco.por('goo', d); } d.quando = 0; await Dados.ajustar({ goo: g }); },
    limpar: async function () { vez++; indo = null; d = { ev: [], em: [], quando: 0, erroA: '', erroG: '' }; await Banco.por('goo', d); await Dados.ajustar({ goo: {} }); }
  };
})();
