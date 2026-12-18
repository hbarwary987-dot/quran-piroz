import { ReminderSettings } from '../data/newSections';
import { PerPrayerMuezzins } from '../data/muezzins';
import { CityPreset } from '../types/quran';
import { isCapacitorAndroidApp } from './apkUpdate';
import { PrayerCalculationPrefs, PrayerOffsets } from './prayerApi';

export interface WebPushSyncPayload {
  city: CityPreset;
  offsets: PrayerOffsets;
  calcPrefs: PrayerCalculationPrefs;
  autoAdhanEnabled: boolean;
  muezzinId: string;
  prayerMuezzinMap: PerPrayerMuezzins;
  reminderSettings: ReminderSettings;
}

export interface WebPushStatus {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  subscribed: boolean;
  endpoint: string | null;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isWebPushSupported(): boolean {
  return (
    !isCapacitorAndroidApp() &&
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    typeof Notification !== 'undefined'
  );
}

async function getReadyRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
    ]);
    return reg;
  } catch {
    return null;
  }
}

async function fetchVapidPublicKey(): Promise<string | null> {
  try {
    const res = await fetch('/api/push/public-key', { cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as { publicKey?: string };
    return typeof json.publicKey === 'string' && json.publicKey.length > 20
      ? json.publicKey
      : null;
  } catch {
    return null;
  }
}

async function getOrCreatePushSubscription(
  reg: ServiceWorkerRegistration,
  publicKey: string
): Promise<PushSubscription | null> {
  try {
    const existing = await reg.pushManager.getSubscription();
    if (existing) return existing;
    return await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
    });
  } catch {
    // Retry once by clearing stale subscription if VAPID key rotated
    try {
      const stale = await reg.pushManager.getSubscription();
      if (stale) await stale.unsubscribe();
      return await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
      });
    } catch {
      return null;
    }
  }
}

async function sendSubscriptionToServer(
  subscription: PushSubscription,
  payload: WebPushSyncPayload
): Promise<boolean> {
  let timeZone = 'Asia/Baghdad';
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Baghdad';
  } catch {
    timeZone = 'Asia/Baghdad';
  }

  try {
    const res = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        city: {
          id: payload.city.id,
          nameKu: payload.city.nameKu,
          lat: payload.city.lat,
          lng: payload.city.lng,
        },
        offsets: payload.offsets,
        calcPrefs: payload.calcPrefs,
        timeZone,
        autoAdhanEnabled: payload.autoAdhanEnabled,
        muezzinId: payload.muezzinId,
        prayerMuezzinMap: payload.prayerMuezzinMap,
        reminderSettings: payload.reminderSettings,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getWebPushStatus(): Promise<WebPushStatus> {
  if (!isWebPushSupported()) {
    return {
      supported: false,
      permission: typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
      subscribed: false,
      endpoint: null,
    };
  }
  const permission = Notification.permission;
  if (permission !== 'granted') {
    return { supported: true, permission, subscribed: false, endpoint: null };
  }
  const reg = await getReadyRegistration();
  if (!reg) {
    return { supported: true, permission, subscribed: false, endpoint: null };
  }
  try {
    const sub = await reg.pushManager.getSubscription();
    return {
      supported: true,
      permission,
      subscribed: Boolean(sub),
      endpoint: sub?.endpoint ?? null,
    };
  } catch {
    return { supported: true, permission, subscribed: false, endpoint: null };
  }
}

export async function enableAndSubscribeWebPush(payload: WebPushSyncPayload): Promise<{
  ok: boolean;
  permission: NotificationPermission | 'unsupported';
  subscribed: boolean;
}> {
  if (!isWebPushSupported()) {
    return {
      ok: false,
      permission: typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
      subscribed: false,
    };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default') {
    try {
      permission = await Notification.requestPermission();
    } catch {
      permission = Notification.permission;
    }
  }

  if (permission !== 'granted') {
    window.dispatchEvent(new Event('web-push-updated'));
    return { ok: false, permission, subscribed: false };
  }

  const [reg, publicKey] = await Promise.all([
    getReadyRegistration(),
    fetchVapidPublicKey(),
  ]);
  if (!reg || !publicKey) {
    return { ok: false, permission, subscribed: false };
  }

  const sub = await getOrCreatePushSubscription(reg, publicKey);
  if (!sub) {
    return { ok: false, permission, subscribed: false };
  }

  const ok = await sendSubscriptionToServer(sub, payload);
  window.dispatchEvent(new Event('web-push-updated'));
  return { ok, permission, subscribed: ok };
}

export async function syncExistingWebPush(payload: WebPushSyncPayload): Promise<boolean> {
  if (!isWebPushSupported() || Notification.permission !== 'granted') return false;
  const [reg, publicKey] = await Promise.all([
    getReadyRegistration(),
    fetchVapidPublicKey(),
  ]);
  if (!reg || !publicKey) return false;
  const sub = await getOrCreatePushSubscription(reg, publicKey);
  if (!sub) return false;
  const ok = await sendSubscriptionToServer(sub, payload);
  if (ok) {
    window.dispatchEvent(new Event('web-push-updated'));
  }
  return ok;
}

export async function triggerWebPushTest(prayerLabel?: string): Promise<boolean> {
  if (!isWebPushSupported() || Notification.permission !== 'granted') return false;
  const reg = await getReadyRegistration();
  if (!reg) return false;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return false;

  try {
    const res = await fetch('/api/push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        endpoint: sub.endpoint,
        subscription: sub.toJSON(),
        prayerLabel,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
