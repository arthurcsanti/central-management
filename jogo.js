// Central Management - Desafio: as regras do jogo de economizar, o desenho das peças e o recorte da foto.
// O MESMO arquivo vai para o computador e para o celular: aqui não há tela nem botão. ES5. Formato em FORMATO-DADOS.md.
// Nada de produto, preço, assinatura ou lista de gastos aqui: isso é dado de quem usa e vem do Drive.
var Jogo = (function () {
  var LADO = 10, CASA = 100;   // tabuleiro de 10 x 10, cada casa com 100 no desenho
  var ICONES = {
    festa: ['Festa', 'M5 20l4-12 7 7zM14 4v2M19 5l-2 2M20 10h-2M17 14c1-1 3-1 4 0M11 3c1 1 1 3 0 4'],
    cafe: ['Café', 'M4 9h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3'],
    prato: ['Comida', 'M7 3v7M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 1-3 4-3 7 0 2 1 3 3 3zM17 13v8'],
    carro: ['Transporte', 'M4 16v-4l2-5h12l2 5v4zM4 12h16M6 16v3M18 16v3M7.5 14h.01M16.500 14h.01'],
    roupa: ['Roupa', 'M8 4l-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3c-1 2-7 2-8 0z'],
    sacola: ['Compras', 'M5 8h14l1 12H4zM9 10V7a3 3 0 0 1 6 0v3'],
    raio: ['Impulso', 'M13 3L5 13h6l-1 8 8-11h-6z'],
    doce: ['Doce', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM8.500 9.500L4 7v5zM15.500 14.500L20 17v-5z'],
    chiclete: ['Chiclete', 'M4 9h16v6H4zM9 9v6M14 9v6'],
    jogo: ['Jogos', 'M7 8h10a5 5 0 0 1 4 8c-1 2-3 1-4-1H7c-1 2-3 3-4 1a5 5 0 0 1 4-8zM8 10v3M6.500 11.500h3M16 11.500h.01'],
    outro: ['Outro', 'M12 3v18M17 7H9.500a2.500 2.500 0 0 0 0 5h5a2.500 2.500 0 0 1 0 5H6']
  };
  function N(v) { v = +v; return isFinite(v) ? v : 0; }
  function cent(v) { return Math.round(N(v) * 100) / 100; }
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function reg(todos, id) { var r = todos[id]; return r && !r.apagado ? r : null; }
  function copia(r, m) { var o = {}, k; for (k in r) if (r.hasOwnProperty(k)) o[k] = r[k]; for (k in m) if (m.hasOwnProperty(k)) o[k] = m[k]; return o; }
  function dias(a, b) { return Math.round((Nucleo.data(b) - Nucleo.data(a)) / 864e5); }
  function segunda(d) { return Nucleo.somaDias(d, -((Nucleo.data(d).getDay() + 6) % 7)); }

  // ---------- dados ----------
  function cfg(todos) { var c = reg(todos, 'jogo') || { id: 'jogo', tipo: 'cfg' }; return copia(c, { coisas: Array.isArray(c.coisas) ? c.coisas : [], assin: Array.isArray(c.assin) ? c.assin : [] }); }
  function mudaCfg(todos, m) { return copia(cfg(todos), m); }
  function metas(todos) { return Nucleo.lista(todos, 'meta', function (m) { return !m.cartao && m.id !== 'cartao' && N(m.valor) > 0; }).sort(function (a, b) { return (N(a.prioridade) || 99) - (N(b.prioridade) || 99) || N(a.criado) - N(b.criado); }); }
  function meta(todos) { var l = metas(todos), id = cfg(todos).meta, i; for (i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return l[0] || null; }
  // só imagem embutida entra no desenho; qualquer outro texto que chegue pelo Drive é ignorado
  function foto(todos, id) { var f = reg(todos, 'foto-' + id); return f && /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(f.img || '') ? f : null; }
  function lances(todos, papel) { return Nucleo.lista(todos, 'poupa', function (p) { return !papel || p.papel === papel; }).sort(function (a, b) { return String(b.dia).localeCompare(String(a.dia)) || N(b.criado) - N(a.criado); }); }
  // assinatura cancelada: conta uma vez em cada mês, do mês em que foi cancelada até o de hoje
  function mesesDe(a, hoje) { var d = String(a.desde || ''); if (a.fica || !/^\d{4}-\d\d$/.test(d)) return 0; return Math.max(0, (+hoje.substr(0, 4) - +d.substr(0, 4)) * 12 + +hoje.substr(5, 2) - +d.substr(5, 2) + 1); }

  // ---------- regras ----------
  function pontosDe(valor) { return valor > 0 ? 10 + Math.min(40, Math.floor(valor / 5)) : 0; }   // compra cara não vale mais que 50: o jogo é resistir muitas vezes
  function inicioNivel(n) { return 50 * n * (n - 1); }                                            // 0, 100, 300, 600, 1000...
  function nivel(p) { var n = 1; while (p >= inicioNivel(n + 1)) n++; return n; }
  function sequencia(ev, ga, hoje) {
    var d = {}, l = [], i, prim = '', best = 0, ult, atual;
    for (i = 0; i < ev.length; i++) if (ev[i].dia <= hoje && (!prim || ev[i].dia < prim)) prim = ev[i].dia;
    for (i = 0; i < ga.length; i++) if (ga[i].dia <= hoje) { d[ga[i].dia] = 1; if (!prim || ga[i].dia < prim) prim = ga[i].dia; }
    if (!prim) return { atual: 0, melhor: 0 };
    for (i in d) if (d.hasOwnProperty(i)) l.push(i); l.sort(); ult = Nucleo.somaDias(prim, -1);
    for (i = 0; i < l.length; i++) { best = Math.max(best, dias(ult, l[i]) - 1); ult = l[i]; }
    atual = dias(ult, hoje); return { atual: atual, melhor: Math.max(best, atual) };
  }
  function resumo(todos, hoje) {
    var c = cfg(todos), m = meta(todos), ev = lances(todos, 'evitei'), ga = lances(todos, 'gastei'), se = lances(todos, 'separei'), r = { cfg: c, meta: m, evitei: ev.length, evitado: 0, gastou: 0, separado: 0, pontos: 0, porCoisa: {}, cortado: 0, mantido: 0 }, da = 0, i, x, n, sem = {}, s, k, f;
    function coisa(id) { return r.porCoisa['#' + id] || (r.porCoisa['#' + id] = { evitou: 0, vezes: 0, gastou: 0 }); }
    for (i = 0; i < ev.length; i++) { x = ev[i]; r.evitado += N(x.valor); r.pontos += pontosDe(N(x.valor)); n = coisa(x.cat); n.evitou += N(x.valor); n.vezes++; if (x.dia <= hoje) { s = segunda(x.dia); (sem[s] = sem[s] || {})[x.dia] = 1; } }
    for (i = 0; i < ga.length; i++) { r.gastou += N(ga[i].valor); r.pontos += 2; coisa(ga[i].cat).gastou += N(ga[i].valor); }   // anotar a verdade também vale
    for (i = 0; i < se.length; i++) { r.separado += N(se[i].valor); da += N(se[i].da); }
    for (i = 0; i < c.assin.length; i++) { x = c.assin[i]; if (x.fica) r.mantido += N(x.valor); else { n = mesesDe(x, hoje); r.cortado += N(x.valor); r.evitado += n * N(x.valor); r.pontos += n * pontosDe(N(x.valor)); } }
    r.pontos += Math.floor(cent(r.separado) / 5);
    s = segunda(hoje); r.semana = 0; r.semanas = 0;
    for (k in sem) if (sem.hasOwnProperty(k)) { n = 0; for (i in sem[k]) if (sem[k].hasOwnProperty(i)) n++; if (k === s) r.semana = n; if (n >= 3) { r.semanas++; r.pontos += 30; } }
    r.evitado = cent(r.evitado); r.gastou = cent(r.gastou); r.separado = cent(r.separado); r.separar = Math.max(0, cent(r.evitado - da));
    r.nivel = nivel(r.pontos); r.nivelDe = inicioNivel(r.nivel); r.nivelAte = inicioNivel(r.nivel + 1);
    n = sequencia(ev, ga, hoje); r.seq = n.atual; r.melhor = n.melhor;
    // peças
    f = m ? foto(todos, m.id) : null; r.foto = f; r.casas = casasDe(f); r.pecas = r.casas.length; r.guardado = m ? cent(m.guardado) : 0; r.pct = m ? Math.min(100, Math.floor(r.guardado / N(m.valor) * 100)) : 0;
    r.porPeca = m ? N(m.valor) / r.pecas : 0; r.cheias = m ? Math.min(r.pecas, Math.floor(r.guardado / r.porPeca + 1e-6)) : 0;
    r.reserva = m ? Math.min(r.pecas, Math.floor((r.guardado + r.separar) / r.porPeca + 1e-6)) - r.cheias : 0;
    r.completa = !!m && r.guardado >= N(m.valor); r.falta = m ? Math.max(0, cent(N(m.valor) - r.guardado)) : 0; r.proxima = r.completa || !m ? 0 : Math.max(0.01, cent((r.cheias + 1) * r.porPeca - r.guardado));
    r.conquistas = conquistas(r); return r;
  }
  function conquistas(r) {
    var l = [['Primeiro não', 'Deixar de gastar uma vez', r.evitei, 1], ['Dez vezes não', 'Deixar de gastar dez vezes', r.evitei, 10], ['Mão fechada', 'Deixar de gastar cinquenta vezes', r.evitei, 50],
      ['Uma semana firme', 'Sete dias seguidos sem gastar com a lista', r.melhor, 7], ['Um mês firme', 'Trinta dias seguidos sem gastar com a lista', r.melhor, 30],
      ['Primeiros cem', 'R$ 100 que não saíram', r.evitado, 100], ['Quinhentos', 'R$ 500 que não saíram', r.evitado, 500], ['Mil', 'R$ 1.000 que não saíram', r.evitado, 1000],
      ['Um quarto', '25% do dinheiro guardado', r.pct, 25], ['Metade', '50% do dinheiro guardado', r.pct, 50], ['Reta final', '75% do dinheiro guardado', r.pct, 75], ['Montado', 'Produto inteiro', r.pct, 100]], o = [], i;
    for (i = 0; i < l.length; i++) o.push({ nome: l[i][0], como: l[i][1], tem: l[i][2] >= l[i][3], pct: Math.max(0, Math.min(100, l[i][2] / l[i][3] * 100)) });
    return o;
  }
  // ---------- lances: devolvem os registros a gravar ----------
  function lance(papel, coisa, valor, dia, nota) { return { tipo: 'poupa', papel: papel, cat: coisa.id, t: coisa.t, valor: cent(valor), dia: dia, nota: nota || '' }; }
  // o dinheiro saiu da conta do dia a dia e foi guardado: soma na meta, e só a parte que veio do jogo desconta do que falta separar
  function separar(todos, valor, hoje) {
    var m = meta(todos), r = resumo(todos, hoje); valor = cent(valor); if (!m || !(valor > 0)) return null;
    return [{ tipo: 'poupa', papel: 'separei', cat: '', t: m.t, valor: valor, da: Math.min(valor, r.separar), meta: m.id, dia: hoje, nota: '' }, copia(m, { guardado: cent(N(m.guardado) + valor) })];
  }
  // desfazer: apagar um "separei" tira o valor da meta em que ele entrou
  function aoApagar(todos, id) { var p = reg(todos, id), m = p && p.papel === 'separei' ? reg(todos, p.meta) : null; return m ? copia(m, { guardado: Math.max(0, cent(N(m.guardado) - N(p.valor))) }) : null; }

  // ---------- desenho: o produto montado de baixo para cima, peça por peça ----------
  function casasDe(f) {
    var c = f && /^[01]{100}$/.test(f.casas || '') ? f.casas : '', o = [], y, x;
    for (y = LADO - 1; y >= 0; y--) for (x = 0; x < LADO; x++) if (!c || c.charAt(y * LADO + x) === '1') o.push([x, y]);
    if (!o.length) return casasDe(null);
    return o;
  }
  // um lado da peça, com o encaixe; os dois vizinhos calculam o mesmo lado
  function ladoH(x, y, volta) { var a = x * CASA, b = y * CASA, s = (x * 7 + y * 3) % 2 ? 1 : -1, d = 20 * s; if (y === 0 || y === LADO) return 'L' + (volta ? a : a + CASA) + ' ' + b; return volta ? 'L' + (a + 60) + ' ' + b + 'C' + (a + 60) + ' ' + (b + d / 2) + ' ' + (a + 72) + ' ' + (b + d) + ' ' + (a + 50) + ' ' + (b + d) + 'C' + (a + 28) + ' ' + (b + d) + ' ' + (a + 40) + ' ' + (b + d / 2) + ' ' + (a + 40) + ' ' + b + 'L' + a + ' ' + b : 'L' + (a + 40) + ' ' + b + 'C' + (a + 40) + ' ' + (b + d / 2) + ' ' + (a + 28) + ' ' + (b + d) + ' ' + (a + 50) + ' ' + (b + d) + 'C' + (a + 72) + ' ' + (b + d) + ' ' + (a + 60) + ' ' + (b + d / 2) + ' ' + (a + 60) + ' ' + b + 'L' + (a + CASA) + ' ' + b; }
  function ladoV(x, y, volta) { var a = x * CASA, b = y * CASA, s = (x * 5 + y * 3) % 2 ? 1 : -1, d = 20 * s; if (x === 0 || x === LADO) return 'L' + a + ' ' + (volta ? b : b + CASA); return volta ? 'L' + a + ' ' + (b + 60) + 'C' + (a + d / 2) + ' ' + (b + 60) + ' ' + (a + d) + ' ' + (b + 72) + ' ' + (a + d) + ' ' + (b + 50) + 'C' + (a + d) + ' ' + (b + 28) + ' ' + (a + d / 2) + ' ' + (b + 40) + ' ' + a + ' ' + (b + 40) + 'L' + a + ' ' + b : 'L' + a + ' ' + (b + 40) + 'C' + (a + d / 2) + ' ' + (b + 40) + ' ' + (a + d) + ' ' + (b + 28) + ' ' + (a + d) + ' ' + (b + 50) + 'C' + (a + d) + ' ' + (b + 72) + ' ' + (a + d / 2) + ' ' + (b + 60) + ' ' + a + ' ' + (b + 60) + 'L' + a + ' ' + (b + CASA); }
  function peca(c) { var x = c[0], y = c[1]; return 'M' + x * CASA + ' ' + y * CASA + ladoH(x, y) + ladoV(x + 1, y) + ladoH(x, y + 1, true) + ladoV(x, y, true) + 'Z'; }
  function caminho(l) { var o = '', i; for (i = 0; i < l.length; i++) o += peca(l[i]); return o; }
  // sem foto: um presente desenhado
  var PRESENTE = '<rect x="30" y="440" width="940" height="560" rx="30" fill="#8A63D2"/><rect x="0" y="280" width="1000" height="190" rx="30" fill="#A584E3"/><rect x="420" y="280" width="160" height="720" fill="#F2C14E"/><path d="M500 280C370 30 110 40 150 180C180 270 390 280 500 280ZM500 280C630 30 890 40 850 180C820 270 610 280 500 280Z" fill="none" stroke="#F2C14E" stroke-width="60" stroke-linejoin="round"/>';
  // de = quantas peças já estavam no lugar: as que passam disso entram com movimento.
  // passou = ms desde o começo do movimento: um redesenho no meio (o Drive respondeu) continua de onde estava
  function cena(r, de, passou) {
    var c = r.casas, n = r.cheias, h, i, nova = de === undefined || de === null || de >= n ? n : Math.max(0, de), im = r.foto ? '<image href="' + r.foto.img + '" x="0" y="0" width="1000" height="1000" preserveAspectRatio="xMidYMid meet"/>' : PRESENTE, prontas = c.slice(0, nova), vindo = c.slice(nova, n), logo = c.slice(n, n + r.reserva), resto = c.slice(n + r.reserva);
    h = '<svg class="jg-cena" viewBox="-20 -20 1040 1040" role="img" aria-label="' + esc((r.meta ? r.meta.t : 'Produto') + ': ' + n + ' de ' + r.pecas + ' peças') + '"><defs><g id="jg-im">' + im + '</g><filter id="jg-cinza"><feColorMatrix type="saturate" values="0"/></filter>';
    h += '<clipPath id="jg-ok"><path d="' + (caminho(prontas) || 'M0 0Z') + '"/></clipPath><clipPath id="jg-logo"><path d="' + (caminho(logo) || 'M0 0Z') + '"/></clipPath>';
    for (i = 0; i < vindo.length; i++) h += '<clipPath id="jg-n' + i + '"><path d="' + peca(vindo[i]) + '"/></clipPath>';
    h += '</defs>';
    if (r.completa) return h + '<g class="jg-fim"><use href="#jg-im"/></g></svg>';
    h += '<g opacity=".2" filter="url(#jg-cinza)"><use href="#jg-im"/></g>';
    if (resto.length) h += '<path class="jg-risco" d="' + caminho(resto) + '"/>';
    if (logo.length) h += '<g opacity=".5" clip-path="url(#jg-logo)"><use href="#jg-im"/></g><path class="jg-espera" d="' + caminho(logo) + '"/>';
    if (prontas.length) h += '<g clip-path="url(#jg-ok)"><use href="#jg-im"/></g><path class="jg-junta" d="' + caminho(prontas) + '"/>';
    for (i = 0; i < vindo.length; i++) h += '<g class="jg-nova" style="animation-delay:' + (Math.min(i, 20) * 90 - (passou || 0)) + 'ms"><g clip-path="url(#jg-n' + i + ')"><use href="#jg-im"/></g><path class="jg-junta" d="' + peca(vindo[i]) + '"/></g>';
    return h + '</svg>';
  }
  function icone(n) { return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (ICONES.hasOwnProperty(n) ? ICONES[n] : ICONES.outro)[1] + '"/></svg>'; }
  function icones() { var o = [], k; for (k in ICONES) if (ICONES.hasOwnProperty(k)) o.push([k, ICONES[k][0]]); return o; }

  // ---------- recorte do fundo ----------
  // d = pontos RGBA (muda no lugar). forca de 1 a 5. toques = [[x, y]] que a pessoa tocou para apagar mais.
  // Apaga a partir das bordas o que tem a cor do fundo; não adivinha objeto: fundo liso sai bem, fundo cheio de coisa não.
  function recorta(d, w, h, forca, toques) {
    var n = w * h, fora = new Uint8Array(n), fila = new Int32Array(n), i, x, y, transp = 0, tol = 14 + 16 * forca, ref, tirou = 0, p;
    function corre(sem, cor) {
      var a = 0, b = 0, q, v, k, cx, viz;
      function poe(j) { if (!fora[j] && perto(j, cor) < tol) { fora[j] = 1; fila[b++] = j; } }
      for (k = 0; k < sem.length; k++) poe(sem[k]);
      while (a < b) { q = fila[a++]; cx = q % w; viz = [cx > 0 ? q - 1 : -1, cx < w - 1 ? q + 1 : -1, q - w, q + w]; for (k = 0; k < 4; k++) { v = viz[k]; if (v >= 0 && v < n) poe(v); } }
    }
    function perto(j, c) { var r = d[j * 4] - c[0], g = d[j * 4 + 1] - c[1], z = d[j * 4 + 2] - c[2]; return d[j * 4 + 3] < 16 ? 0 : Math.sqrt(r * r + g * g + z * z); }
    function meio(l) { l.sort(function (s, t) { return s - t; }); return l[l.length >> 1]; }
    for (i = 0; i < n; i++) if (d[i * 4 + 3] < 128) transp++;
    if (transp < n * 0.03) {   // a foto que já veio recortada (o iPhone faz isso) fica como está
      var bor = [], R = [], G = [], B = [];
      for (x = 0; x < w; x++) bor.push(x, (h - 1) * w + x); for (y = 1; y < h - 1; y++) bor.push(y * w, y * w + w - 1);
      for (i = 0; i < bor.length; i++) { p = bor[i] * 4; R.push(d[p]); G.push(d[p + 1]); B.push(d[p + 2]); }
      corre(bor, [meio(R), meio(G), meio(B)]);
    }
    for (i = 0; toques && i < toques.length; i++) { x = Math.round(toques[i][0]); y = Math.round(toques[i][1]); if (x < 0 || y < 0 || x >= w || y >= h) continue; p = (y * w + x) * 4; ref = [d[p], d[p + 1], d[p + 2]]; if (d[p + 3] >= 16) corre([y * w + x], ref); }
    for (i = 0; i < n; i++) if (fora[i]) { d[i * 4 + 3] = 0; tirou++; }
    for (i = 0; i < n; i++) if (!fora[i]) { x = i % w; p = (x > 0 && fora[i - 1] ? 1 : 0) + (x < w - 1 && fora[i + 1] ? 1 : 0) + (i >= w && fora[i - w] ? 1 : 0) + (i < n - w && fora[i + w] ? 1 : 0); if (p) d[i * 4 + 3] = Math.round(d[i * 4 + 3] * (p > 1 ? 0.45 : 0.75)); }   // borda macia
    return tirou / n;
  }
  function caixa(d, w, h) { var a = w, b = h, c = -1, e = -1, x, y; for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; } return c < 0 ? null : { x: a, y: b, w: c - a + 1, h: e - b + 1 }; }
  // quais das 100 casas têm produto: casa vazia não vira peça
  function mapa(d, t) { var o = '', y, x, i, j, q, n = 0, a = t / LADO; for (y = 0; y < LADO; y++) for (x = 0; x < LADO; x++) { q = 0; for (j = Math.floor(y * a); j < Math.floor((y + 1) * a); j++) for (i = Math.floor(x * a); i < Math.floor((x + 1) * a); i++) if (d[(j * t + i) * 4 + 3] > 40) q++; q = q / (a * a) >= 0.08; if (q) n++; o += q ? '1' : '0'; } return n < 8 ? new Array(101).join('1') : o; }

  // ---------- a foto no navegador ----------
  var MAX = 480, TETO = 140000;   // a imagem vai dentro do arquivo do aparelho, no Drive: até uns 100 KB
  function tela(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function abreFoto(arq, cb) {
    var r = new FileReader(); function mal() { cb('Não consegui abrir esta foto. Tente outra, em JPG ou PNG.'); }
    r.onerror = mal; r.onload = function () {
      var i = new Image(); i.onerror = mal; i.onload = function () {
        var e = Math.min(1, MAX / Math.max(i.naturalWidth, i.naturalHeight)), w = Math.max(1, Math.round(i.naturalWidth * e)), h = Math.max(1, Math.round(i.naturalHeight * e)), c, x;
        try { c = tela(w, h); x = c.getContext('2d'); x.drawImage(i, 0, 0, w, h); cb('', { w: w, h: h, d: x.getImageData(0, 0, w, h).data, forca: 2, toques: [], corta: 1 }); } catch (e2) { mal(); }
      }; i.src = r.result;
    }; r.readAsDataURL(arq);
  }
  // f = o que abreFoto devolveu. Sai a prévia inteira (para tocar em cima) e a imagem final, quadrada e pequena
  function aplica(f) {
    var c = tela(f.w, f.h), x = c.getContext('2d'), im = x.createImageData(f.w, f.h), b, t, i, L = [360, 300, 240, 180], q, z, k, s, o = {};
    im.data.set(f.d); if (f.corta) recorta(im.data, f.w, f.h, f.forca, f.toques); x.putImageData(im, 0, 0); b = caixa(im.data, f.w, f.h); o.ver = c.toDataURL('image/png');
    if (!b || b.w * b.h < f.w * f.h * 0.005) { o.erro = 'Apagou quase tudo. Diminua o recorte.'; return o; }
    for (i = 0; i < L.length; i++) {
      t = L[i]; q = tela(t, t); z = q.getContext('2d'); k = t * 0.96 / Math.max(b.w, b.h); z.drawImage(c, b.x, b.y, b.w, b.h, (t - b.w * k) / 2, (t - b.h * k) / 2, b.w * k, b.h * k);
      s = q.toDataURL('image/webp', 0.86); if (s.indexOf('data:image/webp') !== 0) s = q.toDataURL('image/png');
      if (s.length <= TETO) { o.img = s; o.casas = mapa(z.getImageData(0, 0, t, t).data, t); return o; }
    }
    o.erro = 'A foto ficou grande demais. Tente outra.'; return o;
  }
  return { ICONES: ICONES, icone: icone, icones: icones, cfg: cfg, mudaCfg: mudaCfg, metas: metas, meta: meta, foto: foto, lances: lances, mesesDe: mesesDe, pontosDe: pontosDe, nivel: nivel, resumo: resumo, lance: lance, separar: separar, aoApagar: aoApagar, cena: cena, recorta: recorta, caixa: caixa, mapa: mapa, abreFoto: abreFoto, aplica: aplica };
})();
if (typeof module !== 'undefined') module.exports = Jogo;
