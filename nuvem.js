// Central Management, celular: Google Drive do dono, direto do navegador (Google Identity Services, escopo drive.file).
// Agenda e Gmail (só leitura) entram no mesmo acesso quando a pessoa liga cada um em Ajustes.
// Este aparelho grava só o próprio arquivo em Central Management/Dados. "Salvo" só existe depois da resposta do Drive.
var Nuvem = (function () {
  'use strict';
  var ESC = 'https://www.googleapis.com/auth/drive.file', API = 'https://www.googleapis.com/drive/v3/', SOBE = 'https://www.googleapis.com/upload/drive/v3/files', MAIS = { a: 'https://www.googleapis.com/auth/calendar.readonly', g: 'https://www.googleapis.com/auth/gmail.readonly' }, PASTA = 'application/vnd.google-apps.folder', LIM = 4 * 1024 * 1024;
  var tok = null, venc = 0, cli = null, carregando = null, rodando = null, dado = '', denovo = false, pastas = {}, problema = '', arqs = 0, espera = 0, falhas = 0, relogio = 0, avisa = function () { };
  function ligado() { return typeof CLIENT_ID === 'string' && !!CLIENT_ID; }
  function agora() { return new Date().getTime(); }
  function vale() { return !!tok && agora() < venc; }
  function larga() { tok = null; venc = 0; try { localStorage.removeItem('mgt_acesso'); } catch (e) { } }
  function erro(tipo, txt) { var e = new Error(txt || tipo); e.tipo = tipo; return e; }
  function vigia() { clearTimeout(relogio); if (tok) relogio = setTimeout(function () { if (!vale()) larga(); avisa(); }, Math.max(0, venc - agora()) + 50); }

  // o acesso do Google dura cerca de uma hora; fica só neste aparelho para não pedir de novo ao fechar e abrir o app
  // ---------- acesso ----------
  function carregar() {
    if (!ligado()) return Promise.reject(erro('semid'));
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    return carregando || (carregando = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () { ok(); avisa(); }; s.onerror = function () { carregando = null; s.remove(); no(erro('rede')); }; document.head.appendChild(s);
    }));
  }
  // tem de ser chamado direto do toque: o iPhone só abre a janela do Google assim
  function conectar(cb, novo) {
    if (!ligado()) return cb('Falta o Client ID do Google. Até lá, tudo fica guardado neste aparelho.');
    if (!(window.google && google.accounts && google.accounts.oauth2)) { carregar().catch(function () { }); return cb(navigator.onLine === false ? 'Sem internet. Tente quando ela voltar.' : 'Preparando a ligação com o Google. Toque de novo.'); }
    if (!cli) cli = google.accounts.oauth2.initTokenClient({ client_id: CLIENT_ID, scope: ESC, callback: function (r) { cli.volta(r); }, error_callback: function (e) { cli.volta({ error: e && e.type || 'erro' }); } });
    cli.volta = async function (r) {
      if (!r || r.error || !r.access_token) return cb(r && r.error === 'popup_failed_to_open' ? 'O aparelho bloqueou a janela do Google. Libere as janelas e tente de novo.' : 'O Google não liberou o acesso. Tente de novo.');
      if ((' ' + (r.scope || '') + ' ').indexOf(' ' + ESC + ' ') < 0) return cb('Faltou marcar a permissão do Google Drive. Tente de novo e deixe a caixa marcada.');
      dado = ' ' + r.scope + ' '; tok = r.access_token; venc = agora() + (Number(r.expires_in) || 3600) * 1000 - 60000; problema = '';
      try { localStorage.setItem('mgt_acesso', JSON.stringify({ t: tok, v: venc, e: dado })); } catch (e) { }
      vigia(); avisa(); await sincronizar(); cb(problema ? texto(problema) : '');
    };
    var m = Dados.meta() || {}, goo = Object.assign({}, m.goo), q = { prompt: '' }, em = m.email; if (novo) goo[novo] = 1;
    q.scope = [ESC].concat(Object.keys(MAIS).filter(function (k) { return goo[k]; }).map(function (k) { return MAIS[k]; })).join(' '); if (em) q.login_hint = em; cli.requestAccessToken(q);
  }

  // ---------- Drive ----------
  async function api(u, o, ms) {
    if (!vale()) { larga(); throw erro('renovar'); }
    o = o || {}; o.headers = Object.assign({ Authorization: 'Bearer ' + tok }, o.headers); o.cache = 'no-store'; o.credentials = 'omit';
    if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) o.signal = AbortSignal.timeout(ms || 60000);
    var r, c; try { r = await fetch(u, o); } catch (e) { throw erro('rede'); }
    if (r.ok) return r;
    if (r.status === 401) { larga(); throw erro('renovar'); }
    c = await r.json().catch(function () { return {}; }); c = c.error || {};
    var mot = ((c.errors || [])[0] || {}).reason || '';
    if (mot === 'storageQuotaExceeded') throw erro('cheio');
    if (r.status === 403 && /accessNotConfigured|SERVICE_DISABLED/.test(mot + JSON.stringify(c.details || ''))) throw erro('apioff');
    if (r.status === 403 && /insufficientPermissions|SCOPE_INSUFFICIENT/.test(mot + JSON.stringify(c.details || ''))) throw erro('semperm');
    if (r.status === 404) throw erro('sumiu'); if (r.status === 409) throw erro('existe');
    if (r.status === 429 || r.status >= 500 || /rateLimit/i.test(mot)) throw erro('depois');
    throw erro('recusou', c.message || 'Erro ' + r.status);
  }
  async function js(u, o) { try { return await (await api(u, o)).json(); } catch (e) { throw e.tipo ? e : erro('depois'); } }
  function aspas(s) { return "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"; }
  async function listar(q, campos) {
    var l = [], p = '', r;
    do { r = await js(API + 'files?q=' + encodeURIComponent(q) + '&orderBy=createdTime&pageSize=200&fields=' + encodeURIComponent('nextPageToken,files(' + campos + ')') + (p ? '&pageToken=' + encodeURIComponent(p) : '')); l = l.concat(r.files || []); p = r.nextPageToken; } while (p);
    return l;
  }
  // a mais antiga vence, para o computador e o celular escolherem sempre a mesma
  async function pasta(nome, pai, mgt) {
    var k = (pai || '') + '/' + nome; if (pastas[k]) return pastas[k];
    var q = 'mimeType=' + aspas(PASTA) + ' and trashed=false and name=' + aspas(nome) + (pai ? ' and ' + aspas(pai) + ' in parents' : '');
    function escolhe(l) { var m = mgt && l.filter(function (x) { return x.appProperties && x.appProperties.mgt === mgt; })[0]; return m || l[0]; }
    var a = escolhe(await listar(q, 'id,appProperties'));
    if (!a) {
      var d = { name: nome, mimeType: PASTA }; if (pai) d.parents = [pai]; if (mgt) d.appProperties = { mgt: mgt };
      var n = await js(API + 'files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      a = escolhe(await listar(q, 'id,appProperties')) || n;
    }
    return (pastas[k] = a.id);
  }
  async function caminho(t) { var id = await pasta('Central Management', '', 'raiz'), l = t.split('/').filter(Boolean), i; for (i = 0; i < l.length; i++) id = await pasta(l[i], id); return id; }
  async function novoId() { var r = await js(API + 'files/generateIds?count=1&fields=ids'); if (!r.ids || !r.ids[0]) throw erro('depois'); return r.ids[0]; }
  // só devolve quando o Drive confirmou o mesmo tamanho que saiu daqui
  async function mandar(id, criar, md, bytes, mime) {
    var u = SOBE + (criar ? '' : '/' + id) + '?fields=id,size&uploadType=', m = criar ? 'POST' : 'PATCH', d = JSON.stringify(criar ? Object.assign({ id: id }, md) : {}), r;
    if (bytes.byteLength > LIM) {
      r = await api(u + 'resumable', { method: m, headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': mime }, body: d });
      var onde = r.headers.get('Location'); if (!onde || onde.indexOf('https://www.googleapis.com/') !== 0) throw erro('depois');
      r = await api(onde, { method: 'PUT', headers: { 'Content-Type': mime }, body: bytes }, 600000);
    } else {
      var b = 'mgt' + Math.random().toString(36).slice(2) + agora().toString(36);
      r = await api(u + 'multipart', { method: m, headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: new Blob(['--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + d + '\r\n--' + b + '\r\nContent-Type: ' + mime + '\r\n\r\n', bytes, '\r\n--' + b + '--']) }, 300000);
    }
    r = await r.json().catch(function () { return {}; });
    if (r.id !== id || Number(r.size) !== bytes.byteLength) throw erro('depois');
  }

  // ---------- ida e volta ----------
  async function conferirConta() {
    var u = await js(API + 'about?fields=' + encodeURIComponent('user(permissionId,emailAddress)')), c = u.user && u.user.permissionId, m = Dados.meta();
    if (!c) throw erro('depois');
    if (m.conta && m.conta !== c) { larga(); throw erro('conta'); }
    if (!m.conta || (u.user.emailAddress && m.email !== u.user.emailAddress)) await Dados.ajustar({ conta: c, email: u.user.emailAddress || '' });   // email: só neste aparelho, para o Google abrir direto na conta certa
  }
  var wid = null;   // o arquivo dos widgets, como está no Drive
  async function baixar(dados) {
    var l = await listar(aspas(dados) + ' in parents and trashed=false', 'id,name,md5Checksum'), meta = Dados.meta(), n = Object.assign({}, Dados.outros()), mudou = false, ruim = false, i, x, a;
    wid = l.filter(function (y) { return y.name === '_widgets.json'; })[0] || null;
    for (i = 0; i < l.length; i++) {
      x = l[i]; if (x.id === meta.meuId || x.name.charAt(0) === '_' || !/\.json$/.test(x.name) || (n[x.id] && n[x.id].md5 === x.md5Checksum)) continue;
      a = await api(API + 'files/' + x.id + '?alt=media').then(function (r) { return r.text(); }).catch(function (e) { throw e.tipo ? e : erro('rede'); });
      try { a = JSON.parse(a.replace(/^\ufeff/, '')); } catch (e) { a = null; }
      // arquivo estragado ou pela metade: fica com a cópia anterior e tenta de novo na próxima
      if (!a || typeof a.registros !== 'object' || !a.registros) { ruim = true; continue; }
      n[x.id] = { nome: x.name, md5: x.md5Checksum, arq: a }; mudou = true;
    }
    if (mudou) await Dados.receber(n);
    if (ruim) problema = 'ruim';
    return l.some(function (y) { return y.id === meta.meuId; });
  }
  async function subirArquivos() {
    var l = await Banco.arqChaves(), i, a, reg, pai;
    for (i = 0; i < l.length; i++) {
      reg = Dados.pega(l[i]); a = await Banco.arqLer(l[i]);
      if (!reg || !a) { await Banco.arqTirar(l[i]); continue; }
      if (!reg.drive) {
        pai = await caminho(reg.pasta);
        // o número do arquivo é guardado antes de enviar: se a internet cair no meio, não sobe duas vezes
        if (!a.did) { a.did = await novoId(); await Banco.arqPor(l[i], a); }
        try { await mandar(a.did, true, { name: reg.nome, parents: [pai], mimeType: reg.mime }, a.buf, reg.mime); } catch (e) { if (e.tipo !== 'existe') throw e; }
        await Dados.mudar(reg.id, { drive: a.did });
      }
      await Banco.arqTirar(l[i]);
    }
  }
  async function subirMeu(dados, estaLa) {
    var f = await Dados.foto(), m = Dados.meta(); if (f.rev <= m.enviado && (estaLa || !f.rev)) return;
    var id = estaLa ? m.meuId : '', criar = !id, b = new TextEncoder().encode(JSON.stringify(f.meu)).buffer;
    if (criar) { id = await novoId(); await Dados.ajustar({ meuId: id }); }
    await mandar(id, criar, { name: m.ap + '.json', parents: [dados], mimeType: 'application/json' }, b, 'application/json');
    await Dados.ajustar({ enviado: f.rev, salvoEm: agora() });
  }
  // o arquivo pequeno que os widgets leem; só sobe quando mudou. Se falhar, a próxima volta tenta de novo: os dados já estão salvos
  async function subirWidgets(dados) {
    try {
      var t = Nucleo.paraWidgets(Dados.todos(), Nucleo.iso(new Date())), h = 5381, i, m = Dados.meta(), id = wid && wid.id; for (i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0;
      h = h + '.' + t.length;
      if (id && m.widH === h && (!m.widM || m.widM === wid.md5Checksum)) { if (!m.widM) await Dados.ajustar({ widM: wid.md5Checksum }); return; }
      if (!id) id = await novoId();
      await mandar(id, !wid, { name: '_widgets.json', parents: [dados], mimeType: 'application/json' }, new TextEncoder().encode(t).buffer, 'application/json');
      await Dados.ajustar({ widH: h, widM: '' });
    } catch (e) { }
  }
  async function volta() {
    await conferirConta();
    var dados = await pasta('Dados', await pasta('Central Management', '', 'raiz'), 'dados'), la = await baixar(dados);
    if (Dados.velho()) throw erro('versao');
    await subirArquivos(); await subirMeu(dados, la); await subirWidgets(dados);
  }
  function sincronizar() {
    if (rodando) { denovo = true; return rodando; }
    if (!ligado() || !vale() || navigator.onLine === false) { contar().then(avisa); return Promise.resolve(); }
    clearTimeout(espera); problema = '';
    rodando = (async function () {
      avisa();
      try { do { denovo = false; pastas = {}; await volta(); } while (denovo && vale()); falhas = 0; }
      catch (e) { problema = e.tipo || 'aparelho'; if (problema === 'renovar') problema = ''; if (/rede|depois|sumiu/.test(problema)) espera = setTimeout(sincronizar, Math.min(300000, 5000 * Math.pow(2, falhas++))); }
      await contar(); rodando = null; avisa();
    })();
    return rodando;
  }
  function contar() { return Banco.arqChaves().then(function (l) { arqs = l.length; }, function () { }); }
  function mudou() { clearTimeout(espera); espera = setTimeout(sincronizar, 1500); }
  function texto(t) {
    return { rede: 'A internet falhou no meio. Tento de novo sozinho.', depois: 'O Google Drive não confirmou. Tento de novo sozinho.', sumiu: 'Uma pasta do Drive mudou de lugar. Tento de novo sozinho.', cheio: 'O Google Drive está cheio. Libere espaço para continuar.', conta: 'Você entrou com outra conta do Google. Entre com a de sempre ou troque em Ajustes.', versao: 'Outro aparelho usa uma versão mais nova. Feche e abra o app para atualizar.', ruim: 'Um arquivo do Drive não pôde ser lido. Fiquei com a cópia anterior.', recusou: 'O Google Drive recusou o pedido. Confira a ligação em Ajustes.', aparelho: 'Não consegui gravar neste aparelho. Confira o espaço livre.' }[t] || 'Não deu certo. Tente de novo.';
  }
  return {
    iniciar: function (f) {
      avisa = f; try { var g = JSON.parse(localStorage.getItem('mgt_acesso') || 'null'); if (g && g.v > agora()) { tok = g.t; venc = g.v; dado = g.e || ''; vigia(); } } catch (e) { }
      if (ligado()) carregar().catch(function () { });
      window.addEventListener('online', function () { if (ligado()) carregar().catch(function () { }); sincronizar(); }); window.addEventListener('offline', function () { avisa(); });
      return contar().then(sincronizar);
    },
    pronto: function () { return !!(window.google && google.accounts && google.accounts.oauth2); }, chama: js, vale: vale, tem: function (k) { return vale() && dado.indexOf(' ' + MAIS[k] + ' ') >= 0; }, conectar: conectar, sincronizar: sincronizar, mudou: mudou,
    desligar: async function () { larga(); problema = ''; pastas = {}; await Dados.ajustar({ conta: '', email: '', meuId: '', enviado: 0, salvoEm: 0 }); avisa(); },
    ler: function (id) { return api(API + 'files/' + encodeURIComponent(id) + '?alt=media', {}, 300000).then(function (r) { return r.blob(); }); },
    texto: texto,
    // k: semid, desligado, renovar, offline, enviando, erro, salvo, espera, ligado (nada para subir ainda)
    estado: function () {
      var m = Dados.meta() || {}, pend = Math.max(0, (m.rev || 0) - (m.enviado || 0)) + arqs, k;
      if (Dados.velho()) { k = 'erro'; problema = problema || 'versao'; }
      else if (!ligado()) k = 'semid'; else if (navigator.onLine === false) k = 'offline'; else if (rodando) k = 'enviando';
      else if (problema && problema !== 'renovar') k = 'erro'; else if (!vale()) k = m.conta ? 'renovar' : 'desligado'; else k = pend ? 'espera' : m.salvoEm ? 'salvo' : 'ligado';
      return { k: k, pend: pend, em: m.salvoEm || 0, txt: k === 'erro' ? texto(problema) : '', conta: problema === 'conta' };
    }
  };
})();
