/* Service Worker Web Push & Notification Click Handler */

self.addEventListener('push', (event) => {
  let payload = {
    title: 'قورئانا پیرۆز · دەمێ بانگی',
    body: 'دەمێ نڤێژێ هات.',
    tag: `adhan-push-${Date.now()}`,
    url: '/?tab=prayer',
    slotKey: '',
    prayerKey: '',
    prayerLabel: '',
    timeHHMM: '',
    muezzinName: '',
    muezzinId: '',
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        payload = { ...payload, ...parsed };
      }
    }
  } catch {
    try {
      const text = event.data ? event.data.text() : '';
      if (text) payload.body = text;
    } catch {
      // keep default payload
    }
  }

  const isAdhan = typeof payload.tag === 'string' && payload.tag.startsWith('adhan-');
  const options = {
    body: payload.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: payload.tag || `adhan-push-${Date.now()}`,
    renotify: true,
    silent: false,
    requireInteraction: isAdhan,
    vibrate: isAdhan ? [300, 120, 300, 120, 300] : [200, 100, 200],
    data: {
      url: payload.url || '/?tab=prayer',
      slotKey: payload.slotKey || '',
      prayerKey: payload.prayerKey || '',
      prayerLabel: payload.prayerLabel || '',
      timeHHMM: payload.timeHHMM || '',
      muezzinName: payload.muezzinName || '',
      muezzinId: payload.muezzinId || '',
    },
  };

  event.waitUntil(
    (async () => {
      await self.registration.showNotification(payload.title, options);
      try {
        const list = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        for (const client of list) {
          client.postMessage({
            type: 'PUSH_NOTIFICATION_RECEIVED',
            payload,
          });
        }
      } catch {
        // ignore client messaging errors
      }
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = (event.notification && event.notification.data) || {};
  const basePath =
    typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/?tab=prayer';
  let targetUrl = basePath;
  if (data.prayerLabel) {
    const sep = basePath.includes('?') ? '&' : '?';
    targetUrl = `${basePath}${sep}playAdhan=1&adhanPrayer=${encodeURIComponent(
      String(data.prayerLabel)
    )}&adhanMuezzin=${encodeURIComponent(String(data.muezzinId || ''))}&adhanTime=${encodeURIComponent(
      String(data.timeHHMM || '')
    )}`;
  }

  event.waitUntil(
    (async () => {
      const clientsList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of clientsList) {
        if ('focus' in client) {
          await client.focus();
          client.postMessage({
            type: 'PUSH_NOTIFICATION_CLICKED',
            payload: data,
          });
          return;
        }
      }

      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })()
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const clientsList = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        for (const client of clientsList) {
          client.postMessage({ type: 'PUSH_SUBSCRIPTION_CHANGED' });
        }
      } catch {
        // ignore
      }
    })()
  );
});
