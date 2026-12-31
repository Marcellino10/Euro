// Offline support. Change the version number whenever you edit any file of the app.
const CACHE = 'euro-wallet-v12';
const ASSETS = ['./', 'index.html', 'style.css', 'app.js', 'config.js', 'vendor/jsQR.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser's short-term copy, so an update always stores the new files
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Serve from the phone first (works offline), refresh the saved copy in the background.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request, { cache: 'no-cache' }).then((res) => {
      if (res && res.ok) cache.put(e.request, res.clone());
      return res;
    }).catch(() => hit);
    return hit || fresh;
  }));
});

// Verse of the day sent from the admin page as a notification (works with the app closed).
// The message is { t: 'verse', id, text, ref }; with no readable message we still show a short note,
// because a push must always show a notification (iPhones turn notifications off otherwise).
self.addEventListener('push', (e) => {
  let d = null;
  try { d = e.data ? e.data.json() : null; } catch (err) { d = null; }
  const verse = d && d.t === 'verse' && d.text ? { id: Number(d.id) || Date.now(), text: String(d.text).slice(0, 500), ref: String(d.ref || '').slice(0, 80) } : null;
  const body = verse ? verse.text + (verse.ref ? '\n— ' + verse.ref : '') : 'وصلتلك آية جديدة، افتح التطبيق تقراها';
  e.waitUntil(Promise.all([
    self.registration.showNotification('📖 آية اليوم', {
      body: body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'verse', renotify: true,
      dir: 'rtl', lang: 'ar', data: { verse: verse }
    }),
    // An open app shows the new verse straight away
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((list) => list.forEach((c) => c.postMessage({ type: 'verse', verse: verse })))
  ]));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const verse = e.notification.data && e.notification.data.verse;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const c = list.find((w) => 'focus' in w);
    if (c) { c.postMessage({ type: 'verse', verse: verse }); return c.focus(); }
    return self.clients.openWindow('./');
  }));
});
