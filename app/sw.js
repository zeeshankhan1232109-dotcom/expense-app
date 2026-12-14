/* Expense Tracker service worker (v2.11) */
const CACHE_NAME = 'expense-tracker-v7';
const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './app-icon.png'
];

// Ye hosts kabhi cache nahi hote (live data / API)
const NO_CACHE_HOST_SUFFIXES = ['.supabase.co', '.supabase.in'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      // Har file alag add hoti hai: ek fail ho to baqi precache phir bhi ho jati hain
      .then((cache) => Promise.all(APP_SHELL_ASSETS.map((url) => cache.add(url).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function putInCache(request, response) {
  const copy = response.clone();
  caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin && url.pathname.startsWith('/api/')) return;
  if (!sameOrigin && NO_CACHE_HOST_SUFFIXES.some((suffix) => url.hostname.endsWith(suffix))) return;

  // Page: pehle network (taake update foran mile), offline ho to cached index.html
  if (req.mode === 'navigate' || (sameOrigin && url.pathname.endsWith('.html'))) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) putInCache(req, res);
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then((cached) => cached || caches.match('./index.html') || caches.match('./'))
        )
    );
    return;
  }

  // Baqi sab (local files + CDN scripts/fonts): cache pehle, saath mein background update
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) putInCache(req, res);
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Expense Tracker',
    body: '',
    url: './index.html',
    icon: './app-icon.png',
    tag: 'expense-tracker-alert'
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = {
        ...payload,
        ...parsed,
        title: parsed.title || 'Expense Tracker',
        icon: parsed.icon || './app-icon.png',
        tag: parsed.tag || 'expense-tracker-alert'
      };
    }
  } catch (_) {
    if (event.data) payload.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon,
      tag: payload.tag,
      renotify: true,
      requireInteraction: false,
      data: { url: payload.url || './index.html' }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL(
    (event.notification && event.notification.data && event.notification.data.url) || './index.html',
    self.registration.scope
  ).href;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // App pehle se khuli ho to sirf samne lao (reload nahi: khula modal/likhi amount na udhe)
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      return clients.openWindow ? clients.openWindow(targetUrl) : undefined;
    })
  );
});
