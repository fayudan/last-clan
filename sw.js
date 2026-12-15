// Last Clan — çevrimdışı önbellek.
// Sayfa ve kod önce internetten denenir (güncel sürüm), olmazsa önbellekten açılır.
// Görseller ve müzik önce önbellekten verilir (anında, titremesiz), arkada internetten tazelenir.
const CACHE = "last-clan-v2";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
const checked = new Set();
// her dosyanın yalnızca en yeni ?v= sürümü saklanır
const fresh = req => fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.delete(req, { ignoreSearch: true }).then(() => c.put(req, copy))); } return r; });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const media = /\/(art|music)\//.test(new URL(e.request.url).pathname);
  if (media) {   // stale-while-revalidate, refreshing each file at most once while the worker runs
    const key = e.request.url.split("?")[0];
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
      if (!hit) return fresh(e.request);
      if (!checked.has(key)) { checked.add(key); e.waitUntil(fresh(e.request).catch(() => {})); }
      return hit;
    }));
    return;
  }
  e.respondWith(fresh(e.request).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
