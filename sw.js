// Lưu toàn bộ app để chạy offline. Đổi CACHE khi cập nhật code hoặc dữ liệu.
const CACHE = 'kho-que-v2';
const CORE = ['./', 'index.html', 'app.js', 'gieo.js', 'data/tarot-trai-bai.json', 'style.css', 'manifest.json', 'icon-192.png', 'icon-512.png',
  'data/version.json', 'data/kinh-dich.json', 'data/tarot.json', 'data/xam-quan-am.json', 'data/xam-quan-thanh.json'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE);
    const list = await (await fetch('assets.json')).json();
    for (const u of list) { try { await c.add(u); } catch (_) {} }
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
