import { LocalNotifications, LocalNotificationSchema } from '@capacitor/local-notifications';
import { MUEZZIN_LIST, formatTime12h, getMuezzinForPrayer } from '../data/muezzins';
import { ReminderSettings } from '../data/newSections';
import { CityPreset } from '../types/quran';
import {
  PrayerOffsets,
  applyPrayerOffsets,
  fetchPrayerTimesRangeByCity,
  shiftTimeHHMM,
} from './prayerApi';
import {
  isCapacitorAndroid,
  isCapacitorIOS,
  isCapacitorNative,
} from './platform';

const NATIVE_SCHEDULE_MIN_ID = 10000;
const NATIVE_SCHEDULE_MAX_ID = 29999;
const REMINDER_CHANNEL_ID = 'quran_reminders_v2';
const SILENT_ADHAN_CHANNEL_ID = 'adhan_v2_silent';

const CHANNELS_INITIALIZED_KEY = 'quran_native_channels_v2_ready';

export interface NativeNotificationDiagnostics {
  isNativeAndroid: boolean;
  notificationsPermission: 'granted' | 'denied' | 'prompt' | 'unknown';
  exactAlarmPermission: 'granted' | 'denied' | 'prompt' | 'unknown';
  scheduledCount: number;
}

const PRAYER_META: Array<{
  key: keyof ReminderSettings['prayerAlerts'];
  index: number;
  label: string;
}> = [
  { key: 'Fajr', index: 1, label: 'سپێدە' },
  { key: 'Dhuhr', index: 2, label: 'نیڤرۆ' },
  { key: 'Asr', index: 3, label: 'ئێڤار' },
  { key: 'Maghrib', index: 4, label: 'مەغرەب' },
  { key: 'Isha', index: 5, label: 'عەیشا' },
];

export function computePrayerNotificationId(
  dateISO: string,
  prayerKey: keyof ReminderSettings['prayerAlerts'],
  kind: 'adhan' | 'lead' = 'adhan'
): number {
  const numericDay = Number(dateISO.replace(/-/g, '')) % 1000; // 0..999
  const prayerIdx = PRAYER_META.find((p) => p.key === prayerKey)?.index ?? 1;
  const base = kind === 'adhan' ? 10000 : 20000;
  return base + numericDay * 10 + prayerIdx;
}

function buildDateFromISOAndHHMM(dateISO: string, hhmm: string): Date | null {
  const [y, m, d] = dateISO.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  if (
    !Number.isFinite(y) ||
    !Number.isFinite(m) ||
    !Number.isFinite(d) ||
    !Number.isFinite(hh) ||
    !Number.isFinite(mm)
  ) {
    return null;
  }
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

function subtractMinutes(date: Date, mins: number): Date {
  return new Date(date.getTime() - mins * 60 * 1000);
}

async function ensureAndroidChannels(): Promise<void> {
  if (!isCapacitorAndroid()) return;

  const uniqueAdhanChannels = new Map<string, { name: string; sound: string }>();
  for (const m of MUEZZIN_LIST) {
    if (!uniqueAdhanChannels.has(m.androidChannelId)) {
      uniqueAdhanChannels.set(m.androidChannelId, {
        name: `دەمێن بانگان · ${m.androidSound.replace('adhan_', '').replace('.mp3', '')}`,
        sound: m.androidSound,
      });
    }
  }

  for (const [id, info] of uniqueAdhanChannels.entries()) {
    try {
      await LocalNotifications.createChannel({
        id,
        name: info.name,
        description: 'ئاگادارکرن و دەنگێ بانگی ل پێنج دەمێن نڤێژان',
        sound: info.sound,
        importance: 5,
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#EFD077',
      });
    } catch {
      // ignore channel creation errors
    }
  }

  try {
    await LocalNotifications.createChannel({
      id: SILENT_ADHAN_CHANNEL_ID,
      name: 'ئاگادارکەرێن بێ دەنگ یێن بانگی',
      description: 'نیشاندانا دەمێ نڤێژێ بێی دەنگێ بانگی',
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#EFD077',
    });
  } catch {
    // ignore
  }

  try {
    await LocalNotifications.createChannel({
      id: REMINDER_CHANNEL_ID,
      name: 'بیریانینا زیکر و سوننەتان',
      description: 'زیکرێن سپێدە و ئێڤاری و سورەتا الکهف',
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#34D399',
    });
  } catch {
    // ignore
  }

  try {
    localStorage.setItem(CHANNELS_INITIALIZED_KEY, '1');
  } catch {
    // ignore
  }
}

export async function getNativeNotificationDiagnostics(): Promise<NativeNotificationDiagnostics> {
  if (!isCapacitorNative()) {
    const webPerm =
      typeof Notification !== 'undefined'
        ? (Notification.permission === 'default' ? 'prompt' : Notification.permission)
        : 'unknown';
    return {
      isNativeAndroid: false,
      notificationsPermission: webPerm as NativeNotificationDiagnostics['notificationsPermission'],
      exactAlarmPermission: 'unknown',
      scheduledCount: 0,
    };
  }

  const isIOS = isCapacitorIOS();
  try {
    const [perm, exact, pending] = await Promise.all([
      LocalNotifications.checkPermissions(),
      isIOS
        ? Promise.resolve({ exact_alarm: 'granted' as const })
        : LocalNotifications.checkExactNotificationSetting().catch(() => ({
            exact_alarm: 'unknown' as const,
          })),
      LocalNotifications.getPending().catch(() => ({ notifications: [] })),
    ]);

    const normalize = (v?: string): 'granted' | 'denied' | 'prompt' | 'unknown' => {
      if (v === 'granted') return 'granted';
      if (v === 'denied') return 'denied';
      if (v === 'prompt' || v === 'prompt-with-rationale') return 'prompt';
      return 'unknown';
    };

    const count = (pending.notifications ?? []).filter(
      (n) => n.id >= NATIVE_SCHEDULE_MIN_ID && n.id <= NATIVE_SCHEDULE_MAX_ID
    ).length;

    return {
      isNativeAndroid: true,
      notificationsPermission: normalize(perm.display),
      exactAlarmPermission: normalize(exact.exact_alarm),
      scheduledCount: count,
    };
  } catch {
    return {
      isNativeAndroid: true,
      notificationsPermission: 'unknown',
      exactAlarmPermission: 'unknown',
      scheduledCount: 0,
    };
  }
}

export async function requestNativeNotificationAndExactAlarmPermissions(
  openExactAlarmSettingsIfNeeded = true
): Promise<NativeNotificationDiagnostics> {
  if (!isCapacitorNative()) {
    return getNativeNotificationDiagnostics();
  }

  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      await LocalNotifications.requestPermissions();
    }
    if (openExactAlarmSettingsIfNeeded && isCapacitorAndroid()) {
      const exact = await LocalNotifications.checkExactNotificationSetting().catch(() => ({
        exact_alarm: 'granted',
      }));
      if (exact.exact_alarm !== 'granted') {
        await LocalNotifications.changeExactNotificationSetting().catch(() => null);
      }
    }
  } catch {
    // ignore permission flow failures
  }

  return getNativeNotificationDiagnostics();
}

export async function cancelNativeNotificationById(id: number): Promise<void> {
  if (!isCapacitorNative()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id }] });
  } catch {
    // ignore
  }
}

export async function syncNativePrayerAndReminderSchedules(params: {
  city: CityPreset;
  offsets: PrayerOffsets;
  autoAdhanEnabled: boolean;
  muezzinId: string;
  reminderSettings: ReminderSettings;
  promptPermissionsIfMissing?: boolean;
}): Promise<number> {
  if (!isCapacitorNative()) return 0;

  try {
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      if (!params.promptPermissionsIfMissing) return 0;
      perm = await LocalNotifications.requestPermissions();
      if (perm.display !== 'granted') return 0;
    }

    const isAndroid = isCapacitorAndroid();
    await ensureAndroidChannels();

    const exactStatus = isAndroid
      ? await LocalNotifications.checkExactNotificationSetting().catch(() => ({
          exact_alarm: 'denied',
        }))
      : { exact_alarm: 'granted' };
    const canUseExact = isAndroid && exactStatus.exact_alarm === 'granted';

    // Cancel previously scheduled prayer/reminder notifications in our ID range
    const pending = await LocalNotifications.getPending().catch(() => ({ notifications: [] }));
    const oldIds = (pending.notifications ?? [])
      .filter((n) => n.id >= NATIVE_SCHEDULE_MIN_ID && n.id <= NATIVE_SCHEDULE_MAX_ID)
      .map((n) => ({ id: n.id }));

    if (oldIds.length > 0) {
      await LocalNotifications.cancel({ notifications: oldIds }).catch(() => null);
    }

    const weekSchedule = await fetchPrayerTimesRangeByCity(params.city, 7);
    const nowMs = Date.now();
    const toSchedule: LocalNotificationSchema[] = [];

    for (let dayIdx = 0; dayIdx < weekSchedule.length; dayIdx++) {
      const day = weekSchedule[dayIdx];
      const adjusted = applyPrayerOffsets(day.timings, params.offsets);

      for (const p of PRAYER_META) {
        if (!params.reminderSettings.prayerAlerts[p.key]) continue;
        const hhmm = adjusted[p.key];
        const prayerDate = buildDateFromISOAndHHMM(day.dateISO, hhmm);
        if (!prayerDate) continue;
        const prayerMuezzin = getMuezzinForPrayer(p.key, params.muezzinId);

        if (prayerDate.getTime() > nowMs + 5000) {
          const timeLabel = formatTime12h(hhmm);
          toSchedule.push({
            id: computePrayerNotificationId(day.dateISO, p.key, 'adhan'),
            title: `دەمێ بانگێ ${p.label} هات`,
            body: `${params.city.nameKu} (${timeLabel}) · ${prayerMuezzin.nameKu}`,
            ...(isAndroid
              ? {
                  channelId: params.autoAdhanEnabled
                    ? prayerMuezzin.androidChannelId
                    : SILENT_ADHAN_CHANNEL_ID,
                  sound: params.autoAdhanEnabled ? prayerMuezzin.androidSound : undefined,
                  isExactNotification: canUseExact,
                }
              : {}),
            foreground: true,
            autoCancel: true,
            schedule: {
              at: prayerDate,
              allowWhileIdle: true,
            },
            extra: {
              type: 'adhan',
              dateISO: day.dateISO,
              prayerKey: p.key,
              prayerLabel: p.label,
              timeHHMM: hhmm,
              muezzinId: prayerMuezzin.id,
              actionTab: 'prayer',
            },
          });
        }

        if (params.reminderSettings.prayerLeadMinutes > 0) {
          const leadDate = subtractMinutes(prayerDate, params.reminderSettings.prayerLeadMinutes);
          if (leadDate.getTime() > nowMs + 5000) {
            toSchedule.push({
              id: computePrayerNotificationId(day.dateISO, p.key, 'lead'),
              title: `پێش بانگێ ${p.label} (${params.reminderSettings.prayerLeadMinutes} خولەک)`,
              body: `${params.city.nameKu} · نڤێژ دێ ل دەمژمێر ${formatTime12h(hhmm)} هێت`,
              ...(isAndroid
                ? {
                    channelId: REMINDER_CHANNEL_ID,
                    isExactNotification: canUseExact,
                  }
                : {}),
              foreground: true,
              autoCancel: true,
              schedule: {
                at: leadDate,
                allowWhileIdle: true,
              },
              extra: {
                type: 'reminder',
                actionTab: 'prayer',
              },
            });
          }
        }
      }

      const numericDay = Number(day.dateISO.replace(/-/g, '')) % 1000;

      // Morning Azkar
      if (params.reminderSettings.morningAzkarEnabled) {
        const morningHHMM =
          params.reminderSettings.azkarScheduleMode === 'prayer'
            ? shiftTimeHHMM(adjusted.Fajr, 15)
            : params.reminderSettings.morningAzkarTime;
        const morningDate = buildDateFromISOAndHHMM(day.dateISO, morningHHMM);
        if (morningDate && morningDate.getTime() > nowMs + 5000) {
          toSchedule.push({
            id: 25000 + numericDay * 3 + 1,
            title: 'دەمێ زیکرێن سپێدێ یە',
            body: 'زیکرێن سپێدێ بخوینە دا خودێ تە بپارێزیت و بەرەکەتێ بێخیتە ڕۆژا تە',
            ...(isAndroid
              ? {
                  channelId: REMINDER_CHANNEL_ID,
                  isExactNotification: canUseExact,
                }
              : {}),
            foreground: true,
            autoCancel: true,
            schedule: { at: morningDate, allowWhileIdle: true },
            extra: { type: 'reminder', actionTab: 'adhkar' },
          });
        }
      }

      // Evening Azkar
      if (params.reminderSettings.eveningAzkarEnabled) {
        const eveningHHMM =
          params.reminderSettings.azkarScheduleMode === 'prayer'
            ? shiftTimeHHMM(adjusted.Asr, 15)
            : params.reminderSettings.eveningAzkarTime;
        const eveningDate = buildDateFromISOAndHHMM(day.dateISO, eveningHHMM);
        if (eveningDate && eveningDate.getTime() > nowMs + 5000) {
          toSchedule.push({
            id: 25000 + numericDay * 3 + 2,
            title: 'دەمێ زیکرێن ئێڤارێ یە',
            body: 'دەمێ خاندنا زیکرێن ئێڤارێ هات، خودێ قەبوول بکەت',
            ...(isAndroid
              ? {
                  channelId: REMINDER_CHANNEL_ID,
                  isExactNotification: canUseExact,
                }
              : {}),
            foreground: true,
            autoCancel: true,
            schedule: { at: eveningDate, allowWhileIdle: true },
            extra: { type: 'reminder', actionTab: 'adhkar' },
          });
        }
      }

      // Friday Al-Kahf
      if (params.reminderSettings.fridayKahfEnabled && day.date.getDay() === 5) {
        const kahfDate = buildDateFromISOAndHHMM(day.dateISO, params.reminderSettings.fridayKahfTime);
        if (kahfDate && kahfDate.getTime() > nowMs + 5000) {
          toSchedule.push({
            id: 25000 + numericDay * 3 + 3,
            title: 'ئەڤرۆ ئەینی یە: سۆرەتا الکهف و سەلاواتان',
            body: 'سۆرەتا الکهف بخوینە و گەلەک سەلاواتان ل سەر پێغەمبەری (ﷺ) بدە',
            ...(isAndroid
              ? {
                  channelId: REMINDER_CHANNEL_ID,
                  isExactNotification: canUseExact,
                }
              : {}),
            foreground: true,
            autoCancel: true,
            schedule: { at: kahfDate, allowWhileIdle: true },
            extra: { type: 'reminder', actionTab: 'quran', surahNumber: 18 },
          });
        }
      }
    }

    if (toSchedule.length > 0) {
      await LocalNotifications.schedule({ notifications: toSchedule });
    }

    return toSchedule.length;
  } catch {
    return 0;
  }
}

export async function triggerNativeAdhanTestNotification(
  prayerLabel: string,
  muezzinId: string
): Promise<boolean> {
  if (!isCapacitorNative()) return false;
  try {
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      perm = await LocalNotifications.requestPermissions();
      if (perm.display !== 'granted') return false;
    }
    const isAndroid = isCapacitorAndroid();
    await ensureAndroidChannels();
    const exactStatus = isAndroid
      ? await LocalNotifications.checkExactNotificationSetting().catch(() => ({
          exact_alarm: 'denied',
        }))
      : { exact_alarm: 'granted' };
    const canUseExact = isAndroid && exactStatus.exact_alarm === 'granted';
    const muezzin = MUEZZIN_LIST.find((m) => m.id === muezzinId) ?? MUEZZIN_LIST[0];
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 29999,
          title: `تاقیکرنا بانگێ ${prayerLabel}`,
          body: `ب دەنگێ ${muezzin.nameKu}`,
          ...(isAndroid
            ? {
                channelId: muezzin.androidChannelId,
                sound: muezzin.androidSound,
                isExactNotification: canUseExact,
              }
            : {}),
          foreground: true,
          autoCancel: true,
          schedule: {
            at: new Date(Date.now() + 3000),
            allowWhileIdle: true,
          },
          extra: {
            type: 'adhan',
            prayerLabel,
            muezzinId: muezzin.id,
            actionTab: 'prayer',
          },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}
