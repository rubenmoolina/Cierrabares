// Service worker de Cierrabares.
// · Archivos con la versión en el nombre (/_expo/static/…) e iconos: se abren de la copia guardada, sin esperar a la red.
// · Todo lo demás (la página, el manifiesto, el catálogo extra): se pide a la red, pero si tarda más de 1,5 s
//   se abre la copia guardada y la red sigue en segundo plano para dejar lista la versión nueva.
// · Sin conexión: siempre la copia guardada.
const CACHE = 'cierrabares-v10';
const NET_WAIT_MS = 1500;

// Al instalarse deja guardados la página y su código, para que la segunda visita ya abra al instante.
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE);
        const page = await fetch('./', { cache: 'reload' });
        if (!page.ok) return;
        const html = await page.clone().text();
        await cache.put(new Request('./'), page);
        const files = [...new Set(html.match(/\/[^"' ]*\/_expo\/static\/[^"' ]+\.js/g) || [])];
        await Promise.all(files.map((f) => cache.add(f).catch(() => {})));
      } catch (e) {
        // Sin red al instalar: se guardará con el uso normal.
      }
    })().then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isStatic = (url) => /\/_expo\/static\//.test(url.pathname) || /\.(png|ico|woff2?|ttf)$/.test(url.pathname);

async function store(req, res) {
  const cache = await caches.open(CACHE);
  await cache.put(req, res);
  // Quita las versiones viejas del mismo archivo (index-<hash>.js) para que la copia no crezca con cada despliegue.
  const url = new URL(req.url);
  const m = url.pathname.match(/^(.*\/)([A-Za-z0-9_.]+?)-[0-9a-f]{16,}\.js$/);
  if (m) {
    for (const k of await cache.keys()) {
      const u = new URL(k.url);
      if (u.pathname !== url.pathname && u.pathname.startsWith(m[1] + m[2] + '-') && u.pathname.endsWith('.js')) await cache.delete(k);
    }
  }
}

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) store(req, res.clone());
  return res;
}

function networkWithTimeout(event, req) {
  const net = fetch(req).then((res) => {
    if (res.ok) store(req, res.clone());
    return res;
  });
  event.waitUntil(net.catch(() => {}));
  return caches.match(req).then((hit) => {
    if (!hit) return net.catch(() => caches.match('./index.html'));
    const wait = new Promise((resolve) => setTimeout(() => resolve(null), NET_WAIT_MS));
    return Promise.race([net.catch(() => null), wait]).then((res) => res || hit);
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(isStatic(url) ? cacheFirst(req) : networkWithTimeout(event, req));
});
