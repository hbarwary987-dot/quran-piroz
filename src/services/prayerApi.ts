import { CityPreset, PrayerTimesData } from '../types/quran';

export const KAABA_COORDS = {
  lat: 21.422487,
  lng: 39.826206,
};

export type PrayerOffsetKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
export type PrayerOffsets = Record<PrayerOffsetKey, number>;
export type AsrSchool = 0 | 1; // 0 = Shafi'i / Maliki / Hanbali, 1 = Hanafi

export interface PrayerCalculationPrefs {
  method: number;
  school: AsrSchool;
}

export interface CalculationMethodOption {
  id: number;
  labelKu: string;
  shortKu: string;
}

export const CALCULATION_METHODS: CalculationMethodOption[] = [
  { id: 3, labelKu: 'دەستەیا جیهانی یا ئیسلامی (MWL)', shortKu: 'MWL · کوردستان و ئورۆپا' },
  { id: 4, labelKu: 'ئوممولقورا (مەککەیا پیرۆز)', shortKu: 'أم القرى · مەککە' },
  { id: 5, labelKu: 'دەستەیا گشتی یا میسرێ', shortKu: 'المصرية · عەرەبی' },
  { id: 13, labelKu: 'سەرۆکاتیا ئایینی یا تورکیا (Diyanet)', shortKu: 'Diyanet · تورکیا' },
  { id: 2, labelKu: 'کۆمەڵەیا ئیسلامی یا ئەمریکا (ISNA)', shortKu: 'ISNA · ئەمریکا' },
  { id: 1, labelKu: 'زانکۆیا زانستێن ئیسلامی (کەراچی)', shortKu: 'Karachi · حەنەفی' },
];

const PRAYER_OFFSETS_STORAGE_KEY = 'quran_prayer_offsets';
const PRAYER_CALC_PREFS_KEY = 'quran_prayer_calc_prefs';

export const DEFAULT_PRAYER_CALC_PREFS: PrayerCalculationPrefs = {
  method: 3,
  school: 0,
};

export function getPrayerCalcPrefs(): PrayerCalculationPrefs {
  try {
    const raw = localStorage.getItem(PRAYER_CALC_PREFS_KEY);
    if (!raw) return { ...DEFAULT_PRAYER_CALC_PREFS };
    const parsed = JSON.parse(raw) as Partial<PrayerCalculationPrefs>;
    const methodValid = CALCULATION_METHODS.some((m) => m.id === Number(parsed.method));
    return {
      method: methodValid ? Number(parsed.method) : DEFAULT_PRAYER_CALC_PREFS.method,
      school: parsed.school === 1 ? 1 : 0,
    };
  } catch {
    return { ...DEFAULT_PRAYER_CALC_PREFS };
  }
}

export function savePrayerCalcPrefs(prefs: PrayerCalculationPrefs): void {
  try {
    localStorage.setItem(PRAYER_CALC_PREFS_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new Event('prayer-calc-updated'));
  } catch {
    // ignore
  }
}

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
  date: Date,
  school: AsrSchool = 0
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

  const shadowFactor = school === 1 ? 2 : 1;
  const asrAngle =
    90 - (Math.atan(1 / (shadowFactor + Math.tan(Math.abs(latRad - decl)))) * 180) / Math.PI;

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
  const prefs = getPrayerCalcPrefs();
  if (preset.id === 'gps') {
    return fetchPrayerTimesByCoords(preset.lat, preset.lng, preset.nameKu);
  }
  const cacheKey = `quran_prayer_cache_${preset.id}_m${prefs.method}_s${prefs.school}`;
  try {
    const res = await fetch(
      `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(
        preset.cityQuery
      )}&country=${encodeURIComponent(preset.countryQuery)}&method=${prefs.method}&school=${prefs.school}`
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
      timings: calculateOfflinePrayerTimings(preset.lat, preset.lng, now, prefs.school),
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
  const prefs = getPrayerCalcPrefs();
  const locKey =
    preset.id === 'gps'
      ? `gps_${preset.lat.toFixed(2)}_${preset.lng.toFixed(2)}`
      : preset.id;
  const cacheKey = `quran_prayer_month_${locKey}_${year}_${month}_m${prefs.method}_s${prefs.school}`;
  try {
    const endpoint =
      preset.id === 'gps'
        ? `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${preset.lat}&longitude=${preset.lng}&method=${prefs.method}&school=${prefs.school}`
        : `https://api.aladhan.com/v1/calendarByCity/${year}/${month}?city=${encodeURIComponent(
            preset.cityQuery
          )}&country=${encodeURIComponent(preset.countryQuery)}&method=${prefs.method}&school=${prefs.school}`;
    const res = await fetch(endpoint);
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
  const prefs = getPrayerCalcPrefs();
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
    const timings =
      mergedMap[iso] ?? calculateOfflinePrayerTimings(preset.lat, preset.lng, d, prefs.school);
    return { dateISO: iso, date: d, timings };
  });
}

export async function fetchPrayerTimesByCoords(
  lat: number,
  lng: number,
  label = 'GPS Location'
): Promise<PrayerTimesData> {
  const prefs = getPrayerCalcPrefs();
  const cacheKey = `quran_prayer_gps_${lat.toFixed(2)}_${lng.toFixed(2)}_m${prefs.method}_s${prefs.school}`;
  const timestamp = Math.floor(Date.now() / 1000);
  try {
    const res = await fetch(
      `https://api.aladhan.com/v1/timings/${timestamp}?latitude=${lat}&longitude=${lng}&method=${prefs.method}&school=${prefs.school}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const d = json.data;
    const result: PrayerTimesData = {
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
      timings: calculateOfflinePrayerTimings(lat, lng, now, prefs.school),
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

const AUTO_LOCATION_STORAGE_KEY = 'quran_auto_location';

export function getAutoLocationEnabled(): boolean {
  try {
    const saved = localStorage.getItem(AUTO_LOCATION_STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

export function setAutoLocationEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(AUTO_LOCATION_STORAGE_KEY, String(enabled));
    window.dispatchEvent(new Event('auto-location-updated'));
  } catch {
    // ignore
  }
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function findNearestPreset(lat: number, lng: number): { preset: CityPreset; distanceKm: number } {
  let best = CITY_PRESETS[0];
  let bestDist = Infinity;
  for (const preset of CITY_PRESETS) {
    const d = haversineDistanceKm(lat, lng, preset.lat, preset.lng);
    if (d < bestDist) {
      bestDist = d;
      best = preset;
    }
  }
  return { preset: best, distanceKm: bestDist };
}

function matchPresetNameIfSameCity(
  rawName: string,
  lat: number,
  lng: number
): { nameKu: string; nameAr: string; nameEn: string } | null {
  const clean = rawName.trim().toLowerCase();
  const { preset, distanceKm } = findNearestPreset(lat, lng);
  if (distanceKm > 25) return null;
  const candidates = [
    preset.nameKu.toLowerCase(),
    preset.nameAr.toLowerCase(),
    preset.nameEn.toLowerCase(),
    preset.cityQuery.toLowerCase(),
    'dihok',
    'hewler',
    'slemani',
  ];
  if (candidates.some((c) => clean === c || clean.includes(c))) {
    return { nameKu: preset.nameKu, nameAr: preset.nameAr, nameEn: preset.nameEn };
  }
  return null;
}

async function fetchWithTimeout(url: string, timeoutMs = 5000): Promise<Response> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? window.setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, controller ? { signal: controller.signal } : undefined);
  } finally {
    if (timer !== null) window.clearTimeout(timer);
  }
}

export async function reverseGeocodeCoords(
  lat: number,
  lng: number,
  fallbackCity?: string,
  fallbackCountry?: string
): Promise<{ nameKu: string; nameAr: string; nameEn: string; country: string }> {
  // 1) Photon (OpenStreetMap multilingual — returns Kurdish/Arabic names natively)
  try {
    const res = await fetchWithTimeout(
      `https://photon.komoot.io/reverse?lon=${lng}&lat=${lat}`,
      4500
    );
    if (res.ok) {
      const json = (await res.json()) as {
        features?: Array<{
          properties?: {
            city?: string;
            town?: string;
            village?: string;
            district?: string;
            suburb?: string;
            county?: string;
            state?: string;
            country?: string;
            name?: string;
          };
        }>;
      };
      const props = json.features?.[0]?.properties;
      const rawPlace =
        props?.city ||
        props?.town ||
        props?.village ||
        props?.county ||
        props?.state ||
        props?.district ||
        props?.suburb ||
        props?.name;
      if (rawPlace) {
        const matched = matchPresetNameIfSameCity(rawPlace, lat, lng);
        if (matched) {
          return { ...matched, country: props?.country || fallbackCountry || '' };
        }
        return {
          nameKu: rawPlace,
          nameAr: rawPlace,
          nameEn: rawPlace,
          country: props?.country || fallbackCountry || '',
        };
      }
    }
  } catch {
    // try next provider
  }

  // 2) Nominatim fallback
  try {
    const res = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=ku,ar,en`,
      4500
    );
    if (res.ok) {
      const json = (await res.json()) as {
        address?: {
          city?: string;
          town?: string;
          village?: string;
          municipality?: string;
          county?: string;
          state?: string;
          suburb?: string;
          country?: string;
        };
      };
      const addr = json.address;
      const rawPlace =
        addr?.city ||
        addr?.town ||
        addr?.village ||
        addr?.municipality ||
        addr?.county ||
        addr?.state ||
        addr?.suburb;
      if (rawPlace) {
        const matched = matchPresetNameIfSameCity(rawPlace, lat, lng);
        if (matched) {
          return { ...matched, country: addr?.country || fallbackCountry || '' };
        }
        return {
          nameKu: rawPlace,
          nameAr: rawPlace,
          nameEn: rawPlace,
          country: addr?.country || fallbackCountry || '',
        };
      }
    }
  } catch {
    // use fallback city or nearest preset
  }

  if (fallbackCity) {
    const matched = matchPresetNameIfSameCity(fallbackCity, lat, lng);
    if (matched) {
      return { ...matched, country: fallbackCountry || '' };
    }
    return {
      nameKu: fallbackCity,
      nameAr: fallbackCity,
      nameEn: fallbackCity,
      country: fallbackCountry || '',
    };
  }

  const { preset, distanceKm } = findNearestPreset(lat, lng);
  if (distanceKm <= 45) {
    return {
      nameKu: preset.nameKu,
      nameAr: preset.nameAr,
      nameEn: preset.nameEn,
      country: preset.countryQuery,
    };
  }

  const coordLabel = `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`;
  return { nameKu: coordLabel, nameAr: coordLabel, nameEn: coordLabel, country: '' };
}

async function detectIpLocationCoords(): Promise<{
  lat: number;
  lng: number;
  city?: string;
  country?: string;
} | null> {
  try {
    const res = await fetchWithTimeout('https://ipwho.is/', 4500);
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        latitude?: number;
        longitude?: number;
        city?: string;
        country?: string;
      };
      if (
        data.success !== false &&
        Number.isFinite(Number(data.latitude)) &&
        Number.isFinite(Number(data.longitude))
      ) {
        return {
          lat: Number(data.latitude),
          lng: Number(data.longitude),
          city: data.city,
          country: data.country,
        };
      }
    }
  } catch {
    // try backup IP lookup
  }

  try {
    const res = await fetchWithTimeout('https://get.geojs.io/v1/ip/geo.json', 4500);
    if (res.ok) {
      const data = (await res.json()) as {
        latitude?: string | number;
        longitude?: string | number;
        city?: string;
        country?: string;
      };
      const lat = Number(data.latitude);
      const lng = Number(data.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return { lat, lng, city: data.city, country: data.country };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export interface DetectedLocationResult {
  city: CityPreset;
  source: 'gps' | 'ip';
}

export async function detectUserLocationCity(options?: {
  allowIpFallback?: boolean;
  highAccuracy?: boolean;
}): Promise<DetectedLocationResult> {
  const allowIpFallback = options?.allowIpFallback ?? true;
  const highAccuracy = options?.highAccuracy ?? true;

  let coords: { lat: number; lng: number; source: 'gps' | 'ip'; ipCity?: string; ipCountry?: string } | null =
    null;

  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: highAccuracy,
          timeout: highAccuracy ? 8500 : 6000,
          maximumAge: 60000,
        });
      });
      coords = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        source: 'gps',
      };
    } catch {
      coords = null;
    }
  }

  if (!coords && allowIpFallback) {
    const ipLoc = await detectIpLocationCoords();
    if (ipLoc) {
      coords = {
        lat: ipLoc.lat,
        lng: ipLoc.lng,
        source: 'ip',
        ipCity: ipLoc.city,
        ipCountry: ipLoc.country,
      };
    }
  }

  if (!coords) {
    throw new Error('LOCATION_UNAVAILABLE');
  }

  const place = await reverseGeocodeCoords(
    coords.lat,
    coords.lng,
    coords.ipCity,
    coords.ipCountry
  );

  return {
    source: coords.source,
    city: {
      id: 'gps',
      nameKu: place.nameKu,
      nameAr: place.nameAr,
      nameEn: place.nameEn,
      cityQuery: place.nameEn,
      countryQuery: place.country,
      lat: Number(coords.lat.toFixed(4)),
      lng: Number(coords.lng.toFixed(4)),
    },
  };
}

