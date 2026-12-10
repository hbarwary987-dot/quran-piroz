/**
 * Cross-platform mobile/PWA/APK notification dispatcher.
 * Uses ServiceWorkerRegistration.showNotification first (required on Android Chrome / PWA
 * where `new Notification(...)` throws `Illegal constructor`), then falls back to `new Notification`.
 */
export async function showAppNotification(
  title: string,
  body: string,
  tag?: string
): Promise<boolean> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return false;
  }

  const options: NotificationOptions & { renotify?: boolean; vibrate?: number[] } = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: tag || `quran-piroz-${Date.now()}`,
    renotify: true,
    vibrate: [200, 100, 200],
  };

  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
      ]);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // fall through to window Notification constructor
  }

  try {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag: options.tag,
    });
    return true;
  } catch {
    return false;
  }
}
