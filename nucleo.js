// Central Management - núcleo: o MESMO arquivo vai para o computador e para o celular (sem tela, sem rede, sem DOM)
// Regra dos dados em FORMATO-DADOS.md. Mudou aqui = rodar celular\montar.py e os testes.
var Nucleo = (function () {
  var FORMATO = 1;
  var TIPOS = ['tarefa', 'evento', 'materia', 'aula', 'prova', 'questao', 'simulado', 'trabalho', 'meta', 'gasto', 'conta', 'saude', 'refeicao', 'viagem', 'arquivo', 'pedido', 'poupa', 'cfg'];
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

  // ---------- dia a dia ----------
  var CFG = { id: 'cfg', tipo: 'cfg', profDe: '07:00', profAte: '17:00', pessAte: '19:00', acadAte: '22:00', limiteFds: 480, tercaContainer: 1 };
  function cfg(todos) { var c = {}, k, s = todos.cfg || {}; for (k in CFG) c[k] = CFG[k]; for (k in s) c[k] = s[k]; return c; }
  // antes das 7h já é profissional (o dia que vai começar); depois das 22h é pessoal
  function perfil(c, i, min) { if (fds(i)) return 'pess'; if (min < minutos(c.profAte)) return 'prof'; if (min < minutos(c.pessAte)) return 'pess'; return min < minutos(c.acadAte) ? 'acad' : 'pess'; }
  function doDia(todos, i, area) { return lista(todos, 'tarefa', function (t) { return t.dia === i && (!area || t.area === area); }).sort(function (a, b) { return (a.hora || '99').localeCompare(b.hora || '99') || a.criado - b.criado; }); }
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
  function atrasadas(todos, hoje) { return lista(todos, 'tarefa', function (t) { return !t.feito && !t.espera && t.dia < hoje; }); }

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
  return { FORMATO: FORMATO, TIPOS: TIPOS, AREAS: AREAS, CFG: CFG, iso: iso, data: data, somaDias: somaDias, isoValido: isoValido, fds: fds, minutos: minutos, novoId: novoId, vazio: vazio, valido: valido, juntar: juntar, guardar: guardar, apagar: apagar, lista: lista, cfg: cfg, perfil: perfil, doDia: doDia, carga: carga, sugerirDia: sugerirDia, atrasadas: atrasadas, textoCorrecao: textoCorrecao, lerCorrecao: lerCorrecao, lerSaude: lerSaude, compra: compra };
})();
if (typeof module !== 'undefined') module.exports = Nucleo;
