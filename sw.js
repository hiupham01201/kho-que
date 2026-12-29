// Lưu app để chạy offline. Đổi CACHE khi cập nhật code hoặc dữ liệu.
// Ảnh và font nằm ở cache riêng (IMG), không tải lại mỗi lần cập nhật.
const CACHE = 'kho-que-v12';
const IMG = 'kho-que-img';
const CORE = ['./', 'index.html', 'app.js', 'gieo.js', 'ghichu.js', 'battu.js', 'data/tarot-trai-bai.json', 'style.css', 'fonts.css', 'manifest.json', 'icon-192.png', 'icon-512.png',
  'data/version.json', 'data/kinh-dich.json', 'data/tarot.json', 'data/xam-quan-am.json', 'data/xam-quan-thanh.json'];

self.addEventListener('install', e => {
  // chỉ chờ phần code + dữ liệu chữ, rồi kích hoạt ngay để bản mới có hiệu lực nhanh
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k !== IMG) await caches.delete(k);
    await self.clients.claim();
  })());
  // tải dần ảnh và font còn thiếu ở chế độ nền
  (async () => {
    try {
      const c = await caches.open(IMG);
      const list = await (await fetch('assets.json', { cache: 'no-store' })).json();
      for (const u of list) if (!(await c.match(u))) { try { await c.add(u); } catch (_) {} }
    } catch (_) {}
  })();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.pathname.includes('/images/') || url.pathname.includes('/fonts/')) { // ảnh, font: lấy từ máy trước
    e.respondWith(caches.open(IMG).then(async c => {
      const r = await c.match(e.request);
      if (r) return r;
      const n = await fetch(e.request);
      if (n.ok) c.put(e.request, n.clone());
      return n;
    }));
    return;
  }
  // code và dữ liệu: lấy bản mới khi có mạng, mất mạng thì dùng bản đã lưu
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
