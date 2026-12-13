import { LocalNotifications } from '@capacitor/local-notifications';
import { isCapacitorAndroidApp } from './apkUpdate';

/**
 * Cross-platform mobile/PWA/APK notification dispatcher.
 * Uses Capacitor LocalNotifications on Android APK, ServiceWorkerRegistration.showNotification
 * on Android Chrome / PWA, then falls back to `new Notification`.
 */
export async function showAppNotification(
  title: string,
  body: string,
  tag?: string
): Promise<boolean> {
  if (isCapacitorAndroidApp()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'granted') {
        const id =
          30000 +
          (Math.abs(
            Array.from(tag || title).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7)
          ) %
            9000);
        await LocalNotifications.schedule({
          notifications: [
            {
              id,
              title,
              body,
              channelId: tag?.startsWith('adhan-') ? 'adhan_v2_silent' : 'quran_reminders_v2',
              foreground: true,
              autoCancel: true,
            },
          ],
        });
        return true;
      }
    } catch {
      // fall through to web notification APIs
    }
  }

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
