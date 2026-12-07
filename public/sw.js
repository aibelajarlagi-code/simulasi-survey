// Service worker Survey Floor (SPEC 9 ketahanan): tampilan aplikasi tetap bisa dibuka saat sinyal hilang.
// Data (/api) tidak pernah disimpan di sini; isian wawancara dicadangkan oleh aplikasi di perangkat.
const CACHE = 'survey-floor-app-v4';
const SHELL = ['/', '/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const put = (req, res) => {
  if (res.ok) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !fonts) return;
  if (url.pathname.startsWith('/api/')) return;

  // Screens: network first so a new deploy arrives at once; the cached app shell when offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => put('/', res))
        .catch(() => caches.match('/')),
    );
    return;
  }
  // Built files have content hashes in their names and never change: cache first.
  if (url.pathname.startsWith('/assets/') || fonts) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => put(req, res))));
    return;
  }
  e.respondWith(
    fetch(req)
      .then((res) => put(req, res))
      .catch(() => caches.match(req)),
  );
});
