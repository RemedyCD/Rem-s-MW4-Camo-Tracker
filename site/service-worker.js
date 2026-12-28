const PAGE_CACHE = 'mw4-page-__PAGE_VERSION__';
const PICTURE_CACHE = 'mw4-pictures-__PICTURE_VERSION__';
const PAGE_FILES = __PAGE_FILES__;
const PICTURES = __PICTURES__;

addEventListener('install', event => {
  skipWaiting();
  event.waitUntil(caches.open(PAGE_CACHE).then(cache => cache.addAll(PAGE_FILES.map(file => new Request(file, { cache: 'reload' })))));
});

addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('mw4-') && name !== PAGE_CACHE && name !== PICTURE_CACHE) await caches.delete(name);
    }
    await clients.claim();
  })());
});

async function answer(request) {
  const cache = await caches.open(new URL(request.url).pathname.includes('/pics/') ? PICTURE_CACHE : PAGE_CACHE);
  const kept = await cache.match(request, { ignoreSearch: true });
  if (kept) return kept;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

addEventListener('fetch', event => {
  if (event.request.method === 'GET' && event.request.url.startsWith(registration.scope)) event.respondWith(answer(event.request));
});

addEventListener('message', event => {
  if (event.data !== 'keep-all-pictures') return;
  event.waitUntil((async () => {
    const cache = await caches.open(PICTURE_CACHE);
    for (const picture of PICTURES) if (!await cache.match(picture)) await cache.add(picture).catch(() => {});
  })());
});
