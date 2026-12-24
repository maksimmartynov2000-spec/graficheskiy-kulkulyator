// Работа без интернета: хранит копию страницы и значков.
// Обычный запуск — сразу из копии (и тихо обновляем её из сети);
// проверка обновления (?upd=…) всегда идёт в сеть; скачивание новой версии (?v=…) — из сети в копию, запасной вариант — сама копия.
// Номер версии в копии только растёт: сеть доставки GitHub Pages может ещё несколько минут отдавать прежнюю страницу.
// Адрес github.io общий для всех приложений: удалять можно только свои прежние копии, с именем на OWN.
const OWN = 'graph-calc-';
const CACHE = OWN + 'v2';
const FILES = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all([c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))), fromNet(c)])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(OWN) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const ver = (html) => { const m = /name="app-build" content="(\d+)"/.exec(html); return m ? Number(m[1]) : 0; };
async function fromNet(cache) {
  const r = await fetch('./', { cache: 'no-store' });
  if (!r.ok) throw new Error('bad response');
  const hit = await cache.match('./');
  if (hit && ver(await hit.clone().text()) > ver(await r.clone().text())) return hit;
  await cache.put('./', r.clone());
  return r;
}
async function page(e, fresh) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match('./');
  if (hit && !fresh) {
    e.waitUntil(fromNet(cache).catch(() => {}));
    return hit;
  }
  try {
    return await fromNet(cache);
  } catch (err) {
    if (hit) return hit;
    throw err;
  }
}

// Значки или описание приложения с устройства стёрли (место кончилось, очистка данных) — докачиваем при открытии с интернетом.
// Саму страницу возвращает page(): без копии она берётся из сети и сразу сохраняется.
async function repair() {
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map(async (f) => {
    if (await cache.match(f)) return;
    const r = await fetch(new Request(f, { cache: 'reload' }));
    if (r.ok) await cache.put(f, r);
  }));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.searchParams.has('upd')) return;
  const scope = new URL('./', self.location.href).pathname;
  const isPage = req.mode === 'navigate' || url.pathname === scope || url.pathname === scope + 'index.html';
  if (isPage) {
    const answer = page(e, url.searchParams.has('v'));
    e.respondWith(answer);
    if (req.mode === 'navigate') e.waitUntil(answer.then(repair).catch(() => {}));   // открытие этого не ждёт
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => {
    if (r && r.ok && url.pathname.startsWith(scope)) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return r;
  })));
});
