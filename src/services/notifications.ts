import { LocalNotifications } from '@capacitor/local-notifications';
import { isCapacitorAndroid, isCapacitorNative } from './platform';
import { CityPreset } from '../types/quran';
import { ReminderSettings } from '../data/newSections';
import { formatTime12h, getMuezzinForPrayer } from '../data/muezzins';
import {
  PrayerOffsets,
  applyPrayerOffsets,
  fetchPrayerTimesRangeByCity,
} from './prayerApi';

const PRAYER_SCHED_LABELS: Array<{
  key: keyof ReminderSettings['prayerAlerts'];
  labelKu: string;
}> = [
  { key: 'Fajr', labelKu: 'سپێدە' },
  { key: 'Dhuhr', labelKu: 'نیڤرۆ' },
  { key: 'Asr', labelKu: 'ئێڤار' },
  { key: 'Maghrib', labelKu: 'مەغرەب' },
  { key: 'Isha', labelKu: 'عەیشا' },
];

type TimestampTriggerCtor = new (timestamp: number) => unknown;

function getTimestampTriggerCtor(): TimestampTriggerCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { TimestampTrigger?: TimestampTriggerCtor };
  if (typeof w.TimestampTrigger !== 'function') return null;
  if (typeof Notification === 'undefined' || !('showTrigger' in Notification.prototype)) {
    return null;
  }
  return w.TimestampTrigger;
}

function buildLocalDate(dateISO: string, hhmm: string, minusMinutes = 0): Date | null {
  const [y, m, d] = dateISO.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return null;
  return new Date(y, m - 1, d, hh, mm - minusMinutes, 0, 0);
}

/**
 * Cross-platform mobile/PWA/APK notification dispatcher.
 * Uses Capacitor LocalNotifications on Android APK, ServiceWorkerRegistration.showNotification
 * on mobile browsers / iOS Home-Screen PWA, then falls back to `new Notification`.
 */
export async function showAppNotification(
  title: string,
  body: string,
  tag?: string
): Promise<boolean> {
  if (isCapacitorNative()) {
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
              ...(isCapacitorAndroid()
                ? { channelId: tag?.startsWith('adhan-') ? 'adhan_v2_silent' : 'quran_reminders_v2' }
                : {}),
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

  const isAdhan = Boolean(tag?.startsWith('adhan-'));
  const options: NotificationOptions & {
    renotify?: boolean;
    vibrate?: number[];
    requireInteraction?: boolean;
  } = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: tag || `quran-piroz-${Date.now()}`,
    renotify: true,
    silent: false,
    requireInteraction: isAdhan,
    vibrate: isAdhan ? [300, 120, 300, 120, 300] : [200, 100, 200],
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
      silent: false,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Schedules future OS-level prayer notifications on browsers/PWAs that support Notification Triggers
 * (`TimestampTrigger`), safely returning 0 on platforms where it is not supported (e.g. iOS Safari).
 */
export async function syncBrowserNotificationSchedules(params: {
  city: CityPreset;
  offsets: PrayerOffsets;
  autoAdhanEnabled: boolean;
  muezzinId: string;
  reminderSettings: ReminderSettings;
}): Promise<number> {
  if (isCapacitorNative()) return 0;
  const TriggerCtor = getTimestampTriggerCtor();
  if (!TriggerCtor) return 0;
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return 0;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return 0;

  try {
    const reg = (await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
    ])) as (ServiceWorkerRegistration & {
      getNotifications: (filter?: { includeTriggered?: boolean }) => Promise<Notification[]>;
    }) | null;
    if (!reg || typeof reg.showNotification !== 'function') return 0;

    if (typeof reg.getNotifications === 'function') {
      const existing = await reg.getNotifications({ includeTriggered: true }).catch(() => []);
      for (const n of existing) {
        if (n.tag && n.tag.startsWith('prayer-sched-')) {
          n.close();
        }
      }
    }

    if (!params.autoAdhanEnabled) return 0;

    const days = await fetchPrayerTimesRangeByCity(params.city, 3);
    const nowMs = Date.now();
    let count = 0;

    for (const day of days) {
      const adjusted = applyPrayerOffsets(day.timings, params.offsets);
      for (const p of PRAYER_SCHED_LABELS) {
        if (!params.reminderSettings.prayerAlerts[p.key]) continue;
        const hhmm = adjusted[p.key];
        const fireAt = buildLocalDate(day.dateISO, hhmm, 0);
        if (!fireAt || fireAt.getTime() <= nowMs + 5000) continue;

        const muezzin = getMuezzinForPrayer(p.key, params.muezzinId);
        const time12 = formatTime12h(hhmm);

        await reg.showNotification(`دەمێ بانگێ ${p.labelKu} هات`, {
          body: `${params.city.nameKu} (${time12}) · ب دەنگێ ${muezzin.nameKu}`,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: `prayer-sched-${day.dateISO}-${p.key}`,
          silent: false,
          requireInteraction: true,
          showTrigger: new TriggerCtor(fireAt.getTime()),
        } as NotificationOptions);
        count += 1;

        if (params.reminderSettings.prayerLeadMinutes > 0) {
          const leadAt = buildLocalDate(
            day.dateISO,
            hhmm,
            params.reminderSettings.prayerLeadMinutes
          );
          if (leadAt && leadAt.getTime() > nowMs + 5000) {
            await reg.showNotification(
              `پێش بانگێ ${p.labelKu} (${params.reminderSettings.prayerLeadMinutes} خۆلەک)`,
              {
                body: `${params.city.nameKu} · نڤێژ دێ ل دەمژمێر ${time12} هێت`,
                icon: '/pwa-192x192.png',
                badge: '/pwa-192x192.png',
                tag: `prayer-sched-lead-${day.dateISO}-${p.key}`,
                silent: false,
                showTrigger: new TriggerCtor(leadAt.getTime()),
              } as NotificationOptions
            );
            count += 1;
          }
        }
      }
    }

    return count;
  } catch {
    return 0;
  }
}

