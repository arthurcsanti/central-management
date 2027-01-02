// Central Management, celular: telas. Os botões são ligados por data-a (sem código dentro do HTML) e o que está sendo digitado fica em R até guardar.
var App = (function () {
  'use strict';
  var N = Nucleo, E = { tela: 'hoje', man: '', dia: '', filtro: '', aba: 'aulas', aula: '', vista: 'res', sim: '', i: 0, modal: null, viagem: '', trab: '', mat: '', mab: 'ass', ass: '', fim: 0 }, R = {}, atrasado = false, tGuarda = 0;
  var SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], SEMN = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  var IC = { hoje: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6', cal: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4', acad: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6', fin: 'M3 6h18v13H3zM3 10h18M7 15h4', sau: 'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z', via: 'M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', chat: 'M4 5h16v11H9l-5 4z', cfg: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6', mais: 'M12 5v14M5 12h14', menu: 'M4 6h16M4 12h16M4 18h16', ata: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5' };
  var TELAS = [['hoje', 'Hoje'], ['cal', 'Agenda'], ['acad', 'Faculdade'], ['sau', 'Saúde'], ['fin', 'Financeiro'], ['jogo', 'Desafio'], ['via', 'Viagens'], ['chat', 'Claude'], ['ata', 'Atalhos'], ['cfg', 'Ajustes']];

  // ---------- miudezas ----------
  function $(i) { return document.getElementById(i); }
  function e(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function T() { return Dados.todos(); }
  function L(tipo, f) { return N.lista(T(), tipo, f); }
  function hoje() { return N.iso(new Date()); }
  function min() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function pl(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function hm(m) { m = Math.round(+m || 0); var h = Math.floor(m / 60), r = m % 60; return h ? h + 'h' + (r ? (r < 10 ? '0' : '') + r : '') : r + ' min'; }
  function rs(v) { return 'R$ ' + (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function br(i) { return i ? i.slice(8) + '/' + i.slice(5, 7) : 'sem data'; }
  function brs(i) { return N.isoValido(i) ? SEM[N.data(i).getDay()] + ', ' + br(i) : 'sem data'; }
  function brh(ms) { var d = new Date(ms), t = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); return N.iso(d) === hoje() ? 'às ' + t : 'em ' + br(N.iso(d)) + ', às ' + t; }
  IC.jogo = 'M5 21h14M12 17v4M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4';
  IC.atualiza = 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7';
  // versão nova: manda o aparelho buscar no site, espera ficar guardada e abre de novo. Rascunho e dados ficam.
  var novaV = false;
  async function atualiza() {
    if (navigator.onLine === false) return toast('Sem internet para buscar a versão nova.', true);
    toast('Procurando versão nova...');
    var s = navigator.serviceWorker, r, w, t;
    try {
      r = s && (await s.getRegistration()); if (r) await r.update();
      w = r && (r.installing || r.waiting);
      if (w && w.state !== 'activated') await new Promise(function (ok, nao) { var x = setTimeout(function () { nao(new Error('demorou')); }, 60000); function ve() { if (w.state === 'activated') { clearTimeout(x); ok(); } else if (w.state === 'redundant') { clearTimeout(x); nao(new Error('parou')); } } w.addEventListener('statechange', ve); ve(); });
      t = await fetch('./versao.js', { cache: 'no-store' }); if (!t.ok) throw new Error('site'); t = (/'([0-9a-f]{6,})'/.exec(await t.text()) || [])[1]; if (!t) throw new Error('site');
    } catch (x) { return toast('Não consegui buscar a versão nova. Confira a internet e tente de novo.', true); }
    if (typeof VERSAO === 'string' && t === VERSAO) { novaV = false; des(); return toast('Você já está na versão mais nova.'); }
    try { guardaAberta(); await Banco.por('rasc', R); } catch (x) { }
    location.reload();
  }
  function ic(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '"/></svg>'; }
  function bt(a, t, v, c) { return '<button type="button" class="bt ' + (c || '') + '" data-a="' + a + '" data-v="' + e(v) + '">' + t + '</button>'; }
  function seg(a, l, on) { return '<div class="seg">' + l.map(function (o) { return '<button type="button" class="' + (on === o[0] ? 'on' : '') + '" aria-pressed="' + (on === o[0]) + '" data-a="' + a + '" data-v="' + e(o[0]) + '">' + e(o[1]) + '</button>'; }).join('') + '</div>'; }
  function v(k, d) { return k in R ? R[k] : d == null ? '' : String(d); }
  function n(k, d) { return Math.max(0, parseFloat(String(v(k, d)).replace(',', '.')) || 0); }
  function limpa(p) { Object.keys(R).forEach(function (k) { if (k.indexOf(p) === 0) delete R[k]; }); }
  function campo(t, k, d, o) {
    o = o || {}; var at = ' id="' + k.replace(/[^\w-]/g, '_') + '" data-r="' + e(k) + '"' + (o.dica ? ' placeholder="' + e(o.dica) + '"' : ''), x = v(k, d), h;
    if (o.op) h = '<select' + at + '>' + o.op.map(function (p) { return '<option value="' + e(p[0]) + '"' + (String(p[0]) === x ? ' selected' : '') + '>' + e(p[1]) + '</option>'; }).join('') + '</select>';
    else if (o.linhas) h = '<textarea rows="' + o.linhas + '"' + at + '>' + e(x) + '</textarea>';
    else h = '<input type="' + (o.tipo || 'text') + '"' + (o.tipo === 'number' ? ' inputmode="decimal" min="0"' : '') + at + ' value="' + e(x) + '">';
    return '<label class="campo"><span>' + t + '</span>' + h + '</label>';
  }
  function cx(t, h, c) { return '<section class="cx ' + (c || '') + '">' + (t ? '<h2>' + t + '</h2>' : '') + h + '</section>'; }
  function cab(t, s, b) { return '<div class="cab"><div><h1>' + t + '</h1>' + (s ? '<span class="mudo">' + s + '</span>' : '') + '</div>' + (b ? '<div class="linha">' + b + '</div>' : '') + '</div>'; }
  function kv(a, b) { return '<div class="kv"><span>' + a + '</span><span>' + b + '</span></div>'; }
  function vazio(t) { return '<p class="mudo">' + t + '</p>'; }
  function nl(t) { return '<p class="texto">' + e(t) + '</p>'; }
  function toast(t, ruim) { var x = $('toast'); x.textContent = t; x.className = 'on' + (ruim ? ' ruim' : ''); clearTimeout(toast.t); toast.t = setTimeout(function () { x.className = ''; }, 4500); }
  function metas() { return L('meta', function (m) { return !m.cartao; }); }   // o registro 'cartao' é do computador, não é meta
  function materias() { return L('materia').sort(function (a, b) { return String(a.nome).localeCompare(b.nome); }); }
  function mat(id) { var m = Dados.pega(id); return m ? m.nome : 'Sem matéria'; }
  function ativas() { return materias().filter(function (m) { return !m.concluida; }); }   // concluída fica guardada, mas sai da agenda e das listas de escolha
  function opMat(vaz, atual) { return (vaz ? [['', vaz]] : []).concat(materias().filter(function (m) { return !m.concluida || m.id === atual; }).map(function (m) { return [m.id, m.nome]; })); }
  // o que é de matéria concluída só aparece nas listas depois de Mostrar concluídas
  function ve(x) { return !!E.fim || !N.daConcluida(T(), x); }
  function botaoFim() { var n = materias().length - ativas().length; return n ? '<div class="linha topo">' + bt('verFim', E.fim ? 'Esconder concluídas' : 'Mostrar concluídas (' + n + ')', '', 'm') + '</div>' : ''; }
  function daGrade(dia) { var d = N.data(dia).getDay(); return ativas().filter(function (m) { return (m.dias || []).indexOf(d) >= 0; }); }
  function porDia(a, b) { return String(a.dia || '').localeCompare(b.dia || ''); }
  // grava, e só depois de o aparelho confirmar é que avisa. O Drive tem o próprio aviso, no alto da tela
  async function grava(l, msg, depois) {
    try { var r = await Dados.gravar([].concat(l)); if (depois) depois(r); Nuvem.mudou(); des(); if (msg) toast(msg); return r; }
    catch (x) { toast(/versão/.test(x.message) ? x.message : 'Não consegui gravar neste aparelho. Confira o espaço livre e tente de novo.', true); return null; }
  }
  function muda(id, c, msg) { return grava(Dados.com(id, c), msg); }
  function copia(t, ok) {
    function b() { var a = document.createElement('textarea'), r = false; a.value = t; document.body.appendChild(a); a.select(); try { r = document.execCommand('copy'); } catch (x) { } a.remove(); toast(r ? ok : 'Não consegui copiar.', !r); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast(ok); }, b); else b();
  }
  function pedido(acao, alvo, texto) { return { tipo: 'pedido', acao: acao, alvo: alvo || '', texto: texto || '', estado: 'novo' }; }
  function recado() { return Dados.meta().gemini && navigator.onLine !== false ? 'Pedido guardado. Perguntando ao Gemini.' : 'Pedido guardado. O Claude responde quando o computador ligar.'; }
  function esperando(acao, alvo) { return L('pedido', function (p) { return p.acao === acao && p.alvo === alvo && p.estado === 'novo'; }).length > 0; }
  function btPede(acao, alvo, t) { return esperando(acao, alvo) ? '<span class="sel avi">' + t + ': esperando o computador</span>' : bt('pede', t, acao + '|' + alvo, 'm'); }

  // ---------- hoje ----------
  function linha(t) {
    var m = t.materia && Dados.pega(t.materia);
    return '<div class="tf a-' + e(t.area) + (t.feito ? ' f' : '') + '"><button type="button" class="ck" role="checkbox" aria-checked="' + !!t.feito + '" aria-label="Concluir: ' + e(t.t) + '" data-a="feito" data-v="' + e(t.id) + '"></button><button type="button" class="t" data-a="tarefa" data-v="' + e(t.id) + '">' + e(t.t) + '</button><div class="s"><span class="pt"></span>' + (t.hora ? '<span>' + e(t.hora) + '</span>' : '') + '<span>' + hm(t.min) + '</span>' + (m ? '<span>' + e(m.nome) + '</span>' : '') + (t.org ? '<span>' + e(t.org) + '</span>' : '') + (t.vence && t.vence !== t.dia ? '<span class="sel avi">entrega ' + brs(t.vence) + '</span>' : '') + (t.espera ? '<span class="sel">em espera</span>' : '') + '</div>' + (t.feito ? '' : bt('adia', 'Outro dia', t.id, 'm b')) + '</div>';
  }
  function linhas(l, vaz) { return l.length ? l.map(linha).join('') : vazio(vaz); }
  // ev = é a agenda da hora: leva o nome e os eventos do dia
  function bloco(a, dia, ev) { var l = N.doDia(T(), dia, a), f = l.filter(function (t) { return t.feito; }).length; return cx('<span class="pt"></span> ' + (ev ? 'Agenda: ' : '') + N.AREAS[a] + ' <span class="mudo">' + f + ' de ' + l.length + '</span>', (ev || []).map(linhaEv).join('') + linhas(l, ev && ev.length ? 'Sem tarefas.' : 'Nada marcado.'), 'a-' + a); }
  function perfil() { return E.man && usa(E.man) ? E.man : N.perfil(N.cfg(T()), hoje(), min(), T()); }
  function usa(k) { return N.usa(T(), k); }
  function telas() { return TELAS.filter(function (t) { return usa(t[0]); }); }
  // a terceira tela da barra de baixo: Faculdade ou, sem ela, a primeira ligada
  function daBarra() { return ['acad', 'sau', 'fin', 'jogo', 'via', 'chat'].filter(usa)[0]; }
  function faixa(c, p) {
    var h = hoje(); if (N.fds(h)) return '<div class="dia"><div class="a-pess on" style="width:100%">Fim de semana: pessoal' + (N.areas(T(), true).length === 3 ? ', com os três painéis' : '') + '</div></div>';
    var a = N.minutos(c.profDe), b = N.minutos(c.profAte), d = N.minutos(c.pessAte), f = N.minutos(c.acadAte), tot = f - a;
    if (!(a < b && b <= d && d <= f)) return '';
    function p1(x, y, k, t) { return '<div class="a-' + k + (p === k ? ' on' : '') + '" style="width:' + (y - x) / tot * 100 + '%">' + t + '</div>'; }
    return '<div class="dia">' + N.faixas(c, T()).map(function (x) { return p1(x[0], x[1], x[2], x[2] === 'acad' ? 'Acad.' : N.AREAS[x[2]]); }).join('') + '<i style="left:' + Math.max(0, Math.min(100, (min() - a) / tot * 100)) + '%"></i></div>';
  }
  function eventos(dia) {
    return N.visiveis(T(), 'evento', function (x) { return x.dia === dia || (x.ate && x.dia <= dia && x.ate >= dia); })
      .concat(N.visiveis(T(), 'prova', function (x) { return x.dia === dia; }).map(function (x) { return { id: x.id, tipo: 'prova', area: 'acad', t: 'Prova: ' + mat(x.materia) }; }))
      .concat(N.visiveis(T(), 'trabalho', function (x) { return x.vence === dia; }).map(function (x) { return { id: x.id, tipo: 'trabalho', area: 'acad', t: 'Entrega: ' + x.t }; }))
      .concat(N.visiveis(T(), 'viagem', function (x) { return x.de <= dia && x.ate >= dia; }).map(function (x) { return { id: x.id, tipo: 'viagem', area: 'pess', t: 'Viagem: ' + x.t }; }))
      .concat(Agenda.dia(dia).filter(function (g) { return !L('evento', function (x) { return x.dia === g.dia && String(x.t).trim().toLowerCase() === g.t.toLowerCase(); }).length; }))
      .concat(usa('fin') ? contasDoDia(dia) : []).concat(cenDatas(dia, dia));
  }
  function linhaEv(x) { return '<div class="kv a-' + e(x.area) + '"><span><span class="pt"></span> <b>' + (x.hora ? e(x.hora) + ' ' : '') + e(x.t) + '</b>' + (x.nota ? '<br><span class="mudo">' + e(x.nota) + '</span>' : '') + '</span>' + (x.tipo === 'goo' ? (x.link ? fora(x.link, 'Abrir') : '') : x.tipo === 'cen' ? '' : x.tipo === 'conta' ? bt('ir', 'Abrir', 'fin', 'm') : bt('abreEv', 'Abrir', x.id, 'm')) + '</div>'; }
  function fora(u, t) { return '<a class="bt m" href="' + e(u) + '" target="_blank" rel="noopener noreferrer">' + t + '</a>'; }
  // cenário do mercado: o computador grava o registro 'cenario' com o que a Central Cenário leu dos e-mails
  function cenario() { var c = T().cenario; return c && !c.apagado && usa('next') ? c : {}; }
  function cenDatas(de, ate) { return (Array.isArray(cenario().datas) ? cenario().datas : []).filter(function (x) { return x && N.isoValido(x.dia) && x.dia >= de && x.dia <= ate; }).map(function (x) { return { tipo: 'cen', area: 'prof', dia: x.dia, t: String(x.t || 'Cenário'), nota: x.x || '' }; }); }
  function resumo() {
    var mes = E.res === 'mes', d = N.data(E.dia), de = mes ? N.iso(new Date(d.getFullYear(), d.getMonth(), 1)) : N.somaDias(E.dia, -((d.getDay() + 6) % 7)), ate = mes ? N.iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)) : N.somaDias(de, 6), x, l, o = '', q = 0, vg = Array.isArray(cenario().vigor) ? cenario().vigor : [], ja = {};
    for (x = de; x <= ate; x = N.somaDias(x, 1)) { l = eventos(x).filter(function (v) { var k = v.id || v.t + v.dia; if (ja[k]) return false; ja[k] = 1; return true; }); if (!l.length) continue; q += l.length; o += '<h3 class="topo">' + SEMN[N.data(x).getDay()] + ', ' + br(x) + '</h3>' + l.map(linhaEv).join(''); }
    var td = 0, ft = 0; for (x = de; x <= ate; x = N.somaDias(x, 1)) N.doDia(T(), x).forEach(function (t) { td++; if (t.feito) ft++; });
    return cx('Como está ' + (mes ? 'o mês' : 'a semana') + ' <span class="mudo">' + br(de) + ' a ' + br(ate) + '</span>', seg('res', [['', 'Semana'], ['mes', 'Mês']], E.res || '') + '<p class="topo">' + pl(q, 'evento', 'eventos') + ' e ' + pl(td, 'tarefa', 'tarefas') + (td ? ', ' + pl(ft, 'feita', 'feitas') : '') + '.</p>' + o
      + (vg.length ? '<h3 class="topo">Mercado: valendo agora</h3>' + vg.slice(0, 12).map(function (v) { return kv('<b>' + e(v.t) + '</b>' + (v.arm ? '<br><span class="mudo">' + e(v.arm) + '</span>' : ''), e(v.valor || '')); }).join('') + (cenario().em ? '<p class="mudo">Da Central Cenário, em ' + br(String(cenario().em).slice(0, 10)) + '.</p>' : '') : ''));
  }
  function quandoEm(ms) { var x = new Date(ms), i = N.iso(x); return i === hoje() ? ('0' + x.getHours()).slice(-2) + ':' + ('0' + x.getMinutes()).slice(-2) : br(i); }
  function emItem(x, feito) {
    var k = String(x.conversa || x.id), q = +x.em ? quandoEm(+x.em) : '';
    return '<div class="email"><b>' + e(x.t || 'Sem assunto') + '</b>' + (x.novo && !feito ? ' <span class="sel avi">novo</span>' : '') + '<br><span class="mudo">' + e(x.de || 'Sem remetente') + (q ? ', ' + q : '') + '</span><div class="linha">'
      + (/^[0-9a-f]+$/i.test(String(x.conversa || '')) ? fora('https://mail.google.com/mail/u/0/#all/' + x.conversa, 'Abrir') : '') + bt(feito ? 'emailVolta' : 'emailFeito', feito ? 'Reabrir' : 'Resolvido', k, 'm') + (feito ? '' : bt('emailTarefa', 'Virar tarefa', x.id, 'm')) + '</div></div>';
  }
  function emGrupo(t, l, vaz, feito) { var m = E.maisEm ? l.length : 3; return '<h3 class="topo">' + t + ' <span class="mudo">' + l.length + '</span></h3>' + (l.length ? l.slice(0, m).map(function (x) { return emItem(x, feito); }).join('') : vazio(vaz)) + (l.length > m ? vazio('E mais ' + (l.length - m) + '.') : ''); }
  function cxEmail() {
    var r = Agenda.correio(), d = Agenda.dados(), er = Agenda.quer('g') && d.erroG ? '<p class="sel avi largo">' + e(d.erroG) + '</p>' : '', g, mais;
    if (!r) return Agenda.quer('g') ? cx('Caixa pessoal', er || vazio('Esperando a primeira leitura do Gmail.')) : '';
    g = Agenda.separar(r.itens); mais = E.maisEm || g.voce.length > 3 || g.pendente.length > 3 || g.saber.length > 3 || (E.emFeitos && g.feitos.length > 3);
    return cx('Caixa pessoal', er + '<p>' + pl(+r.total || 0, 'e-mail na caixa', 'e-mails na caixa') + ', ' + pl(+r.naoLidos || 0, 'não lido', 'não lidos') + '.</p>'
      + emGrupo('Precisa de você', g.voce, 'Nada esperando por você.') + emGrupo('Pendente', g.pendente, 'Nenhuma resposta em aberto.') + emGrupo('Só para saber', g.saber, 'Nada por aqui.') + (E.emFeitos && g.feitos.length ? emGrupo('Resolvidos', g.feitos, '', true) : '')
      + (mais || g.feitos.length ? '<div class="linha topo">' + (mais ? bt('maisEm', E.maisEm ? 'Mostrar menos' : 'Ver todos', '', 'm') : '') + (g.feitos.length ? bt('emFeitos', E.emFeitos ? 'Esconder resolvidos' : 'Ver resolvidos (' + g.feitos.length + ')', '', 'm') : '') + '</div>' : ''));
  }
  function cxGoogle() {
    var d = Agenda.dados(), al = Agenda.quer('a') || Agenda.quer('g');
    function um(k, nome, er) { return '<h3 class="topo">' + nome + '</h3>' + seg('goo', [[k + '1', 'Ligado'], [k + '0', 'Desligado']], k + (Agenda.quer(k) ? '1' : '0')) + (Agenda.quer(k) && er ? '<p class="sel avi largo">' + e(er) + '</p>' : ''); }
    return cx('Google Agenda e Gmail', '<p>Os compromissos entram em Hoje e na Agenda. Passagens, reservas e ingressos que chegam no Gmail o Google costuma pôr na agenda sozinho.</p>' + um('a', 'Google Agenda', d.erroA) + um('g', 'E-mails do Gmail', d.erroG) + (al ? '<div class="linha topo">' + bt('buscaGoo', 'Buscar agora', '', 'm') + '</div>' : '') + '<p class="mudo topo">Só leitura: o app não envia, não apaga e não muda nada na sua conta. A agenda fica só neste aparelho. Do Gmail, o assunto e o nome de quem mandou vão para o seu Google Drive, para aparecer também no computador. O texto do e-mail e os endereços nunca são guardados.</p>');
  }
  function aulaHoje() { var g = daGrade(hoje()); return g.length ? cx('Aula de hoje: ' + g.map(function (m) { return e(m.nome); }).join(', '), '<div class="linha">' + bt('colar', 'Colar transcrição', '', 'p') + bt('aulaFotos', 'Fotos do quadro') + '</div>', 'a-acad') : ''; }
  var V = {};
  // os da área primeiro; cenário do mercado só no profissional (na Agenda aparece sempre)
  function evHoje(dia, p) { var l = eventos(dia).filter(function (x) { return x.tipo !== 'cen' || p === 'prof'; }); function da(x) { return (x.area || 'pess') === p; } return l.filter(da).concat(l.filter(function (x) { return !da(x); })); }
  // caixas que só mandam números: quem escreve é o computador
  function cxNumeros(id, nome, cl, vaz) {
    var r = Dados.pega(id), em = r && String(r.em || ''), ok = function (n) { return typeof n === 'number' && isFinite(n) && n >= 0; }; if (!r || !ok(r.total)) return cx(nome, vazio(vaz), cl);
    return cx(nome, kv('Na caixa de entrada', pl(Math.floor(r.total), 'e-mail', 'e-mails')) + (ok(r.naoLidos) ? kv('Sem ler', pl(Math.floor(r.naoLidos), 'não lido', 'não lidos')) : '') + (N.isoValido(em.slice(0, 10)) ? '<p class="mudo topo">Contado em ' + br(em.slice(0, 10)) + (/T\d\d:\d\d/.test(em) ? ' às ' + em.slice(11, 16) : '') + '.</p>' : ''), cl);
  }
  V.hoje = function () {
    var h = hoje(), c = N.cfg(T()), auto = N.perfil(c, h, min(), T()), ar = N.areas(T(), true), w = N.fds(h), p = w ? 'pess' : perfil(), at = N.atrasadas(T(), h), ev = evHoje(h, p), falta = N.doDia(T(), h).filter(function (t) { return !t.feito && !t.espera; }).length, fin = N.doDia(T(), h, 'fin').length;
    var o = cab(SEMN[N.data(h).getDay()] + ', ' + br(h), pl(falta, 'pendência', 'pendências') + ' para hoje') + (N.novato(T()) ? cx('Monte o seu perfil', '<p>Diga se você trabalha, se estuda e o que quer acompanhar. O app mostra só isso, e você muda quando quiser.</p><p class="mudo">Já usa em outro aparelho? Ligue o Google Drive em Ajustes, e o perfil vem junto.</p>' + bt('perfilEdita', 'Montar meu perfil', '', 'p')) : '') + faixa(c, auto);
    if (!w && ar.length > 1) o += seg('perfil', [['', 'Automático']].concat(ar.map(function (x) { return [x, N.AREAS[x]]; })), usa(E.man) ? E.man : '');
    var dg = discordou(); if (dg.length) o += cx('O Gemini respondeu diferente do Claude', '<p>' + (dg.length === 1 ? 'Em um pedido, vale' : 'Em ' + dg.length + ' pedidos, vale') + ' a resposta do Claude. Veja o ponto da diferença.</p>' + bt('ir', 'Ver', 'chat', 'p'), 'aviso');
    // igual ao computador (app\dia.js): primeiro a agenda da área da hora, depois as caixas dela, o que ficou para trás e as outras áreas
    var tras = at.length ? cx('Ficaram para trás <span class="mudo">' + at.length + '</span>', at.sort(porDia).map(linha).join('') + bt('trazer', 'Trazer todas para hoje', '', 'm'), 'aviso') : '', caixas = (p === 'prof' ? !usa('next') ? '' : cxNumeros('correio-trab', 'Caixa do trabalho', 'a-prof', 'A contagem do Outlook ainda não está ligada.') : p === 'acad' ? cxNumeros('correio-acad', 'Caixa da universidade', 'a-acad', 'A conta da universidade ainda não está ligada.') : '') + cxEmail();
    if (w) {
      var s = N.carga(T(), h), lim = +c.limiteFds || 480;
      o += cx('Agenda de hoje', ev.map(linhaEv).join('') + kv('<b>Tempo marcado hoje</b>', hm(s) + ' de ' + hm(lim)) + '<div class="prog"><i style="width:' + Math.min(100, s / lim * 100) + '%"></i></div>' + (s > lim ? '<p class="sel err largo">Passou ' + hm(s - lim) + '. Escolha o que vai para outro dia.</p>' : ''));
      return o + '<div class="g3" style="margin-bottom:14px">' + ['pess', 'acad', 'prof'].filter(usa).map(function (x) { return bloco(x, h); }).join('') + (fin ? bloco('fin', h) : '') + '</div>' + caixas + tras;
    }
    return o + bloco(p, h, ev) + (p === 'acad' ? aulaHoje() : '') + caixas + tras + '<div class="g2">' + ar.filter(function (x) { return x !== p; }).map(function (x) { return bloco(x, h); }).join('') + (fin ? bloco('fin', h) : '') + '</div>';
  };

  // ---------- agenda ----------
  V.cal = function () {
    var d = N.data(E.dia), pr = N.iso(new Date(d.getFullYear(), d.getMonth(), 1)), ini = N.somaDias(pr, -N.data(pr).getDay()), h = hoje(), i, x, l;
    if (!usa(E.filtro)) E.filtro = '';
    function f(t) { return !E.filtro || t.area === E.filtro; }
    var o = cab(MES[d.getMonth()] + ' de ' + d.getFullYear(), '', bt('mes', 'Anterior', -1) + bt('mes', 'Próximo', 1) + bt('diaHoje', 'Hoje')) + seg('filtro', N.opAreas(T(), [['', 'Tudo']]), E.filtro) + '<div class="g2"><div class="mes">' + SEM.map(function (s) { return '<span>' + s + '</span>'; }).join('');
    for (i = 0; i < 42; i++) {
      x = N.somaDias(ini, i); l = eventos(x).concat(N.doDia(T(), x)).filter(f);
      o += '<button type="button" class="' + (N.data(x).getMonth() !== d.getMonth() ? 'fora ' : '') + (x === E.dia ? 'on ' : '') + (x === h ? 'hoje' : '') + '" data-a="dia" data-v="' + x + '" aria-label="' + brs(x) + ', ' + pl(l.length, 'item', 'itens') + '"><b>' + (+x.slice(8)) + '</b>' + l.slice(0, 3).map(function (t) { return '<em class="a-' + e(t.area) + (t.feito ? ' f' : '') + '">' + e(t.t) + '</em>'; }).join('') + (l.length > 3 ? '<small>+' + (l.length - 3) + '</small>' : '') + '</button>';
    }
    var ev = eventos(E.dia).filter(f);
    return o + '</div>' + cx(SEMN[d.getDay()] + ', ' + br(E.dia), ev.map(linhaEv).join('') + linhas(N.doDia(T(), E.dia).filter(f), ev.length ? 'Sem tarefas.' : 'Dia livre.') + '<div class="linha topo">' + bt('novaTarefa', 'Nova tarefa', E.dia, 'p') + bt('novoEvento', 'Novo evento', E.dia) + '</div>') + '</div>' + resumo();
  };

  // ---------- faculdade ----------
  var F = {};
  V.acad = function () { return cab('Faculdade') + '<div class="pilulas" role="tablist">' + [['aulas', 'Aulas'], ['provas', 'Provas'], ['quest', 'Questões'], ['trab', 'Trabalhos'], ['grade', 'Matérias']].map(function (a) { return '<button type="button" role="tab" aria-selected="' + (E.aba === a[0]) + '" class="bt' + (E.aba === a[0] ? ' p' : '') + '" data-a="aba" data-v="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>' + F[E.aba](); };
  function linhaArq(id) { var a = Dados.pega(id); return a ? '<div class="kv"><span>' + e(a.nome) + '<br><span class="sel ' + (a.drive ? 'ok">no Drive' : 'avi">neste aparelho') + '</span></span><span class="linha">' + bt('verArq', 'Ver', id, 'm') + bt('pedeTirar', 'Tirar', id, 'm') + '</span></div>' : ''; }
  function sobe(alvo, k, t, img) { return '<label class="solta"><input type="file" multiple' + (img ? ' accept="image/*"' : '') + ' data-m="sobe" data-v="' + e(alvo) + '|' + k + '">' + t + '</label>'; }
  F.aulas = function () {
    var l = L('aula').filter(ve).sort(function (a, b) { return porDia(b, a) || b.criado - a.criado; }), a = Dados.pega(E.aula), o = '<div class="linha baixo">' + bt('colar', 'Colar transcrição', '', 'p') + bt('novaAula', 'Nova aula ou palestra') + '</div>';
    if (!a) return o + cx('Aulas guardadas', l.length ? l.map(function (x) { return '<button type="button" class="item" data-a="aula" data-v="' + e(x.id) + '"><b>' + e(x.t) + '</b><span class="mudo">' + (x.materia ? e(mat(x.materia)) : 'Fora da grade') + ', ' + brs(x.dia) + (x.resumo ? '' : x.transcricao ? ' · resumo pendente' : ' · sem transcrição') + '</span></button>'; }).join('') : vazio('Nenhuma aula ainda. No Gravador, toque em três pontos, Copiar Transcrição, e cole aqui.'), 'a-acad') + botaoFim();
    var c = E.vista === 'res' ? (a.resumo ? nl(a.resumo) : vazio(a.transcricao ? 'O Claude escreve o resumo quando o computador ligar.' : 'Cole a transcrição para ter o resumo.')) + avisosAula(a)
      : E.vista === 'tr' ? (a.transcricao ? nl(a.transcricao) : vazio('Ainda sem transcrição.')) + bt('colarNa', 'Colar transcrição', a.id, 'p')
        : E.vista === 'fo' ? (a.fotos || []).map(linhaArq).join('') + sobe(a.id, 'fotos', 'Adicionar fotos do quadro', 1) : (a.arqs || []).map(linhaArq).join('') + sobe(a.id, 'arqs', 'Adicionar arquivos da aula');
    return bt('aula', 'Todas as aulas', '', 'm baixo') + cx(e(a.t), '<p class="mudo">' + (a.materia ? e(mat(a.materia)) : 'Fora da grade') + ', ' + brs(a.dia) + '</p>' + seg('vista', [['res', 'Resumo'], ['tr', 'Transcrição'], ['fo', 'Fotos'], ['ar', 'Arquivos']], E.vista) + '<div class="topo">' + c + '</div><div class="linha topo">' + bt('editaAula', 'Editar', a.id, 'm') + bt('pedeApagar', 'Apagar', a.id, 'm') + '</div>', 'a-acad');
  };
  // material escrito pelo computador: {titulo, sub, blocos: [{t, p, l}], refs}; texto ou id de arquivo também vale
  function material(nome, m) {
    if (!m) return ''; if (typeof m === 'string') return '<h3>' + nome + '</h3>' + (Dados.pega(m) ? linhaArq(m) : nl(m)); if (typeof m !== 'object') return '';
    return '<details><summary>' + nome + (m.titulo ? ': ' + e(m.titulo) : '') + '</summary>' + (m.sub ? '<p class="mudo">' + e(m.sub) + '</p>' : '') + [].concat(m.blocos || []).map(function (b) { b = b || {}; return (b.t ? '<h3 class="topo">' + e(b.t) + '</h3>' : '') + [].concat(b.p || []).map(nl).join('') + ((b.l || []).length ? '<ul class="passos">' + [].concat(b.l).map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' : ''); }).join('') + ((m.refs || []).length ? '<h3 class="topo">Referências</h3>' + m.refs.map(umaRef).join('') : '') + '</details>';
  }
  function avisosAula(a) { return ((a.avisos || []).length ? '<h3 class="topo">O professor avisou</h3><ul class="passos">' + a.avisos.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' : '') + ((a.datas || []).length ? '<h3 class="topo">Datas citadas</h3>' + a.datas.map(function (d) { return kv(e(d.texto), brs(d.dia)); }).join('') : ''); }
  function umaProva(p) {
    var h = hoje(), m = Dados.pega(p.materia), q = m ? L('questao', function (x) { return x.materia === m.id; }).length : 0, d = Math.round((N.data(p.dia) - N.data(h)) / 864e5);
      return cx(e(mat(p.materia)) + ' <span class="sel avi">' + brs(p.dia) + (d === 0 ? ', hoje' : d > 0 ? ', em ' + pl(d, 'dia', 'dias') : '') + '</span>', '<p>' + e(p.assunto || 'Sem assunto.') + '</p>' + (p.consulta ? kv('Consulta', e(p.consulta)) : '') + material('Material de apoio', p.apoio) + material('Revisional', p.revisional) + '<div class="linha topo">' + (d >= 0 ? btPede('material', p.id, 'Pedir material') + btPede('questoes', p.id, 'Pedir questões') : '') + (q ? bt('simular', 'Fazer questões', p.materia, 'm') : '') + bt('editaProva', 'Editar', p.id, 'm') + bt('pedeApagar', 'Apagar', p.id, 'm') + '</div>' + provaFeita(p), 'a-acad');
  }
  function provaFeita(p) {
    function nomes(l) { return (l || []).map(function (i) { var a = Dados.pega(i); return a ? a.t : ''; }).filter(Boolean).join(', '); } var c = nomes(p.certos), er = nomes(p.errados);
    return '<h3 class="topo">Prova feita</h3>' + kv('Nota', typeof p.nota === 'number' ? '<b>' + String(p.nota).replace('.', ',') + '</b>' : '<span class="mudo">sem nota</span>') + (c ? '<p><span class="sel ok">Acertei</span> ' + e(c) + '</p>' : '') + (er ? '<p><span class="sel err">Errei</span> ' + e(er) + '</p>' : '') + (p.coment ? nl(p.coment) : '') + (p.arqs || []).map(linhaArq).join('') + sobe(p.id, 'arqs', 'Juntar foto ou PDF da prova') + '<div class="linha topo">' + ((p.arqs || []).length ? btPede('prova', p.id, 'Pedir ao Claude para ler') : '') + bt('provaNota', 'Anotar o resultado', p.id, 'm') + '</div>';
  }
  F.provas = function () {
    var h = hoje(), l = L('prova').filter(ve).sort(porDia), fut = l.filter(function (p) { return p.dia >= h; }), pas = l.filter(function (p) { return p.dia < h; }).reverse();
    return '<div class="linha baixo">' + bt('editaProva', 'Nova prova', '', 'p') + '</div>' + (fut.length ? '<div class="gm">' + fut.map(umaProva).join('') + '</div>' : cx('', vazio('Nenhuma prova marcada.'))) + (pas.length ? '<h2 class="topo">Já passaram</h2><div class="gm">' + pas.slice(0, 10).map(umaProva).join('') + '</div>' : '') + botaoFim();
  };
  // ---------- questões ----------
  function resp(s, id) { return s.resp && s.resp[id]; }
  function itens(s) { return (s.questoes || []).map(function (id, i) { return { n: i + 1, id: id, q: Dados.pega(id) }; }).filter(function (x) { return x.q; }); }
  function baralha(l) { var i, k, x; for (i = l.length - 1; i > 0; i--) { k = Math.floor(Math.random() * (i + 1)); x = l[i]; l[i] = l[k]; l[k] = x; } return l; }
  function daSemana() { var h = hoje(), de = N.somaDias(h, -7), o = []; N.visiveis(T(), 'aula', function (a) { return a.dia >= de && a.dia <= h; }).forEach(function (a) { o = o.concat(baralha(L('questao', function (q) { return q.aula === a.id; })).slice(0, 10)); }); return o; }
  F.quest = function () {
    var s = Dados.pega(E.sim); if (s) return s.fim ? resultado(s) : fazendo(s);
    var sem = daSemana().length, simVe = function (x) { var q = itens(x); return !q.length || q.some(function (y) { return ve(y.q); }); }, ab = L('simulado', function (x) { return !x.fim && simVe(x); }).sort(function (a, b) { return b.ini - a.ini; }), ff = L('simulado', function (x) { return x.fim && simVe(x); }).sort(function (a, b) { return b.fim - a.fim; });
    var ms = materias().map(function (m) { return [m, L('questao', function (q) { return q.materia === m.id; }).length]; }).filter(function (x) { return !x[0].concluida || (E.fim && x[1]); });
    return (ab.length ? cx('Continuar', ab.map(function (x) { return kv(brs(x.dia) + ', ' + pl(itens(x).length, 'questão', 'questões'), bt('simulado', 'Continuar', x.id, 'm p')); }).join(''), 'a-acad aviso') : '')
      + '<div class="gm">' + cx('Simulado da semana', '<p>Até 10 questões de cada aula dos últimos 7 dias, misturadas. As respostas aparecem só no final.</p>' + (sem ? bt('simular', 'Começar com ' + pl(sem, 'questão', 'questões'), 'semana', 'p') : vazio('Ainda não há questões das aulas da semana.')), 'a-acad')
      + cx('Por matéria', ms.length ? ms.map(function (x) { return '<div class="kv"><span>' + e(x[0].nome) + '<br><span class="mudo">' + pl(x[1], 'questão', 'questões') + '</span></span><span class="linha">' + (x[1] ? bt('simular', 'Fazer', x[0].id, 'm') : '') + btPede('questoes', x[0].id, 'Pedir mais') + '</span></div>'; }).join('') : vazio('Cadastre as matérias na aba Matérias.'), 'a-acad') + '</div>'
      + (ff.length ? cx('Simulados feitos', ff.slice(0, 20).map(function (x) { var p = placar(x); return kv(brs(x.dia) + (p.ob ? ', ' + p.ok + ' de ' + p.ob + ' nas objetivas' : '') + (p.falta ? '<br><span class="sel avi">' + pl(p.falta, 'aberta a corrigir', 'abertas a corrigir') + '</span>' : ''), bt('simulado', 'Ver', x.id, 'm')); }).join('')) : '') + botaoFim();
  };
  function placar(s) { var o = { ob: 0, ok: 0, falta: 0, err: [] }; itens(s).forEach(function (x) { if (x.q.a) { o.ob++; if (resp(s, x.id) === x.q.c) o.ok++; else o.err.push(x); } else { var nt = (s.notas || {})[x.id]; if (!nt) o.falta++; else if (nt.nota < 6) o.err.push(x); } }); return o; }
  function fazendo(s) {
    var l = itens(s); if (!l.length) return cx('', vazio('As questões deste simulado foram apagadas.') + bt('pedeApagar', 'Apagar simulado', s.id) + bt('simulado', 'Voltar', ''));
    E.i = Math.max(0, Math.min(l.length - 1, E.i)); var x = l[E.i], q = x.q, r = resp(s, x.id);
    return cx('', kv('Questão ' + (E.i + 1) + ' de ' + l.length, e(q.assunto || mat(q.materia))) + '<div class="prog baixo"><i style="width:' + (E.i + 1) / l.length * 100 + '%"></i></div><p class="perg">' + e(q.p) + '</p>'
      + (q.a ? q.a.map(function (a, k) { return '<button type="button" class="alt' + (r === k ? ' on' : '') + '" aria-pressed="' + (r === k) + '" data-a="alt" data-v="' + k + '"><b>' + 'ABCDEF'[k] + '</b><span>' + e(a) + '</span></button>'; }).join('') : campo('Sua resposta (dá para falar pelo microfone do teclado)', 'ab.' + s.id + '.' + x.id, r, { linhas: 6 }))
      + '<div class="linha entre">' + (E.i ? bt('passo', 'Voltar', -1) : '<span></span>') + (E.i < l.length - 1 ? bt('passo', 'Próxima', 1, 'p') : bt('termina', 'Terminar e ver resultado', '', 'p')) + '</div>', 'a-acad estreita') + '<p class="centro">' + bt('simulado', 'Parar e continuar depois', '', 'm') + '</p>';
  }
  function resultado(s) {
    var l = itens(s), p = placar(s), t = Math.max(0, Math.round((s.fim - s.ini) / 1000)), ab = l.filter(function (x) { return !x.q.a; }), nt = s.notas || {}, ref = L('tarefa', function (x) { return x.simulado === s.id; })[0];
    return bt('simulado', 'Todos os simulados', '', 'm baixo') + '<div class="gm">' + (p.ob ? cx('Objetivas', '<div class="gr">' + p.ok + ' de ' + p.ob + '</div><p class="mudo">Tempo: ' + Math.floor(t / 60) + ' min ' + t % 60 + ' s</p>' + l.filter(function (x) { return x.q.a; }).map(function (x) {
      var r = resp(s, x.id), c = r === x.q.c; return '<div class="qr"><div class="kv"><b>' + x.n + '. ' + e(x.q.p) + '</b><span class="sel ' + (c ? 'ok">certa' : 'err">' + (r == null ? 'em branco' : 'errada')) + '</span></div>' + (c || r == null ? '' : '<p>Você marcou: ' + e(x.q.a[r]) + '</p>') + '<p>Resposta: ' + e(x.q.a[x.q.c]) + '</p>' + (x.q.e ? '<p class="mudo">' + e(x.q.e) + '</p>' : '') + '</div>';
    }).join(''), 'a-acad') : '') + (ab.length ? cx('Abertas', ab.map(function (x) { var y = nt[x.id]; return '<div class="qr"><div class="kv"><b>' + x.n + '. ' + e(x.q.p) + '</b><span class="sel ' + (y ? 'ok">' + String(y.nota).replace('.', ',') + '/10' : 'avi">a corrigir') + '</span></div><p>Sua resposta: ' + e(resp(s, x.id) || '(em branco)') + '</p>' + (y && y.texto ? '<p class="mudo">' + e(y.texto) + '</p>' : '') + '</div>'; }).join('')
      + (p.falta ? '<div class="linha topo">' + bt('copiaCorr', 'Copiar para corrigir com o Claude', s.id, 'p') + '</div>' + campo('Cole aqui o que o Claude respondeu', 'corr.' + s.id, '', { linhas: 5 }) + bt('leCorr', 'Guardar correção', s.id) : '<p class="sel ok largo">Todas corrigidas.</p>'), 'a-acad') : '')
      + cx('O que reforçar', p.err.length ? p.err.map(function (x) { return '<p><b>' + e(x.q.assunto || mat(x.q.materia)) + '</b> <span class="mudo">questão ' + x.n + '</span></p>'; }).join('') + '<div class="linha">' + (ref ? '<span class="sel ok">Reforço marcado para ' + brs(ref.dia) + '</span>' : bt('reforco', 'Marcar o reforço', s.id, 'm')) + btPede('reforco', s.id, 'Pedir reforço') + '</div>' : vazio(p.falta ? 'Corrija as abertas para completar.' : 'Nada a reforçar.'), 'a-acad') + '</div><div class="linha topo">' + bt('refazer', 'Refazer', s.id) + bt('pedeApagar', 'Apagar simulado', s.id) + '</div>';
  }
  // o computador escreve {resumo, secoes: [{titulo, paragrafos}]}; {título: texto} também vale
  function textoTrab(c) {
    return Object.keys(c || {}).map(function (k) {
      if (k === 'secoes' && Array.isArray(c[k])) return c[k].map(function (s) { return '<h3 class="topo">' + e(s && s.titulo) + '</h3>' + [].concat(s && s.paragrafos || []).map(nl).join(''); }).join('');
      return typeof c[k] === 'string' && c[k] ? '<h3 class="topo">' + (k === 'resumo' ? 'Resumo' : e(k)) + '</h3>' + nl(c[k]) : '';
    }).join('');
  }
  function umaRef(r) { if (typeof r === 'string') return nl(r); if (!r) return ''; return nl(r.texto) + (r.conferida === 0 ? '<p><span class="sel avi">fonte não conferida</span></p>' : '') + (/^https?:\/\//i.test(r.url || '') ? '<p><a href="' + e(r.url) + '" target="_blank" rel="noopener">Abrir a fonte</a></p>' : ''); }
  F.trab = function () {
    var t = Dados.pega(E.trab), h = hoje();
    if (t) return bt('trab', 'Todos os trabalhos', '', 'm baixo') + cx(e(t.t), kv('Matéria', e(mat(t.materia))) + kv('Entrega', brs(t.vence)) + kv(t.grupo ? 'Em grupo' : 'Individual', e((t.nomes || []).join(', ') || 'sem nomes')) + (t.pedido ? '<h3 class="topo">O que o professor pediu</h3>' + nl(t.pedido) : '') + '<h3 class="topo">Arquivos</h3>' + (t.arqs || []).map(linhaArq).join('') + sobe(t.id, 'arqs', 'Adicionar arquivo') + textoTrab(t.campos) + ((t.refs || []).length ? '<h3 class="topo">Referências</h3>' + t.refs.map(umaRef).join('') : '') + '<div class="linha topo">' + btPede('trabalho', t.id, 'Pedir ao Claude') + bt('trabPronto', t.estado === 'entregue' ? 'Reabrir' : 'Marcar como entregue', t.id, 'm') + bt('editaTrab', 'Editar', t.id, 'm') + bt('pedeApagar', 'Apagar', t.id, 'm') + '</div>', 'a-acad');
    var l = L('trabalho').filter(ve).sort(function (a, b) { return (a.estado === 'entregue') - (b.estado === 'entregue') || String(a.vence).localeCompare(b.vence); });
    return '<div class="linha baixo">' + bt('editaTrab', 'Novo trabalho', '', 'p') + '</div>' + cx('Trabalhos', l.length ? l.map(function (x) { return '<button type="button" class="item" data-a="trab" data-v="' + e(x.id) + '"><b>' + e(x.t) + '</b><span class="mudo">' + e(mat(x.materia)) + ', ' + (x.estado === 'entregue' ? 'entregue' : 'entrega ' + brs(x.vence) + (x.vence < h ? ' (passou)' : '')) + '</span></button>'; }).join('') : vazio('Nenhum trabalho.'), 'a-acad') + botaoFim();
  };
  function sit(s) { var x = N.SITS[s]; return '<span class="sel ' + x[1] + '">' + x[0] + '</span>'; }
  function lista(l) { return (l || []).length ? '<ul class="passos">' + l.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' : ''; }
  function subMat(m) { return [m.periodo, m.prof].filter(Boolean).join(', '); }
  function cartaoMat(m) {
    var p = N.painel(T(), m.id), k = p.itens.filter(function (g) { return g.id; }).length, x = subMat(m), na = N.arqsMat(T(), m).length;
    return cx(e(m.nome), (x ? '<p class="mudo">' + e(x) + '</p>' : '') + '<p>' + (k ? pl(k, 'assunto', 'assuntos') + ', ' + pl(p.caps, 'capítulo', 'capítulos') : 'Sem assuntos ainda') + (na ? '<br><span class="mudo">' + pl(na, 'arquivo', 'arquivos') + '</span>' : '') + '</p>' + (p.n ? kv('Questões feitas', p.feitas + ' de ' + p.n) + barraP(p.feitas, p.n) : '') + '<div class="linha topo">' + bt('mat', 'Visualizar', m.id, 'm p') + '</div>', 'a-acad');
  }
  function barraP(a, b) { return '<div class="prog"><i style="width:' + (b ? a / b * 100 : 0) + '%"></i></div>'; }
  F.grade = function () {
    var ab = Dados.pega(E.mat); if (ab) return paginaMat(ab);
    var l = ativas(), fim = materias().filter(function (m) { return m.concluida; }).sort(function (a, b) { return String(b.periodo || '').localeCompare(String(a.periodo || '')); }), sem = l.filter(function (m) { return !(m.dias || []).length; });
    return '<div class="linha baixo">' + bt('editaMat', 'Nova matéria', '', 'p') + '</div>' + (l.length ? '<div class="gm">' + l.map(cartaoMat).join('') + '</div>' : '') + cx('Matéria de cada dia', [1, 2, 3, 4, 5, 6].map(function (d) { var g = l.filter(function (m) { return (m.dias || []).indexOf(d) >= 0; }); return d === 6 && !g.length ? '' : kv(SEMN[d], g.map(function (m) { return bt('editaMat', e(m.nome), m.id, 'm'); }).join(' ') || '<span class="mudo">livre</span>'); }).join('') + (sem.length ? kv('Sem dia', sem.map(function (m) { return bt('editaMat', e(m.nome), m.id, 'm'); }).join(' ')) : ''), 'a-acad estreita')
      + botaoFim() + (fim.length && E.fim ? '<h2 class="topo baixo">Concluídas</h2><div class="gm">' + fim.map(cartaoMat).join('') + '</div>' : '');
  };
  // ---------- página da matéria ----------
  function paginaMat(m) {
    var a = Dados.pega(E.ass); if (a && a.materia === m.id) return paginaAss(m, a);
    var p = N.painel(T(), m.id), x = subMat(m);
    return bt('mat', 'Todas as matérias', '', 'm baixo') + '<h2>' + e(m.nome) + '</h2>' + (x ? '<p class="mudo">' + e(x) + '</p>' : '') + '<div class="pilulas">' + [['ass', 'Assuntos'], ['pai', 'Painel'], ['rev', 'Revisão'], ['pro', 'Provas'], ['arq', 'Arquivos'], ['inf', 'Informações']].map(function (o) { return '<button type="button" class="bt m' + (E.mab === o[0] ? ' p' : '') + '" aria-pressed="' + (E.mab === o[0]) + '" data-a="mab" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>' + (PM[E.mab] || PM.ass)(m, p);
  }
  var PM = {
    ass: function (m, p) {
      var l = p.itens.filter(function (g) { return g.id; });
      return (m.sobre ? cx('Sobre a matéria', nl(m.sobre), 'a-acad') : '') + '<div class="linha baixo">' + bt('assNovo', 'Novo assunto', '', 'p') + btPede('assuntos', m.id, 'Pedir ao Claude para montar') + '</div>' + (l.length ? '<div class="gm">' + l.map(function (g) { return cx(e(g.t), (g.r ? '<p class="mudo">' + e(g.r) + '</p>' : '') + '<p>' + pl(g.caps, 'capítulo', 'capítulos') + (g.n ? ', ' + pl(g.n, 'questão', 'questões') : '') + '</p><p>' + sit(g.sit) + '</p>' + bt('ass', 'Visualizar', g.id, 'm p'), 'a-acad'); }).join('') + '</div>' : cx('', vazio('Nenhum assunto ainda. Crie à mão ou peça ao Claude para montar a partir das aulas e dos arquivos.')));
    },
    pai: function (m, p) {
      function n(v2, t) { return '<div><b>' + v2 + '</b><span class="mudo">' + t + '</span></div>'; }
      function l(t, s, vz) { var g = p.itens.filter(function (x) { return x.sit === s; }); return cx(t + ' <span class="mudo">' + g.length + '</span>', g.length ? g.map(function (x) { return kv('<b>' + e(x.t) + '</b><br><span class="mudo">' + (x.n ? x.feitas + ' de ' + pl(x.n, 'questão feita', 'questões feitas') : 'sem questões') + (x.pct == null ? '' : ', ' + x.pct + '% de acerto') + (x.prova ? ', ' + x.prova + ' na prova' : '') + '</span>', x.id ? bt('ass', 'Abrir', x.id, 'm') : ''); }).join('') : vazio(vz), 'a-acad'); }
      var tot = p.itens.filter(function (g) { return g.id; }).length;
      return '<div class="flx">' + n(p.certas, 'Certas') + n(p.erradas, 'Erradas') + n(p.faltam.length, 'Não feitas') + n(p.pct == null ? '-' : p.pct + '%', 'Acerto') + n(p.lidos + '/' + p.caps, 'Capítulos estudados') + n(p.media == null ? '-' : String(p.media).replace('.', ','), 'Média das provas') + '</div>'
        + cx(p.pronta ? 'Pode ir para a próxima' : p.itens.length ? 'O que falta para fechar a matéria' : 'Sem assuntos ainda', (tot ? '<p>' + p.prontos + ' de ' + pl(tot, 'assunto', 'assuntos') + ' com tudo certo.</p>' + barraP(p.prontos, tot) : vazio('Crie os assuntos para acompanhar por aqui.')) + '<div class="linha topo">' + (p.faltam.length ? bt('fazer', 'Fazer as que faltam', 'falta|' + m.id, 'p') : '') + (p.errei.length ? bt('fazer', 'Refazer as que errei', 'errei|' + m.id) : '') + '</div>', 'a-acad')
        + '<div class="gm">' + l('Precisa melhorar', 'melhorar', 'Nada por aqui.') + l('Tudo certo', 'ok', 'Aparece quando todas as questões do assunto forem feitas, com 70% ou mais de acerto.') + l('Em andamento', 'andamento', 'Nada começado.') + l('Não feito', 'falta', 'Você já mexeu em todos os assuntos.') + '</div>';
    },
    rev: function (m) { var l = N.assuntosDe(T(), m.id).filter(function (a) { return (a.rev || []).length; }); return l.length ? '<div class="gm">' + l.map(function (a) { return cx(e(a.t), lista(a.rev) + bt('ass', 'Abrir o assunto', a.id, 'm'), 'a-acad'); }).join('') + '</div>' : cx('', vazio('Sem revisão ainda. Os pontos ficam em cada assunto, em Editar.')); },
    pro: function (m, p) { return '<div class="linha baixo">' + bt('provaDe', 'Nova prova', m.id, 'p') + '</div>' + (p.provas.length ? '<div class="gm">' + p.provas.map(umaProva).join('') + '</div>' : cx('', vazio('Nenhuma prova. Crie a prova e junte a foto ou o PDF dela.'))); },
    arq: function (m) {
      var g = {}, l = N.arqsMat(T(), m); l.forEach(function (a) { var k = N.catArq(a); (g[k] = g[k] || []).push(a); });
      return cx('Guardar arquivo', campo('Tipo', 'ma.cat', 'Aulas', { op: N.CATS.map(function (c) { return [c[0], c[0]]; }) }) + sobe(m.id, 'cat', 'Escolher arquivos') + '<p class="mudo topo">No Drive: ' + e(N.pastaMat(m.nome)) + ', uma pasta para cada tipo.</p>', 'a-acad') + Object.keys(g).sort().map(function (k) { return cx(e(k) + ' <span class="mudo">' + g[k].length + '</span>', g[k].map(function (a) { return linhaArq(a.id) + (a.r ? '<p class="mudo">' + e(a.r) + '</p>' : ''); }).join(''), 'a-acad'); }).join('');
    },
    inf: function (m) { return cx('Informações', [['Professor', m.prof], ['Período', m.periodo], ['Curso', m.curso], ['Instituição', m.inst], ['Dias da aula', (m.dias || []).map(function (d) { return SEMN[d]; }).join(', ')], ['Situação', m.concluida ? 'Concluída' : 'Em andamento']].map(function (x) { return kv(x[0], x[1] ? e(x[1]) : '<span class="mudo">não informado</span>'); }).join('') + '<div class="linha topo">' + bt('editaMat', 'Editar', m.id, 'p') + '</div>', 'a-acad estreita'); }
  };
  function paginaAss(m, a) {
    var qs = L('questao', function (q) { return q.ass === a.id; }), g = N.painel(T(), m.id).itens.filter(function (x) { return x.id === a.id; })[0], c = a.caps || [];
    return bt('ass', e(m.nome), '', 'm baixo') + '<h2>' + e(a.t) + ' ' + sit(g.sit) + '</h2>' + (a.r ? '<p class="mudo">' + e(a.r) + '</p>' : '') + '<div class="linha baixo">' + (qs.length ? bt('fazer', 'Fazer ' + pl(qs.length, 'questão', 'questões'), 'ass|' + a.id, 'p') : '') + (c.length ? btPede('questoes', a.id, 'Pedir mais questões') : '') + bt('questNova', 'Escrever questão', '', 'm') + bt('capEd', 'Novo capítulo', '', 'm') + bt('assEd', 'Editar', a.id, 'm') + bt('pedeApagar', 'Apagar', a.id, 'm') + '</div>'
      + (c.map(function (x, i) { var li = (a.lidos || {})[x.id], nq = qs.filter(function (q) { return q.cap === x.id; }).length; return cx('<span class="mudo">' + (i + 1) + '.</span> ' + e(x.t) + (li ? ' <span class="sel ok">estudado</span>' : ''), (x.p || []).map(nl).join('') + lista(x.l) + ((x.arqs || []).length ? '<details><summary>De onde veio</summary>' + x.arqs.map(function (id) { var f = Dados.pega(id); return f ? kv(e(f.nome), bt('verArq', 'Ver', id, 'm')) : ''; }).join('') + '</details>' : '') + '<div class="linha topo">' + bt('lido', li ? 'Desmarcar' : 'Marcar como estudado', x.id, li ? 'm' : 'm p') + (nq ? bt('fazer', pl(nq, 'questão', 'questões'), 'cap|' + x.id, 'm') : '') + bt('capEd', 'Editar', x.id, 'm') + bt('capTira', 'Apagar', x.id, 'm') + '</div>', 'a-acad'); }).join('') || cx('', vazio('Nenhum capítulo. Use Novo capítulo para escrever o primeiro.')))
      + ((a.rev || []).length ? cx('Revisão', lista(a.rev), 'a-acad') : '');
  }

  // ---------- saúde ----------
  function mil(x) { return (x / 1000).toFixed(1).replace('.', ','); }
  // média dos dias com dados, nos seis meses mais novos; hoje fica fora porque ainda não acabou
  function mesesSau() {
    var h = hoje(), o = {};
    L('saude').forEach(function (r) { if (!N.isoValido(r.dia) || r.dia >= h) return; var m = r.dia.slice(0, 7), x = o[m] || (o[m] = { passos: [], sono: [] }); ['passos', 'sono'].forEach(function (c) { if (r[c] > 0) x[c].push(r[c]); }); });
    function md(l) { return l.length ? Math.round(l.reduce(function (a, b) { return a + b; }, 0) / l.length) : null; }
    return Object.keys(o).sort().reverse().map(function (m) { return { t: m.slice(5) + '/' + m.slice(0, 4), passos: md(o[m].passos), sono: md(o[m].sono) }; }).filter(function (x) { return x.passos != null || x.sono != null; }).slice(0, 6);
  }
  V.sau = function () {
    var h = hoje(), l = [], i, d, mx = 1, ref = L('refeicao', function (r) { return r.dia === h; }).sort(function (a, b) { return a.criado - b.criado; }), u = L('saude').sort(porDia).pop();
    for (i = 6; i >= 0; i--) { d = N.somaDias(h, -i); l.push([d, Dados.pega('saude-' + d)]); }
    l.forEach(function (x) { if (x[1] && x[1].sono > mx) mx = x[1].sono; });
    var tem = l.some(function (x) { return x[1] && x[1].sono != null; }), kc = ref.reduce(function (a, r) { return a + (+r.kcal || 0); }, 0);
    var ps = l.map(function (x) { return x[1] && x[1].passos; }), mp = Math.max.apply(null, ps.map(function (x) { return x || 0; }).concat(1)), ms = mesesSau();
    return cab('Saúde', '', bt('colaSaude', 'Colar saúde', '', 'p') + bt('trazSaude', 'Trazer do app Saúde') + bt('ir', 'Como fazer o atalho', 'ata', 'm')) + '<div class="gm">'
      + cx('Sono nos últimos 7 dias', tem ? '<div class="bar a-pess">' + l.map(function (x) { var y = x[1] && x[1].sono; return '<div><span>' + (y == null ? '' : hm(y)) + '</span><i style="height:' + (y || 0) / mx * 70 + '%"></i><span class="mudo">' + SEM[N.data(x[0]).getDay()] + '</span></div>'; }).join('') + '</div>' : vazio('Traga o arquivo do app Saúde ou rode o Atalho e toque em Colar saúde.'), 'a-pess')
      + (ps.some(function (x) { return x != null; }) ? cx('Passos nos últimos 7 dias, em mil', '<div class="bar a-pess">' + l.map(function (x, k) { var y = ps[k]; return '<div><span>' + (y == null ? '' : mil(y)) + '</span><i style="height:' + (y || 0) / mp * 70 + '%"></i><span class="mudo">' + SEM[N.data(x[0]).getDay()] + '</span></div>'; }).join('') + '</div>', 'a-pess') : '')
      + (ms.length ? cx('Média por dia, mês a mês', ms.map(function (m) { return kv(m.t, [m.passos == null ? '' : m.passos.toLocaleString('pt-BR') + ' passos', m.sono == null ? '' : hm(m.sono) + ' de sono'].filter(Boolean).join('<br>')); }).join(''), 'a-pess') : '')
      + cx(u ? 'Último dia: ' + brs(u.dia) : 'Último dia', u ? [['sono', 'Sono', hm], ['passos', 'Passos', function (x) { return x.toLocaleString('pt-BR'); }], ['exercicio', 'Exercício', hm], ['bpm', 'Batimento em repouso', function (x) { return x + ' bpm'; }]].filter(function (k) { return u[k[0]] != null; }).map(function (k) { return kv(k[1], k[2](u[k[0]])); }).join('') : vazio('Sem dados ainda.'), 'a-pess')
      + cx('O que comi hoje', ref.map(function (r) { return '<div class="kv"><span>' + e(r.t) + '<br><span class="mudo">' + (r.kcal ? 'cerca de ' + Math.round(r.kcal) + ' kcal (estimativa)' : 'estimativa pendente') + '</span></span>' + bt('pedeApagar', 'Tirar', r.id, 'm') + '</div>'; }).join('') + (kc ? kv('<b>Soma das estimativas</b>', 'cerca de ' + Math.round(kc) + ' kcal') : '') + campo('Toque no microfone do teclado e fale', 'ref.t', '', { linhas: 2, dica: 'Ex.: almoço, arroz, feijão, frango e salada' }) + bt('comi', 'Guardar refeição', '', 'p') + '<p class="mudo topo">Calorias são sempre estimativa, feita pelo Claude quando o computador liga.</p>', 'a-pess') + '</div>';
  };

  // ---------- financeiro ----------
  var FC = [['ganho', 'Ganho por mês'], ['fixo', 'Gastos fixos'], ['guardar', 'Quero guardar'], ['limite', 'Limite do cartão'], ['usado', 'Limite usado'], ['volta', 'Volta por mês'], ['preco', 'Preço do que quero'], ['vezes', 'Vezes']];
  function finR() {
    var f = {}; FC.forEach(function (c) { f[c[0]] = n('fin.' + c[0], c[0] === 'vezes' ? 1 : 0); });
    var sobra = f.ganho - f.fixo, r = N.compra(f), o = f.ganho ? kv('Dá para guardar, no máximo', rs(Math.max(0, sobra))) + (f.guardar > sobra ? '<p class="sel err largo">O que você quer guardar passa do que sobra em ' + rs(f.guardar - sobra) + '.</p>' : '') : '';
    if (!f.preco) return o + vazio('Preencha o preço para ver se cabe.');
    return '<div class="gr">' + (r.meses < 0 ? 'Não cabe no limite' : r.meses === 0 ? 'O limite dá hoje' : 'Limite em ' + pl(r.meses, 'mês', 'meses')) + '</div>' + kv('Limite livre', rs(r.livre)) + kv('Parcela, sem juros', rs(r.parcela)) + kv('Sobra por mês', rs(r.sobra)) + o + '<p class="sel largo ' + (r.cabe ? 'ok">A parcela cabe na sobra. Ficam ' + rs(r.sobra - r.parcela) + ' por mês.' : 'err">A parcela passa da sobra em ' + rs(r.parcela - r.sobra) + '.') + '</p>';
  }
  // ---------- contas, cartões e mensalidade (as regras são do pagar.js, o mesmo arquivo do computador) ----------
  var CATS = ['Moradia', 'Mercado', 'Alimentação', 'Transporte', 'Saúde', 'Lazer', 'Assinaturas', 'Compras', 'Educação', 'Salário', 'Outras entradas', 'Entre contas', 'Outros'], CHAVES = [['celular', 'Celular'], ['cpf', 'CPF'], ['cnpj', 'CNPJ'], ['email', 'E-mail'], ['aleatoria', 'Chave aleatória']];
  function mesFin() { return E.finMes || hoje().slice(0, 7); }
  function nomeMes(m) { return MES[+m.slice(5, 7) - 1] + ' de ' + m.slice(0, 4); }
  function itemMes(id) { return Pagar.fluxo(T(), mesFin(), hoje()).itens.filter(function (x) { return x.id === id; })[0]; }
  var gmes = { de: null, m: {} };
  function contasDoDia(dia) {
    var t = T(), m = dia.slice(0, 7); if (gmes.de !== t) gmes = { de: t, m: {} }; if (!gmes.m[m]) gmes.m[m] = Pagar.doMes(t, m);
    return gmes.m[m].filter(function (x) { return x.dia === dia; }).map(function (x) { return { id: x.id, tipo: 'conta', area: 'fin', t: (x.pago ? 'Paga: ' : 'Vence: ') + x.t }; });
  }
  function cxContas() {
    var f = Pagar.fluxo(T(), mesFin(), hoje()), rep = L('conta', function (c) { return c.papel === 'cartao' || c.papel === 'fixa'; });
    function nu(t, x) { return '<div><span class="mudo">' + t + '</span><b>' + Pagar.rs(x) + '</b></div>'; }
    return cx(nomeMes(mesFin()), '<div class="linha">' + bt('finMes', 'Anterior', -1, 'm') + bt('finMes', 'Próximo', 1, 'm') + (mesFin() !== hoje().slice(0, 7) ? bt('finMes', 'Este mês', 0, 'm') : '') + '</div><div class="flx">' + nu('Entrou', f.entrou) + nu('Saiu', f.saiu) + nu('Falta pagar', f.falta) + nu('Deve sobrar', f.previsto) + '</div>'
      + (f.semValor ? '<p class="sel avi largo">' + pl(f.semValor, 'conta está sem valor', 'contas estão sem valor') + '</p>' : '')
      + (f.itens.length ? f.itens.map(function (x) {
        var s = x.pago ? ' ok">paga' : x.atrasada ? ' err">atrasada' : x.dia === hoje() ? ' avi">vence hoje' : '">a pagar';
        return '<div class="ct"><b>' + e(x.t) + '</b> <span class="sel' + s + '</span><br><span class="mudo">' + br(x.dia) + (x.papel === 'cartao' ? ', fatura' : '') + ', ' + (x.valor > 0 ? Pagar.rs(x.valor) : 'sem valor') + (x.outro ? '. ' + e(x.outro) + ' paga, não entra na sua conta' : '') + '</span><div class="linha">' + bt('ctaPaga', x.pago ? 'Desfazer' : 'Paguei', x.id, x.pago ? 'm' : 'm p') + bt('ctaEdita', x.valor > 0 ? 'Editar' : 'Pôr o valor', x.id, 'm') + '</div></div>'; }).join('') : vazio('Nenhuma conta neste mês.'))
      + '<div class="linha topo">' + bt('novaConta', 'Nova conta', '', 'p') + bt('novoCartao', 'Novo cartão') + bt('lancar', 'Lançar') + '</div>'
      + (rep.length ? '<h3 class="topo">Repetem todo mês</h3>' + rep.map(function (c) { return kv(e(c.t) + ' <span class="mudo">dia ' + (+c.diaMes || '') + (c.papel === 'fixa' ? ', ' + Pagar.rs(c.valor) : '') + '</span>', bt('ctaPara', 'Parar', c.id, 'm')); }).join('') : '')
      + '<p class="mudo topo">Conta marcada como paga entra em Saiu. Se o pagamento vier depois no extrato, não conta duas vezes.</p>', 'a-fin');
  }
  function mens() { return Pagar.mensalidade(T(), mesFin()); }
  function cxMens() {
    var m = mens(), r = m.reg, h, f = m.falta.slice(), ed = bt('editaMens', +r.valor > 0 ? 'Editar dados' : 'Preencher', '', +r.valor > 0 ? 'm' : 'p');
    if (!(+r.valor > 0) || !(+r.diaMes > 0)) return cx('Mensalidade da faculdade', vazio('Falta preencher ' + f.join(' e ') + '.') + ed, 'a-fin');
    if (!m.item) return cx('Mensalidade da faculdade', vazio((r.desde && r.desde > mesFin() ? 'Ainda não valia em ' : 'Foi apagada das contas de ') + nomeMes(mesFin()) + '.') + ed, 'a-fin');
    if (!Pagar.fone(r.zap)) f.push('o WhatsApp com DDD');
    if (!Pagar.chave(r.tipoChave || 'celular', r.chave)) f.push(r.chave ? 'uma chave Pix que combine com o tipo escolhido' : 'a chave Pix'); else if (!String(r.nomePix || '').trim()) f.push('o nome de quem recebe');
    h = kv(nomeMes(mesFin()) + ', vence ' + br(m.item.dia), '<b>' + Pagar.rs(m.item.valor) + '</b>' + (m.item.pago ? ' <span class="sel ok">paga</span>' : '')) + (f.length ? '<p class="sel avi largo">Falta ' + e(f.join(', ')) + '.</p>' : '')
      + '<div class="previa">' + e(m.msg) + '</div><div class="linha">' + (m.link ? '<a class="bt p" href="' + e(m.link) + '" target="_blank" rel="noopener noreferrer">Abrir no WhatsApp</a>' : '') + bt('menCopia', 'Copiar mensagem', 'msg', 'm') + (m.pix ? bt('menCopia', 'Copiar o Pix', 'pix', 'm') : '') + '</div>'
      + (m.pix ? '<div class="pixq">' + Pagar.svg(m.pix, 220) + '</div><div class="linha">' + bt('menQr', 'Compartilhar o QR Code', '', 'm') + '</div><p class="mudo topo">O link do WhatsApp leva só o texto; o QR Code vai como imagem. Confira o nome e o valor no aplicativo do banco antes de pagar.</p>' : '')
      + '<div class="linha topo">' + ed + bt('ir', 'Mudar a mensagem', 'cfg', 'm') + '</div>';
    return cx('Mensalidade da faculdade', h, 'a-fin');
  }
  // a mensagem como vai chegar, já com o que está sendo digitado
  function rascMens() { var r = mens().reg, t = Object.assign({}, T()); t.mensalidade = Object.assign({}, r, { modelo: v('ms.modelo', r.modelo || Pagar.MODELO), quem: v('ms.quem', r.quem), zap: v('ms.zap', r.zap) }); return Pagar.mensalidade(t, hoje().slice(0, 7)); }
  function previaMens() { var m = rascMens(); return m.item ? '<div class="previa">' + e(m.msg) + '</div>' + (m.falta.length ? '<p class="sel avi largo">Falta ' + e(m.falta.join(', ')) + '.</p>' : '') + (m.qr ? '<p class="mudo">O QR Code vai como imagem: use Compartilhar o QR Code, no Financeiro.</p>' : '') : vazio('Preencha o valor e o dia da mensalidade no Financeiro para ver como fica.'); }
  function cxMensagem() {
    var r = mens().reg;
    return cx('Mensagem do pagamento', '<div class="c2">' + campo('WhatsApp de quem paga, com DDD', 'ms.zap', r.zap, { tipo: 'tel' }) + campo('Nome de quem paga', 'ms.quem', r.quem) + '</div>' + campo('Mensagem', 'ms.modelo', r.modelo || Pagar.MODELO, { linhas: 6 }) + '<p class="mudo">Adicionar onde está o cursor:</p><div class="linha">' + Pagar.PECAS.map(function (p) { return bt('poePeca', p[1], p[0], 'm'); }).join('') + '</div><h3 class="topo">Como vai chegar</h3><div id="ms_prev">' + previaMens() + '</div><div class="linha topo">' + bt('guardaMsg', 'Guardar mensagem', '', 'p') + '</div>', 'a-fin');
  }
  function mudaMens(c) { return function (t) { var r = Pagar.mensalidade(t, mesFin()).reg; return Object.assign({}, r, { apagado: undefined, papel: 'mensalidade', t: r.t || 'Mensalidade da faculdade', desde: r.desde || hoje().slice(0, 7) }, c); }; }
  function qrPng(texto) {
    var m = Pagar.qr(texto), c = document.createElement('canvas'), t, x, i, j, b, u, P = 10; if (!m || !c.getContext) return null;
    t = (m.length + 8) * P; c.width = c.height = t; x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, t, t); x.fillStyle = '#000000';
    for (i = 0; i < m.length; i++) for (j = 0; j < m.length; j++) if (m[i][j]) x.fillRect((j + 4) * P, (i + 4) * P, P, P);
    b = atob(c.toDataURL('image/png').split(',')[1]); u = new Uint8Array(b.length); for (i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u;
  }
  function lancs(m) { return L('gasto', function (x) { return String(x.dia).slice(0, 7) === m; }).sort(function (a, b) { return String(b.dia).localeCompare(a.dia); }); }
  V.fin = function () {
    var ms = metas().sort(function (a, b) { return (a.prioridade || 99) - (b.prioridade || 99) || a.criado - b.criado; }), lc = lancs(mesFin()), cat = {}; lc.filter(function (x) { return x.valor < 0 && x.cat !== 'Entre contas'; }).forEach(function (x) { var c = x.cat || 'Outros'; cat[c] = (cat[c] || 0) - x.valor; });
    var cs = Object.keys(cat).sort(function (a, b) { return cat[b] - cat[a]; });
    return cab('Financeiro') + '<div class="gm">' + cxContas() + cxMens() + cx('Metas', (ms.length ? ms.map(function (x) { var p = x.valor > 0 ? Math.min(100, (x.guardado || 0) / x.valor * 100) : 0; return '<div class="meta"><div class="kv"><span><b>' + e(x.t) + '</b></span><span>' + rs(x.guardado) + ' de ' + rs(x.valor) + '</span></div><div class="prog"><i style="width:' + p + '%"></i></div><div class="linha topo">' + bt('guardei', 'Guardei mais', x.id, 'm') + bt('editaMeta', 'Editar', x.id, 'm') + bt('pedeApagar', 'Apagar', x.id, 'm') + '</div></div>'; }).join('') : vazio('Nenhuma meta.')) + '<div class="topo">' + bt('editaMeta', 'Nova meta', '', 'p') + '</div>', 'a-fin')
      + cx('Posso comprar?', '<div class="c2">' + FC.map(function (c) { return campo(c[1], 'fin.' + c[0], c[0] === 'vezes' ? 1 : '', { tipo: 'number' }); }).join('') + '</div><div id="f_r">' + finR() + '</div><p class="mudo topo">Estes valores ficam só neste aparelho. O app faz a conta e não indica onde investir.</p>', 'a-fin')
      + cx('Gastos de ' + nomeMes(mesFin()), (cs.length ? cs.map(function (c) { return kv(e(c), Pagar.rs(cat[c])); }).join('') : vazio('O extrato é importado no computador e aparece aqui. Sem extrato, use Lançar.'))
      + (lc.length ? '<details class="topo"><summary>' + pl(lc.length, 'lançamento', 'lançamentos') + '</summary>' + lc.slice(0, 80).map(function (x) { return kv(e(x.t) + '<br><span class="mudo">' + br(x.dia) + ', ' + e(x.cat || 'Outros') + '</span>', Pagar.rs(x.valor) + (x.manual ? '<br>' + bt('pedeApagar', 'Apagar', x.id, 'm') : '')); }).join('') + (lc.length > 80 ? '<p class="mudo">Aqui vão os 80 mais novos. Todos estão no computador.</p>' : '') + '</details>' : ''), 'a-fin') + '</div>';
  };

  // ---------- desafio: o jogo de economizar (regras e desenho no jogo.js, o mesmo arquivo do computador) ----------
  var jAntes = null;   // { n: peças que já estavam no lugar, em: hora }: as novas entram com movimento
  function jR() { return Jogo.resumo(T(), hoje()); }
  function jCoisa(id) { return Jogo.cfg(T()).coisas.filter(function (x) { return x.id === id; })[0]; }
  function jAssin(id) { return Jogo.cfg(T()).assin.filter(function (x) { return x.id === id; })[0]; }
  function jPalco(r) {
    var ms = Jogo.metas(T()), passou = jAntes ? Date.now() - jAntes.em : 0, de; if (passou > 2500) jAntes = null; de = jAntes ? jAntes.n : null;
    if (!r.meta) return cx('O que você quer comprar?', vazio('Diga o produto e o preço. Cada valor guardado vira uma peça dele.') + bt('editaMeta', 'Escolher o produto', '', 'p'), 'a-fin');
    return cx(e(r.meta.t), (ms.length > 1 ? '<div class="linha baixo">' + ms.filter(function (m) { return m.id !== r.meta.id; }).map(function (m) { return bt('jTroca', e(m.t), m.id, 'm'); }).join('') + '</div>' : '') + '<div class="jg-palco">' + Jogo.cena(r, de, passou) + '</div>' + kv('<b>' + rs(r.guardado) + ' de ' + rs(r.meta.valor) + '</b>', r.cheias + ' de ' + pl(r.pecas, 'peça', 'peças')) + '<div class="prog"><i style="width:' + r.pct + '%"></i></div>'
      + (r.completa ? '<p class="sel ok largo">Produto montado. O dinheiro está guardado: pode comprar.</p>' : '<p class="mudo topo">A próxima peça entra com ' + rs(r.proxima) + '.' + (r.reserva ? ' ' + pl(r.reserva, 'peça clara espera', 'peças claras esperam') + ' você separar o dinheiro.' : '') + '</p>')
      + '<div class="linha topo">' + bt('jFoto', r.foto ? 'Trocar a foto' : 'Colocar a foto do produto', '', r.foto ? 'm' : 'p') + (r.foto ? bt('jFotoTira', 'Tirar a foto', '', 'm') : '') + '</div>', 'a-fin');
  }
  function jPlacar(r) {
    function nu(t, x) { return '<div><span class="mudo">' + t + '</span><b>' + x + '</b></div>'; }
    return cx('', '<div class="flx tres">' + nu('Nível', r.nivel) + nu('Pontos', r.pontos) + nu('Sem gastar', pl(r.seq, 'dia', 'dias')) + '</div><div class="prog"><i style="width:' + (r.pontos - r.nivelDe) / (r.nivelAte - r.nivelDe) * 100 + '%"></i></div><p class="mudo topo">Faltam ' + pl(r.nivelAte - r.pontos, 'ponto', 'pontos') + ' para o nível ' + (r.nivel + 1) + '</p>'
      + kv('Missão da semana: economizar em 3 dias' + (r.semana >= 3 ? ' <span class="sel ok">+30 pontos</span>' : ''), '<span class="jg-dias" role="img" aria-label="' + Math.min(3, r.semana) + ' de 3">' + [0, 1, 2].map(function (i) { return '<i class="' + (i < r.semana ? 'on' : '') + '"></i>'; }).join('') + '</span>'), 'a-fin');
  }
  V.jogo = function () {
    var r = jR(), c = r.cfg, l = Jogo.lances(T()), q = r.conquistas.filter(function (x) { return x.tem; }).length;
    return cab('Desafio', 'Cada gasto que você evita ajuda a montar o que você quer comprar') + '<div class="gm">' + jPalco(r)
      + cx('Deu vontade de gastar com o quê?', (c.coisas.length ? '<div class="jg-coisas">' + c.coisas.map(function (x) { var p = r.porCoisa['#' + x.id]; return '<button type="button" class="jg-coisa" data-a="jLance" data-v="' + e(x.id) + '">' + Jogo.icone(x.ic) + '<b>' + e(x.t) + '</b><span class="mudo">' + (p && p.vezes ? pl(p.vezes, 'vez', 'vezes') + ', ' + rs(p.evitou) : +x.valor ? 'cerca de ' + rs(x.valor) : 'sem valor') + '</span></button>'; }).join('') + '</div>' : vazio('Monte a sua lista: o que costuma levar o seu dinheiro.')) + '<div class="linha">' + bt('jCoisa', 'Adicionar', '', c.coisas.length ? 'm' : 'p') + (c.coisas.length ? bt('jCoisas', 'Arrumar a lista', '', 'm') : '') + '</div>', 'a-fin')
      + cx('Para separar', '<div class="gr">' + rs(r.separar) + '</div>' + vazio(r.separar ? 'É o que você deixou de gastar. Passe para onde guarda o dinheiro e marque aqui: só então vira peça.' : 'O que você deixar de gastar aparece aqui.') + (r.meta ? bt('jSepara', 'Já guardei', '', r.separar ? 'p' : '') : ''), 'a-fin') + jPlacar(r)
      + cx('O que aconteceu', (r.evitado || r.gastou ? kv('Não saiu', '<b>' + rs(r.evitado) + '</b>') + kv('Saiu mesmo assim', rs(r.gastou)) : '') + (l.length ? l.slice(0, E.jMax || 10).map(function (x) { return '<div class="ct"><b>' + e(x.t) + '</b> <span class="sel ' + (x.papel === 'evitei' ? 'ok">não gastei' : x.papel === 'gastei' ? 'avi">gastei' : '">guardei') + '</span><br><span class="mudo">' + br(x.dia) + ', ' + rs(x.valor) + (x.nota ? '. ' + e(x.nota) : '') + '</span><div class="linha">' + bt('jApaga', 'Apagar', x.id, 'm') + '</div></div>'; }).join('') : vazio('Nada anotado ainda.')) + (l.length > (E.jMax || 10) ? bt('jMais', 'Ver mais') : ''), 'a-fin')
      + cx('Assinaturas', (c.assin.length ? c.assin.map(function (a) { var m = Jogo.mesesDe(a, hoje()); return '<div class="ct"><b>' + e(a.t) + '</b> <span class="sel' + (a.fica ? '">ficou' : ' ok">cancelada') + '</span><br><span class="mudo">' + rs(a.valor) + ' por mês' + (m ? ', já rendeu ' + rs(m * a.valor) : '') + '</span><div class="linha">' + bt('jAssin', 'Editar', a.id, 'm') + '</div></div>'; }).join('') + kv('<b>Ficaram</b>', rs(r.mantido) + ' por mês') + kv('<b>Canceladas</b>', rs(r.cortado) + ' por mês a menos') : vazio('Anote as que ficaram e as que você cancelou. A cancelada soma todo mês.')) + '<div class="topo">' + bt('jAssin', 'Adicionar assinatura') + '</div>', 'a-fin')
      + cx('Conquistas: ' + q + ' de ' + r.conquistas.length, '<div class="jg-conqs">' + r.conquistas.map(function (x) { return '<div class="jg-conq' + (x.tem ? ' tem' : '') + '"><b>' + x.nome + '</b><span class="mudo">' + x.como + '</span>' + (x.tem ? '<span class="sel ok">conquistada</span>' : '<div class="prog"><i style="width:' + x.pct + '%"></i></div>') + '</div>'; }).join('') + '</div>', 'a-fin') + '</div>';
  };

  // ---------- viagens ----------
  V.via = function () {
    var x = Dados.pega(E.viagem), h = hoje();
    if (x) return cab(e(x.t), brs(x.de) + ' a ' + brs(x.ate), bt('viagem', 'Todas as viagens', '', 'm')) + '<div class="gm">' + cx('Anotações', x.nota ? nl(x.nota) : vazio('Sem anotações.'), 'a-pess') + cx('O que levar', (x.levar || []).map(function (i, k) { return '<div class="kv"><button type="button" class="marca" role="checkbox" aria-checked="' + !!i[1] + '" data-a="levou" data-v="' + k + '"><span class="ck"></span> ' + e(i[0]) + '</button>' + bt('tiraLevar', 'Tirar', k, 'm') + '</div>'; }).join('') + campo('Item', 'lev.t', '') + bt('levar', 'Adicionar'), 'a-pess') + cx('Fotos', (x.fotos || []).map(linhaArq).join('') + sobe(x.id, 'fotos', 'Adicionar fotos', 1), 'a-pess') + '</div><div class="linha topo">' + bt('editaVia', 'Editar', x.id) + bt('pedeApagar', 'Apagar viagem', x.id) + '</div>';
    var l = L('viagem').sort(function (a, b) { return (a.ate < h) - (b.ate < h) || String(a.de).localeCompare(b.de); });
    return cab('Viagens', '', bt('editaVia', 'Nova viagem', '', 'p')) + cx('', l.length ? l.map(function (y) { return '<button type="button" class="item" data-a="viagem" data-v="' + e(y.id) + '"><b>' + e(y.t) + '</b><span class="mudo">' + brs(y.de) + ' a ' + brs(y.ate) + (y.ate < h ? ' · já foi' : '') + '</span></button>'; }).join('') : vazio('Nenhuma viagem.'), 'a-pess');
  };

  // ---------- claude ----------
  var ACOES = { livre: 'Pedido', questoes: 'Questões', material: 'Material de apoio', trabalho: 'Trabalho', reforco: 'Reforço', assuntos: 'Assuntos da matéria', prova: 'Leitura da prova' };
  function alvo(id) { var x = Dados.pega(id); return x ? x.tipo === 'prova' ? 'prova de ' + mat(x.materia) : x.tipo === 'simulado' ? 'simulado de ' + br(x.dia) : x.nome || x.t || '' : ''; }
  // resposta rápida: registro próprio (gem-<pedido>), escrito só por aqui; o do pedido é do computador
  var indo = {}, tentei = {};
  function rapida(id) { return Dados.pega('gem-' + id); }
  function comGemini(p) { return /^(livre|material|reforco)$/.test(p.acao); }
  function discordou() { return L('pedido', function (p) { var g = rapida(p.id); return p.objecao && g && !g.visto; }); }
  function pergunta(p) {
    var x = Dados.pega(p.alvo) || {}, l = [];
    if (p.acao === 'livre') return 'Hoje é ' + brs(hoje()) + '. ' + p.texto;
    if (p.acao === 'material') { l = L('aula', function (a) { return a.materia === x.materia && a.resumo; }).sort(porDia).slice(-8).map(function (a) { return a.t + ': ' + a.resumo; }); return 'Monte um guia de estudo curto para a prova de ' + mat(x.materia) + '. O que cai: ' + (x.assunto || 'não informado') + '.' + (l.length ? '\nMaterial:\n' + l.join('\n') : ''); }
    return 'Explique de novo, de forma simples, o que errei neste simulado.\nMaterial:\n' + placar(x).err.map(function (y) { return (y.q.assunto ? y.q.assunto + '. ' : '') + y.q.p + ' Resposta certa: ' + (y.q.a ? y.q.a[y.q.c] : y.q.g || y.q.e || ''); }).join('\n');
  }
  async function perguntaGemini(id) {
    var k = Dados.meta().gemini, p = Dados.pega(id); if (!k || !p || indo[id] || rapida(id)) return;
    indo[id] = 1; tentei[id] = ''; desSuave();
    try {
      var t = await Gemini.perguntar(k, pergunta(p)); if (!Dados.pega(id)) return;
      await Dados.gravar([{ id: 'gem-' + id, tipo: 'pedido', acao: 'gemini', alvo: id, texto: '', estado: 'feito', resposta: t }]); Nuvem.mudou(); toast('O Gemini respondeu.');
    } catch (x) { tentei[id] = x.tipo ? x.message : 'Não consegui guardar a resposta do Gemini.'; toast(tentei[id], true); }
    finally { delete indo[id]; desSuave(); }
  }
  // o que ficou sem resposta rápida (sem internet, por exemplo): uma tentativa por vez que o app abre
  function filaGemini() { if (!Dados.meta().gemini || navigator.onLine === false || Dados.velho()) return; var p = L('pedido', function (x) { return x.estado === 'novo' && x.ap === Dados.meta().ap && comGemini(x) && !rapida(x.id) && !(x.id in tentei) && Date.now() - x.criado < 6048e5; })[0]; if (p) perguntaGemini(p.id).then(filaGemini); }
  function caixaGemini(p) {
    var g = rapida(p.id), o = '';
    if (p.objecao && g) o += '<div class="respo dis"><h3>O Gemini respondeu diferente</h3>' + nl(p.objecao) + (g.visto ? '' : bt('viObj', 'Entendi', p.id, 'm')) + '</div>';
    if (g) return o + (p.resposta ? '<details><summary>Resposta do Gemini</summary>' + nl(g.resposta) + '</details>' : '<div class="respo"><h3>Resposta rápida do Gemini</h3>' + nl(g.resposta) + '<p class="mudo">A do Claude chega quando o computador ligar, e é a que vale.</p></div>');
    if (p.resposta || !comGemini(p) || !Dados.meta().gemini) return o;
    return o + (indo[p.id] ? '<p class="mudo">Perguntando ao Gemini...</p>' : (tentei[p.id] ? '<p class="mudo">' + e(tentei[p.id]) + '</p>' : '') + '<div class="baixo">' + bt('gemini', 'Perguntar ao Gemini', p.id, 'm') + '</div>');
  }
  V.chat = function () {
    var l = L('pedido', function (p) { return p.acao !== 'gemini'; }).sort(function (a, b) { return b.criado - a.criado; });
    return cab('Pedir ao Claude', Dados.meta().gemini ? 'O Gemini responde na hora. O Claude responde e confere quando o computador ligar.' : 'O pedido espera o computador ligar.') + cx('', campo('O que você precisa', 'ped.t', '', { linhas: 4 }) + bt('mandaPed', 'Guardar pedido', '', 'p'), 'estreita') + cx('Pedidos', l.length ? l.slice(0, 50).map(function (p) { return '<div class="qr"><div class="kv"><b>' + e(ACOES[p.acao] || 'Pedido') + (alvo(p.alvo) ? ': ' + e(alvo(p.alvo)) : '') + '</b><span class="sel ' + (p.estado === 'feito' ? 'ok">respondido' : p.estado === 'erro' ? 'err">não deu certo' : 'avi">esperando') + '</span></div>' + (p.texto ? nl(p.texto) : '') + (p.resposta ? '<div class="respo">' + (rapida(p.id) ? '<h3>Resposta do Claude</h3>' : '') + nl(p.resposta) + '</div>' : '') + caixaGemini(p) + '<div class="linha">' + (p.resposta || rapida(p.id) ? bt('copiaResp', 'Copiar resposta', p.id, 'm') : '') + bt('pedeApagar', 'Apagar', p.id, 'm') + '</div></div>'; }).join('') : vazio('Nenhum pedido.'), 'estreita');
  };

  // ---------- atalhos do iPhone ----------
  var MGT = 'MGT1\ndata=\nsono=\npassos=\nexercicio=\nbpm=';
  function passos(l) { return '<ol class="passos">' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>'; }
  function btAtalho(k) { var u = typeof ATALHOS === 'object' && ATALHOS && ATALHOS[k] || ''; return u.indexOf('https://www.icloud.com/shortcuts/') === 0 ? '<div class="baixo"><a class="bt p" href="' + e(u) + '" target="_blank" rel="noopener">Adicionar atalho</a></div>' : ''; }
  V.ata = function () {
    return cab('Atalhos do iPhone', 'A Apple não deixa um site criar automações: você monta uma vez, no app Atalhos. Os nomes podem mudar um pouco com a versão do iOS.') + '<div class="gm">'
      + (!usa('acad') ? '' : cx('Gravar a aula às 19h', btAtalho('aula') + passos(['No app Atalhos, abra a aba Automação e toque em +.', 'Escolha Hora do Dia, 19:00. Em Repetir, escolha Semanalmente e marque de segunda a sexta.', 'Marque Executar Imediatamente e toque em Seguinte.', 'Escolha Nova Automação em Branco e adicione a ação Criar Gravação, do Gravador.', 'Toque em OK. No fim da aula, pare a gravação à mão, no Gravador.', 'Depois, copie a transcrição e use Colar transcrição aqui no app.']) + '<p class="sel avi largo">Falta testar: não sabemos se a gravação começa com a tela bloqueada. No primeiro dia, deixe o iPhone desbloqueado às 19h e confira. Depois de começar, ela continua com a tela bloqueada.</p>', 'a-acad'))
      + cx('Copiar a saúde do dia anterior', btAtalho('saude') + passos(['No app Atalhos, aba Atalhos, toque em + e dê o nome Saúde Management.', 'Para passos, adicione Buscar Amostras de Saúde: tipo Passos, Data de Início é ontem. Em seguida, Calcular Estatísticas: Soma.', 'Repita para Minutos de Exercício (Soma) e Batimentos em Repouso (Média).', 'Para o sono, busque Sono das últimas 24 horas, só o tempo dormindo, e some a duração em minutos.', 'Adicione Ajustar Data (hoje menos 1 dia) e Formatar Data, com o formato personalizado yyyy-MM-dd.', 'Adicione a ação Texto, cole o modelo abaixo e ponha cada resultado depois do sinal de igual.', 'Termine com Copiar para a Área de Transferência.']) + '<pre class="modelo">' + MGT + '</pre>' + bt('copiaMgt', 'Copiar modelo', '', 'm') + '<p class="mudo topo">Pode começar só com data e passos: as linhas que faltarem não atrapalham. Sono e exercício são em minutos.</p>', 'a-pess')
      + cx('Rodar a saúde de manhã', passos(['Na aba Automação, toque em + e escolha App.', 'Escolha um app que você abre toda manhã e marque É Aberto.', 'Marque Executar Imediatamente e escolha o atalho Saúde Management.', 'Abra o Management e toque em Colar saúde.']) + '<p class="sel avi largo">O iPhone não deixa ler o Saúde com a tela bloqueada. Por isso a automação usa a abertura de um app, e não um horário. Ela roda toda vez que o app abre e troca o que estava copiado.</p>', 'a-pess') + '</div>';
  };

  // ---------- ajustes ----------
  function frase(s) {
    var p = pl(s.pend, 'mudança esperando', 'mudanças esperando');
    return { semid: 'Guardado só neste aparelho. O Google Drive ainda não foi ligado.', desligado: 'Guardado neste aparelho. Ligue o Google Drive para juntar com o computador.', renovar: 'O acesso do Google venceu. ' + (s.pend ? p.charAt(0).toUpperCase() + p.slice(1) + ' para subir.' : 'Toque para receber o que mudou.'), offline: 'Sem internet. ' + (s.pend ? (s.pend === 1 ? '1 mudança guardada neste aparelho.' : s.pend + ' mudanças guardadas neste aparelho.') : 'Você pode continuar usando.'), enviando: 'Falando com o Google Drive...', espera: 'Guardado neste aparelho. Falta subir para o Drive.', ligado: 'Google Drive ligado. Ainda não há nada para subir.', salvo: 'Salvo no Drive ' + (s.em ? brh(s.em) : ''), erro: s.txt }[s.k];
  }
  function bola(c) { return '<i class="bola" style="background:linear-gradient(135deg,' + c.join(',') + ')"></i>'; }
  function aparencia(m) {
    var t = Visual.arruma(T().tema), d = Visual.doDia(hoje(), T().temadata), l = [['liquid', 'Liquid Glass', t.c]].concat(Object.keys(TEMAS.lista).map(function (k) { var x = TEMAS.lista[k][m.escuro ? 'escuro' : 'claro']; return [k, TEMAS.lista[k].nome, [x.ac, x.cx, x.bg]]; }));
    function op(a, v, on, c, nome) { return '<button type="button" class="' + (on ? 'on' : '') + '" aria-pressed="' + !!on + '" data-a="' + a + '" data-v="' + e(v) + '">' + bola(c) + '<span>' + e(nome) + '</span></button>'; }
    return seg('escuro', [['', 'Claro'], ['1', 'Escuro']], m.escuro ? '1' : '') + '<h3 class="topo">Temas das datas</h3>' + seg('temaData', [['1', 'Ligados'], ['', 'Desligados']], t.d ? '1' : '') + '<p class="mudo topo">' + (!t.d ? 'Fica sempre o seu tema.' : d ? 'Hoje: ' + e(d[0]) + '. O seu tema volta quando a data passar.' : 'Hoje não há data: vale o seu tema.') + '</p><h3 class="topo">Seu tema</h3><div class="temas">' + l.map(function (x) { return op('tema', x[0], t.p === x[0], x[2], x[1]); }).join('') + '</div>'
      + (t.p === 'liquid' ? '<h3 class="topo">Cores do vidro</h3><div class="temas">' + TEMAS.vidros.map(function (x) { return op('vidro', x.slice(1).join(','), x.slice(1).join() === t.c.join(), x.slice(1), x[0]); }).join('') + '</div><div class="linha topo">' + t.c.map(function (x, i) { return '<label class="cor"><input type="color" data-m="cor" data-v="' + i + '" value="' + e(x) + '"><span>Cor ' + (i + 1) + '</span></label>'; }).join('') + '</div>' : '')
      + '<p class="mudo topo">O tema vale em todos os seus celulares e tablets ligados ao mesmo Drive. Claro ou escuro é só deste aparelho.</p>';
  }
  // ---------- perfil de uso ----------
  function cxPerfil() { return cx('Meu perfil', N.PARTES.map(function (p) { return kv(e(p[1]), '<span class="sel' + (usa(p[0]) ? ' ok">ligado' : '">desligado') + '</span>'); }).join('') + '<div class="linha topo">' + bt('perfilEdita', 'Editar perfil') + '</div>'); }
  V.cfg = function () {
    var s = Nuvem.estado(), c = N.cfg(T()), m = Dados.meta();
    return cab('Ajustes') + '<div class="gm">' + cx('Google Drive', '<p id="cfg_drive">' + e(frase(s)) + '</p><div class="linha">' + (s.k === 'semid' ? '' : bt('conectar', s.k === 'desligado' ? 'Ligar o Google Drive' : 'Renovar o acesso', '', 'p') + (m.conta ? bt('sinc', 'Sincronizar agora') + bt('trocaConta', 'Trocar de conta', '', 'm') : '')) + '</div><p class="mudo topo">Os dados ficam neste aparelho e no seu Google Drive, na pasta Central Management. Nada vai para o GitHub.</p>')
      + cx('Gemini, resposta rápida', (m.gemini ? '<p>Ligado neste aparelho.</p><div class="linha">' + bt('testaGem', 'Testar') + bt('tiraGem', 'Tirar a chave', '', 'm') + '</div>' : '<p>Com a sua chave gratuita, o Gemini responde na hora e o Claude confere depois.</p><label class="campo"><span>Chave do Gemini</span><input type="password" id="gem_k" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="linha">' + bt('poeGem', 'Guardar chave', '', 'p') + '<a class="bt m" href="https://aistudio.google.com/api-keys" target="_blank" rel="noopener">Pegar a chave</a></div>') + '<p class="mudo topo">A chave fica só neste aparelho. O texto do pedido vai para o Google e, na opção gratuita, pode ser usado para melhorar os produtos dele: não mande dados de cliente nem do trabalho.</p>')
      + (s.k === 'semid' ? '' : cxGoogle()) + cxPerfil() + (usa('fin') ? cxMensagem() : '') + cx('Aparência', aparencia(m))
      + cx('Horários do dia', '<div class="c2">' + [['profDe', usa('prof') ? 'Profissional começa' : 'O dia começa'], ['profAte', usa('prof') && 'Pessoal começa'], ['pessAte', usa('acad') && 'Acadêmico começa'], ['acadAte', usa('acad') ? 'Acadêmico termina' : 'O dia termina']].filter(function (x) { return x[1]; }).map(function (x) { return campo(x[1], 'cfg.' + x[0], c[x[0]], { tipo: 'time' }); }).join('') + '</div>' + campo('Limite de tarefas por dia no fim de semana', 'cfg.limiteFds', c.limiteFds, { op: [240, 360, 480, 600].concat([240, 360, 480, 600].indexOf(+c.limiteFds) < 0 ? [+c.limiteFds] : []).map(function (x) { return [x, hm(x)]; }) }) + bt('guardaCfg', 'Guardar horários', '', 'p'))
      + cx('Este aparelho', kv('Nome no Drive', e(m.ap)) + kv('Versão', typeof VERSAO === 'string' ? VERSAO : 'teste')) + '</div>';
  };
  V.menu = function () { return cab('Menu') + '<div class="menu">' + telas().filter(function (t) { return ['hoje', 'cal', daBarra()].indexOf(t[0]) < 0; }).map(function (t) { return '<button type="button" data-a="ir" data-v="' + t[0] + '">' + ic(t[0]) + t[1] + (t[0] === 'chat' && discordou().length ? '<span class="sel avi">novo</span>' : '') + '</button>'; }).join('') + '<button type="button" data-a="atualiza" data-v="">' + ic('atualiza') + 'Atualizar' + (novaV ? '<span class="sel avi">nova</span>' : '') + '</button></div><p class="mudo topo">Versão ' + (typeof VERSAO === 'string' ? VERSAO : 'teste') + '</p>'; };

  // ---------- janelas ----------
  var M = {};
  function pe(a, t, val) { return '<div class="linha topo">' + bt(a, t, val, 'p') + bt('fecha', 'Cancelar') + '</div>'; }
  M.tarefa = function (o) {
    var t = Dados.pega(o.id) || {}, a = v('nt.area', t.area || o.area || perfil()), d = v('nt.vence', t.vence || t.dia || o.dia || hoje());
    return '<h2>' + (t.id ? 'Editar tarefa' : 'Nova tarefa') + '</h2>' + campo('O que é', 'nt.t', t.t, { dica: 'Ex.: ler o capítulo 3' }) + '<div class="c2">' + campo('Área', 'nt.area', a, { op: N.opAreas(T()) }) + campo('Quando vence', 'nt.vence', d, { tipo: 'date' }) + campo('Dia para fazer', 'nt.dia', t.dia || sugere(a, d), { tipo: 'date' }) + campo('Hora (opcional)', 'nt.hora', t.hora, { tipo: 'time' }) + campo('Tempo, em minutos', 'nt.min', t.min || 30, { tipo: 'number' }) + (usa('acad') ? campo('Matéria (opcional)', 'nt.materia', t.materia, { op: opMat('Nenhuma', t.materia) }) : '') + '</div><p id="nt_dica" class="sel largo">' + dica(a, d, v('nt.dia', t.dia || sugere(a, d))) + '</p>' + pe('guardaTarefa', 'Guardar tarefa', t.id) + (t.id ? '<div class="linha topo">' + bt('esperar', t.espera ? 'Tirar da espera' : 'Pôr em espera', t.id, 'm') + bt('pedeApagar', 'Apagar', t.id, 'm') + '</div>' : '');
  };
  M.perfil = function (o) {
    return '<h2>Meu perfil</h2><p>Toque no que faz parte do seu dia. Hoje, Agenda e a área pessoal aparecem sempre.</p>' + N.PARTES.map(function (p) { return '<div class="kv"><span><b>' + e(p[1]) + '</b><br><span class="mudo">' + e(p[2]) + '</span></span><button type="button" class="ck" role="checkbox" aria-checked="' + !!o.usa[p[0]] + '" aria-label="' + e(p[1]) + '" data-a="perfilLiga" data-v="' + p[0] + '"></button></div>'; }).join('')
      + '<p class="mudo">Desligar só esconde. O que já foi guardado continua salvo e volta quando você ligar de novo.</p>' + pe('perfilGuarda', 'Guardar perfil');
  };
  function sugere(a, d) { return N.isoValido(d) ? N.sugerirDia(T(), hoje(), d, a) : hoje(); }
  function dica(a, venc, dia) { if (!N.isoValido(dia)) return 'Escolha o dia.'; var c = N.carga(T(), dia); return SEMN[N.data(dia).getDay()] + ', ' + br(dia) + (a === 'acad' && dia === sugere(a, venc) && N.fds(dia) ? ', o dia mais livre do fim de semana antes da entrega' : '') + (c ? '. Já tem ' + hm(c) + ' nesse dia.' : '. Dia livre.') + (N.isoValido(venc) && dia > venc ? ' Atenção: é depois do vencimento.' : ''); }
  function previa(k) { if (k === 'nt.dia') R['nt.manual'] = '1'; var a = v('nt.area', perfil()), d = v('nt.vence', E.modal.dia || hoje()), x = $('nt_dia'), ed = Dados.pega(E.modal.id); if (ed) { a = v('nt.area', ed.area); d = v('nt.vence', ed.vence || ed.dia); } if (x && !ed && !R['nt.manual'] && k !== 'nt.t') x.value = sugere(a, d); if ($('nt_dica') && x) $('nt_dica').textContent = dica(a, d, x.value); }
  M.adia = function (o) { var t = Dados.pega(o.id), i, h = '', d, c; if (!t) return ''; for (i = 0; i < 8; i++) { d = N.somaDias(hoje(), i); if (d === t.dia) continue; c = N.carga(T(), d); h += bt('passa', brs(d) + '<small>' + (c ? hm(c) + ' marcadas' : 'livre') + '</small>', d, 'dois'); } return '<h2>Passar para outro dia</h2><p>' + e(t.t) + '</p><div class="gm">' + h + '</div>' + campo('Ou escolha a data', 'ad.dia', '', { tipo: 'date' }) + pe('passaData', 'Passar para a data', ''); };
  M.evento = function (o) { var x = Dados.pega(o.id) || {}; return '<h2>' + (x.id ? 'Editar evento' : 'Novo evento') + '</h2>' + campo('O que é', 'ev.t', x.t) + '<div class="c2">' + campo('Área', 'ev.area', x.area || 'pess', { op: N.opAreas(T()) }) + campo('Hora (opcional)', 'ev.hora', x.hora, { tipo: 'time' }) + campo('Dia', 'ev.dia', x.dia || o.dia, { tipo: 'date' }) + campo('Até (opcional)', 'ev.ate', x.ate, { tipo: 'date' }) + '</div>' + campo('Anotação', 'ev.nota', x.nota, { linhas: 2 }) + pe('guardaEvento', 'Guardar evento', x.id) + (x.id ? '<div class="topo">' + bt('pedeApagar', 'Apagar', x.id, 'm') + '</div>' : ''); };
  // a aula do mesmo dia e matéria já existe? Então o texto entra nela
  function aulaDe() { if (E.modal.id) return Dados.pega(E.modal.id); var m = v('au.materia', E.modal.materia), d = v('au.dia', E.modal.dia); return m ? L('aula', function (a) { return a.materia === m && a.dia === d; })[0] || null : null; }
  M.colar = function (o) { var a = o.id && Dados.pega(o.id), x = aulaDe(), tem = x && x.transcricao; return '<h2>Colar a transcrição</h2><p class="mudo">No Gravador: três pontos, Copiar Transcrição.</p>' + (a ? '<p><b>' + e(a.t) + '</b>, ' + brs(a.dia) + '</p>' : '<div class="c2">' + campo('Matéria', 'au.materia', o.materia, { op: opMat('Palestra ou fora da grade') }) + campo('Dia', 'au.dia', o.dia, { tipo: 'date' }) + '</div>' + campo('Assunto', 'au.t', '', { dica: 'Ex.: juros compostos' })) + campo('Transcrição', 'au.tr', '', { linhas: 7 }) + '<div id="au_tem">' + temTr(tem) + '</div>' + pe('guardaTr', 'Guardar transcrição', ''); };
  function temTr(t) { return t ? campo('Esta aula já tem transcrição', 'au.modo', 'junta', { op: [['junta', 'Juntar no final'], ['troca', 'Trocar pela nova']] }) : ''; }
  M.aula = function (o) { var a = Dados.pega(o.id) || {}; return '<h2>' + (a.id ? 'Editar aula' : 'Nova aula ou palestra') + '</h2>' + campo('Matéria', 'au.materia', a.id ? a.materia : o.materia, { op: opMat('Palestra ou fora da grade', a.materia) }) + campo('Dia', 'au.dia', a.dia || o.dia, { tipo: 'date' }) + campo('Assunto', 'au.t', a.t) + pe('guardaAula', 'Guardar aula', a.id); };
  M.prova = function (o) { var p = Dados.pega(o.id) || {}; return '<h2>' + (p.id ? 'Editar prova' : 'Nova prova') + '</h2><div class="c2">' + campo('Matéria', 'pr.materia', p.materia || o.materia, { op: opMat('Escolha', p.materia || o.materia) }) + campo('Dia', 'pr.dia', p.dia, { tipo: 'date' }) + '</div>' + campo('O que cai', 'pr.assunto', p.assunto, { linhas: 3 }) + campo('O que pode consultar (opcional)', 'pr.consulta', p.consulta) + pe('guardaProva', 'Guardar prova', p.id); };
  M.trab = function (o) {
    var t = Dados.pega(o.id) || {}, g = v('tr.grupo', t.grupo ? 1 : 0) === '1';
    return '<h2>' + (t.id ? 'Editar trabalho' : 'Novo trabalho') + '</h2>' + campo('Título', 'tr.t', t.t) + '<div class="c2">' + campo('Matéria', 'tr.materia', t.materia, { op: opMat('Escolha', t.materia) }) + campo('Entrega', 'tr.vence', t.vence, { tipo: 'date' }) + '</div><div class="campo"><span>Individual ou em grupo</span>' + seg('trGrupo', [['0', 'Individual'], ['1', 'Em grupo']], g ? '1' : '0') + '</div>' + campo(g ? 'Nomes do grupo, um por linha' : 'Nome', 'tr.nomes', (t.nomes || []).join('\n'), g ? { linhas: 4 } : null) + campo('O que o professor pediu', 'tr.pedido', t.pedido, { linhas: 4 }) + (t.id ? '' : campo('Tempo previsto, em minutos', 'tr.min', 90, { tipo: 'number' }) + '<p class="mudo">Entra também como tarefa, no fim de semana mais livre antes da entrega.</p>') + pe('guardaTrab', 'Guardar trabalho', t.id);
  };
  M.assunto = function (o) { var a = Dados.pega(o.id) || {}; return '<h2>' + (a.id ? 'Editar assunto' : 'Novo assunto') + '</h2>' + campo('Assunto', 'as.t', a.t) + campo('Resumo em uma frase', 'as.r', a.r) + campo('Posição na matéria', 'as.o', a.id ? a.ordem : N.assuntosDe(T(), E.mat).length + 1, { tipo: 'number' }) + campo('Revisão, um ponto por linha', 'as.v', (a.rev || []).join('\n'), { linhas: 6 }) + pe('guardaAss', 'Guardar assunto', a.id); };
  function capDe(id) { return ((Dados.pega(E.ass) || {}).caps || []).filter(function (c) { return c.id === id; })[0]; }
  M.cap = function (o) { var c = capDe(o.id) || {}; return '<h2>' + (c.id ? 'Editar capítulo' : 'Novo capítulo') + '</h2>' + campo('Título', 'cp.t', c.t) + campo('Texto, um parágrafo por linha', 'cp.p', (c.p || []).join('\n'), { linhas: 9 }) + campo('Pontos importantes, um por linha', 'cp.l', (c.l || []).join('\n'), { linhas: 5 }) + pe('guardaCap', 'Guardar capítulo', c.id); };
  M.capTira = function (o) { return '<h2>Apagar o capítulo?</h2><p>' + e((capDe(o.id) || {}).t) + '</p><p class="mudo">As questões dele também saem.</p>' + pe('capTirou', 'Apagar', o.id); };
  M.quest = function () { var c = (Dados.pega(E.ass) || {}).caps || []; return '<h2>Nova questão</h2>' + (c.length ? campo('Capítulo', 'nq.c', c[0].id, { op: c.map(function (x) { return [x.id, x.t]; }) }) : '') + campo('Pergunta', 'nq.p', '', { linhas: 3 }) + [0, 1, 2, 3].map(function (i) { return campo('Alternativa ' + 'ABCD'[i], 'nq.' + i, ''); }).join('') + campo('Certa', 'nq.k', 0, { op: [[0, 'A'], [1, 'B'], [2, 'C'], [3, 'D']] }) + campo('Por que é a certa', 'nq.e', '') + pe('guardaQuest', 'Guardar questão'); };
  M.provaNota = function (o) { var p = Dados.pega(o.id) || {}; return '<h2>Resultado da prova</h2>' + campo('Nota, de 0 a 10', 'rp.n', typeof p.nota === 'number' ? String(p.nota).replace('.', ',') : '') + N.assuntosDe(T(), p.materia).map(function (a) { return campo(e(a.t), 'rp.a.' + a.id, (p.certos || []).indexOf(a.id) >= 0 ? 'c' : (p.errados || []).indexOf(a.id) >= 0 ? 'e' : '', { op: [['', 'Não caiu'], ['c', 'Acertei'], ['e', 'Errei']] }); }).join('') + campo('Comentário', 'rp.t', p.coment, { linhas: 4 }) + pe('guardaNota', 'Guardar resultado', p.id); };
  M.materia = function (o) { var m = Dados.pega(o.id) || {}, d = dias(m); return '<h2>' + (m.id ? 'Editar matéria' : 'Nova matéria') + '</h2>' + campo('Nome', 'mt.nome', m.nome) + '<div class="campo"><span>Dias da aula</span><div class="linha">' + [1, 2, 3, 4, 5, 6].map(function (i) { return '<button type="button" class="bt m' + (d.indexOf(i) >= 0 ? ' p' : '') + '" aria-pressed="' + (d.indexOf(i) >= 0) + '" data-a="mtDia" data-v="' + i + '">' + SEM[i] + '</button>'; }).join('') + '</div></div>' + campo('Professor (opcional)', 'mt.prof', m.prof) + campo('Curso (opcional)', 'mt.curso', m.curso) + campo('Instituição (opcional)', 'mt.inst', m.inst) + campo('Período (opcional)', 'mt.periodo', m.periodo, { dica: 'Ex.: 2027.1' }) + campo('Sobre a matéria (opcional)', 'mt.sobre', m.sobre, { linhas: 3 }) + '<div class="campo"><span>Situação</span>' + seg('mtFim', [['0', 'Em andamento'], ['1', 'Concluída']], v('mt.fim', m.concluida ? 1 : 0)) + '</div>' + pe('guardaMat', 'Guardar matéria', m.id) + (m.id ? '<div class="topo">' + bt('pedeApagar', 'Apagar', m.id, 'm') + '</div>' : ''); };
  function dias(m) { var x = v('mt.dias', (m.dias || []).join(',')); return x ? x.split(',').map(Number) : []; }
  M.trazSau = function () {
    var m = E.modal, r = m.r, q = r && r.q;
    if (m.lendo) return '<h2>Trazer do app Saúde</h2><p>Lendo o arquivo: <b id="sauPc">0%</b></p><p class="mudo">Deixe esta tela aberta.</p>';
    if (r) return '<h2>O que veio no arquivo</h2>' + kv('Período', [r.de, r.ate].map(function (x) { return x.split('-').reverse().join('/'); }).join(' a ')) + [['passos', 'Passos'], ['sono', 'Sono'], ['exercicio', 'Exercício'], ['bpm', 'Batimento em repouso']].map(function (c) { return kv(c[1], q[c[0]] ? pl(q[c[0]], 'dia', 'dias') : 'não veio'); }).join('') + '<p class="mudo topo">Só o resumo de cada dia é guardado, e segue para o seu Drive com o resto. O que você já anotou não muda.</p>' + pe('guardaTraz', 'Guardar', '');
    return '<h2>Trazer do app Saúde</h2>' + passos(['No iPhone, abra o app Saúde e toque na sua foto, no alto.', 'No fim da tela, toque em Exportar Todos os Dados de Saúde e espere.', 'Escolha Salvar em Arquivos.', 'Volte aqui e escolha o arquivo exportar.zip.']) + (m.erro ? '<p class="sel err largo">' + e(m.erro) + '</p>' : '') + '<label class="solta"><input type="file" accept=".zip,.xml,application/zip,text/xml" data-m="sauArq">Escolher o arquivo</label><p class="mudo topo">O arquivo é lido aqui no aparelho e não é enviado para lugar nenhum.</p><div class="linha topo">' + bt('fecha', 'Cancelar') + '</div>';
  };
  M.saude = function () { return '<h2>Colar saúde</h2><p class="mudo">Rode o Atalho no iPhone, volte aqui, toque no campo e escolha Colar.</p>' + campo('Dados copiados pelo Atalho', 'sd.t', '', { linhas: 7 }) + pe('guardaSaude', 'Guardar saúde', ''); };
  M.meta = function (o) { var m = Dados.pega(o.id) || {}; return '<h2>' + (m.id ? 'Editar meta' : 'Nova meta') + '</h2>' + campo('O que é', 'me.t', m.t) + '<div class="c2">' + campo('Valor', 'me.valor', m.valor, { tipo: 'number' }) + campo('Já guardado', 'me.guardado', m.guardado || 0, { tipo: 'number' }) + campo('Prioridade (1 vem primeiro)', 'me.prioridade', m.prioridade || metas().length + 1, { tipo: 'number' }) + '</div>' + pe('guardaMeta', 'Guardar meta', m.id); };
  M.contaMes = function (o) { var x = itemMes(o.id); if (!x) return '<h2>Conta</h2>' + vazio('Esta conta não está mais neste mês.') + '<div class="linha topo">' + bt('fecha', 'Fechar') + '</div>'; return '<h2>' + e(x.t) + '</h2><p class="mudo">Vence ' + br(x.dia) + (x.origem ? '. O valor muda só neste mês.' : '') + '</p>' + campo(x.papel === 'cartao' ? 'Valor da fatura' : 'Valor', 'cm.valor', x.valor || '', { tipo: 'number' }) + pe('guardaValor', o.paga ? 'Guardar e marcar como paga' : 'Guardar valor', x.id) + '<div class="linha topo">' + bt('tiraConta', 'Apagar', x.id, 'm') + '</div>'; };
  M.tiraConta = function (o) { var x = itemMes(o.id) || {}; return '<h2>Apagar?</h2><p>' + e(x.t) + ', ' + br(x.dia) + '</p><p class="mudo">' + (x.origem ? 'Some só deste mês. Os outros continuam.' : 'Some deste aparelho e dos outros.') + '</p>' + pe('apagaConta', 'Apagar', o.id); };
  M.paraConta = function (o) { var x = Dados.pega(o.id) || {}; return '<h2>Parar de repetir?</h2><p>' + e(x.t) + '</p><p class="mudo">Sai de todos os meses, inclusive dos que já passaram.</p>' + pe('paraDeVez', 'Parar', o.id); };
  M.contaNova = function () { return '<h2>Nova conta</h2>' + campo('O que é', 'ct.t', '') + '<div class="c2">' + campo('Valor', 'ct.valor', '', { tipo: 'number' }) + campo('Vence em', 'ct.dia', hoje(), { tipo: 'date' }) + campo('Repete', 'ct.rep', '', { op: [['', 'Só desta vez'], ['1', 'Todo mês']] }) + '</div>' + pe('guardaConta', 'Guardar conta'); };
  M.cartao = function () { return '<h2>Novo cartão</h2><p class="mudo">A fatura aparece todo mês. O valor você põe em cada mês.</p><div class="c2">' + campo('Nome do cartão', 'ca.t', '') + campo('Dia do vencimento', 'ca.dia', '', { tipo: 'number' }) + '</div>' + pe('guardaCartao', 'Guardar cartão'); };
  M.lanca = function () { return '<h2>Lançar sem extrato</h2>' + campo('O que foi', 'la.t', '') + '<div class="c2">' + campo('Valor', 'la.valor', '', { tipo: 'number' }) + campo('Tipo', 'la.s', 'saiu', { op: [['saiu', 'Saiu'], ['entrou', 'Entrou']] }) + campo('Dia', 'la.dia', hoje(), { tipo: 'date' }) + campo('Categoria', 'la.cat', 'Outros', { op: CATS.map(function (c) { return [c, c]; }) }) + '</div>' + pe('guardaLanca', 'Lançar'); };
  M.mens = function () { var r = mens().reg; return '<h2>Mensalidade da faculdade</h2><div class="c2">' + campo('Valor', 'mn.valor', r.valor || '', { tipo: 'number' }) + campo('Dia do vencimento', 'mn.diaMes', r.diaMes || '', { tipo: 'number' }) + campo('Quem paga (vazio se for você)', 'mn.quem', r.quem) + campo('WhatsApp de quem paga, com DDD', 'mn.zap', r.zap, { tipo: 'tel' }) + campo('Tipo da chave Pix', 'mn.tipoChave', r.tipoChave || 'celular', { op: CHAVES }) + campo('Chave Pix de quem recebe', 'mn.chave', r.chave) + campo('Nome de quem recebe', 'mn.nomePix', r.nomePix) + campo('Cidade de quem recebe (opcional)', 'mn.cidade', r.cidade) + '</div>' + pe('guardaMens', 'Guardar dados'); };
  M.jLance = function (o) { var c = jCoisa(o.id) || {}; return '<h2>' + e(c.t) + '</h2><div class="c2">' + campo('Quanto seria', 'dj.valor', c.valor || '', { tipo: 'number' }) + campo('Dia', 'dj.dia', hoje(), { tipo: 'date' }) + '</div>' + campo('Anotação (opcional)', 'dj.nota', '') + '<div class="linha topo">' + bt('guardaNao', 'Não gastei', o.id, 'p') + bt('jGastei', 'Gastei', o.id) + bt('fecha', 'Cancelar') + '</div>'; };
  M.jSepara = function () { var r = jR(); return '<h2>Já guardei</h2><p class="mudo">O app não mexe no banco: ele só anota o que você já guardou.</p>' + campo('Quanto foi guardado', 'dj.sep', r.separar || '', { tipo: 'number' }) + pe('guardaSep', 'Guardar', ''); };
  M.jCoisa = function (o) { var c = jCoisa(o.id) || {}; return '<h2>' + (c.id ? 'Editar' : 'Adicionar à lista') + '</h2>' + campo('O que é', 'dj.t', c.t) + '<div class="c2">' + campo('Quanto costuma ser', 'dj.cv', c.valor || '', { tipo: 'number' }) + campo('Desenho', 'dj.ic', c.ic || 'outro', { op: Jogo.icones() }) + '</div>' + pe('guardaCoisa', 'Guardar', c.id) + (c.id ? '<div class="topo">' + bt('jCoisaTira', 'Tirar da lista', c.id, 'm') + '</div>' : ''); };
  M.jCoisas = function () { return '<h2>Arrumar a lista</h2>' + Jogo.cfg(T()).coisas.map(function (c) { return kv(e(c.t) + ' <span class="mudo">' + (+c.valor ? rs(c.valor) : 'sem valor') + '</span>', bt('jCoisa', 'Editar', c.id, 'm')); }).join('') + '<div class="linha topo">' + bt('fecha', 'Pronto', '', 'p') + bt('jCoisa', 'Adicionar') + '</div>'; };
  M.jAssin = function (o) { var a = jAssin(o.id) || { fica: 1 }; return '<h2>' + (a.id ? 'Editar assinatura' : 'Adicionar assinatura') + '</h2>' + campo('Nome', 'dj.at', a.t) + '<div class="c2">' + campo('Valor por mês', 'dj.av', a.valor || '', { tipo: 'number' }) + campo('Situação', 'dj.af', a.fica ? '1' : '0', { op: [['1', 'Ficou'], ['0', 'Cancelei']] }) + '</div>' + campo('Cancelada em (dia qualquer do mês)', 'dj.ad', a.desde ? a.desde + '-01' : hoje(), { tipo: 'date' }) + pe('guardaAssin', 'Guardar', a.id) + (a.id ? '<div class="topo">' + bt('jAssinTira', 'Apagar', a.id, 'm') + '</div>' : ''); };
  M.jApaga = function (o) { var p = Dados.pega(o.id) || {}; return '<h2>Apagar?</h2><p>' + e(p.t) + ', ' + rs(p.valor) + '</p><p class="mudo">Os pontos saem' + (p.papel === 'separei' ? ' e o valor sai do que está guardado.' : '.') + '</p>' + pe('jApagou', 'Apagar', o.id); };
  M.jFotoTira = function () { return '<h2>Tirar a foto do produto?</h2>' + pe('jFotoTirou', 'Tirar', ''); };
  M.jFoto = function (o) {
    var f = o.f, x; if (f && !f.o) f.o = Jogo.aplica(f); x = f && f.o;
    return '<h2>Foto do produto</h2>' + (o.erro ? '<p class="sel err largo">' + e(o.erro) + '</p>' : '') + '<label class="solta"><input type="file" accept="image/*" data-m="jFoto">' + (f ? 'Escolher outra foto' : 'Escolher a foto do produto') + '</label>'
      + (f ? '<div class="jg-prev"><img alt="Prévia do recorte" src="' + x.ver + '" data-a="jFotoToca"></div>' + (x.erro ? '<p class="sel avi largo">' + e(x.erro) + '</p>' : '') + '<div class="linha topo">' + bt('jFotoForca', 'Recortar menos', -1, 'm') + bt('jFotoForca', 'Recortar mais', 1, 'm') + (f.toques.length ? bt('jFotoVolta', 'Desfazer toque', '', 'm') : '') + bt('jFotoSem', f.corta ? 'Deixar o fundo' : 'Tirar o fundo', '', 'm') + '</div><p class="mudo topo">Sobrou fundo? Toque nele na foto para apagar. Recorte em ' + f.forca + ' de 5.</p>'
        : '<p class="mudo topo">Fundo liso recorta melhor. No iPhone, segure o dedo em cima do produto no app Fotos, toque em Compartilhar e salve a imagem: ela já vem recortada.</p>')
      + '<div class="linha topo">' + (f && !x.erro ? bt('jFotoOk', 'Guardar foto', '', 'p') : '') + bt('fecha', 'Cancelar') + '</div>';
  };
  M.guardei = function (o) { var m = Dados.pega(o.id) || {}; return '<h2>Guardei mais</h2><p>' + e(m.t) + '</p>' + campo('Quanto', 'gu.v', '', { tipo: 'number' }) + pe('somaMeta', 'Somar', m.id); };
  M.viagem = function (o) { var x = Dados.pega(o.id) || {}; return '<h2>' + (x.id ? 'Editar viagem' : 'Nova viagem') + '</h2>' + campo('Para onde', 'vi.t', x.t) + '<div class="c2">' + campo('De', 'vi.de', x.de, { tipo: 'date' }) + campo('Até', 'vi.ate', x.ate, { tipo: 'date' }) + '</div>' + campo('Anotações', 'vi.nota', x.nota, { linhas: 4 }) + pe('guardaVia', 'Guardar viagem', x.id); };
  M.apagar = function (o) { var x = Dados.pega(o.id) || {}; return '<h2>Apagar?</h2><p>' + e(x.t || x.nome || x.assunto || alvo(o.id) || 'Este item') + '</p><p class="mudo">Some deste aparelho e dos outros.</p>' + pe('apaga', 'Apagar', o.id); };
  M.tirar = function (o) { var x = Dados.pega(o.id) || {}; return '<h2>Tirar o arquivo?</h2><p>' + e(x.nome) + '</p><p class="mudo">' + (x.drive ? 'Sai da lista. O arquivo continua na pasta do Google Drive.' : 'Ele ainda não subiu para o Drive: será apagado deste aparelho.') + '</p>' + pe('tiraArq', 'Tirar', o.id); };
  M.ver = function (o) { return '<h2>' + e(o.nome) + '</h2><img class="foto" alt="' + e(o.nome) + '" src="' + e(o.url) + '"><div class="linha topo">' + bt('fecha', 'Fechar', '', 'p') + '</div>'; };
  M.abrir = function (o) { return '<h2>Arquivo pronto</h2><p>' + e(o.nome) + '</p><div class="linha topo"><a class="bt p" href="' + e(o.url) + '" download="' + e(o.nome) + '">Abrir ou salvar</a>' + bt('fecha', 'Fechar') + '</div>'; };
  M.conta = function () { return '<h2>Trocar de conta do Google?</h2><p>O que está neste aparelho continua aqui e sobe inteiro para a conta nova. A conta antiga fica como está.</p>' + pe('desligaConta', 'Trocar', ''); };
  M.instalar = function () { return '<h2>Pôr na Tela de Início</h2><p>1. No Safari, toque em Compartilhar (o quadrado com a seta para cima).</p><p>2. Escolha Adicionar à Tela de Início.</p><p>3. Abra sempre pelo ícone: o Safari guarda os dados separados do app.</p><div class="linha topo">' + bt('instalarOk', 'Entendi', '', 'p') + '</div>'; };
  function abre(t, o, p) { if (p) limpa(p); E.modal = Object.assign({ tipo: t }, o); des(); }
  function fecha() { if (E.modal && E.modal.url) URL.revokeObjectURL(E.modal.url); E.modal = null; }

  // ---------- botões ----------
  // guarda e conta o que mudou no jogo: pontos, nível e peças novas
  function jGrava(l, txt, prefixo) {
    var a = jR(); return grava(l, '', function () { var d = jR(); if (d.cheias > a.cheias) jAntes = { n: a.cheias, em: Date.now() }; else jAntes = null; fecha(); limpa(prefixo || 'dj.'); toast(d.completa && !a.completa ? 'Produto montado. Pode comprar!' : txt + (d.pontos > a.pontos ? ' +' + pl(d.pontos - a.pontos, 'ponto', 'pontos') + '.' : '') + (d.nivel > a.nivel ? ' Você chegou ao nível ' + d.nivel + '.' : '') + (d.cheias > a.cheias ? ' ' + pl(d.cheias - a.cheias, 'peça nova', 'peças novas') + '.' : '')); });
  }
  function jCfg(f) { return function (t) { return Jogo.mudaCfg(t, f(Jogo.cfg(t))); }; }
  function jPoe(l, n) { var tem = l.some(function (x) { return x.id === n.id; }); return tem ? l.map(function (x) { return x.id === n.id ? n : x; }) : l.concat([n]); }
  function jSem(l, id) { return l.filter(function (x) { return x.id !== id; }); }
  function jLanca(papel, id) {
    var c = jCoisa(id), q = n('dj.valor', c && c.valor), d = $('dj_dia').value; if (!c) return; if (!q) return toast('Escreva o valor.', true); if (!N.isoValido(d) || d > hoje()) return toast('Escolha um dia até hoje.', true);
    return jGrava(Jogo.lance(papel, c, q, d, v('dj.nota').trim()), papel === 'evitei' ? rs(q) + ' não saíram.' : 'Anotado. Amanhã tem outra chance.');
  }
  function jArq(inp) { var f = inp.files && inp.files[0], m = E.modal; if (!f || !m || m.tipo !== 'jFoto') return; Jogo.abreFoto(f, function (er, x) { if (E.modal !== m) return; m.erro = er; if (x) m.f = x; des(); }); }
  function jRefaz(f) { var m = E.modal, x = m && m.f; if (!x) return; f(x); x.o = null; des(); }
  var A = {
    jLance: function (id) { abre('jLance', { id: id }, 'dj.'); }, guardaNao: function (id) { return jLanca('evitei', id); }, jGastei: function (id) { return jLanca('gastei', id); },
    jSepara: function () { abre('jSepara', {}, 'dj.'); },
    guardaSep: function () { var q = n('dj.sep', jR().separar), l = q ? Jogo.separar(T(), q, hoje()) : null, k; if (!l) return toast('Escreva o valor.', true); k = l[0].valor; return jGrava([l[0], Dados.com(l[1].id, function (m) { return { guardado: Math.round(((+m.guardado || 0) + k) * 100) / 100 }; })], rs(k) + ' guardados.'); },
    jApaga: function (id) { abre('jApaga', { id: id }); }, jApagou: function (id) { fecha(); return grava([function (t) { return Jogo.aoApagar(t, id); }, function (t) { var x = t[id]; return x ? { id: id, tipo: x.tipo, criado: x.criado, apagado: 1 } : null; }], 'Apagado.'); },
    jMais: function () { E.jMax = (E.jMax || 10) + 30; des(); }, jTroca: function (id) { return grava(jCfg(function () { return { meta: id }; })); },
    jCoisas: function () { abre('jCoisas', {}); }, jCoisa: function (id) { abre('jCoisa', { id: id }, 'dj.'); },
    guardaCoisa: function (id) { var c = jCoisa(id) || {}, t = v('dj.t', c.t).trim(), x = { id: id || N.novoId('c'), t: t, valor: n('dj.cv', c.valor), ic: v('dj.ic', c.ic || 'outro') }; if (!t) return toast('Escreva o que é.', true); return grava(jCfg(function (o) { return { coisas: jPoe(o.coisas, x) }; }), 'Lista guardada.', function () { fecha(); limpa('dj.'); }); },
    jCoisaTira: function (id) { fecha(); return grava(jCfg(function (o) { return { coisas: jSem(o.coisas, id) }; }), 'Tirado da lista.'); },
    jAssin: function (id) { abre('jAssin', { id: id }, 'dj.'); },
    guardaAssin: function (id) {
      var a = jAssin(id) || { fica: 1 }, t = v('dj.at', a.t).trim(), q = n('dj.av', a.valor), f = v('dj.af', a.fica ? '1' : '0') === '1' ? 1 : 0, d = $('dj_ad').value, x; if (!t || !q) return toast('Escreva o nome e o valor.', true); if (!f && (!N.isoValido(d) || d > hoje())) return toast('Escolha o mês em que cancelou.', true);
      x = { id: id || N.novoId('a'), t: t, valor: q, fica: f }; if (!f) x.desde = d.slice(0, 7); return jGrava(jCfg(function (o) { return { assin: jPoe(o.assin, x) }; }), 'Assinatura guardada.');
    },
    jAssinTira: function (id) { fecha(); return grava(jCfg(function (o) { return { assin: jSem(o.assin, id) }; }), 'Apagada.'); },
    jFoto: function () { abre('jFoto', {}); }, jFotoForca: function (x) { jRefaz(function (f) { f.forca = Math.max(1, Math.min(5, f.forca + +x)); f.corta = 1; }); }, jFotoSem: function () { jRefaz(function (f) { f.corta = f.corta ? 0 : 1; }); }, jFotoVolta: function () { jRefaz(function (f) { f.toques.pop(); }); },
    jFotoToca: function (x, el, ev) { var b = el.getBoundingClientRect(); if (b.width) jRefaz(function (f) { f.toques.push([(ev.clientX - b.left) / b.width * f.w, (ev.clientY - b.top) / b.height * f.h]); f.corta = 1; }); },
    jFotoOk: function () { var m = Jogo.meta(T()), o = E.modal && E.modal.f && E.modal.f.o; if (!m || !o || !o.img) return; return grava({ id: 'foto-' + m.id, tipo: 'cfg', img: o.img, casas: o.casas }, 'Foto guardada. Ela vai para o Drive com os seus dados.', fecha); },
    jFotoTira: function () { abre('jFotoTira', {}); }, jFotoTirou: function () { var m = Jogo.meta(T()); fecha(); return m && Dados.apagar('foto-' + m.id).then(function () { Nuvem.mudou(); des(); toast('Foto tirada.'); }); },
    perfilEdita: function () { var u = {}, novo = N.novato(T()); N.PARTES.forEach(function (p) { u[p[0]] = !novo && usa(p[0]); }); abre('perfil', { usa: u }); },
    perfilLiga: function (x) { var u = E.modal.usa; u[x] = !u[x]; if (x === 'next' && u.next) u.prof = true; if (x === 'prof' && !u.prof) u.next = false; des(); },
    perfilGuarda: function () { var u = E.modal.usa; return grava(function (t) { return N.novoPerfil(t, u); }, 'Perfil guardado.', function () { fecha(); E.man = ''; E.filtro = ''; }); },
    ir: function (x) { E.tela = x; E.modal = null; des(); $('tela').scrollTop = 0; }, fecha: function () { fecha(); des(); }, perfil: function (x) { E.man = x; des(); }, filtro: function (x) { E.filtro = x; des(); }, aba: function (x) { E.aba = x; des(); }, vista: function (x) { E.vista = x; des(); }, dia: function (x) { E.dia = x; des(); }, diaHoje: function () { E.dia = hoje(); des(); },
    mes: function (x) { var d = N.data(E.dia); E.dia = N.iso(new Date(d.getFullYear(), d.getMonth() + +x, 1)); des(); },
    feito: function (id) { return grava(Dados.com(id, function (t) { return t.feito ? { feito: 0, feitoEm: 0 } : { feito: 1, feitoEm: Date.now() }; })); },
    res: function (x) { E.res = x; des(); }, maisEm: function () { E.maisEm = !E.maisEm; des(); }, emFeitos: function () { E.emFeitos = !E.emFeitos; des(); },
    emailFeito: function (k) { var x = Agenda.emails().filter(function (m) { return String(m.conversa || m.id) === k; })[0]; if (x) return grava({ id: Agenda.idOk(x), tipo: 'cfg', em: +x.em || 0 }, 'Marcado como resolvido.'); },
    emailVolta: function (k) { return Dados.apagar('correio-ok-' + k).then(function () { Nuvem.mudou(); des(); }, function () { toast('Não consegui gravar neste aparelho.', true); }); },
    emailTarefa: function (id) { var x = Agenda.emails().filter(function (m) { return m.id === id; })[0]; if (!x) return; abre('tarefa', { area: 'pess' }, 'nt.'); R['nt.t'] = x.t; des(); },
    buscaGoo: async function () {
      if (Nuvem.estado().k === 'offline') return toast('Sem internet para buscar.', true);
      if ((Agenda.quer('a') && !Nuvem.tem('a')) || (Agenda.quer('g') && !Nuvem.tem('g'))) return Nuvem.conectar(function (er) { if (er) return toast(er, true); Agenda.buscar(true).then(contaGoo); });
      await Agenda.buscar(true); contaGoo();
    },
    // a janela do Google tem de abrir direto do toque: nada de esperar gravação antes
    goo: function (x) {
      var k = x.charAt(0), on = x.charAt(1) === '1'; if (on === Agenda.quer(k)) return;
      if (!on) return Agenda.ligar(k, false).then(function () { des(); toast(k === 'g' ? 'Desligado. A lista de e-mails foi apagada daqui e sai do Drive.' : 'Desligado. A cópia deste aparelho foi apagada.'); });
      function vai() { return Agenda.ligar(k, true).then(function () { return Agenda.buscar(true); }).then(contaGoo); }
      if (Nuvem.tem(k)) return vai();
      Nuvem.conectar(function (er) { if (er) return toast(er, true); if (!Nuvem.tem(k)) return toast('Faltou marcar essa permissão na janela do Google. Tente de novo e deixe a caixa marcada.', true); vai(); }, k);
    },
    tarefa: function (id) { abre('tarefa', { id: id }, 'nt.'); }, novaTarefa: function (d) { abre('tarefa', { dia: d || '', area: E.tela === 'acad' ? 'acad' : '' }, 'nt.'); },
    guardaTarefa: function (id) {
      var x = $('nt_dia'), a = Dados.pega(id) || {}, t = v('nt.t', a.t).trim(), venc = $('nt_vence').value, dia = x.value, h = $('nt_hora').value;
      if (!t) return toast('Escreva o que é a tarefa.', true); if (!N.isoValido(dia) || !N.isoValido(venc)) return toast('Escolha as datas.', true);
      return grava(function (tt) { return Object.assign({}, id ? tt[id] : { tipo: 'tarefa' }, { t: t, area: $('nt_area').value, dia: dia, vence: venc, hora: h, min: Math.max(5, Math.round(n('nt.min', a.min || 30))), materia: $('nt_materia') ? $('nt_materia').value : id && tt[id].materia || '' }); }, 'Guardada em ' + brs(dia) + '.', function () { fecha(); limpa('nt.'); });
    },
    esperar: function (id) { fecha(); return muda(id, function (t) { return { espera: t.espera ? 0 : 1 }; }, 'Pronto.'); },
    adia: function (id) { abre('adia', { id: id }, 'ad.'); }, passa: function (d) { var id = E.modal.id; fecha(); return muda(id, { dia: d }, 'Passou para ' + brs(d) + '.'); }, passaData: function () { var d = v('ad.dia'); if (!N.isoValido(d)) return toast('Escolha a data.', true); return A.passa(d); },
    trazer: function () { var h = hoje(), l = N.atrasadas(T(), h); return grava(l.map(function (t) { return Dados.com(t.id, { dia: h }); }), pl(l.length, 'tarefa veio', 'tarefas vieram') + ' para hoje.'); },
    novoEvento: function (d) { abre('evento', { dia: d }, 'ev.'); },
    abreEv: function (id) { var x = Dados.pega(id); if (!x) return; if (x.tipo === 'evento') abre('evento', { id: id }, 'ev.'); else if (x.tipo === 'viagem') { E.viagem = id; A.ir('via'); } else { E.aba = x.tipo === 'prova' ? 'provas' : 'trab'; if (x.tipo === 'trabalho') E.trab = id; A.ir('acad'); } },
    guardaEvento: function (id) { var x = Dados.pega(id) || {}, t = v('ev.t', x.t).trim(), d = $('ev_dia').value, ate = $('ev_ate').value; if (!t || !N.isoValido(d)) return toast('Escreva o que é e escolha o dia.', true); if (ate && ate < d) return toast('O fim está antes do começo.', true); return grava(function (tt) { return Object.assign({}, id ? tt[id] : { tipo: 'evento' }, { t: t, area: $('ev_area').value, dia: d, ate: ate, hora: $('ev_hora').value, nota: v('ev.nota', x.nota).trim() }); }, 'Evento guardado.', function () { fecha(); limpa('ev.'); }); },

    colar: function () { var g = daGrade(hoje())[0]; abre('colar', { dia: hoje(), materia: g ? g.id : '' }, 'au.'); }, colarNa: function (id) { abre('colar', { id: id }, 'au.'); },
    aulaFotos: function () { var g = daGrade(hoje())[0], a = g && L('aula', function (x) { return x.materia === g.id && x.dia === hoje(); })[0]; function vai(id) { E.aula = id; E.vista = 'fo'; E.aba = 'aulas'; A.ir('acad'); } if (a) return vai(a.id); if (g) return grava({ tipo: 'aula', materia: g.id, dia: hoje(), t: 'Aula de ' + br(hoje()), estado: 'nova', fotos: [], arqs: [] }, '', function (r) { vai(r[0].id); }); },
    guardaTr: function () {
      var tr = v('au.tr').trim(), a = aulaDe(), modo = v('au.modo', 'junta'), m = v('au.materia', E.modal.materia), d = v('au.dia', E.modal.dia), t = v('au.t').trim();
      if (!tr) return toast('Cole o texto antes de guardar.', true); if (!a && !N.isoValido(d)) return toast('Escolha o dia.', true); if (!a && !m && !t) return toast('Escreva o assunto da palestra.', true);
      return grava(function (tt) { var x = a && tt[a.id]; if (!x || x.apagado) return { tipo: 'aula', materia: m, dia: d, t: t || 'Aula de ' + br(d), transcricao: tr, estado: 'nova', fotos: [], arqs: [] }; return Object.assign({}, x, { transcricao: x.transcricao && modo === 'junta' ? x.transcricao + '\n\n' + tr : tr, estado: 'nova', t: t || x.t }); }, 'Guardada neste aparelho. O resumo sai quando o computador ligar.', function (r) { fecha(); limpa('au.'); E.aula = r[0].id; E.vista = 'tr'; E.aba = 'aulas'; E.tela = 'acad'; });
    },
    novaAula: function () { var g = daGrade(hoje())[0]; abre('aula', { dia: hoje(), materia: g ? g.id : '' }, 'au.'); }, editaAula: function (id) { abre('aula', { id: id }, 'au.'); },
    guardaAula: function (id) { var m = $('au_materia').value, d = $('au_dia').value, a = Dados.pega(id) || {}, t = v('au.t', a.t).trim(); if (!N.isoValido(d)) return toast('Escolha o dia.', true); if (!m && !t) return toast('Escreva o assunto da palestra.', true); return grava(function (tt) { return Object.assign({}, id ? tt[id] : { tipo: 'aula', estado: 'nova', fotos: [], arqs: [] }, { materia: m, dia: d, t: t || 'Aula de ' + br(d) }); }, 'Aula guardada.', function (r) { fecha(); limpa('au.'); E.aula = r[0].id; }); },
    aula: function (id) { E.aula = id; E.vista = 'res'; des(); $('tela').scrollTop = 0; },
    verArq: async function (id) {
      var a = Dados.pega(id), g, b; if (!a) return;
      try { g = await Banco.arqLer(id); if (g) b = new Blob([g.buf], { type: a.mime }); else { if (!a.drive) return toast('Este arquivo ainda está no aparelho onde foi guardado.', true); toast('Buscando no Drive...'); b = await Nuvem.ler(a.drive); } } catch (x) { return toast(x.tipo === 'renovar' ? 'Renove o acesso do Google para ver este arquivo.' : x.tipo === 'rede' ? 'Sem internet para buscar o arquivo.' : 'Não consegui abrir o arquivo.', true); }
      abre(/^image\/(jpeg|png|gif|webp|heic|heif)$/.test(a.mime) ? 'ver' : 'abrir', { nome: a.nome, url: URL.createObjectURL(b) });
    },
    pedeTirar: function (id) { abre('tirar', { id: id }); },
    tiraArq: function (id) { fecha(); function sem(l) { return (l || []).filter(function (x) { return x !== id; }); } var donos = L('aula').concat(L('trabalho'), L('viagem'), L('prova')).filter(function (x) { return (x.fotos || []).concat(x.arqs || []).indexOf(id) >= 0; }); return grava(donos.map(function (x) { return Dados.com(x.id, function (a) { var o = {}; if (a.fotos) o.fotos = sem(a.fotos); if (a.arqs) o.arqs = sem(a.arqs); return o; }); }).concat(function (t) { return t[id] ? { id: id, tipo: 'arquivo', criado: t[id].criado, apagado: 1 } : null; }), 'Tirado da lista.').then(function (r) { if (r) return Banco.arqTirar(id).catch(function () { }); }); },

    editaProva: function (id) { if (!materias().length) return toast('Cadastre as matérias na aba Matérias primeiro.', true); abre('prova', { id: id }, 'pr.'); },
    guardaProva: function (id) { var p = Dados.pega(id) || {}, m = $('pr_materia').value, d = $('pr_dia').value; if (!m || !N.isoValido(d)) return toast('Escolha a matéria e o dia.', true); return grava(function (tt) { return Object.assign({}, id ? tt[id] : { tipo: 'prova' }, { materia: m, dia: d, assunto: v('pr.assunto', p.assunto).trim(), consulta: v('pr.consulta', p.consulta).trim() }); }, 'Prova guardada.', function () { fecha(); limpa('pr.'); }); },
    pede: function (x) { var p = x.split('|'); if (esperando(p[0], p[1])) return; return grava(pedido(p[0], p[1]), recado()).then(function (r) { if (r) filaGemini(); }); },

    simular: function (x) { var l = x === 'semana' ? daSemana() : baralha(L('questao', function (q) { return q.materia === x; })).slice(0, 30); if (!l.length) return toast('Ainda não há questões.', true); return grava({ tipo: 'simulado', dia: hoje(), questoes: baralha(l).map(function (q) { return q.id; }), resp: {}, notas: {}, ini: Date.now() }, '', function (r) { E.sim = r[0].id; E.i = 0; E.aba = 'quest'; E.tela = 'acad'; }); },
    simulado: async function (id) { await guardaAberta(); if (!id && E.volta) { E.volta = 0; E.aba = 'grade'; } E.sim = id; E.i = 0; E.aviso = 0; var s = Dados.pega(id); if (s && !s.fim) { var l = itens(s), k; for (k = 0; k < l.length; k++) if (resp(s, l[k].id) == null || resp(s, l[k].id) === '') { E.i = k; break; } } des(); $('tela').scrollTop = 0; },
    alt: function (k) { var s = Dados.pega(E.sim), x = itens(s)[E.i], o = {}; o[x.id] = +k; return muda(s.id, function (a) { return { resp: Object.assign({}, a.resp, o) }; }); },
    passo: async function (x) { if (!await guardaAberta()) return; E.i += +x; E.aviso = 0; des(); $('tela').scrollTop = 0; },
    termina: async function () { if (!await guardaAberta()) return; var s = Dados.pega(E.sim), f = itens(s).filter(function (x) { var r = resp(s, x.id); return r == null || r === ''; }).length; if (f && !E.aviso) { E.aviso = 1; return toast(pl(f, 'questão ficou', 'questões ficaram') + ' sem resposta. Toque de novo para terminar assim mesmo.'); } E.aviso = 0; await muda(s.id, { fim: Date.now() }); $('tela').scrollTop = 0; },
    copiaCorr: function (id) { var s = Dados.pega(id), nt = s.notas || {}; copia(N.textoCorrecao(itens(s).filter(function (x) { return !x.q.a && !nt[x.id]; }).map(function (x) { return { n: x.n, pergunta: x.q.p, esperado: x.q.g || x.q.e || '', resposta: resp(s, x.id) }; })), 'Copiado. Cole no aplicativo do Claude e traga a resposta para cá.'); },
    leCorr: function (id) { var s = Dados.pega(id), o = N.lerCorrecao(v('corr.' + id)), nt = {}, q = 0; itens(s).forEach(function (x) { if (!x.q.a && o[x.n]) { nt[x.id] = o[x.n]; q++; } }); if (!q) return toast('Não achei as notas. Cole a resposta inteira, com as linhas que começam com Q.', true); return grava(Dados.com(id, function (a) { return { notas: Object.assign({}, a.notas, nt) }; }), pl(q, 'correção guardada', 'correções guardadas') + '.', function () { limpa('corr.' + id); }); },
    reforco: function (id) { var s = Dados.pega(id), h = hoje(), ms = itens(s).map(function (x) { return x.q.materia; }), pr = L('prova', function (p) { return p.dia > h && ms.indexOf(p.materia) >= 0; }).sort(porDia)[0], venc = pr ? pr.dia : N.somaDias(h, 8), d = N.sugerirDia(T(), h, venc, 'acad'); return grava({ tipo: 'tarefa', t: 'Reforço do que errei no simulado de ' + br(s.dia), area: 'acad', dia: d, vence: venc, min: 30, simulado: id }, 'Reforço marcado para ' + brs(d) + '.'); },
    refazer: function (id) { var s = Dados.pega(id); return grava({ tipo: 'simulado', dia: hoje(), questoes: baralha(itens(s).map(function (x) { return x.id; })), resp: {}, notas: {}, ini: Date.now() }, '', function (r) { E.sim = r[0].id; E.i = 0; }); },

    trab: function (id) { E.trab = id; des(); $('tela').scrollTop = 0; }, editaTrab: function (id) { if (!materias().length) return toast('Cadastre as matérias na aba Matérias primeiro.', true); abre('trab', { id: id }, 'tr.'); }, trGrupo: function (x) { R['tr.grupo'] = x; des(); },
    guardaTrab: function (id) {
      var a = Dados.pega(id) || {}, t = v('tr.t', a.t).trim(), m = $('tr_materia').value, d = $('tr_vence').value, g = v('tr.grupo', a.grupo ? 1 : 0) === '1', nm = v('tr.nomes', (a.nomes || []).join('\n')).split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      if (!t || !m || !N.isoValido(d)) return toast('Preencha título, matéria e entrega.', true); if (g && nm.length < 2) return toast('Escreva os nomes do grupo, um por linha.', true); if (!g) nm = nm.slice(0, 1);
      var novo = { t: t, materia: m, vence: d, grupo: g ? 1 : 0, nomes: nm, pedido: v('tr.pedido', a.pedido).trim() }, l = [function (tt) { return Object.assign({}, id ? tt[id] : { tipo: 'trabalho', arqs: [], modelo: '', campos: {}, refs: [], estado: 'novo' }, novo); }], dia = N.sugerirDia(T(), hoje(), d, 'acad');
      if (!id) l.push({ tipo: 'tarefa', t: 'Trabalho: ' + t, area: 'acad', dia: dia, vence: d, min: Math.max(5, n('tr.min', 90)), materia: m });
      return grava(l, id ? 'Trabalho guardado.' : 'Guardado. A tarefa ficou em ' + brs(dia) + '.', function (r) { fecha(); limpa('tr.'); E.trab = r[0].id; });
    },
    trabPronto: function (id) { return muda(id, function (t) { return { estado: t.estado === 'entregue' ? 'novo' : 'entregue' }; }, 'Pronto.'); },
    mat: function (id) { E.mat = id; E.ass = ''; E.mab = 'ass'; des(); $('tela').scrollTop = 0; }, mab: function (x) { E.mab = x; des(); }, ass: function (id) { E.ass = id; des(); $('tela').scrollTop = 0; },
    assNovo: function () { limpa('as.'); abre('assunto', {}, 'as.'); }, assEd: function (id) { abre('assunto', { id: id }, 'as.'); },
    guardaAss: function (id) {
      var a = Dados.pega(id) || {}, t = v('as.t', a.t).trim(), novo; if (!t) return toast('Escreva o nome do assunto.', true);
      novo = { t: t, r: v('as.r', a.r).trim(), ordem: n('as.o', a.id ? a.ordem : N.assuntosDe(T(), E.mat).length + 1) || 1, rev: emLinhas(v('as.v', (a.rev || []).join('\n'))) };
      return grava([function (tt) { return Object.assign({}, id ? tt[id] : { tipo: 'assunto', materia: E.mat, caps: [], lidos: {} }, novo); }].concat(L('questao', function (q) { return id && q.ass === id && q.assunto !== t; }).map(function (q) { return Dados.com(q.id, { assunto: t }); })), 'Assunto guardado.', function (r) { fecha(); limpa('as.'); E.ass = r[0].id; });
    },
    capEd: function (id) { abre('cap', { id: id }, 'cp.'); },
    guardaCap: function (id) {
      var c = capDe(id) || {}, t = v('cp.t', c.t).trim(), o = { t: t, p: emLinhas(v('cp.p', (c.p || []).join('\n'))), l: emLinhas(v('cp.l', (c.l || []).join('\n'))) }; if (!t) return toast('Escreva o título do capítulo.', true);
      return grava(Dados.com(E.ass, function (a) { return { caps: c.id ? a.caps.map(function (x) { return x.id === id ? Object.assign({}, x, o) : x; }) : (a.caps || []).concat(Object.assign({ id: N.novoId('c'), arqs: [] }, o)) }; }), 'Capítulo guardado.', function () { fecha(); limpa('cp.'); });
    },
    capTira: function (id) { abre('capTira', { id: id }); }, capTirou: function (id) { fecha(); return grava([Dados.com(E.ass, function (a) { return { caps: a.caps.filter(function (x) { return x.id !== id; }) }; })].concat(some(L('questao', function (q) { return q.ass === E.ass && q.cap === id; }))), 'Capítulo apagado.'); },
    lido: function (id) { return muda(E.ass, function (a) { var l = Object.assign({}, a.lidos); if (l[id]) delete l[id]; else l[id] = hoje(); return { lidos: l }; }); },
    questNova: function () { abre('quest', {}, 'nq.'); },
    guardaQuest: function () { var a = Dados.pega(E.ass), l = [0, 1, 2, 3].map(function (i) { return v('nq.' + i).trim(); }), p = v('nq.p').trim(), c = $('nq_c'); if (!a) return; if (!p || l.indexOf('') >= 0) return toast('Preencha a pergunta e as quatro alternativas.', true); return grava({ tipo: 'questao', materia: a.materia, ass: a.id, cap: c ? c.value : '', assunto: a.t, p: p, a: l, c: +$('nq_k').value, e: v('nq.e').trim() || 'Sem explicação.' }, 'Questão guardada.', function () { fecha(); limpa('nq.'); }); },
    fazer: function (x) { var p = x.split('|'), l = p[0] === 'ass' || p[0] === 'cap' ? L('questao', function (q) { return p[0] === 'ass' ? q.ass === p[1] : q.ass === E.ass && q.cap === p[1]; }).map(function (q) { return q.id; }) : N.painel(T(), p[1])[p[0] === 'falta' ? 'faltam' : 'errei']; if (!l.length) return toast('Ainda não há questões.', true); return grava({ tipo: 'simulado', dia: hoje(), questoes: baralha(l.slice()).slice(0, 50), resp: {}, notas: {}, ini: Date.now() }, '', function (r) { E.sim = r[0].id; E.i = 0; E.aba = 'quest'; E.volta = 1; }); },
    provaDe: function (m) { abre('prova', { materia: m }, 'pr.'); }, provaNota: function (id) { limpa('rp.'); abre('provaNota', { id: id }, 'rp.'); },
    guardaNota: function (id) {
      var p = Dados.pega(id), t = v('rp.n', typeof p.nota === 'number' ? p.nota : '').trim(), x = parseFloat(t.replace(',', '.')), c = [], er = []; if (t && !(x >= 0 && x <= 10)) return toast('A nota vai de 0 a 10.', true);
      N.assuntosDe(T(), p.materia).forEach(function (a) { var k = v('rp.a.' + a.id, (p.certos || []).indexOf(a.id) >= 0 ? 'c' : (p.errados || []).indexOf(a.id) >= 0 ? 'e' : ''); if (k === 'c') c.push(a.id); if (k === 'e') er.push(a.id); });
      return grava(Dados.com(id, { nota: t ? x : null, certos: c, errados: er, coment: v('rp.t', p.coment).trim() }), 'Resultado guardado.', function () { fecha(); limpa('rp.'); });
    },
    verFim: function () { E.fim = E.fim ? 0 : 1; des(); },
    editaMat: function (id) { abre('materia', { id: id }, 'mt.'); }, mtDia: function (i) { var d = dias(Dados.pega(E.modal.id) || {}), k = d.indexOf(+i); if (k < 0) d.push(+i); else d.splice(k, 1); R['mt.dias'] = d.sort().join(','); des(); }, mtFim: function (x) { R['mt.fim'] = x; des(); },
    guardaMat: function (id) { var m = Dados.pega(id) || {}, t = v('mt.nome', m.nome).trim(), d = dias(m); if (!t) return toast('Escreva o nome da matéria.', true); return grava(function (tt) { return Object.assign({}, id ? tt[id] : { tipo: 'materia' }, { nome: t, dias: d, prof: v('mt.prof', m.prof).trim(), curso: v('mt.curso', m.curso).trim(), inst: v('mt.inst', m.inst).trim(), periodo: v('mt.periodo', m.periodo).trim(), sobre: v('mt.sobre', m.sobre).trim(), concluida: v('mt.fim', m.concluida ? 1 : 0) === '1' ? 1 : 0 }); }, 'Matéria guardada.', function () { fecha(); limpa('mt.'); }); },

    trazSaude: function () { abre('trazSau', {}); }, guardaTraz: function () { var o = E.modal && E.modal.dias; if (!o) return; var n = 0; return grava(Object.keys(o).sort().map(function (d) { return function (t) { var x = Saude.junta(t['saude-' + d], d, o[d]); if (x) n++; return x; }; }), '', function () { fecha(); toast(n ? 'Saúde guardada: ' + pl(n, 'dia', 'dias') + '.' : 'Nada novo: esses dias já estavam aqui.'); }); },
    colaSaude: async function () { var t = ''; try { t = await navigator.clipboard.readText(); } catch (x) { } if (N.lerSaude(t)) return poeSaude(t); abre('saude', {}, 'sd.'); }, guardaSaude: function () { return poeSaude(v('sd.t')); },
    comi: function () { var t = v('ref.t').trim(); if (!t) return toast('Fale ou escreva o que comeu.', true); return grava({ tipo: 'refeicao', dia: hoje(), t: t }, 'Refeição guardada.', function () { limpa('ref.'); }); },

    editaMeta: function (id) { abre('meta', { id: id }, 'me.'); }, guardei: function (id) { abre('guardei', { id: id }, 'gu.'); },
    guardaMeta: function (id) { var m = Dados.pega(id) || {}, t = v('me.t', m.t).trim(), x = n('me.valor', m.valor); if (!t || !x) return toast('Escreva a meta e o valor.', true); return grava(function (tt) { return Object.assign({}, id ? tt[id] : { tipo: 'meta' }, { t: t, valor: x, guardado: n('me.guardado', m.guardado || 0), prioridade: Math.max(1, Math.round(n('me.prioridade', m.prioridade || metas().length + 1))) }); }, 'Meta guardada.', function () { fecha(); limpa('me.'); }); },
    finMes: function (q) { var m = mesFin(), d = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + +q, 1); E.finMes = +q ? N.iso(d).slice(0, 7) : ''; des(); },
    novaConta: function () { abre('contaNova', {}, 'ct.'); }, novoCartao: function () { abre('cartao', {}, 'ca.'); }, lancar: function () { abre('lanca', {}, 'la.'); }, editaMens: function () { abre('mens', {}, 'mn.'); }, ctaEdita: function (id) { abre('contaMes', { id: id }, 'cm.'); }, tiraConta: function (id) { abre('tiraConta', { id: id }); }, ctaPara: function (id) { abre('paraConta', { id: id }); },
    ctaPaga: function (id) { var x = itemMes(id); if (!x) return; if (!x.pago && !(x.valor > 0)) return abre('contaMes', { id: id, paga: 1 }, 'cm.'); return grava(function (t) { return Pagar.mudar(t, x, { pago: x.pago ? '' : hoje(), valor: x.valor }); }, x.pago ? 'Voltou para a pagar.' : 'Marcada como paga.'); },
    guardaValor: function (id) { var x = itemMes(id), q = n('cm.valor', x && x.valor), paga = E.modal && E.modal.paga; if (!x) return; if (!q) return toast('Escreva o valor.', true); return grava(function (t) { return Pagar.mudar(t, x, paga ? { valor: q, pago: hoje() } : { valor: q }); }, paga ? 'Marcada como paga.' : 'Valor guardado.', function () { fecha(); limpa('cm.'); }); },
    apagaConta: async function (id) { var x = itemMes(id); if (!x) return; try { if (!Dados.pega(id)) await Dados.gravar([Pagar.mudar(T(), x, {})]); await Dados.apagar(id); fecha(); Nuvem.mudou(); des(); toast('Apagada.'); } catch (er) { toast('Não consegui gravar neste aparelho.', true); } },
    paraDeVez: function (id) { return Dados.apagar(id).then(function () { fecha(); Nuvem.mudou(); des(); toast('Não repete mais.'); }, function () { toast('Não consegui gravar neste aparelho.', true); }); },
    guardaConta: function () { var t = v('ct.t').trim(), q = n('ct.valor'), d = v('ct.dia', hoje()); if (!t || !q || !N.isoValido(d)) return toast('Preencha o que é, o valor e o vencimento.', true); return grava(v('ct.rep') ? { tipo: 'conta', papel: 'fixa', t: t, valor: q, diaMes: +d.slice(8), desde: d.slice(0, 7) } : { tipo: 'conta', t: t, valor: q, dia: d }, 'Conta guardada.', function () { E.finMes = d.slice(0, 7); fecha(); limpa('ct.'); }); },
    guardaCartao: function () { var t = v('ca.t').trim(), d = Math.round(n('ca.dia')); if (!t || !(d >= 1 && d <= 31)) return toast('Diga o nome do cartão e o dia do vencimento, de 1 a 31.', true); return grava({ tipo: 'conta', papel: 'cartao', t: t, diaMes: d, desde: mesFin() }, 'Cartão guardado.', function () { fecha(); limpa('ca.'); }); },
    guardaLanca: function () { var t = v('la.t').trim(), q = n('la.valor'), d = v('la.dia', hoje()), ent = v('la.s', 'saiu') === 'entrou', c = v('la.cat', 'Outros'); if (!t || !q || !N.isoValido(d)) return toast('Preencha o que foi, o valor e o dia.', true); if (ent && c === 'Outros') c = 'Outras entradas'; return grava({ tipo: 'gasto', dia: d, t: t, valor: ent ? q : -q, cat: c, manual: 1 }, 'Lançado.', function () { E.finMes = d.slice(0, 7); fecha(); limpa('la.'); }); },
    guardaMens: function () {
      var r = mens().reg, o = { valor: n('mn.valor', r.valor), diaMes: Math.round(n('mn.diaMes', r.diaMes)), tipoChave: v('mn.tipoChave', r.tipoChave || 'celular') }; ['quem', 'zap', 'chave', 'nomePix', 'cidade'].forEach(function (k) { o[k] = v('mn.' + k, r[k]).trim(); });
      if (!o.valor || !(o.diaMes >= 1 && o.diaMes <= 31)) return toast('Preencha o valor e o dia do vencimento, de 1 a 31.', true); if (o.zap && !Pagar.fone(o.zap)) return toast('Confira o WhatsApp: precisa do DDD.', true); if (o.chave && !Pagar.chave(o.tipoChave, o.chave)) return toast('A chave Pix não combina com o tipo escolhido.', true);
      return grava(mudaMens(o), 'Dados guardados.', function () { fecha(); limpa('mn.'); limpa('ms.zap'); limpa('ms.quem'); });
    },
    // uma peça por botão, no lugar do cursor; a pessoa pode apagar e trocar a ordem no próprio texto
    poePeca: function (p) { var x = $('ms_modelo'), a = x.selectionStart, b = x.selectionEnd, s = '{' + p + '}'; if (typeof a !== 'number') a = b = x.value.length; x.value = x.value.slice(0, a) + s + x.value.slice(b); R['ms.modelo'] = x.value; try { x.focus(); x.selectionStart = x.selectionEnd = a + s.length; } catch (er) { } $('ms_prev').innerHTML = previaMens(); },
    guardaMsg: function () { var r = mens().reg, m = v('ms.modelo', r.modelo || Pagar.MODELO), z = v('ms.zap', r.zap).trim(); if (z && !Pagar.fone(z)) return toast('Confira o WhatsApp: precisa do DDD.', true); return grava(mudaMens({ modelo: !m.trim() || m === Pagar.MODELO ? '' : m, zap: z, quem: v('ms.quem', r.quem).trim() }), 'Mensagem guardada.', function () { limpa('ms.'); }); },
    menCopia: function (q) { var m = mens(); copia(q === 'pix' ? m.pix : m.msg, 'Copiado.'); },
    menQr: async function () {
      var m = mens(), u = m.pix && qrPng(m.pix), f, a, l; if (!u) return toast('Não consegui montar a imagem.', true);
      try { f = new File([u], 'pix-' + mesFin() + '.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (er) { if (er && er.name === 'AbortError') return; }
      l = URL.createObjectURL(new Blob([u], { type: 'image/png' })); a = document.createElement('a'); a.href = l; a.download = 'pix-' + mesFin() + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(l); }, 60000); toast('Imagem do QR Code guardada.');
    },
    somaMeta: function (id) { var x = n('gu.v'); if (!x) return toast('Escreva o valor.', true); return grava(Dados.com(id, function (m) { return { guardado: Math.round(((+m.guardado || 0) + x) * 100) / 100 }; }), 'Somado.', function () { fecha(); limpa('gu.'); }); },

    viagem: function (id) { E.viagem = id; des(); $('tela').scrollTop = 0; }, editaVia: function (id) { abre('viagem', { id: id }, 'vi.'); },
    guardaVia: function (id) { var a = Dados.pega(id) || {}, t = v('vi.t', a.t).trim(), de = $('vi_de').value, ate = $('vi_ate').value || de; if (!t || !N.isoValido(de)) return toast('Escreva o lugar e a data de ida.', true); if (ate < de) return toast('A volta está antes da ida.', true); return grava(function (tt) { return Object.assign({}, id ? tt[id] : { tipo: 'viagem', fotos: [], levar: [] }, { t: t, de: de, ate: ate, nota: v('vi.nota', a.nota).trim() }); }, 'Viagem guardada.', function (r) { fecha(); limpa('vi.'); E.viagem = r[0].id; }); },
    levar: function () { var t = v('lev.t').trim(); if (!t) return toast('Escreva o item.', true); return grava(Dados.com(E.viagem, function (x) { return { levar: (x.levar || []).concat([[t, 0]]) }; }), '', function () { limpa('lev.'); }); }, levou: function (k) { return muda(E.viagem, function (x) { return { levar: x.levar.map(function (i, j) { return j === +k ? [i[0], i[1] ? 0 : 1] : i; }) }; }); }, tiraLevar: function (k) { return muda(E.viagem, function (x) { return { levar: x.levar.filter(function (i, j) { return j !== +k; }) }; }); },

    mandaPed: function () { var t = v('ped.t').trim(); if (!t) return toast('Escreva o pedido.', true); return grava(pedido('livre', '', t), recado(), function () { limpa('ped.'); }).then(function (r) { if (r) filaGemini(); }); }, gemini: function (id) { perguntaGemini(id); }, viObj: function (id) { return muda('gem-' + id, { visto: 1 }); }, copiaMgt: function () { copia(MGT, 'Modelo copiado. Cole na ação Texto do atalho.'); }, copiaResp: function (id) { copia(Dados.pega(id).resposta || rapida(id).resposta, 'Resposta copiada.'); },
    pedeApagar: function (id) { abre('apagar', { id: id }); }, apaga: function (id) { fecha(); var fq = (Dados.pega(id) || {}).tipo === 'assunto' ? some(L('questao', function (q) { return q.ass === id; })) : []; return (fq.length ? Dados.gravar(fq) : Promise.resolve()).then(function () { return Dados.apagar(id); }).then(function () { if (rapida(id)) return Dados.apagar('gem-' + id); if (Dados.pega('foto-' + id)) return Dados.apagar('foto-' + id); }).then(function () { Nuvem.mudou(); des(); toast('Apagado.'); }, function () { toast('Não consegui gravar neste aparelho.', true); }); },

    conectar: function () { Nuvem.conectar(function (er) { des(); toast(er || (/^(salvo|ligado)$/.test(Nuvem.estado().k) ? 'Google Drive ligado.' : frase(Nuvem.estado())), !!er); }); }, sinc: function () { if (Nuvem.estado().k === 'renovar') return A.conectar(); return Nuvem.sincronizar().then(function () { toast(frase(Nuvem.estado())); }); },
    atualiza: atualiza, trocaConta: function () { abre('conta', {}); }, desligaConta: function () { fecha(); return Nuvem.desligar().then(Agenda.limpar).then(function () { des(); toast('Agora toque em Ligar o Google Drive e escolha a conta.'); }); },
    tema: function (x) { return poeTema({ p: x }, 1); }, vidro: function (x) { return poeTema({ c: x.split(',') }, 1); }, temaData: function (x) { return poeTema({ d: x ? 1 : 0 }); },
    poeGem: async function () { var k = $('gem_k').value.trim(); if (!Gemini.parece(k)) return toast('Cole a chave inteira, sem espaços.', true); try { await Gemini.testar(k); } catch (x) { return toast(x.message, true); } await Dados.ajustar({ gemini: k }); tentei = {}; $('gem_k').blur(); des(); toast('Gemini ligado.'); filaGemini(); },
    testaGem: async function () { try { await Gemini.testar(Dados.meta().gemini); toast('O Gemini está respondendo.'); } catch (x) { toast(x.message, true); } }, tiraGem: function () { return Dados.ajustar({ gemini: '' }).then(function () { des(); toast('Chave tirada deste aparelho.'); }); },
    escuro: function (x) { return Dados.ajustar({ escuro: x ? 1 : 0 }).then(des, function () { toast('Não consegui gravar neste aparelho.', true); }); },
    guardaCfg: function () { var o = {}, k = ['profDe', 'profAte', 'pessAte', 'acadAte'], m; k.forEach(function (x) { var i = $('cfg_' + x); o[x] = i ? i.value : N.cfg(T())[x]; }); m = k.map(function (x) { return N.minutos(o[x]); }); if (m.indexOf(null) >= 0 || !(m[0] < m[1] && m[1] <= m[2] && m[2] <= m[3])) return toast('Os horários precisam estar em ordem.', true); o.limiteFds = +$('cfg_limiteFds').value; return grava(function (t) { return Object.assign(N.cfg(t), { apagado: undefined }, o); }, 'Horários guardados.', function () { limpa('cfg.'); }); },
    instalarOk: function () { fecha(); return Dados.ajustar({ visto: 1 }).then(des, des); }
  };
  function poeTema(o, meu) { return grava(function (t) { return Object.assign({}, t.tema, { id: 'tema', tipo: 'cfg', apagado: undefined }, Visual.arruma(t.tema), o); }, meu && Visual.arruma(T().tema).d && Visual.doDia(hoje(), T().temadata) ? 'Guardado. Hoje vale o tema da data; o seu volta depois.' : ''); }
  async function sauArq(inp) {
    var f = inp.files && inp.files[0], m = E.modal; if (!f || !m || m.lendo) return;
    m.lendo = true; m.erro = ''; des();
    try { var o = await Saude.ler(f, function (p) { var x = document.getElementById('sauPc'); if (x) x.textContent = p + '%'; }), r = Saude.resumo(o); if (!r.dias) throw Object.assign(new Error('Não achei passos, sono, exercício nem batimento neste arquivo.'), { dito: true }); m.dias = o; m.r = r; }
    catch (x) { m.erro = x && x.dito ? x.message : 'Não consegui ler este arquivo. Tente de novo.'; }
    m.lendo = false; if (E.modal === m) des();
  }
  function poeSaude(t) { var o = N.lerSaude(t); if (!o) return toast('Não reconheci os dados. Rode o Atalho e cole o texto inteiro, que começa com MGT1.', true); return grava(function (tt) { var a = tt[o.id]; return Object.assign({}, a && !a.apagado ? a : {}, o); }, 'Saúde de ' + brs(o.dia) + ' guardada.', function () { fecha(); limpa('sd.'); }); }
  // resposta aberta: grava ao trocar de questão ou ao sair do campo
  async function guardaAberta() { var k = Object.keys(R).filter(function (x) { return x.indexOf('ab.') === 0; }), i, p, ok = true; for (i = 0; i < k.length; i++) { p = k[i].split('.'); ok = await umaAberta(k[i], p[1], p.slice(2).join('.')) && ok; } return ok; }
  async function umaAberta(k, sid, qid) { var tx = R[k], s = Dados.pega(sid); if (!s || s.fim) { delete R[k]; return true; } if (tx === (resp(s, qid) || '')) return true; try { await Dados.gravar([Dados.com(sid, function (a) { var o = Object.assign({}, a.resp); o[qid] = tx; return { resp: o }; })]); if (R[k] === tx) delete R[k]; Nuvem.mudou(); return true; } catch (x) { toast('Não consegui gravar a resposta neste aparelho.', true); return false; } }
  function emLinhas(t) { return String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function some(l) { return l.map(function (q) { return function (t) { return t[q.id] ? { id: q.id, tipo: q.tipo, criado: q.criado, apagado: 1 } : null; }; }); }
  function limpo(s) { return String(s || 'Sem nome').replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Sem nome'; }
  // o arquivo é guardado no aparelho antes do registro: se o registro falhar, o arquivo sai
  async function sobeArq(alvoK, inp) {
    var p = alvoK.split('|'), dono = Dados.pega(p[0]), fs = [].slice.call(inp.files || []), i, f, id, q = 0, r; if (!dono || !fs.length) return;
    var tp = dono.tipo, mid = tp === 'materia' ? dono.id : dono.materia, pasta = tp === 'viagem' ? 'Pessoal/Viagens' : mid ? N.pastaMat(mat(mid), tp === 'materia' ? v('ma.cat', 'Aulas') : tp === 'prova' ? 'Provas' : tp === 'trabalho' ? 'Trabalhos' : 'Aulas') : 'Academico/Palestras';
    for (i = 0; i < fs.length; i++) {
      f = fs[i]; id = N.novoId(Dados.meta().ap);
      try {
        await Banco.arqPor(id, { buf: await f.arrayBuffer() });
        r = await Dados.gravar([{ id: id, tipo: 'arquivo', nome: (dono.dia || dono.de || hoje()) + ' ' + limpo(f.name || 'arquivo'), drive: '', pasta: pasta, mime: f.type || 'application/octet-stream', materia: mid || '' }].concat(tp === 'materia' ? [] : Dados.com(dono.id, function (a) { var o = {}; o[p[1]] = (a[p[1]] || []).concat(id); return o; }))); if (r) q++;
      } catch (x) { await Banco.arqTirar(id).catch(function () { }); toast('Não coube neste aparelho: ' + (f.name || 'arquivo') + '. Libere espaço e tente de novo.', true); break; }
    }
    Nuvem.mudou(); des(); if (q === fs.length) toast(pl(q, 'arquivo guardado', 'arquivos guardados') + ' neste aparelho.');
  }

  // ---------- moldura ----------
  function barra() {
    var s = Nuvem.estado(), x = $('aviso'), t = frase(s), at = /renovar|erro|desligado|offline/.test(s.k) || (s.k === 'espera' && s.pend > 0);
    $('estado').className = 'st ' + s.k; $('estado').textContent = { semid: 'Só neste aparelho', desligado: 'Drive desligado', renovar: 'Renovar acesso', offline: 'Sem internet', enviando: 'Enviando', espera: 'Falta subir', ligado: 'Drive ligado', salvo: 'Salvo no Drive', erro: 'Atenção' }[s.k];
    x.className = at ? 'on ' + s.k : ''; x.innerHTML = at ? '<span>' + e(t) + '</span>' + (/renovar|desligado/.test(s.k) || s.conta ? bt('conectar', s.k === 'renovar' ? 'Renovar' : s.conta ? 'Entrar' : 'Ligar', '', 'm') : s.k === 'erro' ? bt('sinc', 'Tentar agora', '', 'm') : '') : '';
    if ($('cfg_drive')) $('cfg_drive').textContent = t; altura();
  }
  function digitando() { var a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }
  function pinta(m) {
    var x = Visual.de(T().tema, !!m.escuro, hoje(), T().temadata), b = document.body, k, tc = document.querySelector('meta[name=theme-color]');
    b.className = x.classe + (m.escuro ? ' escuro' : ''); ['m1', 'm2', 'm3'].forEach(function (y) { b.style.removeProperty('--' + y); }); for (k in x.k) b.style.setProperty('--' + k, x.k[k]);
    document.documentElement.style.background = x.k.m1 || x.k.side; if (tc) tc.setAttribute('content', x.k.m1 || x.k.side);
  }
  // no Liquid Glass o conteúdo passa por baixo da barra: a tela começa depois dela, seja qual for a altura do aviso
  function altura() { var a = $('aviso'), t = $('topo'); document.body.style.setProperty('--alto', ((a.className ? a.offsetTop + a.offsetHeight : t.offsetTop + t.offsetHeight) || 60) + 'px'); }
  function des() {
    atrasado = false; var m = Dados.meta(), tl = $('tela'), y = tl.scrollTop, mo = $('modal'), my = mo.scrollTop;
    pinta(m);
    if (!V[E.tela] || !usa(E.tela)) E.tela = 'hoje';
    tl.innerHTML = '<div class="dentro">' + V[E.tela]() + '</div>'; tl.scrollTop = y;
    var bar = daBarra(); $('lado').innerHTML = telas().map(function (t) { return '<button type="button" class="' + (E.tela === t[0] ? 'on' : '') + '" data-a="ir" data-v="' + t[0] + '">' + ic(t[0]) + '<span>' + t[1] + '</span></button>'; }).join('') + bt('novaTarefa', ic('mais') + 'Nova tarefa', '', 'p');
    $('pe').innerHTML = [['hoje', 'Hoje'], ['cal', 'Agenda'], ['+'], TELAS.filter(function (t) { return t[0] === bar; })[0], ['menu', 'Menu']].map(function (t) { return t[0] === '+' ? '<button type="button" class="mais" aria-label="Nova tarefa" data-a="novaTarefa" data-v="' + (E.tela === 'cal' ? E.dia : '') + '">' + ic('mais') + '</button>' : '<button type="button" class="' + (E.tela === t[0] || (t[0] === 'menu' && ['hoje', 'cal', bar].indexOf(E.tela) < 0) ? 'on' : '') + '" data-a="ir" data-v="' + t[0] + '">' + ic(t[0]) + t[1] + '</button>'; }).join('');
    mo.innerHTML = E.modal ? M[E.modal.tipo](E.modal) : ''; mo.scrollTop = my; $('fundo').className = E.modal ? 'on' : ''; barra();
  }
  // chegou algo do Drive ou virou a hora: não redesenha em cima de quem está digitando
  function desSuave() { barra(); if (digitando()) atrasado = true; else des(); }
  function lembrar() { clearTimeout(tGuarda); tGuarda = setTimeout(function () { Banco.por('rasc', R).catch(function () { }); }, 400); }
  function digitou(ev) {
    var k = ev.target.getAttribute && ev.target.getAttribute('data-r'); if (!k) return; R[k] = ev.target.value; lembrar();
    if (k.indexOf('nt.') === 0 && E.modal) previa(k); if (k.indexOf('fin.') === 0 && $('f_r')) $('f_r').innerHTML = finR(); if (k.indexOf('ms.') === 0 && $('ms_prev')) $('ms_prev').innerHTML = previaMens();
    if (/^au\.(materia|dia)$/.test(k) && $('au_tem')) { var a = aulaDe(); $('au_tem').innerHTML = temTr(a && a.transcricao); }
  }
  // acesso vencido: aproveita o primeiro toque de navegação para religar (o iPhone só abre a janela do Google num toque).
  // Uma vez só até dar certo: quem fecha a janela não é perguntado de novo a cada toque.
  var religou = false;
  function religa(a) {
    if (religou || E.modal || !/^(ir|aba|dia|diaHoje|perfil)$/.test(a) || !Nuvem.pronto() || Nuvem.estado().k !== 'renovar') return;
    religou = true; Nuvem.conectar(function (er) { if (!er) { religou = false; toast('Google Drive ligado.'); } desSuave(); });
  }
  function contaGoo() { var d = Agenda.dados(), er = (Agenda.quer('a') && d.erroA) || (Agenda.quer('g') && d.erroG); des(); toast(er || 'Google atualizado: ' + [Agenda.quer('a') ? pl(d.ev.length, 'compromisso', 'compromissos') : '', Agenda.quer('g') ? pl(Agenda.emails().length, 'conversa do Gmail', 'conversas do Gmail') : ''].filter(Boolean).join(' e ') + '.', !!er); }
  async function toque(ev) {
    var b = ev.target.closest && ev.target.closest('[data-a]'); if (!b) { if (ev.target.id === 'fundo' && E.modal && !Object.keys(R).some(function (k) { return /^(nt|ev|au|pr|tr|mt|sd|me|gu|vi|ct|ca|la|cm|mn|dj)\./.test(k); })) A.fecha(); return; }
    if (b.ocupado) return; b.ocupado = true; religa(b.getAttribute('data-a'));   // dois toques seguidos não gravam duas vezes
    try { await A[b.getAttribute('data-a')](b.getAttribute('data-v') || '', b, ev); lembrar(); } catch (x) { if (window.console) console.error(x); toast('Algo falhou. O que já estava guardado continua guardado.', true); } finally { b.ocupado = false; }
  }
  return {
    acoes: A, E: E, des: des, temNova: function () { novaV = true; desSuave(); toast('Tem versão nova do app. Abra o Menu e toque em Atualizar.'); },
    iniciar: async function () {
      E.dia = hoje(); document.addEventListener('click', toque); window.addEventListener('resize', altura); document.addEventListener('input', digitou);
      document.addEventListener('change', function (ev) { digitou(ev); var t = ev.target; if (t.getAttribute && t.getAttribute('data-m') === 'sobe') sobeArq(t.getAttribute('data-v'), t); else if (t.getAttribute && t.getAttribute('data-m') === 'sauArq') sauArq(t); else if (t.getAttribute && t.getAttribute('data-m') === 'jFoto') jArq(t); else if (t.getAttribute && t.getAttribute('data-m') === 'cor') { var c = Visual.arruma(T().tema).c; c[+t.getAttribute('data-v')] = t.value.toUpperCase(); poeTema({ c: c }); } else if (/^ab\./.test(t.getAttribute && t.getAttribute('data-r') || '')) guardaAberta(); });
      document.addEventListener('focusout', function () { setTimeout(function () { if (atrasado && !digitando()) des(); }, 300); }); document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && E.modal) A.fecha(); });
      try { await Dados.iniciar(); Object.assign(R, await Banco.ler('rasc')); } catch (x) { $('tela').innerHTML = '<div class="dentro">' + cx('Não consegui abrir a memória do app', '<p>Saia da navegação privada, confira o espaço livre e abra de novo.</p>') + '</div>'; return; }
      var ios = /iPhone|iPad|iPod/.test(navigator.userAgent), app = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
      if (ios && !app && !Dados.meta().visto) E.modal = { tipo: 'instalar' };
      des(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { });
      var antes = Dados.outros(), rev = Dados.meta().rev;
      await Agenda.iniciar(desSuave); desSuave();
      await Nuvem.iniciar(function () { if (Nuvem.estado().k === 'salvo' || Nuvem.estado().k === 'ligado') Agenda.buscar(); if (Dados.outros() !== antes || Dados.meta().rev !== rev) { antes = Dados.outros(); rev = Dados.meta().rev; desSuave(); } else barra(); });
      filaGemini(); window.addEventListener('online', filaGemini);
      document.addEventListener('visibilitychange', function () { if (document.hidden) { guardaAberta(); Banco.por('rasc', R).catch(function () { }); } else { desSuave(); Nuvem.sincronizar(); } });
      var marca = hoje() + perfil(); setInterval(function () { var x = hoje() + perfil(); if (x !== marca) { if (E.dia === marca.slice(0, 10)) E.dia = hoje(); marca = x; desSuave(); } }, 30000);
      setInterval(function () { if (!document.hidden) { Nuvem.sincronizar(); Agenda.buscar(); } }, 300000);
    }
  };
})();
if ('serviceWorker' in navigator) {
  // na primeira instalação não há versão velha: só avisa quando troca uma pela outra
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', function () { App.temNova(); });
  navigator.serviceWorker.register('./sw.js').catch(function () { });
}
App.pronto = App.iniciar();
