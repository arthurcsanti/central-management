// guarda o app no aparelho para abrir sem internet. Os dados nunca passam por aqui.
const V = 'management-e724222a6d', A = ["./", "agenda.js", "app.css", "app.js", "config.js", "dados.js", "gemini.js", "icone-180.png", "icone-192.png", "jogo.js", "manifest.webmanifest", "nucleo.js", "nuvem.js", "pagar.js", "saude.js", "temas.js", "versao.js", "visual.js"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(A.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('management-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
