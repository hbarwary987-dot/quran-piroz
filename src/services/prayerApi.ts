import { CityPreset, PrayerTimesData } from '../types/quran';

export const KAABA_COORDS = {
  lat: 21.422487,
  lng: 39.826206,
};

export type PrayerOffsetKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
export type PrayerOffsets = Record<PrayerOffsetKey, number>;

const PRAYER_OFFSETS_STORAGE_KEY = 'quran_prayer_offsets';

export const DEFAULT_PRAYER_OFFSETS: PrayerOffsets = {
  Fajr: 0,
  Dhuhr: 0,
  Asr: 0,
  Maghrib: 0,
  Isha: 0,
};

export function getPrayerOffsets(): PrayerOffsets {
  try {
    const raw = localStorage.getItem(PRAYER_OFFSETS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PRAYER_OFFSETS };
    const parsed = JSON.parse(raw) as Partial<PrayerOffsets>;
    const clamp = (val: unknown) => {
      const n = Number(val);
      return Number.isFinite(n) ? Math.max(-60, Math.min(60, Math.round(n))) : 0;
    };
    return {
      Fajr: clamp(parsed.Fajr),
      Dhuhr: clamp(parsed.Dhuhr),
      Asr: clamp(parsed.Asr),
      Maghrib: clamp(parsed.Maghrib),
      Isha: clamp(parsed.Isha),
    };
  } catch {
    return { ...DEFAULT_PRAYER_OFFSETS };
  }
}

export function savePrayerOffsets(offsets: PrayerOffsets): void {
  try {
    localStorage.setItem(PRAYER_OFFSETS_STORAGE_KEY, JSON.stringify(offsets));
    window.dispatchEvent(new Event('prayer-offsets-updated'));
  } catch {
    // ignore
  }
}

export function shiftTimeHHMM(hhmm: string, deltaMinutes: number): string {
  if (!deltaMinutes) return hhmm;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const total = (((h * 60 + m + deltaMinutes) % 1440) + 1440) % 1440;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

export function applyPrayerOffsets(
  timings: PrayerTimesData['timings'],
  offsets: PrayerOffsets
): PrayerTimesData['timings'] {
  return {
    Fajr: shiftTimeHHMM(timings.Fajr, offsets.Fajr),
    Sunrise: timings.Sunrise,
    Dhuhr: shiftTimeHHMM(timings.Dhuhr, offsets.Dhuhr),
    Asr: shiftTimeHHMM(timings.Asr, offsets.Asr),
    Maghrib: shiftTimeHHMM(timings.Maghrib, offsets.Maghrib),
    Isha: shiftTimeHHMM(timings.Isha, offsets.Isha),
  };
}

export const CITY_PRESETS: CityPreset[] = [
  { id: 'duhok', nameKu: 'دهۆک', nameAr: 'دهوك', nameEn: 'Duhok', cityQuery: 'Duhok', countryQuery: 'Iraq', lat: 36.8669, lng: 42.9503 },
  { id: 'erbil', nameKu: 'هەولێر', nameAr: 'أربيل', nameEn: 'Erbil', cityQuery: 'Erbil', countryQuery: 'Iraq', lat: 36.1911, lng: 44.0092 },
  { id: 'sulaymaniyah', nameKu: 'سلێمانی', nameAr: 'السليمانية', nameEn: 'Sulaymaniyah', cityQuery: 'Sulaymaniyah', countryQuery: 'Iraq', lat: 35.5558, lng: 45.4351 },
  { id: 'zakho', nameKu: 'زاخۆ', nameAr: 'زاخو', nameEn: 'Zakho', cityQuery: 'Zakho', countryQuery: 'Iraq', lat: 37.1436, lng: 42.6819 },
  { id: 'akre', nameKu: 'ئاکرێ', nameAr: 'عقرة', nameEn: 'Akre', cityQuery: 'Aqrah', countryQuery: 'Iraq', lat: 36.7414, lng: 43.8933 },
  { id: 'amedi', nameKu: 'ئامێدی', nameAr: 'العمادية', nameEn: 'Amedi', cityQuery: 'Amadiya', countryQuery: 'Iraq', lat: 37.0925, lng: 43.4872 },
  { id: 'soran', nameKu: 'سۆران', nameAr: 'سوران', nameEn: 'Soran', cityQuery: 'Soran', countryQuery: 'Iraq', lat: 36.6525, lng: 44.5441 },
  { id: 'kirkuk', nameKu: 'کەرکووک', nameAr: 'كركوك', nameEn: 'Kirkuk', cityQuery: 'Kirkuk', countryQuery: 'Iraq', lat: 35.4681, lng: 44.3922 },
  { id: 'halabja', nameKu: 'هەڵەبجە', nameAr: 'حلبجة', nameEn: 'Halabja', cityQuery: 'Halabja', countryQuery: 'Iraq', lat: 35.1778, lng: 45.9861 },
  { id: 'baghdad', nameKu: 'بەغدا', nameAr: 'بغداد', nameEn: 'Baghdad', cityQuery: 'Baghdad', countryQuery: 'Iraq', lat: 33.3152, lng: 44.3661 },
  { id: 'makkah', nameKu: 'مەککە', nameAr: 'مكة المكرمة', nameEn: 'Makkah', cityQuery: 'Makkah', countryQuery: 'Saudi Arabia', lat: 21.4225, lng: 39.8262 },
  { id: 'madinah', nameKu: 'مەدینە', nameAr: 'المدينة المنورة', nameEn: 'Madinah', cityQuery: 'Madinah', countryQuery: 'Saudi Arabia', lat: 24.4672, lng: 39.6111 },
  { id: 'istanbul', nameKu: 'ئیستەنبۆل', nameAr: 'إسطنبول', nameEn: 'Istanbul', cityQuery: 'Istanbul', countryQuery: 'Turkey', lat: 41.0082, lng: 28.9784 },
  { id: 'london', nameKu: 'لەندەن', nameAr: 'لندن', nameEn: 'London', cityQuery: 'London', countryQuery: 'United Kingdom', lat: 51.5074, lng: -0.1278 },
];

const HIJRI_MONTHS_AR = [
  'محرّم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
];

const WEEKDAYS_AR = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

const WEEKDAYS_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function getLocalHijriParts(date: Date): {
  day: number;
  month: number;
  year: number;
  monthAr: string;
  weekdayAr: string;
  weekdayEn: string;
} {
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = fmt.formatToParts(date);
    const day = Number(parts.find((p) => p.type === 'day')?.value ?? 1);
    const month = Number(parts.find((p) => p.type === 'month')?.value ?? 1);
    const yearRaw = parts.find((p) => p.type === 'year')?.value ?? '1447';
    const year = Number(yearRaw.replace(/\D/g, '')) || 1447;
    const wd = date.getDay();
    return {
      day,
      month,
      year,
      monthAr: HIJRI_MONTHS_AR[month - 1] ?? HIJRI_MONTHS_AR[0],
      weekdayAr: WEEKDAYS_AR[wd],
      weekdayEn: WEEKDAYS_EN[wd],
    };
  } catch {
    const wd = date.getDay();
    return {
      day: 1,
      month: 1,
      year: 1447,
      monthAr: HIJRI_MONTHS_AR[0],
      weekdayAr: WEEKDAYS_AR[wd],
      weekdayEn: WEEKDAYS_EN[wd],
    };
  }
}

function toHHMM(hoursFloat: number): string {
  const norm = ((hoursFloat % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.round((norm - h) * 60);
  const finalH = m === 60 ? (h + 1) % 24 : h;
  const finalM = m === 60 ? 0 : m;
  return `${String(finalH).padStart(2, '0')}:${String(finalM).padStart(2, '0')}`;
}

function calculateOfflinePrayerTimings(
  lat: number,
  lng: number,
  date: Date
): PrayerTimesData['timings'] {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor(
    (date.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
  );
  const tzOffsetHours = -date.getTimezoneOffset() / 60;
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

  const hourAngle = (angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    const cosH =
      (Math.cos(rad) - Math.sin(latRad) * Math.sin(decl)) /
      (Math.cos(latRad) * Math.cos(decl));
    const clamped = Math.max(-0.999, Math.min(0.999, cosH));
    return (Math.acos(clamped) * 180) / Math.PI / 15;
  };

  const asrAngle =
    90 - (Math.atan(1 / (1 + Math.tan(Math.abs(latRad - decl)))) * 180) / Math.PI;

  const fajr = solarNoon - hourAngle(108); // 18 deg below horizon
  const sunrise = solarNoon - hourAngle(90.833);
  const dhuhr = solarNoon + 0.03;
  const asr = solarNoon + hourAngle(asrAngle);
  const maghrib = solarNoon + hourAngle(90.833);
  const isha = solarNoon + hourAngle(107); // 17 deg below horizon

  return {
    Fajr: toHHMM(fajr),
    Sunrise: toHHMM(sunrise),
    Dhuhr: toHHMM(dhuhr),
    Asr: toHHMM(asr),
    Maghrib: toHHMM(maghrib),
    Isha: toHHMM(isha),
  };
}

export function calculateQiblaBearing(lat: number, lng: number): number {
  const phi1 = (lat * Math.PI) / 180;
  const phi2 = (KAABA_COORDS.lat * Math.PI) / 180;
  const deltaLambda = ((KAABA_COORDS.lng - lng) * Math.PI) / 180;

  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

  const theta = Math.atan2(y, x);
  return ((theta * 180) / Math.PI + 360) % 360;
}

export function calculateDistanceToKaabaKm(lat: number, lng: number): number {
  const R = 6371;
  const dLat = ((KAABA_COORDS.lat - lat) * Math.PI) / 180;
  const dLon = ((KAABA_COORDS.lng - lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat * Math.PI) / 180) *
      Math.cos((KAABA_COORDS.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export async function fetchPrayerTimesByCity(preset: CityPreset): Promise<PrayerTimesData> {
  const cacheKey = `quran_prayer_cache_${preset.id}`;
  try {
    const res = await fetch(
      `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(
        preset.cityQuery
      )}&country=${encodeURIComponent(preset.countryQuery)}&method=3`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const d = json.data;
    const result: PrayerTimesData = {
      city: preset.nameEn,
      country: preset.countryQuery,
      dateReadable: d.date.readable,
      hijriDate: `${d.date.hijri.day} ${d.date.hijri.month.ar} ${d.date.hijri.year}`,
      hijriMonthAr: d.date.hijri.month.ar,
      hijriMonthEn: d.date.hijri.month.en,
      hijriYear: d.date.hijri.year,
      timings: {
        Fajr: d.timings.Fajr.split(' ')[0],
        Sunrise: d.timings.Sunrise.split(' ')[0],
        Dhuhr: d.timings.Dhuhr.split(' ')[0],
        Asr: d.timings.Asr.split(' ')[0],
        Maghrib: d.timings.Maghrib.split(' ')[0],
        Isha: d.timings.Isha.split(' ')[0],
      },
      latitude: preset.lat,
      longitude: preset.lng,
    };
    try {
      localStorage.setItem(cacheKey, JSON.stringify(result));
    } catch {
      // ignore
    }
    return result;
  } catch {
    try {
      const cachedRaw = localStorage.getItem(cacheKey);
      if (cachedRaw) return JSON.parse(cachedRaw) as PrayerTimesData;
    } catch {
      // ignore
    }
    // Pure offline solar & Umm al-Qura fallback
    const now = new Date();
    const h = getLocalHijriParts(now);
    return {
      city: preset.nameEn,
      country: preset.countryQuery,
      dateReadable: now.toDateString(),
      hijriDate: `${h.day} ${h.monthAr} ${h.year}`,
      hijriMonthAr: h.monthAr,
      hijriMonthEn: h.monthAr,
      hijriYear: String(h.year),
      timings: calculateOfflinePrayerTimings(preset.lat, preset.lng, now),
      latitude: preset.lat,
      longitude: preset.lng,
    };
  }
}

export interface DailyPrayerSchedule {
  dateISO: string;
  date: Date;
  timings: PrayerTimesData['timings'];
}

async function fetchMonthCalendarTimings(
  preset: CityPreset,
  year: number,
  month: number
): Promise<Record<string, PrayerTimesData['timings']>> {
  const cacheKey = `quran_prayer_month_${preset.id}_${year}_${month}`;
  try {
    const res = await fetch(
      `https://api.aladhan.com/v1/calendarByCity/${year}/${month}?city=${encodeURIComponent(
        preset.cityQuery
      )}&country=${encodeURIComponent(preset.countryQuery)}&method=3`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const map: Record<string, PrayerTimesData['timings']> = {};
    for (const entry of json.data ?? []) {
      const gDate = entry?.date?.gregorian?.date as string | undefined; // DD-MM-YYYY
      const t = entry?.timings;
      if (!gDate || !t) continue;
      const [dd, mm, yyyy] = gDate.split('-');
      if (!dd || !mm || !yyyy) continue;
      const iso = `${yyyy}-${mm}-${dd}`;
      map[iso] = {
        Fajr: String(t.Fajr || '').split(' ')[0],
        Sunrise: String(t.Sunrise || '').split(' ')[0],
        Dhuhr: String(t.Dhuhr || '').split(' ')[0],
        Asr: String(t.Asr || '').split(' ')[0],
        Maghrib: String(t.Maghrib || '').split(' ')[0],
        Isha: String(t.Isha || '').split(' ')[0],
      };
    }
    try {
      localStorage.setItem(cacheKey, JSON.stringify(map));
    } catch {
      // ignore storage quota errors
    }
    return map;
  } catch {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) return JSON.parse(raw) as Record<string, PrayerTimesData['timings']>;
    } catch {
      // ignore
    }
    return {};
  }
}

export async function fetchPrayerTimesRangeByCity(
  preset: CityPreset,
  days = 7
): Promise<DailyPrayerSchedule[]> {
  const now = new Date();
  const targetDates: Date[] = [];
  const monthPairs = new Set<string>();

  for (let i = 0; i < days; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    targetDates.push(d);
    monthPairs.add(`${d.getFullYear()}-${d.getMonth() + 1}`);
  }

  const mergedMap: Record<string, PrayerTimesData['timings']> = {};
  await Promise.all(
    Array.from(monthPairs).map(async (pair) => {
      const [yStr, mStr] = pair.split('-');
      const monthMap = await fetchMonthCalendarTimings(preset, Number(yStr), Number(mStr));
      Object.assign(mergedMap, monthMap);
    })
  );

  return targetDates.map((d) => {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const timings = mergedMap[iso] ?? calculateOfflinePrayerTimings(preset.lat, preset.lng, d);
    return { dateISO: iso, date: d, timings };
  });
}

export async function fetchPrayerTimesByCoords(
  lat: number,
  lng: number,
  label = 'GPS Location'
): Promise<PrayerTimesData> {
  const timestamp = Math.floor(Date.now() / 1000);
  try {
    const res = await fetch(
      `https://api.aladhan.com/v1/timings/${timestamp}?latitude=${lat}&longitude=${lng}&method=3`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const d = json.data;
    return {
      city: label,
      country: '',
      dateReadable: d.date.readable,
      hijriDate: `${d.date.hijri.day} ${d.date.hijri.month.ar} ${d.date.hijri.year}`,
      hijriMonthAr: d.date.hijri.month.ar,
      hijriMonthEn: d.date.hijri.month.en,
      hijriYear: d.date.hijri.year,
      timings: {
        Fajr: d.timings.Fajr.split(' ')[0],
        Sunrise: d.timings.Sunrise.split(' ')[0],
        Dhuhr: d.timings.Dhuhr.split(' ')[0],
        Asr: d.timings.Asr.split(' ')[0],
        Maghrib: d.timings.Maghrib.split(' ')[0],
        Isha: d.timings.Isha.split(' ')[0],
      },
      latitude: lat,
      longitude: lng,
    };
  } catch {
    const now = new Date();
    const h = getLocalHijriParts(now);
    return {
      city: label,
      country: '',
      dateReadable: now.toDateString(),
      hijriDate: `${h.day} ${h.monthAr} ${h.year}`,
      hijriMonthAr: h.monthAr,
      hijriMonthEn: h.monthAr,
      hijriYear: String(h.year),
      timings: calculateOfflinePrayerTimings(lat, lng, now),
      latitude: lat,
      longitude: lng,
    };
  }
}

export interface HijriCalendarDay {
  hijriDay: number;
  hijriMonth: number;
  hijriMonthAr: string;
  hijriYear: number;
  gregorianDate: string; // DD-MM-YYYY
  gregorianDay: number;
  gregorianMonth: number;
  gregorianYear: number;
  weekdayEn: string;
  weekdayAr: string;
  holidays: string[];
}

function formatDDMMYYYY(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export async function fetchTodayHijri(): Promise<{
  day: number;
  month: number;
  year: number;
  monthAr: string;
  weekdayAr: string;
  gregorianDate: string;
}> {
  const now = new Date();
  const todayStr = formatDDMMYYYY(now);
  const cacheKey = `quran_hijri_today_${todayStr}`;
  try {
    const res = await fetch(`https://api.aladhan.com/v1/gToH/${todayStr}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const h = json.data.hijri;
    const result = {
      day: Number(h.day),
      month: Number(h.month.number),
      year: Number(h.year),
      monthAr: h.month.ar,
      weekdayAr: h.weekday.ar,
      gregorianDate: todayStr,
    };
    try {
      localStorage.setItem(cacheKey, JSON.stringify(result));
    } catch {
      // ignore
    }
    return result;
  } catch {
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore
    }
    const local = getLocalHijriParts(now);
    return {
      day: local.day,
      month: local.month,
      year: local.year,
      monthAr: local.monthAr,
      weekdayAr: local.weekdayAr,
      gregorianDate: todayStr,
    };
  }
}

function buildOfflineHijriMonth(hijriMonth: number, hijriYear: number): HijriCalendarDay[] {
  // Approximate Gregorian start using Umm al-Qura epoch (~622-07-16 + (year-1)*354.367 + (month-1)*29.53)
  const approxDays = Math.round((hijriYear - 1) * 354.36667 + (hijriMonth - 1) * 29.530588);
  const approxDate = new Date(Date.UTC(622, 6, 16) + approxDays * 86400000);
  // Scan -35..+40 days around estimate to collect every day matching (hijriMonth, hijriYear)
  const days: HijriCalendarDay[] = [];
  for (let delta = -35; delta <= 40; delta++) {
    const d = new Date(approxDate.getTime() + delta * 86400000);
    const parts = getLocalHijriParts(d);
    if (parts.year === hijriYear && parts.month === hijriMonth) {
      days.push({
        hijriDay: parts.day,
        hijriMonth: parts.month,
        hijriMonthAr: parts.monthAr,
        hijriYear: parts.year,
        gregorianDate: formatDDMMYYYY(d),
        gregorianDay: d.getDate(),
        gregorianMonth: d.getMonth() + 1,
        gregorianYear: d.getFullYear(),
        weekdayEn: parts.weekdayEn,
        weekdayAr: parts.weekdayAr,
        holidays: [],
      });
    }
  }
  return days.sort((a, b) => a.hijriDay - b.hijriDay);
}

export async function fetchHijriMonthCalendar(
  hijriMonth: number,
  hijriYear: number
): Promise<HijriCalendarDay[]> {
  const cacheKey = `quran_hijri_cal_${hijriYear}_${hijriMonth}`;
  try {
    const res = await fetch(
      `https://api.aladhan.com/v1/hToGCalendar/${hijriMonth}/${hijriYear}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const mapped: HijriCalendarDay[] = (json.data ?? []).map(
      (entry: {
        hijri: {
          day: string;
          month: { number: number; ar: string };
          year: string;
          weekday: { en: string; ar: string };
          holidays?: string[];
        };
        gregorian: {
          date: string;
          day: string;
          month: { number: number };
          year: string;
        };
      }) => ({
        hijriDay: Number(entry.hijri.day),
        hijriMonth: Number(entry.hijri.month.number),
        hijriMonthAr: entry.hijri.month.ar,
        hijriYear: Number(entry.hijri.year),
        gregorianDate: entry.gregorian.date,
        gregorianDay: Number(entry.gregorian.day),
        gregorianMonth: Number(entry.gregorian.month.number),
        gregorianYear: Number(entry.gregorian.year),
        weekdayEn: entry.hijri.weekday.en,
        weekdayAr: entry.hijri.weekday.ar,
        holidays: entry.hijri.holidays ?? [],
      })
    );
    try {
      localStorage.setItem(cacheKey, JSON.stringify(mapped));
    } catch {
      // ignore
    }
    return mapped;
  } catch {
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) return JSON.parse(cached) as HijriCalendarDay[];
    } catch {
      // ignore
    }
    return buildOfflineHijriMonth(hijriMonth, hijriYear);
  }
}

export async function convertGregorianToHijri(isoDate: string): Promise<string> {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return '';
  try {
    const res = await fetch(`https://api.aladhan.com/v1/gToH/${d}-${m}-${y}`);
    if (!res.ok) throw new Error('Conversion failed');
    const json = await res.json();
    const h = json.data.hijri;
    return `${h.weekday.ar} · ${h.day} ${h.month.ar} ${h.year} هـ`;
  } catch {
    const dt = new Date(Number(y), Number(m) - 1, Number(d));
    const local = getLocalHijriParts(dt);
    return `${local.weekdayAr} · ${local.day} ${local.monthAr} ${local.year} هـ`;
  }
}

export async function convertHijriToGregorian(
  day: number,
  month: number,
  year: number
): Promise<string> {
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  try {
    const res = await fetch(`https://api.aladhan.com/v1/hToG/${dd}-${mm}-${year}`);
    if (!res.ok) throw new Error('Conversion failed');
    const json = await res.json();
    const g = json.data.gregorian;
    return `${g.weekday.en} · ${g.day} / ${g.month.number} / ${g.year}`;
  } catch {
    const monthDays = buildOfflineHijriMonth(month, year);
    const match = monthDays.find((item) => item.hijriDay === day) ?? monthDays[0];
    if (match) {
      return `${match.weekdayEn} · ${match.gregorianDay} / ${match.gregorianMonth} / ${match.gregorianYear}`;
    }
    return '';
  }
}
