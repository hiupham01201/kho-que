// Lưu toàn bộ app để chạy offline. Đổi CACHE khi cập nhật code hoặc dữ liệu.
const CACHE = 'kho-que-v6';
const CORE = ['./', 'index.html', 'app.js', 'gieo.js', 'ghichu.js', 'data/tarot-trai-bai.json', 'style.css', 'fonts.css', 'manifest.json', 'icon-192.png', 'icon-512.png',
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
  const url = new URL(e.request.url);
  if (url.pathname.includes('/images/')) { // ảnh: lấy từ máy trước
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
    return;
  }
  // code và dữ liệu: lấy bản mới khi có mạng, mất mạng thì dùng bản đã lưu
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
