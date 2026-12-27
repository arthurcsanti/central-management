// Central Management - contas a pagar, Pix copia e cola, QR Code e mensagem do WhatsApp.
// O MESMO arquivo vai para o computador e para o celular (sem tela, sem rede, sem DOM). ES5. Formato em FORMATO-DADOS.md.
var Pagar = (function () {
  var N = typeof Nucleo !== 'undefined' ? Nucleo : require('./nucleo.js');
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function n(v) { v = +v; return isFinite(v) ? v : 0; }
  function cent(v) { return Math.round(n(v) * 100); }
  function txt(t) { return String(t === null || t === undefined ? '' : t).replace(/^\s+|\s+$/g, ''); }
  function rs(v) { var c = Math.abs(cent(v)), i = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+$)/g, '.'); return (cent(v) < 0 ? '-' : '') + 'R$ ' + i + ',' + ('0' + c % 100).slice(-2); }
  function mesMais(m, q) { return N.iso(new Date(+m.substr(0, 4), +m.substr(5, 2) - 1 + q, 1)).substr(0, 7); }
  function diaDoMes(m, d) { var ult = new Date(+m.substr(0, 4), +m.substr(5, 2), 0).getDate(); return m + '-' + ('0' + Math.min(Math.max(1, Math.round(n(d)) || 1), ult)).slice(-2); }

  // ---------- contas do mês ----------
  // origem (papel fixa, cartao ou mensalidade) se repete todo mês; o que muda num mês fica no registro cc-<origem>-<mês>
  function idMes(origem, mes) { return 'cc-' + origem + '-' + mes; }
  function doMes(todos, mes) {
    var o = [], k, r, x, id;
    for (k in todos) if (todos.hasOwnProperty(k)) {
      r = todos[k]; if (!r || r.apagado || r.tipo !== 'conta') continue;
      if (r.papel) {
        if (r.desde && r.desde > mes) continue;
        if (r.papel === 'mensalidade' && !(n(r.valor) > 0 && n(r.diaMes) > 0)) continue;
        id = idMes(r.id, mes); x = todos[id]; if (x && x.apagado) continue;
        o.push({ id: id, origem: r.id, papel: r.papel, t: r.t || 'Conta', dia: diaDoMes(mes, r.diaMes), valor: x && x.valor !== undefined ? n(x.valor) : r.papel === 'cartao' ? 0 : n(r.valor), pago: x && x.pago || '', outro: r.papel === 'mensalidade' && txt(r.quem) ? txt(r.quem) : '' });
      } else if (!r.origem && String(r.dia).substr(0, 7) === mes) o.push({ id: r.id, origem: '', papel: '', t: r.t || 'Conta', dia: r.dia, valor: n(r.valor), pago: r.pago || '', outro: '' });
    }
    o.sort(function (a, b) { return a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : a.t < b.t ? -1 : 1; });
    return o;
  }
  // registro a guardar para mudar um item do mês (paguei, valor da fatura)
  function mudar(todos, item, mud) {
    var r = todos[item.id], o = {}, k; if (r && r.apagado) r = null;
    if (r) for (k in r) o[k] = r[k]; else o = { id: item.id, tipo: 'conta', origem: item.origem, dia: item.dia };
    for (k in mud) o[k] = mud[k];
    return o;
  }
  // entrou e saiu vêm dos lançamentos; conta paga que ainda não está no extrato soma em saiu, e a que já está não conta duas vezes
  function fluxo(todos, mes, hoje) {
    var itens = doMes(todos, mes), atras = [], g = [], usado = {}, k, r, i, j, x, f = { entrou: 0, saiu: 0, falta: 0, semValor: 0 };
    if (mes === String(hoje).substr(0, 7)) for (i = 2; i >= 1; i--) { x = doMes(todos, mesMais(mes, -i)); for (j = 0; j < x.length; j++) if (!x[j].pago) atras.push(x[j]); }
    for (k in todos) if (todos.hasOwnProperty(k)) { r = todos[k]; if (r && !r.apagado && r.tipo === 'gasto') g.push(r); }
    for (i = 0; i < g.length; i++) if (String(g[i].dia).substr(0, 7) === mes && g[i].cat !== 'Entre contas') { if (n(g[i].valor) > 0) f.entrou += cent(g[i].valor); else f.saiu -= cent(g[i].valor); }
    itens = atras.concat(itens);
    for (i = 0; i < itens.length; i++) {
      x = itens[i]; x.atrasada = !x.pago && x.dia < hoje; if (x.outro) continue;
      if (!x.pago) { if (x.valor > 0) f.falta += cent(x.valor); else f.semValor++; continue; }
      if (!(x.valor > 0)) continue;
      for (j = 0; j < g.length; j++) if (!usado[j] && -cent(g[j].valor) === cent(x.valor) && Math.abs(N.data(g[j].dia) - N.data(x.pago)) <= 5.1 * 864e5) break;
      if (j < g.length) usado[j] = 1; else if (x.pago.substr(0, 7) === mes) f.saiu += cent(x.valor);
    }
    return { itens: itens, entrou: f.entrou / 100, saiu: f.saiu / 100, falta: f.falta / 100, semValor: f.semValor, previsto: (f.entrou - f.saiu - f.falta) / 100 };
  }

  // ---------- Pix ----------
  function ascii(t, max) {
    t = txt(t); if (t.normalize) t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return t.replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').substr(0, max).replace(/ $/, '');
  }
  function crc(s) { var c = 0xFFFF, i, k; for (i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (k = 0; k < 8; k++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xFFFF; } return ('000' + c.toString(16).toUpperCase()).slice(-4); }
  function cpfOk(d) { var i, k, s; if (!/^\d{11}$/.test(d) || /^(\d)\1+$/.test(d)) return false; for (k = 9; k < 11; k++) { s = 0; for (i = 0; i < k; i++) s += +d.charAt(i) * (k + 1 - i); if ((s * 10 % 11) % 10 !== +d.charAt(k)) return false; } return true; }
  function cnpjOk(d) { var i, k, s, p; if (!/^\d{14}$/.test(d) || /^(\d)\1+$/.test(d)) return false; for (k = 12; k < 14; k++) { s = 0; p = k - 7; for (i = 0; i < k; i++) { s += +d.charAt(i) * p; p = p === 2 ? 9 : p - 1; } s = s % 11 < 2 ? 0 : 11 - s % 11; if (s !== +d.charAt(k)) return false; } return true; }
  function fone(t) { var d = txt(t).replace(/\D/g, '').replace(/^0+/, ''); if (d.length === 10 || d.length === 11) d = '55' + d; return /^55[1-9]{2}\d{8,9}$/.test(d) ? d : ''; }
  // tipo: celular, cpf, cnpj, email ou aleatoria (11 números podem ser CPF ou celular: quem usa é que diz)
  function chave(tipo, t) {
    var d = txt(t), so = d.replace(/\D/g, '');
    if (tipo === 'celular') { d = fone(t); return d ? '+' + d : ''; }
    if (tipo === 'cpf') return cpfOk(so) ? so : '';
    if (tipo === 'cnpj') return cnpjOk(so) ? so : '';
    if (tipo === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d) && d.length <= 77 ? d.toLowerCase() : '';
    if (tipo === 'aleatoria') return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(d) ? d.toLowerCase() : '';
    return '';
  }
  function campo(id, v) { return id + ('0' + v.length).slice(-2) + v; }
  function pix(p) {
    var c = chave(p.tipoChave, p.chave), nome = ascii(p.nome, 25), cid = ascii(txt(p.cidade) || 'BRASIL', 15), s;
    if (!c || !nome || !cid || !(cent(p.valor) > 0) || n(p.valor) > 9999999.99) return '';
    s = campo('00', '01') + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', c)) + campo('52', '0000') + campo('53', '986') + campo('54', (cent(p.valor) / 100).toFixed(2)) + campo('58', 'BR') + campo('59', nome) + campo('60', cid) + campo('62', campo('05', '***')) + '6304';
    return s + crc(s);
  }

  // ---------- mensalidade ----------
  // peças que a pessoa põe na mensagem, na ordem que quiser; {qr} não vira texto (o link do WhatsApp só leva texto): a tela copia a imagem
  var PECAS = [['valor', 'Valor'], ['quem', 'Nome de quem paga'], ['numero', 'Número'], ['mes', 'Mês'], ['venc', 'Vencimento'], ['chave', 'Chave Pix'], ['pix', 'Pix copia e cola'], ['qr', 'QR Code']];
  var MODELO = 'Olá! Segue a mensalidade de {mes}: {valor}, vence dia {venc}.\n\nPix copia e cola:\n{pix}';
  function mensalidade(todos, mes) {
    var r = todos.mensalidade, l, i, it = null, o, m, z, v;
    if (!r || r.apagado) r = { id: 'mensalidade', tipo: 'conta', papel: 'mensalidade' };
    l = doMes(todos, mes); for (i = 0; i < l.length; i++) if (l[i].papel === 'mensalidade') it = l[i];
    m = txt(r.modelo) || MODELO; z = fone(r.zap);
    o = { reg: r, item: it, mes: mes, modelo: m, pix: '', msg: '', link: '', qr: m.indexOf('{qr}') >= 0, falta: [] };
    if (!(n(r.valor) > 0)) o.falta.push('o valor'); if (!(n(r.diaMes) > 0)) o.falta.push('o dia do vencimento');
    if (!it) return o;
    o.pix = pix({ tipoChave: r.tipoChave || 'celular', chave: r.chave, nome: r.nomePix, cidade: r.cidade, valor: it.valor });
    v = { valor: rs(it.valor), quem: txt(r.quem), numero: txt(r.zap), mes: MESES[+mes.substr(5, 2) - 1], venc: it.dia.substr(8) + '/' + it.dia.substr(5, 2), chave: txt(r.chave), pix: o.pix, qr: '' };
    for (i = 0; i < PECAS.length; i++) if (PECAS[i][0] !== 'qr' && m.indexOf('{' + PECAS[i][0] + '}') >= 0 && !v[PECAS[i][0]]) o.falta.push(PECAS[i][1]);
    o.msg = txt(m.replace(/\{(\w+)\}/g, function (x, k) { return v.hasOwnProperty(k) ? v[k] : x; }).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n'));
    if (z && !o.falta.length) o.link = 'https://wa.me/' + z + '?text=' + encodeURIComponent(o.msg);
    return o;
  }

  // ---------- QR Code (modo byte, correção M, versões 1 a 15) ----------
  var BL = [0, [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2], [22, 3, 36, 2], [26, 4, 43, 1], [30, 1, 50, 4], [22, 6, 36, 2], [22, 8, 37, 1], [24, 4, 40, 5], [24, 5, 41, 5]];
  var AL = [0, [], [18], [22], [26], [30], [34], [22, 38], [24, 42], [26, 46], [28, 50], [30, 54], [32, 58], [34, 62], [26, 46, 66], [26, 48, 70]];
  var EX = [], LG = [];
  (function () { var x = 1, i; for (i = 0; i < 255; i++) { EX[i] = x; LG[x] = i; x <<= 1; if (x & 256) x ^= 285; } for (; i < 512; i++) EX[i] = EX[i - 255]; })();
  function mul(a, b) { return a && b ? EX[LG[a] + LG[b]] : 0; }
  function correcao(d, q) {
    var g = [1], i, j, r = [], f;
    for (i = 0; i < q; i++) { g.push(0); for (j = g.length - 1; j > 0; j--) g[j] = g[j - 1] ^ mul(g[j], EX[i]); g[0] = mul(g[0], EX[i]); }
    g.reverse(); for (i = 0; i < q; i++) r.push(0);
    for (i = 0; i < d.length; i++) { f = d[i] ^ r.shift(); r.push(0); for (j = 0; j < q; j++) r[j] ^= mul(g[j + 1], f); }
    return r;
  }
  function bch(v, g, q) { var d = v << q, k = g.toString(2).length; while (d.toString(2).length >= k && d) d ^= g << (d.toString(2).length - k); return (v << q) | d; }
  var MASC = [function (l, c) { return (l + c) % 2; }, function (l) { return l % 2; }, function (l, c) { return c % 3; }, function (l, c) { return (l + c) % 3; }, function (l, c) { return (Math.floor(l / 2) + Math.floor(c / 3)) % 2; }, function (l, c) { return l * c % 2 + l * c % 3; }, function (l, c) { return (l * c % 2 + l * c % 3) % 2; }, function (l, c) { return ((l + c) % 2 + l * c % 3) % 2; }];
  function pena(m) {
    var t = m.length, p = 0, e = 0, i, j, k, v, s, q, a;
    for (k = 0; k < 2; k++) for (i = 0; i < t; i++) {
      s = ''; for (j = 0; j < t; j++) s += k ? m[j][i] : m[i][j];
      a = s.match(/0{5,}|1{5,}/g) || []; for (q = 0; q < a.length; q++) p += a[q].length - 2;
      for (j = 0; j + 11 <= t; j++) { v = s.substr(j, 11); if (v === '10111010000' || v === '00001011101') p += 40; }
    }
    for (i = 0; i < t; i++) for (j = 0; j < t; j++) { e += m[i][j]; if (i && j && m[i][j] === m[i - 1][j] && m[i][j] === m[i][j - 1] && m[i][j] === m[i - 1][j - 1]) p += 3; }
    return p + Math.floor(Math.abs(e * 20 - t * t * 10) / (t * t)) * 10;
  }
  function qr(texto) {
    var b = [], u = unescape(encodeURIComponent(String(texto))), i, j, k, v, t, cap = 0, bits = '', d = [], blD = [], blE = [], tam, seq = [], m, f, melhor = null, mp = 0, p, x;
    for (i = 0; i < u.length; i++) b.push(u.charCodeAt(i));
    for (v = 1; v < BL.length; v++) { t = BL[v]; cap = t[1] * t[2] + (t[3] || 0) * (t[2] + 1); if (b.length + (v > 9 ? 3 : 2) <= cap) break; }
    if (v === BL.length || !b.length) return null;
    function poe(x, q) { x = x.toString(2); while (x.length < q) x = '0' + x; bits += x; }
    poe(4, 4); poe(b.length, v > 9 ? 16 : 8); for (i = 0; i < b.length; i++) poe(b[i], 8);
    bits += '0000'.substr(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits += '0';
    for (i = 0; i < bits.length; i += 8) d.push(parseInt(bits.substr(i, 8), 2)); for (i = 0; d.length < cap; i++) d.push(i % 2 ? 17 : 236);
    for (i = 0, k = 0; i < t[1] + (t[3] || 0); i++) { tam = t[2] + (i >= t[1] ? 1 : 0); blD.push(d.slice(k, k + tam)); blE.push(correcao(blD[i], t[0])); k += tam; }
    for (j = 0; j <= t[2]; j++) for (i = 0; i < blD.length; i++) if (j < blD[i].length) seq.push(blD[i][j]);
    for (j = 0; j < t[0]; j++) for (i = 0; i < blE.length; i++) seq.push(blE[i][j]);
    bits = ''; for (i = 0; i < seq.length; i++) poe(seq[i], 8);
    tam = 17 + 4 * v;
    function base() {
      var a = [], z = [], l, c, q, al = v > 1 ? [6].concat(AL[v]) : [], cl, cc;
      for (l = 0; l < tam; l++) { a.push([]); z.push([]); for (c = 0; c < tam; c++) { a[l].push(0); z[l].push(0); } }
      function p1(l, c, x) { if (l >= 0 && c >= 0 && l < tam && c < tam) { a[l][c] = x ? 1 : 0; z[l][c] = 1; } }
      for (q = 0; q < 3; q++) for (l = -1; l < 8; l++) for (c = -1; c < 8; c++) { cl = Math.max(Math.abs(l - 3), Math.abs(c - 3)); p1(l + (q === 2 ? tam - 7 : 0), c + (q === 1 ? tam - 7 : 0), cl !== 2 && cl < 4); }
      for (q = 0; q < al.length; q++) for (k = 0; k < al.length; k++) { cl = al[q]; cc = al[k]; if ((cl === 6 && cc === 6) || (cl === 6 && cc === tam - 7) || (cl === tam - 7 && cc === 6)) continue; for (l = -2; l < 3; l++) for (c = -2; c < 3; c++) p1(cl + l, cc + c, Math.max(Math.abs(l), Math.abs(c)) !== 1); }
      for (q = 8; q < tam - 8; q++) { p1(6, q, q % 2 === 0); p1(q, 6, q % 2 === 0); }
      for (q = 0; q < 9; q++) { if (!z[8][q]) p1(8, q, 0); if (!z[q][8]) p1(q, 8, 0); if (q < 8) { p1(8, tam - 1 - q, 0); p1(tam - 1 - q, 8, 0); } }
      p1(tam - 8, 8, 1);
      if (v > 6) { x = bch(v, 7973, 12); for (q = 0; q < 18; q++) { p1(Math.floor(q / 3), tam - 11 + q % 3, x >> q & 1); p1(tam - 11 + q % 3, Math.floor(q / 3), x >> q & 1); } }
      return [a, z];
    }
    for (f = 0; f < 8; f++) {
      m = base(); var a = m[0], z = m[1], n1 = 0, sobe = true, l, c, q;
      for (c = tam - 1; c > 0; c -= 2) { if (c === 6) c--; for (q = 0; q < tam; q++) { l = sobe ? tam - 1 - q : q; for (k = 0; k < 2; k++) if (!z[l][c - k]) { a[l][c - k] = (bits.charAt(n1++) === '1' ? 1 : 0) ^ (MASC[f](l, c - k) === 0 ? 1 : 0); } } sobe = !sobe; }
      x = bch(f, 1335, 10) ^ 21522;   // correção M = 00
      for (q = 0; q < 15; q++) { p = x >> q & 1; if (q < 6) a[q][8] = p; else if (q < 8) a[q + 1][8] = p; else a[tam - 15 + q][8] = p; if (q < 8) a[8][tam - 1 - q] = p; else if (q < 9) a[8][7] = p; else a[8][14 - q] = p; }
      p = pena(a); if (!melhor || p < mp) { melhor = a; mp = p; }
    }
    return melhor;
  }
  function svg(texto, lado) {
    var m = qr(texto), t, d = '', i, j, k; if (!m) return ''; t = m.length + 8;
    for (i = 0; i < m.length; i++) for (j = 0; j < m.length; j++) if (m[i][j]) { k = j; while (m[i][j + 1]) j++; d += 'M' + (k + 4) + ' ' + (i + 4) + 'h' + (j - k + 1) + 'v1H' + (k + 4) + 'z'; }
    return '<svg role="img" aria-label="QR Code do Pix" width="' + (lado || 220) + '" height="' + (lado || 220) + '" viewBox="0 0 ' + t + ' ' + t + '" shape-rendering="crispEdges"><path fill="#ffffff" d="M0 0h' + t + 'v' + t + 'H0z"/><path fill="#000000" d="' + d + '"/></svg>';
  }
  // o mesmo QR em imagem BMP de 1 bit, em base64, para copiar e colar na conversa
  function bmp(texto, px) {
    var m = qr(texto), t, L, b = [], i, j, k, x, A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', s = '', ln, cor; if (!m) return ''; px = px || 8; t = (m.length + 8) * px; L = Math.ceil(t / 32) * 4;
    function p4(v) { b.push(v & 255, v >> 8 & 255, v >> 16 & 255, v >> 24 & 255); }
    b.push(66, 77); p4(62 + L * t); p4(0); p4(62); p4(40); p4(t); p4(t); b.push(1, 0, 1, 0); p4(0); p4(L * t); p4(3780); p4(3780); p4(2); p4(2); p4(0xFFFFFF); p4(0);
    for (i = t - 1; i >= 0; i--) { ln = m[Math.floor(i / px) - 4]; for (j = 0; j < L; j++) { x = 0; for (k = 0; k < 8; k++) { cor = ln ? ln[Math.floor((j * 8 + k) / px) - 4] : 0; x = x << 1 | (cor ? 1 : 0); } b.push(x); } }
    for (i = 0; i < b.length; i += 3) { x = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); s += A.charAt(x >> 18) + A.charAt(x >> 12 & 63) + (i + 1 < b.length ? A.charAt(x >> 6 & 63) : '=') + (i + 2 < b.length ? A.charAt(x & 63) : '='); }
    return s;
  }
  return { MODELO: MODELO, PECAS: PECAS, bmp: bmp, doMes: doMes, mudar: mudar, fluxo: fluxo, idMes: idMes, chave: chave, fone: fone, pix: pix, crc: crc, mensalidade: mensalidade, qr: qr, svg: svg, rs: rs };
})();
if (typeof module !== 'undefined') module.exports = Pagar;
