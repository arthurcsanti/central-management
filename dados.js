// Central Management, celular: guarda tudo no próprio aparelho (IndexedDB) e junta com o que veio dos outros.
// Regra: a memória só muda depois que o aparelho confirmou a gravação.
var Banco = (function () {
  'use strict';
  var bd = null;
  function abrir() {
    return bd || (bd = new Promise(function (ok, no) {
      var r = indexedDB.open('CentralManagement', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('dados'); r.result.createObjectStore('arq'); };
      r.onsuccess = function () { r.result.onclose = function () { bd = null; }; ok(r.result); };
      r.onerror = function () { bd = null; no(r.error); };
    }));
  }
  // o iPhone às vezes derruba a ligação quando o app fica em segundo plano: abre de novo e tenta mais uma vez
  async function tx(modo, f, segunda) {
    try {
      var b = await abrir();
      return await new Promise(function (ok, no) {
        var t = b.transaction(['dados', 'arq'], modo), saida;
        t.oncomplete = function () { ok(saida); };
        t.onerror = t.onabort = function () { no(t.error || new Error('não gravou')); };
        f(t.objectStore('dados'), t.objectStore('arq'), function (v) { saida = v; }, t);
      });
    } catch (e) { if (segunda || (e && e.name === 'QuotaExceededError')) throw e; bd = null; return tx(modo, f, true); }
  }
  function pega(req, f) { req.onsuccess = function () { f(req.result); }; }
  return {
    ler: function (k) { return tx('readonly', function (d, a, dev) { pega(d.get(k), dev); }); },
    por: function (k, v) { return tx('readwrite', function (d) { d.put(v, k); }); },
    // lê, muda e grava o arquivo deste aparelho numa transação só: duas abas abertas não se atropelam
    meu: function (f) {
      return tx('readwrite', function (d, a, dev, t) {
        pega(d.get('meu'), function (m) { pega(d.get('meta'), function (mt) {
          var erro; try { dev({ r: f(m, mt), meu: m, meta: mt }); } catch (e) { erro = e; }
          if (erro) { dev({ erro: erro }); return; }
          d.put(m, 'meu'); d.put(mt, 'meta');
        }); });
      }).then(function (x) { if (x.erro) throw x.erro; return x; });
    },
    arqPor: function (k, v) { return tx('readwrite', function (d, a) { a.put(v, k); }); },
    arqLer: function (k) { return tx('readonly', function (d, a, dev) { pega(a.get(k), dev); }); },
    arqTirar: function (k) { return tx('readwrite', function (d, a) { a.delete(k); }); },
    arqChaves: function () { return tx('readonly', function (d, a, dev) { pega(a.getAllKeys(), dev); }); }
  };
})();

var Dados = (function () {
  'use strict';
  var meu, meta, outros = {}, todos = {}, novos = 0;
  function qual() { var u = navigator.userAgent || ''; return /iPhone|iPod/.test(u) ? 'iphone' : /iPad|Tablet/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'tablet' : /Android/.test(u) ? 'android' : 'notebook'; }
  function arquivos(m) { var l = [m || meu], k; for (k in outros) l.push(outros[k].arq); return l; }
  function refaz() { todos = Nucleo.juntar(arquivos()); }
  // algum aparelho já usa um formato mais novo que o deste app: ler pode, gravar não
  function velho() { for (var k in outros) if (outros[k].arq && outros[k].arq.formato > Nucleo.FORMATO) return true; return false; }
  function aceita(x) { if (x.meu) { meu = x.meu; meta = x.meta; refaz(); } return x.r; }
  return {
    iniciar: async function () {
      meta = await Banco.ler('meta'); meu = await Banco.ler('meu'); outros = await Banco.ler('outros') || {};
      if (!meta || !meu) {
        // o final sorteado garante um arquivo só deste aparelho, mesmo com dois iPhones ou depois de instalar de novo
        var ap = qual() + '-' + Math.random().toString(36).slice(2, 6);
        meta = { ap: ap, rev: 0, enviado: 0 }; meu = Nucleo.vazio(ap);
        await Banco.por('meu', meu); await Banco.por('meta', meta);
      }
      refaz();
    },
    todos: function () { return todos; }, meta: function () { return meta; }, velho: velho,
    pega: function (id) { var x = id && todos[id]; return x && !x.apagado ? x : null; },
    // l = registros inteiros ou funções que recebem o mapa atual e devolvem o registro (null = nada a mudar)
    gravar: async function (l) {
      if (velho()) throw new Error('Outro aparelho já usa uma versão mais nova. Feche e abra o app para atualizar.');
      return aceita(await Banco.meu(function (m, mt) {
        var t = Nucleo.juntar(arquivos(m)), r = l.map(function (x) { if (typeof x === 'function') x = x(t); return x ? Nucleo.guardar(m, t, x) : null; });
        if (r.some(Boolean)) mt.rev++;
        return r;
      }));
    },
    mudar: function (id, campos) { return Dados.gravar([Dados.com(id, campos)]).then(function (r) { return r[0]; }); },
    com: function (id, campos) { return function (t) { var a = t[id]; if (!a || a.apagado) return null; return Object.assign({}, a, typeof campos === 'function' ? campos(a) : campos); }; },
    apagar: function (id) { return Dados.gravar([function (t) { var a = t[id]; return a ? { id: id, tipo: a.tipo, criado: a.criado, apagado: 1 } : null; }]); },
    // o que não é registro: tema, conta, hora do último envio
    ajustar: async function (o) { return aceita(await Banco.meu(function (m, mt) { Object.assign(mt, typeof o === 'function' ? o(mt) : o); })); },
    foto: function () { return Banco.meu(function () { }).then(function (x) { aceita(x); return { meu: x.meu, rev: x.meta.rev }; }); },
    outros: function () { return outros; },
    receber: async function (n) { outros = n; refaz(); await Banco.por('outros', n); }
  };
})();
