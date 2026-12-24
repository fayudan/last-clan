// Last Clan — çevrimdışı önbellek.
// Kurulurken oyunun tamamı indirilir (yaklaşık 9 MB), böylece ilk açılıştan sonra uçak modunda da çalışır. Dosya listesi files.js'te, yayinla.sh yazar.
// Sayfa ve kod önce internetten denenir (güncel sürüm), olmazsa önbellekten açılır.
// Görseller ve müzik önce önbellekten verilir (anında, titremesiz), arkada internetten tazelenir.
importScripts("files.js");
const CACHE = "last-clan-v2";
// her dosyanın yalnızca en yeni ?v= sürümü saklanır; yazı tipi css'i opaque gelir, o da saklanır
const keep = (req, r) => caches.open(CACHE).then(c => c.delete(req, { ignoreSearch: !/googleapis/.test(req.url || req) }).then(() => c.put(req, r)));
const fresh = req => fetch(req).then(r => { if (r.ok || r.type === "opaque") keep(req, r.clone()); return r; });
const grab = f => fetch(f, { cache: "no-cache" }).then(r => { if (!r.ok) throw Error(f); return keep(f, r); });
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil((async () => {
    await Promise.all(CORE.map(grab));   // kod eksikse kurulum başarısız sayılır, sonraki açılışta yeniden denenir
    const left = [...MEDIA], c = await caches.open(CACHE);
    await Promise.all(Array.from({ length: 6 }, async () => { while (left.length) { const f = left.pop(); if (!await c.match(f)) await grab(f).catch(() => {}); } }));
  })());
});
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
const checked = new Set();
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const media = /\/(art|music|sfx)\//.test(new URL(e.request.url).pathname);
  if (media) {   // stale-while-revalidate, refreshing each file at most once while the worker runs
    const key = e.request.url.split("?")[0];
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
      if (!hit) return fresh(e.request);
      if (!checked.has(key)) { checked.add(key); e.waitUntil(fresh(e.request).catch(() => {})); }
      return hit;
    }));
    return;
  }
  e.respondWith(fresh(e.request).catch(() => caches.match(e.request, { ignoreSearch: !/googleapis/.test(e.request.url) }).then(r => r || (e.request.mode === "navigate" ? caches.match("index.html") : Response.error()))));
});
