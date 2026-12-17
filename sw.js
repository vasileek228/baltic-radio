/* BALTIC RADIO — service worker: делает сайт устанавливаемым и открывает его без сети.
   Кэширует только сам сайт (страница, манифест, иконки). Поток и статус Icecast идут
   с другого адреса и сюда не попадают — их браузер всегда берёт из сети. */
const CACHE = 'baltic-v1';   // поменяй номер, если изменишь список файлов ниже
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // страница: сначала сеть (чтобы обновления сайта приходили сразу), без сети — из кэша
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req)
      .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./', copy)); return res; })
      .catch(() => caches.match('./')));
    return;
  }
  // иконки и манифест: из кэша, если есть
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
