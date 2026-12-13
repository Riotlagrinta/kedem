const CACHE_NAME = 'kedem-shell-v5';
const SHELL_URLS = ['/', '/app', '/icon-192.png', '/apple-touch-icon.png', '/icon.svg', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS)).catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/downloads/') ||
    url.pathname.endsWith('.apk')
  ) {
    return;
  }

  // Navigations / pages HTML + données quotidiennes dynamiques (lectionnaire & thèmes) : Network-First
  // pour recevoir les mises à jour et rotations automatiquement avec repli hors-ligne.
  const isNetworkFirst =
    request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname === '/app' ||
    url.pathname === '/bible/lectionary.json' ||
    url.pathname === '/bible/themes.json';

  if (isNetworkFirst) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('/app') || caches.match('/'))),
    );
    return;
  }

  // Ressources statiques et livres bibliques JSON : Cache-First pour un chargement hors-ligne instantané.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(() => caches.match('/app') || caches.match('/'));
    }),
  );
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Kédem — Parole du jour',
    body: 'Prenez un instant de paix dans les Écritures.',
    url: '/app',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    Promise.all([
      self.registration
        .showNotification(payload.title, {
          body: payload.body,
          icon: '/icon-192.png',
          data: { url: payload.url },
        })
        .catch(() =>
          self.registration.showNotification(payload.title, {
            body: payload.body,
            data: { url: payload.url },
          }),
        ),
      self.clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then((clients) => {
          for (const client of clients) {
            client.postMessage({ type: 'KEDEM_PUSH_RECEIVED', payload });
          }
        })
        .catch(() => undefined),
    ]),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/app';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    }),
  );
});
