// family-sw.js — уведомления семейного чата. Область: /panel/family-push/ (не пересекается с sw.js панели).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch (e) { data = { title: 'Семейный чат', body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'Семейный чат';
  const options = {
    body: data.body || 'Новое сообщение',
    tag: 'family-chat',
    renotify: true,
    data: { url: new URL('family.html', self.location.href).href },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || new URL('family.html', self.location.href).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.indexOf('family.html') !== -1 && 'focus' in c) return c.focus();
      }
      return self.clients.openWindow(url);
    })
  );
});
