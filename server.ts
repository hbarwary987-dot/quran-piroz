import 'dotenv/config';
import compression from 'compression';
import express from 'express';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import * as webpush from 'web-push';

interface PushSubscriptionData {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
}

interface PrayerOffsets {
  Fajr: number;
  Dhuhr: number;
  Asr: number;
  Maghrib: number;
  Isha: number;
}

interface PrayerAlertsMap {
  Fajr: boolean;
  Dhuhr: boolean;
  Asr: boolean;
  Maghrib: boolean;
  Isha: boolean;
}

interface ReminderPrefs {
  prayerAlerts: PrayerAlertsMap;
  prayerLeadMinutes: number;
  azkarScheduleMode: 'prayer' | 'custom';
  morningAzkarEnabled: boolean;
  morningAzkarTime: string;
  eveningAzkarEnabled: boolean;
  eveningAzkarTime: string;
  fridayKahfEnabled: boolean;
  fridayKahfTime: string;
}

interface CityData {
  id: string;
  nameKu: string;
  lat: number;
  lng: number;
}

interface SubscriberRecord {
  endpoint: string;
  subscription: PushSubscriptionData;
  city: CityData;
  offsets: PrayerOffsets;
  calcMethod: number;
  calcSchool: 0 | 1;
  timeZone: string;
  autoAdhanEnabled: boolean;
  muezzinId: string;
  prayerMuezzinMap: Record<string, string>;
  reminderSettings: ReminderPrefs;
  updatedAt: number;
  lastSentSlots: Record<string, number>;
}

interface DailyTimings {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const VAPID_FILE = path.join(DATA_DIR, 'vapid-keys.json');
const SUBS_FILE = path.join(DATA_DIR, 'push-subscriptions.json');

const MUEZZIN_NAMES: Record<string, string> = {
  'ahmad-alnufais': 'ئەحمەد ئەلنەفیس (أحمد النفيس)',
  alafasy: 'میشاری ڕاشد ئەلعەفاسی',
  makkah: 'بانگێ مەککەیا پیرۆز (شێخ عەلی مەللا)',
  madinah: 'بانگێ مەدینەیا منەوەرە (عەبدولمەجید ئەلسورەیحی)',
  abdulbasit: 'شێخ عەبدولباست عەبدوسەمەد',
  qatami: 'شێخ ناصر القطامي',
  sobhi: 'إسلام صبحي',
  deghreri: 'شێخ حمد الدغريري',
  'fajr-alafasy': 'بانگێ سپێدێ: میشاری ئەلعەفاسی',
  'fajr-makkah': 'بانگێ سپێدێ: مەککەیا پیرۆز',
  'fajr-madinah': 'بانگێ سپێدێ: مەدینەیا منەوەرە',
  'fajr-qatami': 'بانگێ سپێدێ: ناصر القطامي',
  'fajr-salimi': 'بانگێ سپێدێ: منصور السالمي',
  'fajr-abdulbasit': 'بانگێ سپێدێ: عەبدولباست عەبدوسەمەد',
  'fajr-yamani': 'بانگێ سپێدێ: وديع اليمني',
  // Legacy IDs kept for existing subscribers
  'mishary-afasy': 'میشاری ڕاشد ئەلعەفاسی',
  'makkah-ali-mulla': 'علي أحمد ملا (مەککە)',
  'madinah-essam-bukhari': 'عصام بخاري (مەدینە)',
  'nasser-alqatami': 'ناصر القطامي',
  'yasser-aldosari': 'ياسر الدوسري',
  'abdulbasit-adham': 'شێخ عەبدولباست عەبدوسەمەد',
  'islam-sobhi': 'إسلام صبحي',
  'kurdish-zakho': 'بانگێ زاخۆ / بادینی',
  'fajr-afasy': 'بانگێ سپێدێ (العفاسي)',
};

const PRAYER_ITEMS: Array<{ key: keyof PrayerAlertsMap; labelKu: string }> = [
  { key: 'Fajr', labelKu: 'سپێدە' },
  { key: 'Dhuhr', labelKu: 'نیڤرۆ' },
  { key: 'Asr', labelKu: 'ئێڤار' },
  { key: 'Maghrib', labelKu: 'مەغرەب' },
  { key: 'Isha', labelKu: 'عەیشا' },
];

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function atomicWriteJson(filePath: string, data: unknown): void {
  ensureDataDir();
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

function loadOrCreateVapidKeys(): { publicKey: string; privateKey: string; subject: string } {
  const envPub = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPriv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = (process.env.VAPID_SUBJECT || 'mailto:quranapiroz.app@gmail.com').trim();

  if (envPub && envPriv) {
    return { publicKey: envPub, privateKey: envPriv, subject };
  }

  try {
    if (fs.existsSync(VAPID_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf-8')) as {
        publicKey?: string;
        privateKey?: string;
      };
      if (parsed.publicKey && parsed.privateKey) {
        return { publicKey: parsed.publicKey, privateKey: parsed.privateKey, subject };
      }
    }
  } catch {
    // regenerate if corrupt
  }

  const generated = webpush.generateVAPIDKeys();
  atomicWriteJson(VAPID_FILE, generated);
  return { publicKey: generated.publicKey, privateKey: generated.privateKey, subject };
}

function loadSubscriptions(): Map<string, SubscriberRecord> {
  const map = new Map<string, SubscriberRecord>();
  try {
    if (!fs.existsSync(SUBS_FILE)) return map;
    const list = JSON.parse(fs.readFileSync(SUBS_FILE, 'utf-8'));
    if (Array.isArray(list)) {
      for (const item of list) {
        if (item && typeof item.endpoint === 'string' && item.subscription?.keys?.p256dh) {
          map.set(item.endpoint, item as SubscriberRecord);
        }
      }
    }
  } catch {
    // start empty if unreadable
  }
  return map;
}

function saveSubscriptions(map: Map<string, SubscriberRecord>): void {
  atomicWriteJson(SUBS_FILE, Array.from(map.values()));
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    return true;
  }
  const ipVer = net.isIP(host);
  if (ipVer === 4) {
    const parts = host.split('.').map(Number);
    if (parts[0] === 127 || parts[0] === 10 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  } else if (ipVer === 6) {
    if (host === '::1' || host === '::' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80')) {
      return true;
    }
  }
  return false;
}

function validatePushEndpoint(endpoint: unknown): string | null {
  if (typeof endpoint !== 'string') return null;
  const trimmed = endpoint.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (isPrivateOrLoopbackHost(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function validateSubscription(raw: unknown): PushSubscriptionData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as {
    endpoint?: unknown;
    expirationTime?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  const endpoint = validatePushEndpoint(obj.endpoint);
  if (!endpoint) return null;
  const p256dh = typeof obj.keys?.p256dh === 'string' ? obj.keys.p256dh.trim() : '';
  const auth = typeof obj.keys?.auth === 'string' ? obj.keys.auth.trim() : '';
  if (!p256dh || !auth || p256dh.length > 512 || auth.length > 256) return null;
  return {
    endpoint,
    expirationTime: typeof obj.expirationTime === 'number' ? obj.expirationTime : null,
    keys: { p256dh, auth },
  };
}

function sanitizeTimeZone(raw: unknown): string {
  if (typeof raw === 'string' && raw.trim().length > 0 && raw.trim().length <= 64) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: raw.trim() });
      return raw.trim();
    } catch {
      // fall through
    }
  }
  return 'Asia/Baghdad';
}

function sanitizeHHMM(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && /^\d{2}:\d{2}$/.test(raw.trim())) {
    const [h, m] = raw.trim().split(':').map(Number);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) return raw.trim();
  }
  return fallback;
}

const KURDISTAN_METHOD_ID = 100;

let kurdistanServerTimetable: Record<string, Record<string, string>> = {};
try {
  const ktPath = path.join(process.cwd(), 'public', 'data', 'kurdistan_prayer_times.json');
  if (fs.existsSync(ktPath)) {
    const parsed = JSON.parse(fs.readFileSync(ktPath, 'utf8')) as {
      cities?: Record<string, Record<string, string>>;
    };
    if (parsed.cities && typeof parsed.cities === 'object') {
      kurdistanServerTimetable = parsed.cities;
    }
  }
} catch {
  kurdistanServerTimetable = {};
}

function getKurdistanServerTimings(
  cityId: string,
  month: number,
  day: number
): DailyTimings | null {
  const mmdd = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const packed = kurdistanServerTimetable[cityId]?.[mmdd];
  if (!packed) return null;
  const parts = packed.split(',');
  if (parts.length < 6) return null;
  return {
    Fajr: parts[0],
    Sunrise: parts[1],
    Dhuhr: parts[2],
    Asr: parts[3],
    Maghrib: parts[4],
    Isha: parts[5],
  };
}

const DEFAULT_DUHOK_OFFSETS: PrayerOffsets = {
  Fajr: -4,
  Dhuhr: 8,
  Asr: 8,
  Maghrib: 5,
  Isha: -3,
};

function clampOffset(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(-60, Math.min(60, Math.round(n))) : fallback;
}

function sanitizeSubscriberPayload(
  body: unknown,
  existing?: SubscriberRecord
): SubscriberRecord | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const subscription = validateSubscription(b.subscription);
  if (!subscription) return null;

  const rawCity = (b.city && typeof b.city === 'object' ? b.city : {}) as Record<string, unknown>;
  const lat = Number(rawCity.lat);
  const lng = Number(rawCity.lng);
  const city: CityData = {
    id: typeof rawCity.id === 'string' ? rawCity.id.slice(0, 48) : 'duhok',
    nameKu:
      typeof rawCity.nameKu === 'string' && rawCity.nameKu.trim()
        ? rawCity.nameKu.trim().slice(0, 64)
        : 'دهۆک',
    lat: Number.isFinite(lat) && lat >= -90 && lat <= 90 ? lat : 36.8669,
    lng: Number.isFinite(lng) && lng >= -180 && lng <= 180 ? lng : 42.9503,
  };

  const rawCalc = (b.calcPrefs && typeof b.calcPrefs === 'object' ? b.calcPrefs : {}) as Record<
    string,
    unknown
  >;
  const methodNum = Number(rawCalc.method);
  const calcMethod =
    methodNum === KURDISTAN_METHOD_ID ||
    (Number.isInteger(methodNum) && methodNum >= 0 && methodNum <= 23)
      ? methodNum
      : KURDISTAN_METHOD_ID;
  const calcSchool: 0 | 1 = rawCalc.school === 1 ? 1 : 0;

  const rawOffsets = (b.offsets && typeof b.offsets === 'object' ? b.offsets : {}) as Record<
    string,
    unknown
  >;
  const fallbackOffsets: PrayerOffsets =
    city.id === 'duhok' && calcMethod !== KURDISTAN_METHOD_ID
      ? DEFAULT_DUHOK_OFFSETS
      : { Fajr: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 };
  const offsets: PrayerOffsets = {
    Fajr: clampOffset(rawOffsets.Fajr, fallbackOffsets.Fajr),
    Dhuhr: clampOffset(rawOffsets.Dhuhr, fallbackOffsets.Dhuhr),
    Asr: clampOffset(rawOffsets.Asr, fallbackOffsets.Asr),
    Maghrib: clampOffset(rawOffsets.Maghrib, fallbackOffsets.Maghrib),
    Isha: clampOffset(rawOffsets.Isha, fallbackOffsets.Isha),
  };

  const rawRem = (
    b.reminderSettings && typeof b.reminderSettings === 'object' ? b.reminderSettings : {}
  ) as Record<string, unknown>;
  const rawAlerts = (
    rawRem.prayerAlerts && typeof rawRem.prayerAlerts === 'object' ? rawRem.prayerAlerts : {}
  ) as Record<string, unknown>;

  const leadRaw = Number(rawRem.prayerLeadMinutes);
  const reminderSettings: ReminderPrefs = {
    prayerAlerts: {
      Fajr: rawAlerts.Fajr !== false,
      Dhuhr: rawAlerts.Dhuhr !== false,
      Asr: rawAlerts.Asr !== false,
      Maghrib: rawAlerts.Maghrib !== false,
      Isha: rawAlerts.Isha !== false,
    },
    prayerLeadMinutes: leadRaw === 5 || leadRaw === 10 ? leadRaw : 0,
    azkarScheduleMode: rawRem.azkarScheduleMode === 'custom' ? 'custom' : 'prayer',
    morningAzkarEnabled: rawRem.morningAzkarEnabled !== false,
    morningAzkarTime: sanitizeHHMM(rawRem.morningAzkarTime, '06:30'),
    eveningAzkarEnabled: rawRem.eveningAzkarEnabled !== false,
    eveningAzkarTime: sanitizeHHMM(rawRem.eveningAzkarTime, '17:00'),
    fridayKahfEnabled: rawRem.fridayKahfEnabled !== false,
    fridayKahfTime: sanitizeHHMM(rawRem.fridayKahfTime, '10:30'),
  };

  const rawMap = (
    b.prayerMuezzinMap && typeof b.prayerMuezzinMap === 'object' ? b.prayerMuezzinMap : {}
  ) as Record<string, unknown>;
  const prayerMuezzinMap: Record<string, string> = {};
  for (const key of ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) {
    if (typeof rawMap[key] === 'string' && rawMap[key]) {
      prayerMuezzinMap[key] = String(rawMap[key]).slice(0, 64);
    }
  }

  return {
    endpoint: subscription.endpoint,
    subscription,
    city,
    offsets,
    calcMethod,
    calcSchool,
    timeZone: sanitizeTimeZone(b.timeZone),
    autoAdhanEnabled: b.autoAdhanEnabled !== false,
    muezzinId:
      typeof b.muezzinId === 'string' && b.muezzinId ? b.muezzinId.slice(0, 64) : 'ahmad-alnufais',
    prayerMuezzinMap,
    reminderSettings,
    updatedAt: Date.now(),
    lastSentSlots: existing?.lastSentSlots ?? {},
  };
}

function getZonedNowParts(timeZone: string, date = new Date()): {
  dateISO: string;
  aladhanDate: string;
  hhmm: string;
  dayOfWeek: number;
  year: number;
  month: number;
  day: number;
  tzOffsetHours: number;
} {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  });
  const parts = fmt.formatToParts(date);
  const pick = (t: string) => parts.find((p) => p.type === t)?.value || '';
  const year = Number(pick('year')) || date.getUTCFullYear();
  const month = Number(pick('month')) || date.getUTCMonth() + 1;
  const day = Number(pick('day')) || date.getUTCDate();
  const rawHour = Number(pick('hour')) || 0;
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(pick('minute')) || 0;
  const wd = pick('weekday');
  const wdMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const pad = (n: number) => String(n).padStart(2, '0');
  const utcMs = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), date.getUTCHours(), date.getUTCMinutes());
  const localAsUtcMs = Date.UTC(year, month - 1, day, hour, minute);
  const tzOffsetHours = (localAsUtcMs - utcMs) / 3600000;

  return {
    dateISO: `${year}-${pad(month)}-${pad(day)}`,
    aladhanDate: `${pad(day)}-${pad(month)}-${year}`,
    hhmm: `${pad(hour)}:${pad(minute)}`,
    dayOfWeek: wdMap[wd] ?? date.getUTCDay(),
    year,
    month,
    day,
    tzOffsetHours,
  };
}

function toHHMM(hoursFloat: number): string {
  const norm = ((hoursFloat % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.round((norm - h) * 60);
  const finalH = m === 60 ? (h + 1) % 24 : h;
  const finalM = m === 60 ? 0 : m;
  return `${String(finalH).padStart(2, '0')}:${String(finalM).padStart(2, '0')}`;
}

function calculateOfflineTimings(
  lat: number,
  lng: number,
  year: number,
  month: number,
  day: number,
  tzOffsetHours: number,
  school: 0 | 1
): DailyTimings {
  const dateUtc = Date.UTC(year, month - 1, day);
  const startUtc = Date.UTC(year, 0, 0);
  const dayOfYear = Math.floor((dateUtc - startUtc) / 86400000);
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);

  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = (lat * Math.PI) / 180;
  const solarNoon = 12 + tzOffsetHours - lng / 15 - eqTime / 60;

  const hourAngle = (angleDeg: number): number => {
    const rad = (angleDeg * Math.PI) / 180;
    const cosH =
      (Math.sin(rad) - Math.sin(latRad) * Math.sin(decl)) /
      (Math.cos(latRad) * Math.cos(decl));
    const clamped = Math.max(-1, Math.min(1, cosH));
    return (Math.acos(clamped) * 180) / Math.PI / 15;
  };

  const sunriseDiff = hourAngle(-0.833);
  const fajrDiff = hourAngle(-18);
  const ishaDiff = hourAngle(-17);
  const shadowFactor = school === 1 ? 2 : 1;
  const asrTargetAngle = (Math.atan(1 / (shadowFactor + Math.tan(Math.abs(latRad - decl)))) * 180) / Math.PI;
  const asrDiff = hourAngle(asrTargetAngle);

  return {
    Fajr: toHHMM(solarNoon - fajrDiff),
    Sunrise: toHHMM(solarNoon - sunriseDiff),
    Dhuhr: toHHMM(solarNoon + 1 / 60),
    Asr: toHHMM(solarNoon + asrDiff),
    Maghrib: toHHMM(solarNoon + sunriseDiff + 1 / 60),
    Isha: toHHMM(solarNoon + ishaDiff),
  };
}

function shiftHHMM(hhmm: string, deltaMinutes: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const total = (((h * 60 + m + deltaMinutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function formatTime12hKu(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function isWithinWindow(targetHHMM: string, currentHHMM: string, windowMins = 2): boolean {
  const [th, tm] = targetHHMM.split(':').map(Number);
  const [ch, cm] = currentHHMM.split(':').map(Number);
  if ([th, tm, ch, cm].some((n) => Number.isNaN(n))) return false;
  const diff = (ch * 60 + cm - (th * 60 + tm) + 1440) % 1440;
  return diff >= 0 && diff <= windowMins;
}

const timingsCache = new Map<string, { timings: DailyTimings; fetchedAt: number }>();

async function getDailyTimingsForSubscriber(sub: SubscriberRecord): Promise<{
  timings: DailyTimings;
  nowParts: ReturnType<typeof getZonedNowParts>;
}> {
  const nowParts = getZonedNowParts(sub.timeZone);
  if (sub.calcMethod === KURDISTAN_METHOD_ID && sub.calcSchool === 0) {
    const localTimings = getKurdistanServerTimings(sub.city.id, nowParts.month, nowParts.day);
    if (localTimings) {
      return { timings: localTimings, nowParts };
    }
  }

  const apiMethod = sub.calcMethod === KURDISTAN_METHOD_ID ? 3 : sub.calcMethod;
  const cacheKey = `${sub.city.lat.toFixed(3)}_${sub.city.lng.toFixed(3)}_${nowParts.dateISO}_${apiMethod}_${sub.calcSchool}`;
  const cached = timingsCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < 12 * 3600 * 1000) {
    return { timings: cached.timings, nowParts };
  }

  try {
    const url = `https://api.aladhan.com/v1/timings/${nowParts.aladhanDate}?latitude=${encodeURIComponent(
      sub.city.lat
    )}&longitude=${encodeURIComponent(sub.city.lng)}&method=${apiMethod}&school=${sub.calcSchool}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      const json = (await res.json()) as {
        data?: { timings?: Record<string, string> };
      };
      const t = json.data?.timings;
      const clean = (v?: string) => (v ? v.split(' ')[0].slice(0, 5) : '');
      if (t && clean(t.Fajr) && clean(t.Dhuhr) && clean(t.Asr) && clean(t.Maghrib) && clean(t.Isha)) {
        const timings: DailyTimings = {
          Fajr: clean(t.Fajr),
          Sunrise: clean(t.Sunrise) || '06:00',
          Dhuhr: clean(t.Dhuhr),
          Asr: clean(t.Asr),
          Maghrib: clean(t.Maghrib),
          Isha: clean(t.Isha),
        };
        timingsCache.set(cacheKey, { timings, fetchedAt: Date.now() });
        return { timings, nowParts };
      }
    }
  } catch {
    // fallback to offline astronomical calculation
  }

  const fallback = calculateOfflineTimings(
    sub.city.lat,
    sub.city.lng,
    nowParts.year,
    nowParts.month,
    nowParts.day,
    nowParts.tzOffsetHours,
    sub.calcSchool
  );
  timingsCache.set(cacheKey, { timings: fallback, fetchedAt: Date.now() });
  return { timings: fallback, nowParts };
}

async function startServer(): Promise<void> {
  const vapid = loadOrCreateVapidKeys();
  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);

  const subscriptions = loadSubscriptions();

  const sendPushToSubscriber = async (
    sub: SubscriberRecord,
    payload: Record<string, unknown>
  ): Promise<boolean> => {
    try {
      await webpush.sendNotification(sub.subscription, JSON.stringify(payload), {
        TTL: 300,
        urgency: 'high',
      });
      return true;
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        subscriptions.delete(sub.endpoint);
        saveSubscriptions(subscriptions);
      }
      return false;
    }
  };

  let runningTick = false;
  const runSchedulerTick = async () => {
    if (runningTick || subscriptions.size === 0) return;
    runningTick = true;
    try {
      const nowMs = Date.now();
      let dirty = false;

      for (const sub of Array.from(subscriptions.values())) {
        // Prune slot markers older than 48 hours
        for (const [k, ts] of Object.entries(sub.lastSentSlots)) {
          if (nowMs - ts > 48 * 3600 * 1000) {
            delete sub.lastSentSlots[k];
            dirty = true;
          }
        }

        const { timings, nowParts } = await getDailyTimingsForSubscriber(sub);
        const adjusted: Record<keyof PrayerAlertsMap, string> = {
          Fajr: shiftHHMM(timings.Fajr, sub.offsets.Fajr),
          Dhuhr: shiftHHMM(timings.Dhuhr, sub.offsets.Dhuhr),
          Asr: shiftHHMM(timings.Asr, sub.offsets.Asr),
          Maghrib: shiftHHMM(timings.Maghrib, sub.offsets.Maghrib),
          Isha: shiftHHMM(timings.Isha, sub.offsets.Isha),
        };

        for (const p of PRAYER_ITEMS) {
          if (!sub.reminderSettings.prayerAlerts[p.key]) continue;
          const targetTime = adjusted[p.key];

          if (sub.autoAdhanEnabled && isWithinWindow(targetTime, nowParts.hhmm, 2)) {
            const slotKey = `${nowParts.dateISO}_${p.key}_${targetTime}`;
            if (!sub.lastSentSlots[slotKey]) {
              sub.lastSentSlots[slotKey] = nowMs;
              dirty = true;
              const mId = sub.prayerMuezzinMap[p.key] || sub.muezzinId;
              const mName = MUEZZIN_NAMES[mId] || MUEZZIN_NAMES['ahmad-alnufais'];
              await sendPushToSubscriber(sub, {
                title: `دەمێ بانگێ ${p.labelKu} هات`,
                body: `${sub.city.nameKu} (${formatTime12hKu(targetTime)}) · ب دەنگێ ${mName}`,
                tag: `adhan-${nowParts.dateISO}-${p.key}`,
                url: '/?tab=prayer',
                slotKey,
                prayerKey: p.key,
                prayerLabel: p.labelKu,
                timeHHMM: targetTime,
                muezzinId: mId,
                muezzinName: mName,
              });
            }
          }

          if (sub.reminderSettings.prayerLeadMinutes > 0) {
            const leadTime = shiftHHMM(targetTime, -sub.reminderSettings.prayerLeadMinutes);
            if (isWithinWindow(leadTime, nowParts.hhmm, 1)) {
              const leadSlot = `lead_${nowParts.dateISO}_${p.key}_${leadTime}`;
              if (!sub.lastSentSlots[leadSlot]) {
                sub.lastSentSlots[leadSlot] = nowMs;
                dirty = true;
                await sendPushToSubscriber(sub, {
                  title: `پێش بانگێ ${p.labelKu} (${sub.reminderSettings.prayerLeadMinutes} خۆلەک)`,
                  body: `${sub.city.nameKu} · نڤێژ دێ ل دەمژمێر ${formatTime12hKu(targetTime)} هێت`,
                  tag: `reminder-lead-${p.key}`,
                  url: '/?tab=prayer',
                });
              }
            }
          }
        }

        const morningTime =
          sub.reminderSettings.azkarScheduleMode === 'prayer'
            ? shiftHHMM(adjusted.Fajr, 15)
            : sub.reminderSettings.morningAzkarTime;
        if (
          sub.reminderSettings.morningAzkarEnabled &&
          isWithinWindow(morningTime, nowParts.hhmm, 2)
        ) {
          const slot = `azkar_m_${nowParts.dateISO}`;
          if (!sub.lastSentSlots[slot]) {
            sub.lastSentSlots[slot] = nowMs;
            dirty = true;
            await sendPushToSubscriber(sub, {
              title: 'دەمێ زیکرێن سپێدێ یە',
              body: 'زیکرێن سپێدێ بخوینە دا خودێ تە بپارێزیت و بەرەکەتێ بێخیتە ڕۆژا تە',
              tag: 'reminder-adhkar-morning',
              url: '/?tab=adhkar',
            });
          }
        }

        const eveningTime =
          sub.reminderSettings.azkarScheduleMode === 'prayer'
            ? shiftHHMM(adjusted.Asr, 15)
            : sub.reminderSettings.eveningAzkarTime;
        if (
          sub.reminderSettings.eveningAzkarEnabled &&
          isWithinWindow(eveningTime, nowParts.hhmm, 2) &&
          nowParts.hhmm !== adjusted.Maghrib
        ) {
          const slot = `azkar_e_${nowParts.dateISO}`;
          if (!sub.lastSentSlots[slot]) {
            sub.lastSentSlots[slot] = nowMs;
            dirty = true;
            await sendPushToSubscriber(sub, {
              title: 'دەمێ زیکرێن ئێڤارێ یە',
              body: 'دەمێ خاندنا زیکرێن ئێڤارێ هات، خودێ قەبوول بکەت',
              tag: 'reminder-adhkar-evening',
              url: '/?tab=adhkar',
            });
          }
        }

        if (
          sub.reminderSettings.fridayKahfEnabled &&
          nowParts.dayOfWeek === 5 &&
          isWithinWindow(sub.reminderSettings.fridayKahfTime, nowParts.hhmm, 2)
        ) {
          const slot = `friday_${nowParts.dateISO}`;
          if (!sub.lastSentSlots[slot]) {
            sub.lastSentSlots[slot] = nowMs;
            dirty = true;
            await sendPushToSubscriber(sub, {
              title: 'ئەڤرۆ ئەینی یە: سۆرەتا الکهف و سەلاواتان',
              body: 'سۆرەتا الکهف بخوینە و گەلەک سەلاواتان ل سەر پێغەمبەری (ﷺ) بدە',
              tag: 'reminder-friday-kahf',
              url: '/?tab=quran',
            });
          }
        }
      }

      if (dirty) {
        saveSubscriptions(subscriptions);
      }
    } catch {
      // keep scheduler alive across transient errors
    } finally {
      runningTick = false;
    }
  };

  setInterval(runSchedulerTick, 20000);
  setTimeout(runSchedulerTick, 3000);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Iframe-safe HTTP security headers (deliberately omits X-Frame-Options for preview embeds)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), payment=(), usb=()');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    next();
  });

  // Memory-bounded IP sliding-window rate limiter for API routes
  const apiHits = new Map<string, { count: number; resetAt: number }>();
  const RATE_WINDOW_MS = 60_000;
  const cleanupTimer = setInterval(() => {
    const nowMs = Date.now();
    for (const [key, bucket] of apiHits) {
      if (bucket.resetAt <= nowMs) apiHits.delete(key);
    }
  }, 5 * 60_000);
  cleanupTimer.unref?.();

  app.use('/api', (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const isMutation = req.method === 'POST' || req.method === 'PUT' || req.method === 'DELETE';
    const limit = isMutation ? 30 : 120;
    const key = `${ip}:${isMutation ? 'm' : 'r'}`;
    const nowMs = Date.now();
    let bucket = apiHits.get(key);
    if (!bucket || bucket.resetAt <= nowMs) {
      if (apiHits.size > 5000) apiHits.clear();
      bucket = { count: 0, resetAt: nowMs + RATE_WINDOW_MS };
      apiHits.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > limit) {
      res.status(429).json({ ok: false, error: 'Too many requests' });
      return;
    }
    next();
  });

  app.use(compression());
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/push/public-key', (_req, res) => {
    res.json({ publicKey: vapid.publicKey });
  });

  app.post('/api/push/subscribe', (req, res) => {
    const existingEndpoint = validatePushEndpoint(req.body?.subscription?.endpoint);
    const existing = existingEndpoint ? subscriptions.get(existingEndpoint) : undefined;
    const record = sanitizeSubscriberPayload(req.body, existing);
    if (!record) {
      res.status(400).json({ ok: false, error: 'Invalid push subscription payload' });
      return;
    }
    subscriptions.set(record.endpoint, record);
    saveSubscriptions(subscriptions);
    res.json({ ok: true });
  });

  app.post('/api/push/unsubscribe', (req, res) => {
    const endpoint = validatePushEndpoint(req.body?.endpoint);
    if (!endpoint) {
      res.status(400).json({ ok: false, error: 'Invalid endpoint' });
      return;
    }
    subscriptions.delete(endpoint);
    saveSubscriptions(subscriptions);
    res.json({ ok: true });
  });

  app.post('/api/push/test', async (req, res) => {
    const endpoint = validatePushEndpoint(req.body?.endpoint);
    const directSub = validateSubscription(req.body?.subscription);
    const targetSub = (endpoint ? subscriptions.get(endpoint) : undefined) ??
      (directSub ? sanitizeSubscriberPayload({ subscription: directSub }) ?? undefined : undefined);

    if (!targetSub) {
      res.status(404).json({ ok: false, error: 'Subscription not registered' });
      return;
    }

    const prayerLabel =
      typeof req.body?.prayerLabel === 'string' && req.body.prayerLabel.trim()
        ? req.body.prayerLabel.trim().slice(0, 32)
        : 'نڤێژ';

    const ok = await sendPushToSubscriber(targetSub, {
      title: `تاقیکرنا ئیشعارا بانگێ ${prayerLabel}`,
      body: `${targetSub.city.nameKu} · ئیشعارێن بانگی ل دەمێ ئەپ گرتی ژی ب دروستی کار دکەن ✓`,
      tag: `adhan-test-${Date.now()}`,
      url: '/?tab=prayer',
    });

    if (!ok) {
      res.status(502).json({ ok: false, error: 'Push delivery failed' });
      return;
    }
    res.json({ ok: true });
  });

  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const publicDir = path.resolve(process.cwd(), 'public');
    app.use(
      '/app-assets',
      express.static(path.join(publicDir, 'app-assets'), { maxAge: '1d' })
    );
    app.use(
      '/fonts',
      express.static(path.join(publicDir, 'fonts'), { maxAge: '7d' })
    );
    app.use((req, res, next) => {
      if (req.path.startsWith('/assets/aistudio/') || req.path.toLowerCase().endsWith('.pdf')) {
        const cleanRel = req.path.replace(/^\/+/, '');
        const resolved = path.resolve(publicDir, cleanRel);
        if (resolved.startsWith(publicDir + path.sep) && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
          next();
          return;
        }
        res.status(404).type('text/plain').send('Not found');
        return;
      }
      next();
    });

    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (
        req.path.startsWith('/api/') ||
        req.path.startsWith('/assets/') ||
        req.path.toLowerCase().endsWith('.pdf')
      ) {
        if (req.path.startsWith('/api/')) {
          next();
          return;
        }
        res.status(404).type('text/plain').send('Not found');
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
