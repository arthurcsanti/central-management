// Central Management - núcleo: o MESMO arquivo vai para o computador e para o celular (sem tela, sem rede, sem DOM)
// Regra dos dados em FORMATO-DADOS.md. Mudou aqui = rodar celular\montar.py e os testes.
var Nucleo = (function () {
  var FORMATO = 1;
  var TIPOS = ['tarefa', 'evento', 'materia', 'aula', 'prova', 'questao', 'simulado', 'trabalho', 'meta', 'gasto', 'conta', 'saude', 'refeicao', 'viagem', 'arquivo', 'pedido', 'poupa', 'cfg', 'assunto'];
  var AREAS = { prof: 'Profissional', pess: 'Pessoal', acad: 'Acadêmico', fin: 'Financeiro' };
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function data(i) { var p = String(i).split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function somaDias(i, n) { var d = data(i); d.setDate(d.getDate() + n); return iso(d); }
  function isoValido(i) { return /^\d{4}-\d\d-\d\d$/.test(i || '') && iso(data(i)) === i; }
  function fds(i) { var s = data(i).getDay(); return s === 0 || s === 6; }
  function minutos(h) { var m = /^(\d{1,2}):(\d\d)$/.exec(h || ''); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; }
  function novoId(ap) { return (ap || 'x') + '-' + new Date().getTime().toString(36) + '-' + Math.random().toString(36).substr(2, 5); }

  // ---------- registros ----------
  function vazio(ap) { return { formato: FORMATO, aparelho: ap, registros: {} }; }
  function valido(a) { return !!(a && typeof a === 'object' && a.registros && typeof a.registros === 'object' && !(a.registros instanceof Array) && (a.formato || 0) <= FORMATO); }
  // vence o alt maior; empate: o nome do aparelho decide, para os dois lados chegarem ao mesmo resultado
  function maisNovo(a, b) { if (!a) return b; if (!b) return a; if (a.alt !== b.alt) return a.alt > b.alt ? a : b; return String(a.ap) >= String(b.ap) ? a : b; }
  // junta os arquivos de todos os aparelhos num só mapa id -> registro (com os apagados)
  function juntar(arquivos) {
    var r = {}, i, k, x;
    for (i = 0; i < arquivos.length; i++) {
      if (!valido(arquivos[i])) continue;
      for (k in arquivos[i].registros) if (arquivos[i].registros.hasOwnProperty(k)) { x = arquivos[i].registros[k]; if (x && x.id === k && typeof x.alt === 'number') r[k] = maisNovo(r[k], x); }
    }
    return r;
  }
  // grava no arquivo DESTE aparelho; o alt nunca volta para trás, mesmo com o relógio atrasado
  function guardar(meu, todos, reg, agora) {
    if (TIPOS.indexOf(reg.tipo) < 0) throw new Error('tipo desconhecido: ' + reg.tipo);
    var n = {}, k; for (k in reg) if (reg.hasOwnProperty(k)) n[k] = reg[k];
    if (!n.id) n.id = novoId(meu.aparelho);
    var antes = todos[n.id], t = agora || new Date().getTime();
    n.alt = antes && antes.alt >= t ? antes.alt + 1 : t; n.ap = meu.aparelho;
    if (!n.criado) n.criado = antes && antes.criado || t;
    meu.registros[n.id] = n; todos[n.id] = n;
    return n;
  }
  function apagar(meu, todos, id, agora) { var a = todos[id]; return a ? guardar(meu, todos, { id: id, tipo: a.tipo, criado: a.criado, apagado: 1 }, agora) : null; }
  function lista(todos, tipo, filtro) { var o = [], k, x; for (k in todos) if (todos.hasOwnProperty(k)) { x = todos[k]; if (!x.apagado && x.tipo === tipo && (!filtro || filtro(x))) o.push(x); } return o; }

  // matéria concluída e tudo que é dela (prova, trabalho, tarefa, aula e os eventos ev-mat-<código> e ev-prazo-<código>): fica guardado, mas fora do dia, do calendário e das listas
  function daConcluida(todos, x) {
    var c = x && (x.materia || (/^ev-(?:mat|prazo)-(\d+)/.exec(x.id || '') || [])[1]), m = c && (todos[c] || todos['mat-' + c]);
    return !!(m && !m.apagado && m.concluida);
  }
  // ---------- perfil de uso ----------
  // registro 'perfil' (tipo cfg): usa = { prof, acad, fin, sau, via, jogo, next }, 1 ou 0. Sem o registro, tudo ligado. Desligar só esconde: nada é apagado
  var PARTES = [['prof', 'Trabalho', 'Tarefas e agenda do trabalho'], ['acad', 'Estudos', 'Matérias, aulas, provas e trabalhos'], ['fin', 'Financeiro', 'Contas, gastos e compras'], ['sau', 'Saúde', 'Sono, passos, treinos e refeições'], ['via', 'Viagens', 'Viagens e férias'], ['jogo', 'Desafio', 'Economizar para comprar um produto'], ['next', 'Centrais do trabalho', 'Estebordo, Container, Cenário e ponto. Só para quem usa essas Centrais no computador']];
  var PARTE_DE = { materia: 'acad', aula: 'acad', prova: 'acad', questao: 'acad', simulado: 'acad', trabalho: 'acad', assunto: 'acad', conta: 'fin', gasto: 'fin', saude: 'sau', refeicao: 'sau', viagem: 'via', poupa: 'jogo' };
  function usa(todos, k) { var p = todos.perfil, u = p && !p.apagado && p.usa || {}; return u[k] !== 0 && (k !== 'next' || u.prof !== 0); }
  // as áreas ligadas, na ordem do dia; a pessoal existe sempre
  function areas(todos, semFin) { var o = [], l = ['prof', 'pess', 'acad', 'fin'], i; for (i = 0; i < l.length; i++) if (usa(todos, l[i]) && !(semFin && l[i] === 'fin')) o.push(l[i]); return o; }
  function opAreas(todos, antes) { var l = areas(todos), o = antes || [], i; for (i = 0; i < l.length; i++) o.push([l[i], AREAS[l[i]]]); return o; }
  // marcados = { prof: 1 }: todas as partes saem com 1 ou 0
  function novoPerfil(todos, marcados) { var a = todos.perfil, r = {}, u = {}, k, i; if (a && !a.apagado) for (k in a) if (a.hasOwnProperty(k)) r[k] = a[k]; for (i = 0; i < PARTES.length; i++) { k = PARTES[i][0]; u[k] = marcados[k] ? 1 : 0; } if (!u.prof) u.next = 0; r.id = 'perfil'; r.tipo = 'cfg'; r.usa = u; return r; }
  // pessoa nova: sem perfil e sem nada guardado
  function novato(todos) { var k, x; if (todos.perfil && !todos.perfil.apagado) return false; for (k in todos) if (todos.hasOwnProperty(k)) { x = todos[k]; if (x.tipo !== 'cfg' && !x.apagado) return false; } return true; }
  function visiveis(todos, tipo, filtro) { return lista(todos, tipo, function (x) { return (!filtro || filtro(x)) && usa(todos, PARTE_DE[x.tipo]) && usa(todos, x.area) && !daConcluida(todos, x); }); }

  // ---------- dia a dia ----------
  var CFG = { id: 'cfg', tipo: 'cfg', profDe: '07:00', profAte: '17:00', pessAte: '19:00', acadAte: '22:00', limiteFds: 480, tercaContainer: 1 };
  function cfg(todos) { var c = {}, k, s = todos.cfg || {}; for (k in CFG) c[k] = CFG[k]; for (k in s) c[k] = s[k]; return c; }
  // antes das 7h já é profissional (o dia que vai começar); depois das 22h é pessoal
  // com todos: a hora de uma área desligada no perfil vira pessoal
  function perfil(c, i, min, todos) { var r = fds(i) ? 'pess' : min < minutos(c.profAte) ? 'prof' : min < minutos(c.pessAte) ? 'pess' : min < minutos(c.acadAte) ? 'acad' : 'pess'; return todos && !usa(todos, r) ? 'pess' : r; }
  // as faixas do dia, [de, até, área]; vizinhas iguais viram uma só
  function faixas(c, todos) {
    var l = [[minutos(c.profDe), minutos(c.profAte), 'prof'], [minutos(c.profAte), minutos(c.pessAte), 'pess'], [minutos(c.pessAte), minutos(c.acadAte), 'acad']], o = [], i, a;
    for (i = 0; i < 3; i++) { a = usa(todos, l[i][2]) ? l[i][2] : 'pess'; if (o.length && o[o.length - 1][2] === a) o[o.length - 1][1] = l[i][1]; else o.push([l[i][0], l[i][1], a]); }
    return o;
  }
  function doDia(todos, i, area) { return visiveis(todos, 'tarefa', function (t) { return t.dia === i && (!area || t.area === area); }).sort(function (a, b) { return (a.hora || '99').localeCompare(b.hora || '99') || a.criado - b.criado; }); }
  function carga(todos, i) { var l = doDia(todos, i), s = 0, k; for (k = 0; k < l.length; k++) if (!l[k].feito && !l[k].espera) s += +l[k].min || 0; return s; }
  // faculdade: o dia mais livre do último fim de semana antes da entrega. Sem fim de semana no meio: hoje
  function sugerirDia(todos, hoje, vence, area) {
    if (vence < hoje) return hoje;
    if (area !== 'acad') return vence;
    var c = [], d = hoje, n = 0;
    while (d < vence && n++ < 400) { if (fds(d)) c.push(d); d = somaDias(d, 1); }
    if (!c.length) return hoje;
    c = c.slice(-2).sort(function (a, b) { return carga(todos, a) - carga(todos, b) || a.localeCompare(b); });
    return c[0];
  }
  function atrasadas(todos, hoje) { return visiveis(todos, 'tarefa', function (t) { return !t.feito && !t.espera && t.dia < hoje; }); }

  // ---------- arquivo dos widgets ----------
  // só o que os widgets do iPhone mostram, já sem o que está escondido. Vai para Dados\_widgets.json. Os registros saem sem id, para um app antigo não juntar com os dados
  var NO_WIDGET = { tarefa: 't area dia vence hora espera', evento: 't area dia ate hora', materia: 'nome dias', prova: 'materia assunto dia', trabalho: 't materia vence estado', conta: 't papel origem dia valor pago diaMes desde apagado', poupa: 'papel dia valor da', meta: 't valor guardado prioridade cartao' };
  function paraWidgets(todos, hoje) {
    var de = somaDias(hoje, -130), ate = somaDias(hoje, 210), ids = [], r = {}, k, x, n, c, i, j, tp;
    function entre(d, a, b) { return isoValido(d) && d >= a && d <= b; }
    function cabe(x) {
      if (x.tipo === 'tarefa') return !x.feito && (entre(x.dia, somaDias(hoje, -62), ate) || entre(x.vence, hoje, ate));
      if (x.tipo === 'evento') return isoValido(x.dia) && x.dia <= ate && (isoValido(x.ate) ? x.ate : x.dia) >= somaDias(hoje, -1);
      if (x.tipo === 'materia') return !x.concluida && x.dias instanceof Array;
      if (x.tipo === 'prova') return entre(x.dia, somaDias(hoje, -1), ate);
      if (x.tipo === 'trabalho') return entre(x.vence, somaDias(hoje, -1), ate);
      if (x.tipo === 'conta') return !!x.papel || entre(x.dia, de, ate);
      return true;
    }
    for (tp in NO_WIDGET) { c = visiveis(todos, tp, cabe); for (i = 0; i < c.length; i++) ids.push(c[i].id); }
    // o mês mudado ou apagado de uma conta que se repete: o apagado também conta
    if (usa(todos, 'fin')) for (k in todos) if (todos.hasOwnProperty(k) && /^cc-.+-\d{4}-\d\d$/.test(k) && k.slice(-7) >= de.substr(0, 7) && k.slice(-7) <= ate.substr(0, 7) && ids.indexOf(k) < 0) ids.push(k);
    ids.sort();
    for (i = 0; i < ids.length; i++) {
      x = todos[ids[i]]; n = { tipo: x.tipo }; c = NO_WIDGET[x.tipo].split(' ');
      for (j = 0; j < c.length; j++) if (x[c[j]] !== undefined && x[c[j]] !== null && x[c[j]] !== '') n[c[j]] = typeof x[c[j]] === 'string' ? x[c[j]].substr(0, 120) : x[c[j]];
      if (x.tipo === 'conta' && x.quem) n.quem = 'x';   // só se é de outra pessoa, nunca quem
      if (x.tipo === 'meta') n.criado = x.criado;
      r[ids[i]] = n;
    }
    r.cfg = { tipo: 'cfg', pessAte: cfg(todos).pessAte };
    x = todos.jogo; if (x && !x.apagado && usa(todos, 'jogo')) { n = []; for (i = 0; i < (x.assin || []).length; i++) n.push({ fica: x.assin[i].fica ? 1 : 0, desde: x.assin[i].desde, valor: x.assin[i].valor }); r.jogo = { tipo: x.tipo, meta: x.meta, assin: n }; }
    return JSON.stringify({ formato: FORMATO, widgets: 1, registros: r });
  }

  // ---------- questões ----------
  function textoCorrecao(itens) {
    var o = ['Corrija as respostas abaixo. Responda só com uma linha por questão, neste formato:', 'Q5: 8/10 - comentário curto', ''], i, x;
    for (i = 0; i < itens.length; i++) { x = itens[i]; o.push('Q' + x.n + ': ' + x.pergunta, 'O que se espera: ' + x.esperado, 'Minha resposta: ' + (x.resposta || '(em branco)'), ''); }
    return o.join('\n');
  }
  function lerCorrecao(t) {
    var o = {}, l = String(t || '').split(/\r?\n/), i, m;
    for (i = 0; i < l.length; i++) {
      m = l[i].replace(/[*_#>`]/g, '').replace(/^\s*[-•]\s*/, '').match(/^\s*Q(?:uest[ãa]o)?\s*(\d+)\s*[:.)-]?\s*(\d+(?:[.,]\d+)?)\s*\/\s*10\s*[-–—:.]*\s*(.*)$/i);
      if (m) o[+m[1]] = { nota: Math.min(10, parseFloat(m[2].replace(',', '.'))), texto: m[3].replace(/\s+$/, '') };
    }
    return o;
  }

  // ---------- matéria: assuntos, capítulos, questões e provas ----------
  function assuntosDe(todos, mat) { return lista(todos, 'assunto', function (a) { return a.materia === mat; }).sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0) || a.criado - b.criado; }); }
  // o painel da matéria; vale a última resposta de cada questão, e em branco conta como não feita
  // situação do assunto: falta (nada feito), melhorar (menos de 70% ou errado na prova), ok, andamento
  function painel(todos, mat) {
    var ult = {}, quando = {}, o = { itens: [], n: 0, certas: 0, erradas: 0, caps: 0, lidos: 0, faltam: [], errei: [], provas: [], media: null }, grupo = {}, i, j, q, s, v, nt, g, notas = [];
    var ass = assuntosDe(todos, mat), sims = lista(todos, 'simulado', function (x) { return !!x.fim; }).sort(function (a, b) { return a.fim - b.fim; });
    for (i = 0; i < sims.length; i++) for (j = 0; j < (sims[i].questoes || []).length; j++) {
      s = sims[i]; q = todos[s.questoes[j]]; if (!q || q.apagado || q.materia !== mat) continue;
      v = (s.resp || {})[q.id];
      if (q.a) { if (typeof v !== 'number') continue; ult[q.id] = v === q.c; } else { nt = (s.notas || {})[q.id]; if (!nt || !v) continue; ult[q.id] = nt.nota >= 7; }
      quando[q.id] = s.fim;
    }
    function novo(a) { var c = a.caps || [], l = 0, k; for (k = 0; k < c.length; k++) if ((a.lidos || {})[c[k].id]) l++; return { id: a.id, t: a.t, r: a.r, caps: c.length, lidos: l, n: 0, certas: 0, erradas: 0, ult: 0, faltam: [], errei: [] }; }
    for (i = 0; i < ass.length; i++) { g = grupo[ass[i].id] = novo(ass[i]); o.itens.push(g); o.caps += g.caps; o.lidos += g.lidos; }
    var qs = lista(todos, 'questao', function (x) { return x.materia === mat; }), solto = null;
    for (i = 0; i < qs.length; i++) {
      q = qs[i]; g = grupo[q.ass]; if (!g) { if (!solto) solto = novo({ id: '', t: 'Outras questões' }); g = solto; }
      g.n++; if (ult[q.id] === undefined) g.faltam.push(q.id); else { g.ult = Math.max(g.ult, quando[q.id]); if (ult[q.id]) g.certas++; else { g.erradas++; g.errei.push(q.id); } }
    }
    if (solto) o.itens.push(solto);
    o.provas = lista(todos, 'prova', function (p) { return p.materia === mat; }).sort(function (a, b) { return String(b.dia).localeCompare(String(a.dia)); });
    for (i = 0; i < o.provas.length; i++) if (typeof o.provas[i].nota === 'number') notas.push(o.provas[i].nota);
    if (notas.length) { v = 0; for (i = 0; i < notas.length; i++) v += notas[i]; o.media = Math.round(v / notas.length * 10) / 10; }
    var prontos = 0;
    for (i = 0; i < o.itens.length; i++) {
      g = o.itens[i]; g.feitas = g.certas + g.erradas; g.pct = g.feitas ? Math.round(g.certas / g.feitas * 100) : null; g.prova = '';
      for (j = 0; j < o.provas.length && !g.prova && g.id; j++) { s = o.provas[j]; v = (s.errados || []).indexOf(g.id) >= 0 ? 'errado' : (s.certos || []).indexOf(g.id) >= 0 ? 'certo' : ''; if (v) { g.prova = v; g.provaDia = s.dia; } }
      // errou na prova, mas estudou depois dela: vale o que fez por último
      v = g.prova === 'errado' && !(g.ult && iso(new Date(g.ult)) > g.provaDia);
      g.sit = v || (g.feitas && g.pct < 70) ? 'melhorar' : (g.n && g.feitas === g.n) || (g.prova === 'certo') ? 'ok' : g.feitas || g.lidos || g.prova ? 'andamento' : 'falta';
      if (g.id && g.sit === 'ok') prontos++;
      o.n += g.n; o.certas += g.certas; o.erradas += g.erradas; o.faltam = o.faltam.concat(g.faltam); o.errei = o.errei.concat(g.errei);
    }
    o.feitas = o.certas + o.erradas; o.pct = o.feitas ? Math.round(o.certas / o.feitas * 100) : null; o.prontos = prontos; o.pronta = ass.length > 0 && prontos === ass.length;
    return o;
  }
  var SITS = { ok: ['Tudo certo', 'ok'], melhorar: ['Precisa melhorar', 'err'], andamento: ['Em andamento', 'avi'], falta: ['Não feito', ''] };
  // no Drive: Academico/<matéria>/<categoria>
  var CATS = [['Aulas', ['aula', 'revisao']], ['Livros e artigos', ['livro', 'artigo']], ['Atividades', ['atividade', 'gabarito', 'planilha']], ['Provas', ['prova']], ['Trabalhos', ['trabalho']], ['Áudios e vídeos', ['audio', 'video']], ['Plano e apoio', ['plano', 'apoio']]];
  function pastaMat(nome, cat) { return 'Academico/' + (String(nome || '').replace(/\(conclu[íi]da\)/ig, ' ').replace(/[\\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/\.{2,}/g, '.').replace(/\s+/g, ' ').replace(/[. ]+$/, '').replace(/^\s+/, '') || 'Materia') + (cat ? '/' + cat : ''); }
  // categoria do arquivo: a pasta manda; sem ela, o tipo
  function catArq(a) { var p = String(a.pasta || '').split('/')[2], i; for (i = 0; i < CATS.length; i++) if (CATS[i][0] === p || (!p && CATS[i][1].indexOf(a.tp) >= 0)) return CATS[i][0]; return p && !isoValido(p) ? p : 'Aulas'; }
  function arqsMat(todos, m) { var raiz = pastaMat(m.nome) + '/'; return lista(todos, 'arquivo', function (a) { return a.materia ? a.materia === m.id : (a.pasta + '/').indexOf(raiz) === 0; }).sort(function (a, b) { return String(a.nome).localeCompare(String(b.nome)); }); }

  // ---------- saúde: texto que o Atalho do iPhone copia ----------
  // uma linha por dado: MGT1 / data=2027-02-22 / sono=410 / passos=7420 / exercicio=52 / bpm=62 (sono e exercício em minutos)
  function lerSaude(t) {
    var l = String(t || '').split(/\r?\n/), o = { tipo: 'saude' }, i, m, v, tem = false;
    if (!/^\s*MGT1\s*$/.test(l[0] || '')) return null;
    for (i = 1; i < l.length; i++) {
      m = /^\s*(data|sono|passos|exercicio|bpm)\s*=\s*(.*?)\s*$/.exec(l[i]); if (!m) continue;
      if (m[1] === 'data') { if (isoValido(m[2])) o.dia = m[2]; continue; }
      // 7.420 (ponto de milhar) e 61,5 (vírgula decimal)
      v = m[2].replace(/\s/g, ''); v = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(v) ? v.replace(/\./g, '').replace(',', '.') : v.replace(',', '.');
      if (v !== '' && !isNaN(+v) && +v >= 0) { o[m[1]] = Math.round(+v); tem = true; }
    }
    if (!o.dia || !tem) return null;
    o.id = 'saude-' + o.dia; return o;
  }

  // ---------- financeiro ----------
  function compra(f) {
    var livre = f.limite - f.usado, parcela = f.preco / Math.max(1, f.vezes || 1), sobra = f.ganho - f.fixo - f.guardar, falta = Math.max(0, f.preco - livre), meses = 0;
    if (f.preco > f.limite || (falta && !(f.volta > 0))) meses = -1; else if (falta) meses = Math.ceil(falta / f.volta);
    return { livre: livre, parcela: parcela, sobra: sobra, meses: meses, cabe: parcela <= sobra };
  }
  return { FORMATO: FORMATO, TIPOS: TIPOS, AREAS: AREAS, CFG: CFG, iso: iso, data: data, somaDias: somaDias, isoValido: isoValido, fds: fds, minutos: minutos, novoId: novoId, vazio: vazio, valido: valido, juntar: juntar, guardar: guardar, apagar: apagar, lista: lista, daConcluida: daConcluida, visiveis: visiveis, PARTES: PARTES, usa: usa, areas: areas, opAreas: opAreas, novoPerfil: novoPerfil, novato: novato, faixas: faixas, paraWidgets: paraWidgets, cfg: cfg, perfil: perfil, doDia: doDia, carga: carga, sugerirDia: sugerirDia, atrasadas: atrasadas, textoCorrecao: textoCorrecao, lerCorrecao: lerCorrecao, lerSaude: lerSaude, compra: compra, assuntosDe: assuntosDe, painel: painel, SITS: SITS, CATS: CATS, pastaMat: pastaMat, catArq: catArq, arqsMat: arqsMat };
})();
if (typeof module !== 'undefined') module.exports = Nucleo;
