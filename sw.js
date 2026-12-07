// خزنتي — service worker: بيخزّن الصفحة عشان تشتغل بدون إنترنت
const C = 'vault-v2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// آخر صفحة HTML محفوظة (للاحتياط لما يفشل الطلب وما نلاقي تطابق دقيق)
async function anyPage() {
  const c = await caches.open(C);
  const keys = await c.keys();
  const k = keys.find(r => {
    const p = new URL(r.url).pathname;
    return /\.html?$/i.test(p) || p.endsWith('/');
  });
  return k ? c.match(k) : undefined;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    const net = fetch(req)
      .then(res => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(C).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => hit || (req.mode === 'navigate' ? await anyPage() : undefined) || Response.error());
    return hit || net;
  })());
});
