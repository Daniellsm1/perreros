// Service worker: red primero con caché de respaldo sin conexión + avisos (Web Push) del llamado de grupos.
const CACHE = 'perreros-v3'; // subir al cambiar íconos o recursos fijos
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/'])));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('/')))
  );
});

// Aviso «Grupo N: es su turno» enviado por la función de Supabase «llamar-grupo».
self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = { title: 'K-9', body: e.data ? e.data.text() : '' };
  }
  e.waitUntil(
    Promise.all([
      self.registration.showNotification(d.title || 'K-9', {
        body: d.body || '',
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: d.tag || 'k9-llamado',
        renotify: true,
        vibrate: [200, 100, 200],
        data: { url: d.url || '/trabajo' },
      }),
      // Las pantallas abiertas recargan el orden para resaltar el grupo en turno.
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => cs.forEach((c) => c.postMessage({ tipo: 'llamado' }))),
    ])
  );
});

// Al tocar el aviso: abre (o enfoca) la app en la pantalla Trabajo.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/trabajo', self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
      const abierta = cs.find((c) => c.url.startsWith(self.location.origin));
      if (abierta) return abierta.navigate(url).then((c) => (c || abierta).focus()).catch(() => abierta.focus());
      return self.clients.openWindow(url);
    })
  );
});
