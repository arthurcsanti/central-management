// Central Management, celular: lê o .zip que o app Saúde do iPhone exporta. Tudo no aparelho: o arquivo não sai daqui,
// só o resumo de cada dia (passos, sono, exercício e batimento em repouso) vira registro.
var Saude = (function () {
  'use strict';
  var CAMPOS = ['passos', 'sono', 'exercicio', 'bpm'];
  function erro(t) { var e = new Error(t); e.dito = true; return e; }
  function at(l, n) { var i = l.indexOf(' ' + n + '="'), f; if (i < 0) return ''; i += n.length + 3; f = l.indexOf('"', i); return f < 0 ? '' : l.slice(i, f); }
  // "2026-12-25 08:15:08 -0300" -> minutos corridos
  function min(s) { var m = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) ([+-]\d\d)(\d\d)$/.exec(s); return m ? Date.parse(m[1] + 'T' + m[2] + m[3] + ':' + m[4]) / 60000 : NaN; }

  // vai recebendo as linhas do exportar.xml e devolve, no fim, { dia: {passos, sono, exercicio, bpm} }
  function Leitor() {
    var ps = {}, so = {}, ex = {}, re = {}, tem = false;
    this.linha = function (l) {
      var d, v, h, i, f, k;
      if (l.indexOf('<HealthData') >= 0) tem = true;
      if (l.indexOf('<ActivitySummary ') >= 0) { d = at(l, 'dateComponents'); v = +at(l, 'appleExerciseTime'); if (Nucleo.isoValido(d) && v > 0) ex[d] = Math.round(v); return; }
      if (l.indexOf('<Record ') < 0) return;
      if (l.indexOf('"HKQuantityTypeIdentifierStepCount"') > 0) {
        h = at(l, 'startDate').slice(0, 13); v = +at(l, 'value'); if (!Nucleo.isoValido(h.slice(0, 10)) || !(v > 0)) return;
        // iPhone e relógio contam os mesmos passos: guarda por hora e por fonte
        k = ps[h] || (ps[h] = {}); f = at(l, 'sourceName'); k[f] = (k[f] || 0) + v;
      } else if (l.indexOf('"HKCategoryTypeIdentifierSleepAnalysis"') > 0) {
        if (at(l, 'value').indexOf('HKCategoryValueSleepAnalysisAsleep') !== 0) return;   // na cama ou acordado não é sono
        i = min(at(l, 'startDate')); f = min(at(l, 'endDate')); d = at(l, 'endDate'); if (!(f > i) || f - i > 1440) return;
        // o sono é do dia em que a pessoa acorda; o que termina depois das 18h já é a noite seguinte
        d = +d.slice(11, 13) >= 18 ? Nucleo.somaDias(d.slice(0, 10), 1) : d.slice(0, 10); (so[d] || (so[d] = [])).push([i, f]);
      } else if (l.indexOf('"HKQuantityTypeIdentifierRestingHeartRate"') > 0) {
        d = at(l, 'startDate').slice(0, 10); v = +at(l, 'value'); if (Nucleo.isoValido(d) && v > 0) (re[d] || (re[d] = [])).push(v);
      }
    };
    this.fim = function () {
      if (!tem) throw erro('Este arquivo não é o que o app Saúde exporta.');
      var o = {}, k, f, m, d;
      function dia(x) { return o[x] || (o[x] = {}); }
      for (k in ps) { m = 0; for (f in ps[k]) if (ps[k][f] > m) m = ps[k][f]; d = dia(k.slice(0, 10)); d.passos = (d.passos || 0) + m; }
      for (k in o) o[k].passos = Math.round(o[k].passos);
      // duas fontes marcando a mesma noite: junta os períodos em vez de somar
      for (k in so) { var t = 0, ate = -Infinity; so[k].sort(function (a, b) { return a[0] - b[0]; }).forEach(function (p) { if (p[1] > ate) { t += p[1] - Math.max(p[0], ate); ate = p[1]; } }); if (t >= 1) dia(k).sono = Math.min(1440, Math.round(t)); }
      for (k in ex) dia(k).exercicio = ex[k];
      for (k in re) dia(k).bpm = Math.round(re[k].reduce(function (a, b) { return a + b; }, 0) / re[k].length);
      return o;
    };
  }

  // acha o maior .xml do .zip que não seja o export_cda (o nome muda com o idioma do iPhone)
  async function doZip(arq) {
    var n = arq.size, cauda = new DataView(await arq.slice(Math.max(0, n - 65557)).arrayBuffer()), i, p = -1, achou = null, dir, tam, com, nome, qt, j, ini, cab;
    for (i = cauda.byteLength - 22; i >= 0; i--) if (cauda.getUint32(i, true) === 0x06054b50) { p = i; break; }
    if (p < 0) throw erro('O .zip está incompleto. Exporte de novo no app Saúde.');
    qt = cauda.getUint16(p + 10, true); tam = cauda.getUint32(p + 12, true); ini = cauda.getUint32(p + 16, true);
    if (ini + tam > n) throw erro('O .zip está incompleto ou é grande demais para ler aqui.');
    dir = new DataView(await arq.slice(ini, ini + tam).arrayBuffer());
    for (i = 0, j = 0; j < qt && i + 46 <= dir.byteLength && dir.getUint32(i, true) === 0x02014b50; j++) {
      com = dir.getUint16(i + 28, true); nome = new TextDecoder().decode(new Uint8Array(dir.buffer, i + 46, com));
      if (/\.xml$/i.test(nome) && !/_cda\.xml$/i.test(nome) && (!achou || dir.getUint32(i + 24, true) > achou.real)) achou = { modo: dir.getUint16(i + 10, true), tam: dir.getUint32(i + 20, true), real: dir.getUint32(i + 24, true), em: dir.getUint32(i + 42, true) };
      i += 46 + com + dir.getUint16(i + 30, true) + dir.getUint16(i + 32, true);
    }
    if (!achou) throw erro('Não achei os dados do Saúde neste .zip.');
    if (achou.real === 0xFFFFFFFF || achou.em === 0xFFFFFFFF) throw erro('O arquivo é grande demais para ler aqui.');
    cab = new DataView(await arq.slice(achou.em, achou.em + 30).arrayBuffer()); if (cab.byteLength < 30 || cab.getUint32(0, true) !== 0x04034b50) throw erro('O .zip está com defeito. Exporte de novo no app Saúde.');
    ini = achou.em + 30 + cab.getUint16(26, true) + cab.getUint16(28, true);
    if (achou.modo !== 0 && achou.modo !== 8) throw erro('Este .zip usa um formato que não sei abrir.');
    if (achou.modo === 8 && typeof DecompressionStream === 'undefined') throw erro('Este iPhone precisa do iOS 16.4 ou mais novo para abrir o .zip.');
    var fl = arq.slice(ini, ini + achou.tam).stream();
    return { fluxo: achou.modo === 8 ? fl.pipeThrough(new DecompressionStream('deflate-raw')) : fl, total: achou.real };
  }

  async function ler(arq, avisa) {
    var ass = new Uint8Array(await arq.slice(0, 2).arrayBuffer()), x = ass[0] === 0x50 && ass[1] === 0x4B ? await doZip(arq) : { fluxo: arq.stream(), total: arq.size };
    var r = x.fluxo.getReader(), td = new TextDecoder(), l = new Leitor(), resto = '', lido = 0, p, t, i, pc = -1, y, ult = Date.now();
    for (;;) {
      try { p = await r.read(); } catch (z) { throw erro('O arquivo está com defeito. Exporte de novo no app Saúde.'); }
      t = resto + (p.done ? td.decode() : td.decode(p.value, { stream: true }));
      if (!p.done) lido += p.value.length;
      t = t.split('\n'); resto = p.done ? '' : t.pop();
      if (resto.length > 5e6) { r.cancel(); throw erro('Este arquivo não é o que o app Saúde exporta.'); }
      for (i = 0; i < t.length; i++) l.linha(t[i]);
      if (p.done) break;
      y = Math.min(99, Math.floor(lido / x.total * 100)); if (avisa && y !== pc) avisa(pc = y);
      if (Date.now() - ult > 60) { await new Promise(function (ok) { setTimeout(ok, 0); }); ult = Date.now(); }   // deixa a tela respirar
    }
    if (lido < x.total) throw erro('O arquivo veio cortado. Exporte de novo no app Saúde.');
    return l.fim();
  }

  // o que foi escrito à mão ou veio do Atalho fica; o que veio de uma importação anterior é trocado
  function junta(antes, dia, novo) {
    var a = antes && !antes.apagado ? antes : null, o = Object.assign({}, a || { tipo: 'saude', dia: dia, id: 'saude-' + dia }), imp = Object.assign({}, a && a.imp), mudou = false;
    CAMPOS.forEach(function (c) { if (novo[c] == null || (o[c] != null && o[c] !== imp[c]) || o[c] === novo[c]) return; o[c] = imp[c] = novo[c]; mudou = true; });
    if (!mudou) return null; o.imp = imp; return o;
  }
  function resumo(o) { var d = Object.keys(o).sort(), q = {}; CAMPOS.forEach(function (c) { q[c] = d.filter(function (x) { return o[x][c] != null; }).length; }); return { dias: d.length, de: d[0] || '', ate: d[d.length - 1] || '', q: q }; }
  return { CAMPOS: CAMPOS, Leitor: Leitor, ler: ler, junta: junta, resumo: resumo };
})();
