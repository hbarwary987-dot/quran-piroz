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

export const KURDISTAN_TIMETABLE_METHOD_ID = 100;

export const KURDISTAN_TIMETABLE_CITIES = new Set([
  'duhok',
  'zakho',
  'akre',
  'amedi',
  'soran',
  'erbil',
  'sulaymaniyah',
  'kirkuk',
  'halabja',
]);

export function hasKurdistanTimetableCity(cityId?: string): boolean {
  return Boolean(cityId && KURDISTAN_TIMETABLE_CITIES.has(cityId));
}

export const CALCULATION_METHODS: CalculationMethodOption[] = [
  {
    id: KURDISTAN_TIMETABLE_METHOD_ID,
    labelKu: 'خشتەیێ فەرمی یێ کوردستانێ (٣٦٦ ڕۆژ ئۆفلاین)',
    shortKu: 'کوردستان · خشتەیێ فەرمی (ئۆفلاین)',
  },
  { id: 3, labelKu: 'دەستەیا جیهانی یا ئیسلامی (MWL)', shortKu: 'MWL · کوردستان و ئورۆپا' },
  { id: 4, labelKu: 'ئوممولقورا (مەککەیا پیرۆز)', shortKu: 'أم القرى · مەککە' },
  { id: 5, labelKu: 'دەستەیا گشتی یا میسرێ', shortKu: 'المصرية · عەرەبی' },
  { id: 13, labelKu: 'سەرۆکاتیا ئایینی یا تورکیا (Diyanet)', shortKu: 'Diyanet · تورکیا' },
  { id: 2, labelKu: 'کۆمەڵەیا ئیسلامی یا ئەمریکا (ISNA)', shortKu: 'ISNA · ئەمریکا' },
  { id: 1, labelKu: 'زانکۆیا زانستێن ئیسلامی (کەراچی)', shortKu: 'Karachi · حەنەفی' },
];

const PRAYER_OFFSETS_STORAGE_KEY = 'quran_prayer_offsets';
const PRAYER_CALC_PREFS_KEY = 'quran_prayer_calc_prefs';
const KURDISTAN_TABLE_MIGRATION_KEY = 'quran_kurdistan_table_v1';

export const DEFAULT_PRAYER_CALC_PREFS: PrayerCalculationPrefs = {
  method: KURDISTAN_TIMETABLE_METHOD_ID,
  school: 0,
};

function runKurdistanTableMigration(): void {
  try {
    if (localStorage.getItem(KURDISTAN_TABLE_MIGRATION_KEY)) return;
    localStorage.setItem(KURDISTAN_TABLE_MIGRATION_KEY, '1');

    // Preserve explicit Hanafi choice if the user had set it; default method switches to the official 366-day Kurdistan table.
    let nextSchool: AsrSchool = 0;
    try {
      const rawCalc = localStorage.getItem(PRAYER_CALC_PREFS_KEY);
      if (rawCalc) {
        const parsed = JSON.parse(rawCalc) as Partial<PrayerCalculationPrefs>;
        nextSchool = parsed.school === 1 ? 1 : 0;
      }
    } catch {
      // ignore
    }
    localStorage.setItem(
      PRAYER_CALC_PREFS_KEY,
      JSON.stringify({ method: KURDISTAN_TIMETABLE_METHOD_ID, school: nextSchool })
    );

    // Reset Duhok (and supported Kurdistan cities) offsets to 0 so the official timetable is never double-shifted.
    const byCity = readOffsetsByCityMap();
    for (const cid of KURDISTAN_TIMETABLE_CITIES) {
      byCity[cid] = { ...ZERO_PRAYER_OFFSETS };
    }
    localStorage.setItem(PRAYER_OFFSETS_BY_CITY_STORAGE_KEY, JSON.stringify(byCity));
    if (KURDISTAN_TIMETABLE_CITIES.has(readActiveCityIdFromStorage())) {
      localStorage.setItem(PRAYER_OFFSETS_STORAGE_KEY, JSON.stringify(ZERO_PRAYER_OFFSETS));
    }
  } catch {
    // ignore
  }
}

export function getPrayerCalcPrefs(): PrayerCalculationPrefs {
  try {
    runKurdistanTableMigration();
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

const PRAYER_OFFSETS_BY_CITY_STORAGE_KEY = 'quran_prayer_offsets_by_city';
const PRAYER_DUHOK_OFFSETS_MIGRATION_KEY = 'quran_duhok_offsets_v1';

export const ZERO_PRAYER_OFFSETS: PrayerOffsets = {
  Fajr: 0,
  Dhuhr: 0,
  Asr: 0,
  Maghrib: 0,
  Isha: 0,
};

export const DEFAULT_PRAYER_OFFSETS: PrayerOffsets = {
  Fajr: -4,
  Dhuhr: 8,
  Asr: 8,
  Maghrib: 5,
  Isha: -3,
};

export function getDefaultPrayerOffsetsForCity(
  cityId?: string,
  method?: number
): PrayerOffsets {
  const effectiveMethod = method ?? readCalcMethodFromStorage();
  if (effectiveMethod === KURDISTAN_TIMETABLE_METHOD_ID && hasKurdistanTimetableCity(cityId || 'duhok')) {
    return { ...ZERO_PRAYER_OFFSETS };
  }
  if (!cityId || cityId === 'duhok') {
    return { ...DEFAULT_PRAYER_OFFSETS };
  }
  return { ...ZERO_PRAYER_OFFSETS };
}

function readCalcMethodFromStorage(): number {
  try {
    const raw = localStorage.getItem(PRAYER_CALC_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PrayerCalculationPrefs>;
      if (CALCULATION_METHODS.some((m) => m.id === Number(parsed.method))) {
        return Number(parsed.method);
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_PRAYER_CALC_PREFS.method;
}

function readActiveCityIdFromStorage(): string {
  try {
    const raw = localStorage.getItem('quran_city');
    if (raw) {
      const parsed = JSON.parse(raw) as { id?: unknown };
      if (typeof parsed.id === 'string' && parsed.id.trim()) {
        return parsed.id.trim();
      }
    }
  } catch {
    // ignore
  }
  return 'duhok';
}

function clampOffsetMap(raw: Partial<PrayerOffsets>, fallback: PrayerOffsets): PrayerOffsets {
  const clamp = (val: unknown, fb: number) => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.max(-60, Math.min(60, Math.round(n))) : fb;
  };
  return {
    Fajr: clamp(raw.Fajr, fallback.Fajr),
    Dhuhr: clamp(raw.Dhuhr, fallback.Dhuhr),
    Asr: clamp(raw.Asr, fallback.Asr),
    Maghrib: clamp(raw.Maghrib, fallback.Maghrib),
    Isha: clamp(raw.Isha, fallback.Isha),
  };
}

function readOffsetsByCityMap(): Record<string, PrayerOffsets> {
  try {
    const raw = localStorage.getItem(PRAYER_OFFSETS_BY_CITY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<PrayerOffsets>>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, PrayerOffsets> = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (val && typeof val === 'object') {
        out[key] = clampOffsetMap(val, getDefaultPrayerOffsetsForCity(key));
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function getPrayerOffsets(cityId?: string): PrayerOffsets {
  const resolvedCityId = cityId?.trim() || readActiveCityIdFromStorage();
  try {
    runKurdistanTableMigration();
    const cityDefaults = getDefaultPrayerOffsetsForCity(resolvedCityId);
    const migrated = localStorage.getItem(PRAYER_DUHOK_OFFSETS_MIGRATION_KEY);
    if (!migrated) {
      localStorage.setItem(PRAYER_DUHOK_OFFSETS_MIGRATION_KEY, '1');
      const byCity = readOffsetsByCityMap();
      byCity.duhok = { ...cityDefaults };
      localStorage.setItem(PRAYER_OFFSETS_BY_CITY_STORAGE_KEY, JSON.stringify(byCity));
      if (resolvedCityId === 'duhok') {
        localStorage.setItem(PRAYER_OFFSETS_STORAGE_KEY, JSON.stringify(cityDefaults));
      }
      return { ...cityDefaults };
    }

    const byCity = readOffsetsByCityMap();
    if (byCity[resolvedCityId]) {
      return { ...byCity[resolvedCityId] };
    }

    // Legacy fallback only for Duhok when using non-timetable methods
    if (
      resolvedCityId === 'duhok' &&
      readCalcMethodFromStorage() !== KURDISTAN_TIMETABLE_METHOD_ID
    ) {
      const legacyRaw = localStorage.getItem(PRAYER_OFFSETS_STORAGE_KEY);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw) as Partial<PrayerOffsets>;
        return clampOffsetMap(parsed, cityDefaults);
      }
    }

    return { ...cityDefaults };
  } catch {
    return { ...getDefaultPrayerOffsetsForCity(resolvedCityId) };
  }
}

export function savePrayerOffsets(offsets: PrayerOffsets, cityId?: string): void {
  const resolvedCityId = cityId?.trim() || readActiveCityIdFromStorage();
  const clean = clampOffsetMap(offsets, getDefaultPrayerOffsetsForCity(resolvedCityId));
  try {
    const byCity = readOffsetsByCityMap();
    byCity[resolvedCityId] = clean;
    localStorage.setItem(PRAYER_OFFSETS_BY_CITY_STORAGE_KEY, JSON.stringify(byCity));
    if (resolvedCityId === readActiveCityIdFromStorage()) {
      localStorage.setItem(PRAYER_OFFSETS_STORAGE_KEY, JSON.stringify(clean));
    }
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

export const HIJRI_OFFSET_STORAGE_KEY = 'quran_hijri_offset';
export const HIJRI_OFFSET_EVENT = 'hijri-offset-updated';

export function getHijriDayOffset(): number {
  try {
    const saved = Number(localStorage.getItem(HIJRI_OFFSET_STORAGE_KEY) ?? '0');
    if (!Number.isFinite(saved)) return 0;
    return Math.max(-2, Math.min(2, Math.round(saved)));
  } catch {
    return 0;
  }
}

export function setHijriDayOffset(offset: number): void {
  const clamped = Math.max(-2, Math.min(2, Math.round(offset)));
  try {
    localStorage.setItem(HIJRI_OFFSET_STORAGE_KEY, String(clamped));
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(HIJRI_OFFSET_EVENT));
  }
}

function makeUtcDateFromLocalDay(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

function formatUtcISO(utcDate: Date): string {
  const yyyy = utcDate.getUTCFullYear();
  const mm = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(utcDate.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatUtcDDMMYYYY(utcDate: Date): string {
  const yyyy = utcDate.getUTCFullYear();
  const mm = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(utcDate.getUTCDate()).padStart(2, '0');
  return `${dd}-${mm}-${yyyy}`;
}

function getRawUmmAlQuraParts(utcDate: Date): {
  day: number;
  month: number;
  year: number;
  monthAr: string;
} {
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = fmt.formatToParts(utcDate);
    const day = Number(parts.find((p) => p.type === 'day')?.value ?? 1);
    const month = Number(parts.find((p) => p.type === 'month')?.value ?? 1);
    const yearRaw = parts.find((p) => p.type === 'year')?.value ?? '1448';
    const year = Number(yearRaw.replace(/\D/g, '')) || 1448;
    return {
      day,
      month,
      year,
      monthAr: HIJRI_MONTHS_AR[month - 1] ?? HIJRI_MONTHS_AR[0],
    };
  } catch {
    return {
      day: 1,
      month: 1,
      year: 1448,
      monthAr: HIJRI_MONTHS_AR[0],
    };
  }
}

export function getLocalHijriParts(
  date: Date,
  dayOffset = 0
): {
  day: number;
  month: number;
  year: number;
  monthAr: string;
  weekdayAr: string;
  weekdayEn: string;
} {
  const baseUtc = makeUtcDateFromLocalDay(date);
  const shiftedUtc = new Date(baseUtc.getTime() + dayOffset * 86400000);
  const raw = getRawUmmAlQuraParts(shiftedUtc);
  const wd = baseUtc.getUTCDay();
  return {
    day: raw.day,
    month: raw.month,
    year: raw.year,
    monthAr: raw.monthAr,
    weekdayAr: WEEKDAYS_AR[wd],
    weekdayEn: WEEKDAYS_EN[wd],
  };
}

export function getTodayHijriSync(dayOffset = getHijriDayOffset()): {
  day: number;
  month: number;
  year: number;
  monthAr: string;
  weekdayAr: string;
  weekdayEn: string;
  gregorianDate: string;
} {
  const now = new Date();
  const parts = getLocalHijriParts(now, dayOffset);
  return {
    ...parts,
    gregorianDate: formatDDMMYYYY(now),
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

function getMethodAngles(method: number): {
  fajrAngle: number;
  ishaAngle?: number;
  ishaIntervalMin?: number;
} {
  switch (method) {
    case 1: // Karachi
      return { fajrAngle: 18, ishaAngle: 18 };
    case 2: // ISNA
      return { fajrAngle: 15, ishaAngle: 15 };
    case 4: // Umm al-Qura
      return { fajrAngle: 18.5, ishaIntervalMin: 90 };
    case 5: // Egyptian
      return { fajrAngle: 19.5, ishaAngle: 17.5 };
    case 13: // Diyanet (Turkey)
      return { fajrAngle: 18, ishaAngle: 17 };
    case 3: // MWL
    default:
      return { fajrAngle: 18, ishaAngle: 17 };
  }
}

function getPresetTimeZone(preset?: { countryQuery?: string; id?: string }): string | null {
  if (!preset) return null;
  if (preset.id === 'london' || preset.countryQuery === 'United Kingdom') return 'Europe/London';
  if (preset.id === 'istanbul' || preset.countryQuery === 'Turkey') return 'Europe/Istanbul';
  if (preset.id === 'makkah' || preset.id === 'madinah' || preset.countryQuery === 'Saudi Arabia') {
    return 'Asia/Riyadh';
  }
  if (preset.countryQuery === 'Iraq' || preset.id === 'duhok' || preset.id === 'erbil' || preset.id === 'sulaymaniyah' || preset.id === 'zakho' || preset.id === 'akre' || preset.id === 'amedi' || preset.id === 'soran' || preset.id === 'kirkuk' || preset.id === 'halabja' || preset.id === 'baghdad') {
    return 'Asia/Baghdad';
  }
  return null;
}

function getTimeZoneOffsetHours(date: Date, timeZone?: string | null): number {
  if (!timeZone) return -date.getTimezoneOffset() / 60;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).formatToParts(date);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
    const utcFromParts = Date.UTC(
      get('year'),
      get('month') - 1,
      get('day'),
      get('hour') === 24 ? 0 : get('hour'),
      get('minute'),
      get('second')
    );
    return Math.round(((utcFromParts - date.getTime()) / 3600000) * 4) / 4;
  } catch {
    return -date.getTimezoneOffset() / 60;
  }
}

function toLocalDateISO(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function calculateOfflinePrayerTimings(
  lat: number,
  lng: number,
  date: Date,
  school: AsrSchool = 0,
  method = 3,
  timeZone?: string | null
): PrayerTimesData['timings'] {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor(
    (date.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
  );
  const tzOffsetHours = getTimeZoneOffsetHours(date, timeZone);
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
  const methodCfg = getMethodAngles(method);

  const fajr = solarNoon - hourAngle(90 + methodCfg.fajrAngle);
  const sunrise = solarNoon - hourAngle(90.833);
  const dhuhr = solarNoon + 0.03;
  const asr = solarNoon + hourAngle(asrAngle);
  const maghrib = solarNoon + hourAngle(90.833);
  const isha =
    methodCfg.ishaIntervalMin !== undefined
      ? maghrib + methodCfg.ishaIntervalMin / 60
      : solarNoon + hourAngle(90 + (methodCfg.ishaAngle ?? 17));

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

interface KurdistanTimetableFile {
  source: string;
  updatedAt: string;
  cities: Record<string, Record<string, string>>;
}

let kurdistanTimetableCache: KurdistanTimetableFile | null = null;
let kurdistanTimetablePromise: Promise<KurdistanTimetableFile | null> | null = null;

async function loadKurdistanTimetable(): Promise<KurdistanTimetableFile | null> {
  if (kurdistanTimetableCache) return kurdistanTimetableCache;
  if (!kurdistanTimetablePromise) {
    kurdistanTimetablePromise = fetch('/data/kurdistan_prayer_times.json?v=2')
      .then((res) => (res.ok ? (res.json() as Promise<KurdistanTimetableFile>) : null))
      .then((data) => {
        if (data?.cities) {
          kurdistanTimetableCache = data;
          return data;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        if (!kurdistanTimetableCache) kurdistanTimetablePromise = null;
      });
  }
  return kurdistanTimetablePromise;
}

function getMMDDKey(date: Date): string {
  return `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function parsePackedTimings(packed?: string): PrayerTimesData['timings'] | null {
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

function shouldUseKurdistanTimetable(cityId: string, prefs: PrayerCalculationPrefs): boolean {
  return (
    prefs.method === KURDISTAN_TIMETABLE_METHOD_ID &&
    prefs.school === 0 &&
    hasKurdistanTimetableCity(cityId)
  );
}

function toAladhanMethod(method: number): number {
  return method === KURDISTAN_TIMETABLE_METHOD_ID ? 3 : method;
}

export async function fetchPrayerTimesByCity(preset: CityPreset): Promise<PrayerTimesData> {
  const prefs = getPrayerCalcPrefs();
  if (preset.id === 'gps') {
    return fetchPrayerTimesByCoords(preset.lat, preset.lng, preset.nameKu);
  }

  // Primary offline-first source: official 366-day Kurdistan Awqaf timetable
  if (shouldUseKurdistanTimetable(preset.id, prefs)) {
    const table = await loadKurdistanTimetable();
    const now = new Date();
    const timings = parsePackedTimings(table?.cities?.[preset.id]?.[getMMDDKey(now)]);
    if (timings) {
      const hNow = getTodayHijriSync(getHijriDayOffset());
      return {
        city: preset.nameEn,
        country: preset.countryQuery,
        dateReadable: now.toDateString(),
        hijriDate: `${hNow.day} ${hNow.monthAr} ${hNow.year}`,
        hijriMonthAr: hNow.monthAr,
        hijriMonthEn: hNow.monthAr,
        hijriYear: String(hNow.year),
        timings,
        latitude: preset.lat,
        longitude: preset.lng,
      };
    }
  }

  const apiMethod = toAladhanMethod(prefs.method);
  const cacheKey = `quran_prayer_cache_${preset.id}_m${apiMethod}_s${prefs.school}`;
  const todayISO = toLocalDateISO(new Date());
  const cityTimeZone = getPresetTimeZone(preset);
  try {
    const res = await fetch(
      `https://api.aladhan.com/v1/timings?latitude=${preset.lat}&longitude=${preset.lng}&method=${apiMethod}&school=${prefs.school}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const d = json.data;
    const offset = getHijriDayOffset();
    const hNow = getTodayHijriSync(offset);
    const result: PrayerTimesData = {
      city: preset.nameEn,
      country: preset.countryQuery,
      dateReadable: d.date.readable,
      hijriDate: `${hNow.day} ${hNow.monthAr} ${hNow.year}`,
      hijriMonthAr: hNow.monthAr,
      hijriMonthEn: d.date.hijri.month.en,
      hijriYear: String(hNow.year),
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
      localStorage.setItem(
        cacheKey,
        JSON.stringify({ ...result, cachedDateISO: todayISO })
      );
    } catch {
      // ignore
    }
    return result;
  } catch {
    try {
      const cachedRaw = localStorage.getItem(cacheKey);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as PrayerTimesData & { cachedDateISO?: string };
        // Only reuse cached timings when they match today's date
        if (parsed.cachedDateISO === todayISO) {
          const hNow = getTodayHijriSync(getHijriDayOffset());
          return {
            ...parsed,
            hijriDate: `${hNow.day} ${hNow.monthAr} ${hNow.year}`,
            hijriMonthAr: hNow.monthAr,
            hijriYear: String(hNow.year),
          };
        }
      }
    } catch {
      // ignore
    }
    // Pure offline solar fallback using the city's actual timezone
    const now = new Date();
    const h = getTodayHijriSync(getHijriDayOffset());
    return {
      city: preset.nameEn,
      country: preset.countryQuery,
      dateReadable: now.toDateString(),
      hijriDate: `${h.day} ${h.monthAr} ${h.year}`,
      hijriMonthAr: h.monthAr,
      hijriMonthEn: h.monthAr,
      hijriYear: String(h.year),
      timings: calculateOfflinePrayerTimings(
        preset.lat,
        preset.lng,
        now,
        prefs.school,
        apiMethod,
        cityTimeZone
      ),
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

  // Official 366-day Kurdistan timetable works 100% offline for every month
  if (shouldUseKurdistanTimetable(preset.id, prefs)) {
    const table = await loadKurdistanTimetable();
    const cityMap = table?.cities?.[preset.id];
    if (cityMap) {
      const mm = String(month).padStart(2, '0');
      const daysInMonth = new Date(year, month, 0).getDate();
      const map: Record<string, PrayerTimesData['timings']> = {};
      for (let d = 1; d <= daysInMonth; d++) {
        const dd = String(d).padStart(2, '0');
        const parsed = parsePackedTimings(cityMap[`${mm}-${dd}`]);
        if (parsed) {
          map[`${year}-${mm}-${dd}`] = parsed;
        }
      }
      if (Object.keys(map).length > 0) return map;
    }
  }

  const apiMethod = toAladhanMethod(prefs.method);
  const locKey =
    preset.id === 'gps'
      ? `gps_${preset.lat.toFixed(2)}_${preset.lng.toFixed(2)}`
      : preset.id;
  const cacheKey = `quran_prayer_month_${locKey}_${year}_${month}_m${apiMethod}_s${prefs.school}`;
  try {
    const endpoint = `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${preset.lat}&longitude=${preset.lng}&method=${apiMethod}&school=${prefs.school}`;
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
  const apiMethod = toAladhanMethod(prefs.method);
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
      mergedMap[iso] ??
      calculateOfflinePrayerTimings(
        preset.lat,
        preset.lng,
        d,
        prefs.school,
        apiMethod,
        getPresetTimeZone(preset)
      );
    return { dateISO: iso, date: d, timings };
  });
}

export async function fetchPrayerTimesByCoords(
  lat: number,
  lng: number,
  label = 'GPS Location'
): Promise<PrayerTimesData> {
  const prefs = getPrayerCalcPrefs();
  const apiMethod = toAladhanMethod(prefs.method);
  const cacheKey = `quran_prayer_gps_${lat.toFixed(2)}_${lng.toFixed(2)}_m${apiMethod}_s${prefs.school}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const todayISO = toLocalDateISO(new Date());
  try {
    const res = await fetch(
      `https://api.aladhan.com/v1/timings/${timestamp}?latitude=${lat}&longitude=${lng}&method=${apiMethod}&school=${prefs.school}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const d = json.data;
    const hNow = getTodayHijriSync(getHijriDayOffset());
    const result: PrayerTimesData = {
      city: label,
      country: '',
      dateReadable: d.date.readable,
      hijriDate: `${hNow.day} ${hNow.monthAr} ${hNow.year}`,
      hijriMonthAr: hNow.monthAr,
      hijriMonthEn: d.date.hijri.month.en,
      hijriYear: String(hNow.year),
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
      localStorage.setItem(cacheKey, JSON.stringify({ ...result, cachedDateISO: todayISO }));
    } catch {
      // ignore
    }
    return result;
  } catch {
    try {
      const cachedRaw = localStorage.getItem(cacheKey);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as PrayerTimesData & { cachedDateISO?: string };
        if (parsed.cachedDateISO === todayISO) {
          const hNow = getTodayHijriSync(getHijriDayOffset());
          return {
            ...parsed,
            hijriDate: `${hNow.day} ${hNow.monthAr} ${hNow.year}`,
            hijriMonthAr: hNow.monthAr,
            hijriYear: String(hNow.year),
          };
        }
      }
    } catch {
      // ignore
    }
    const now = new Date();
    const h = getTodayHijriSync(getHijriDayOffset());
    return {
      city: label,
      country: '',
      dateReadable: now.toDateString(),
      hijriDate: `${h.day} ${h.monthAr} ${h.year}`,
      hijriMonthAr: h.monthAr,
      hijriMonthEn: h.monthAr,
      hijriYear: String(h.year),
      timings: calculateOfflinePrayerTimings(lat, lng, now, prefs.school, apiMethod),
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

export async function fetchTodayHijri(dayOffset = getHijriDayOffset()): Promise<{
  day: number;
  month: number;
  year: number;
  monthAr: string;
  weekdayAr: string;
  weekdayEn: string;
  gregorianDate: string;
}> {
  const now = new Date();
  const todayStr = formatDDMMYYYY(now);
  const shiftedDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
  const shiftedStr = formatDDMMYYYY(shiftedDate);
  const cacheKey = `quran_hijri_uaq_today_${shiftedStr}`;
  const weekdayIdx = now.getDay();
  try {
    const res = await fetch(`https://api.aladhan.com/v1/gToH/${shiftedStr}?calendarMethod=UAQ`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const h = json.data.hijri;
    const monthNum = Number(h.month.number);
    const result = {
      day: Number(h.day),
      month: monthNum,
      year: Number(h.year),
      monthAr: HIJRI_MONTHS_AR[monthNum - 1] ?? h.month.ar,
      weekdayAr: WEEKDAYS_AR[weekdayIdx],
      weekdayEn: WEEKDAYS_EN[weekdayIdx],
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
      if (cached) {
        const parsed = JSON.parse(cached);
        return {
          ...parsed,
          weekdayAr: WEEKDAYS_AR[weekdayIdx],
          weekdayEn: WEEKDAYS_EN[weekdayIdx],
          gregorianDate: todayStr,
        };
      }
    } catch {
      // ignore
    }
    return getTodayHijriSync(dayOffset);
  }
}

export function buildOfflineHijriMonth(
  hijriMonth: number,
  hijriYear: number,
  dayOffset = 0
): HijriCalendarDay[] {
  // Approximate Gregorian UTC start using Umm al-Qura epoch (~622-07-16 + (year-1)*354.367 + (month-1)*29.53)
  const approxDays = Math.round((hijriYear - 1) * 354.36667 + (hijriMonth - 1) * 29.530588);
  const approxUtcMs = Date.UTC(622, 6, 16) + approxDays * 86400000;
  const days: HijriCalendarDay[] = [];
  for (let delta = -35; delta <= 40; delta++) {
    const rawUtc = new Date(approxUtcMs + delta * 86400000);
    const parts = getRawUmmAlQuraParts(rawUtc);
    if (parts.year === hijriYear && parts.month === hijriMonth) {
      // Inverse of gToH(+dayOffset) is hToG(-dayOffset) so grid dates & weekdays stay exact
      const displayUtc = new Date(rawUtc.getTime() - dayOffset * 86400000);
      const wd = displayUtc.getUTCDay();
      days.push({
        hijriDay: parts.day,
        hijriMonth: parts.month,
        hijriMonthAr: parts.monthAr,
        hijriYear: parts.year,
        gregorianDate: formatUtcDDMMYYYY(displayUtc),
        gregorianDay: displayUtc.getUTCDate(),
        gregorianMonth: displayUtc.getUTCMonth() + 1,
        gregorianYear: displayUtc.getUTCFullYear(),
        weekdayEn: WEEKDAYS_EN[wd],
        weekdayAr: WEEKDAYS_AR[wd],
        holidays: [],
      });
    }
  }
  return days.sort((a, b) => a.hijriDay - b.hijriDay);
}

function shiftCalendarDaysByOffset(
  baseDays: HijriCalendarDay[],
  dayOffset: number
): HijriCalendarDay[] {
  if (dayOffset === 0) return baseDays;
  return baseDays.map((entry) => {
    const baseUtc = new Date(Date.UTC(entry.gregorianYear, entry.gregorianMonth - 1, entry.gregorianDay));
    const displayUtc = new Date(baseUtc.getTime() - dayOffset * 86400000);
    const wd = displayUtc.getUTCDay();
    return {
      ...entry,
      gregorianDate: formatUtcDDMMYYYY(displayUtc),
      gregorianDay: displayUtc.getUTCDate(),
      gregorianMonth: displayUtc.getUTCMonth() + 1,
      gregorianYear: displayUtc.getUTCFullYear(),
      weekdayEn: WEEKDAYS_EN[wd],
      weekdayAr: WEEKDAYS_AR[wd],
    };
  });
}

export async function fetchHijriMonthCalendar(
  hijriMonth: number,
  hijriYear: number,
  dayOffset = getHijriDayOffset()
): Promise<HijriCalendarDay[]> {
  const cacheKey = `quran_hijri_uaq_cal_${hijriYear}_${hijriMonth}`;
  try {
    const res = await fetch(
      `https://api.aladhan.com/v1/hToGCalendar/${hijriMonth}/${hijriYear}?calendarMethod=UAQ`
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
      }) => {
        const gYear = Number(entry.gregorian.year);
        const gMonth = Number(entry.gregorian.month.number);
        const gDay = Number(entry.gregorian.day);
        const utc = new Date(Date.UTC(gYear, gMonth - 1, gDay));
        const wd = utc.getUTCDay();
        const mNum = Number(entry.hijri.month.number);
        return {
          hijriDay: Number(entry.hijri.day),
          hijriMonth: mNum,
          hijriMonthAr: HIJRI_MONTHS_AR[mNum - 1] ?? entry.hijri.month.ar,
          hijriYear: Number(entry.hijri.year),
          gregorianDate: formatUtcDDMMYYYY(utc),
          gregorianDay: gDay,
          gregorianMonth: gMonth,
          gregorianYear: gYear,
          weekdayEn: WEEKDAYS_EN[wd],
          weekdayAr: WEEKDAYS_AR[wd],
          holidays: entry.hijri.holidays ?? [],
        };
      }
    );
    if (mapped.length === 0) throw new Error('Empty calendar');
    try {
      localStorage.setItem(cacheKey, JSON.stringify(mapped));
    } catch {
      // ignore
    }
    return shiftCalendarDaysByOffset(mapped, dayOffset);
  } catch {
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        return shiftCalendarDaysByOffset(JSON.parse(cached) as HijriCalendarDay[], dayOffset);
      }
    } catch {
      // ignore
    }
    return buildOfflineHijriMonth(hijriMonth, hijriYear, dayOffset);
  }
}

export async function convertGregorianToHijri(
  isoDate: string,
  dayOffset = getHijriDayOffset()
): Promise<string> {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return '';
  const baseUtc = new Date(Date.UTC(y, m - 1, d));
  const shiftedUtc = new Date(baseUtc.getTime() + dayOffset * 86400000);
  const wd = baseUtc.getUTCDay();
  const ddStr = String(shiftedUtc.getUTCDate()).padStart(2, '0');
  const mmStr = String(shiftedUtc.getUTCMonth() + 1).padStart(2, '0');
  const yyStr = shiftedUtc.getUTCFullYear();
  try {
    const res = await fetch(`https://api.aladhan.com/v1/gToH/${ddStr}-${mmStr}-${yyStr}?calendarMethod=UAQ`);
    if (!res.ok) throw new Error('Conversion failed');
    const json = await res.json();
    const h = json.data.hijri;
    const mNum = Number(h.month.number);
    return `${WEEKDAYS_AR[wd]} · ${Number(h.day)} ${HIJRI_MONTHS_AR[mNum - 1] ?? h.month.ar} ${Number(h.year)} هـ`;
  } catch {
    const raw = getRawUmmAlQuraParts(shiftedUtc);
    return `${WEEKDAYS_AR[wd]} · ${raw.day} ${raw.monthAr} ${raw.year} هـ`;
  }
}

export async function convertHijriToGregorian(
  day: number,
  month: number,
  year: number,
  dayOffset = getHijriDayOffset()
): Promise<string> {
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  try {
    const res = await fetch(`https://api.aladhan.com/v1/hToG/${dd}-${mm}-${year}?calendarMethod=UAQ`);
    if (!res.ok) throw new Error('Conversion failed');
    const json = await res.json();
    const g = json.data.gregorian;
    const baseUtc = new Date(Date.UTC(Number(g.year), Number(g.month.number) - 1, Number(g.day)));
    const displayUtc = new Date(baseUtc.getTime() - dayOffset * 86400000);
    const wd = displayUtc.getUTCDay();
    return `${WEEKDAYS_EN[wd]} · ${displayUtc.getUTCDate()} / ${displayUtc.getUTCMonth() + 1} / ${displayUtc.getUTCFullYear()}`;
  } catch {
    const monthDays = buildOfflineHijriMonth(month, year, dayOffset);
    const match = monthDays.find((item) => item.hijriDay === day) ?? monthDays[0];
    if (match) {
      return `${match.weekdayEn} · ${match.gregorianDay} / ${match.gregorianMonth} / ${match.gregorianYear}`;
    }
    return '';
  }
}

export type RamadanPhase = 'hidden' | 'countdown' | 'active';

export interface RamadanStatus {
  phase: RamadanPhase;
  hijriYear: number;
  daysUntilStart: number;
  currentDay: number;
  monthLength: number;
  shabanLength?: number;
  startGregorianISO: string;
  endGregorianISO: string;
  todayISO: string;
  days: HijriCalendarDay[];
}

const WEEKDAYS_KU_SHORT: Record<string, string> = {
  Sunday: 'ئێکشەممە',
  Monday: 'دووشەممە',
  Tuesday: 'سێشەممە',
  Wednesday: 'چوارشەممە',
  Thursday: 'پێنجشەممە',
  Friday: 'ئەینی',
  Saturday: 'شەممە',
};

export function getExactDaysUntilOccasion(
  occDay: number,
  occMonth: number,
  now = new Date(),
  dayOffset = getHijriDayOffset()
): number {
  const todayUtc = makeUtcDateFromLocalDay(now);
  const todayHijri = getLocalHijriParts(now, dayOffset);
  const candidateYears = [todayHijri.year, todayHijri.year + 1];

  for (const yr of candidateYears) {
    const monthDays = buildOfflineHijriMonth(occMonth, yr, dayOffset);
    const match = monthDays.find((d) => d.hijriDay === occDay) ?? monthDays[monthDays.length - 1];
    if (!match) continue;
    const targetUtc = Date.UTC(match.gregorianYear, match.gregorianMonth - 1, match.gregorianDay);
    const diff = Math.round((targetUtc - todayUtc.getTime()) / 86400000);
    if (diff >= 0) return diff;
  }
  return 0;
}

/**
 * Evergreen yearly Ramadan lifecycle detector (Umm al-Qura + user sighting offset):
 * - 'active': 1 Ramadan through 29/30 Ramadan
 * - 'countdown': 1 to 30 days before 1 Ramadan
 * - 'hidden': all other days of the year (automatically disappears on 1 Shawwal)
 */
export function getRamadanStatus(
  now = new Date(),
  dayOffset = getHijriDayOffset()
): RamadanStatus {
  const todayUtc = makeUtcDateFromLocalDay(now);
  const todayISO = formatUtcISO(todayUtc);
  const todayHijri = getLocalHijriParts(now, dayOffset);

  // Ramadan Work / Preview Mode override (only honored after v4 auto-mode migration has run)
  try {
    if (
      typeof localStorage !== 'undefined' &&
      localStorage.getItem('quran_ramadan_auto_mode_v4') === '1'
    ) {
      const rawTest = localStorage.getItem('quran_ramadan_test_mode');
      const parsed = rawTest
        ? (JSON.parse(rawTest) as {
            enabled?: boolean;
            mode?: 'auto' | 'countdown' | 'active';
            day?: number;
            daysUntil?: number;
          })
        : { enabled: false, mode: 'auto' as const, day: 1, daysUntil: 15 };

      if (parsed.enabled) {
        const targetYear = todayHijri.month <= 9 ? todayHijri.year : todayHijri.year + 1;
        const days = buildOfflineHijriMonth(9, targetYear, dayOffset).map((d) => ({
          ...d,
          hijriDay: d.hijriDay,
        }));
        const first = days[0];
        const last = days[days.length - 1];
        const startISO = first
          ? formatUtcISO(new Date(Date.UTC(first.gregorianYear, first.gregorianMonth - 1, first.gregorianDay)))
          : todayISO;
        const endISO = last
          ? formatUtcISO(new Date(Date.UTC(last.gregorianYear, last.gregorianMonth - 1, last.gregorianDay)))
          : todayISO;

        if (parsed.mode === 'countdown') {
          const simDaysUntil =
            typeof parsed.daysUntil === 'number' && parsed.daysUntil >= 1 && parsed.daysUntil <= 30
              ? Math.round(parsed.daysUntil)
              : 15;
          return {
            phase: 'countdown',
            hijriYear: targetYear,
            daysUntilStart: simDaysUntil,
            currentDay: 0,
            monthLength: days.length || 30,
            startGregorianISO: startISO,
            endGregorianISO: endISO,
            todayISO,
            days,
          };
        }

        const simDay =
          typeof parsed.day === 'number' && parsed.day >= 1 && parsed.day <= 30
            ? Math.round(parsed.day)
            : 21;
        const simDayRow = days[simDay - 1];
        const simISO = simDayRow
          ? formatUtcISO(
              new Date(
                Date.UTC(simDayRow.gregorianYear, simDayRow.gregorianMonth - 1, simDayRow.gregorianDay)
              )
            )
          : todayISO;
        return {
          phase: 'active',
          hijriYear: targetYear,
          daysUntilStart: 0,
          currentDay: simDay,
          monthLength: days.length || 30,
          startGregorianISO: startISO,
          endGregorianISO: endISO,
          todayISO: simISO,
          days,
        };
      }
    }
  } catch {
    // ignore storage errors
  }

  if (todayHijri.month === 9) {
    const days = buildOfflineHijriMonth(9, todayHijri.year, dayOffset);
    const first = days[0];
    const last = days[days.length - 1];
    return {
      phase: 'active',
      hijriYear: todayHijri.year,
      daysUntilStart: 0,
      currentDay: todayHijri.day,
      monthLength: days.length || 30,
      startGregorianISO: first
        ? formatUtcISO(new Date(Date.UTC(first.gregorianYear, first.gregorianMonth - 1, first.gregorianDay)))
        : todayISO,
      endGregorianISO: last
        ? formatUtcISO(new Date(Date.UTC(last.gregorianYear, last.gregorianMonth - 1, last.gregorianDay)))
        : todayISO,
      todayISO,
      days,
    };
  }

  const targetYear = todayHijri.month < 9 ? todayHijri.year : todayHijri.year + 1;
  const days = buildOfflineHijriMonth(9, targetYear, dayOffset);
  const shabanDays = buildOfflineHijriMonth(8, targetYear, dayOffset);
  const first = days[0];
  const last = days[days.length - 1];
  const startUtcMs = first
    ? Date.UTC(first.gregorianYear, first.gregorianMonth - 1, first.gregorianDay)
    : todayUtc.getTime();
  const daysUntilStart = Math.round((startUtcMs - todayUtc.getTime()) / 86400000);
  // Start strictly on 1 Sha'ban (exactly 1 Islamic month before 1 Ramadan)
  const isCountdownMonth = todayHijri.month === 8 && daysUntilStart >= 1;

  return {
    phase: isCountdownMonth ? 'countdown' : 'hidden',
    hijriYear: targetYear,
    daysUntilStart: Math.max(0, daysUntilStart),
    currentDay: 0,
    monthLength: days.length || 30,
    shabanLength: shabanDays.length || 30,
    startGregorianISO: first
      ? formatUtcISO(new Date(Date.UTC(first.gregorianYear, first.gregorianMonth - 1, first.gregorianDay)))
      : todayISO,
    endGregorianISO: last
      ? formatUtcISO(new Date(Date.UTC(last.gregorianYear, last.gregorianMonth - 1, last.gregorianDay)))
      : todayISO,
    todayISO,
    days,
  };
}

export interface ImsakiyahDay {
  hijriDay: number;
  weekdayKu: string;
  gregorianLabel: string;
  isoDate: string;
  imsak: string;
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  isToday: boolean;
}

export async function fetchRamadanImsakiyah(
  preset: CityPreset,
  status: RamadanStatus,
  offsets: PrayerOffsets = getPrayerOffsets(preset.id)
): Promise<ImsakiyahDay[]> {
  const prefs = getPrayerCalcPrefs();
  const monthPairs = new Set<string>();
  for (const d of status.days) {
    monthPairs.add(`${d.gregorianYear}-${d.gregorianMonth}`);
  }

  const mergedMap: Record<string, PrayerTimesData['timings']> = {};
  await Promise.all(
    Array.from(monthPairs).map(async (pair) => {
      const [yStr, mStr] = pair.split('-');
      const monthMap = await fetchMonthCalendarTimings(preset, Number(yStr), Number(mStr));
      Object.assign(mergedMap, monthMap);
    })
  );

  return status.days.map((d) => {
    const gDate = new Date(d.gregorianYear, d.gregorianMonth - 1, d.gregorianDay);
    const isoDate = `${d.gregorianYear}-${String(d.gregorianMonth).padStart(2, '0')}-${String(
      d.gregorianDay
    ).padStart(2, '0')}`;
    const baseTimings =
      mergedMap[isoDate] ??
      calculateOfflinePrayerTimings(
        preset.lat,
        preset.lng,
        gDate,
        prefs.school,
        toAladhanMethod(prefs.method),
        getPresetTimeZone(preset)
      );
    const adjusted = applyPrayerOffsets(baseTimings, offsets);
    return {
      hijriDay: d.hijriDay,
      weekdayKu: WEEKDAYS_KU_SHORT[d.weekdayEn] ?? d.weekdayAr,
      gregorianLabel: `${d.gregorianDay}/${d.gregorianMonth}`,
      isoDate,
      imsak: shiftTimeHHMM(adjusted.Fajr, -10),
      fajr: adjusted.Fajr,
      sunrise: adjusted.Sunrise,
      dhuhr: adjusted.Dhuhr,
      asr: adjusted.Asr,
      maghrib: adjusted.Maghrib,
      isha: adjusted.Isha,
      isToday: isoDate === status.todayISO,
    };
  });
}

export type HeroThemeId = 'normal' | 'ramadan' | 'eid';
export type HeroThemePreference = 'auto' | HeroThemeId;

export const HERO_THEME_STORAGE_KEY = 'quran_hero_theme_pref';
export const HERO_THEME_EVENT = 'hero-theme-updated';

export function getHeroThemePreference(): HeroThemePreference {
  try {
    const raw = localStorage.getItem(HERO_THEME_STORAGE_KEY);
    if (raw === 'auto' || raw === 'normal' || raw === 'ramadan' || raw === 'eid') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

export function setHeroThemePreference(pref: HeroThemePreference): void {
  try {
    localStorage.setItem(HERO_THEME_STORAGE_KEY, pref);
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(HERO_THEME_EVENT));
  }
}

/**
 * Evergreen seasonal Hero card theme resolver (Umm al-Qura + sighting offset):
 * - 'eid': 1–3 Shawwal (Eid al-Fitr) & 10–13 Dhul Hijjah (Eid al-Adha)
 * - 'ramadan': 30 days before 1 Ramadan through 29/30 Ramadan
 * - 'normal': all other days of the year
 */
export function getActiveHeroTheme(
  now = new Date(),
  dayOffset = getHijriDayOffset()
): HeroThemeId {
  const hijri = getLocalHijriParts(now, dayOffset);
  if (hijri.month === 10 && hijri.day >= 1 && hijri.day <= 3) return 'eid';
  if (hijri.month === 12 && hijri.day >= 10 && hijri.day <= 13) return 'eid';
  const ramadan = getRamadanStatus(now, dayOffset);
  if (ramadan.phase === 'active') return 'ramadan';
  return 'normal';
}

export function getEidGreetingLabel(
  now = new Date(),
  dayOffset = getHijriDayOffset()
): string {
  const hijri = getLocalHijriParts(now, dayOffset);
  if (hijri.month === 10 && hijri.day >= 1 && hijri.day <= 3) {
    return 'جەژنا ڕەمەزانێ پیرۆز بیت';
  }
  if (hijri.month === 12 && hijri.day >= 10 && hijri.day <= 13) {
    return 'جەژنا قوربانیێ پیرۆز بیت';
  }
  return 'جەژنا هەوە پیرۆز بیت';
}

export type PrayerSkyPhase = 'fajr' | 'day' | 'maghrib' | 'night';

function hhmmToMinutes(hhmm?: string, fallback = 0): number {
  if (!hhmm) return fallback;
  const clean = hhmm.split(' ')[0];
  const [h, m] = clean.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallback;
  return h * 60 + m;
}

/**
 * Determines the atmospheric sky phase for the Prayer Times hero card
 * based on today's adjusted prayer schedule.
 */
export function getPrayerSkyPhase(
  timings: Pick<PrayerTimesData['timings'], 'Fajr' | 'Sunrise' | 'Maghrib' | 'Isha'> | null | undefined,
  now = new Date()
): PrayerSkyPhase {
  const mins = now.getHours() * 60 + now.getMinutes();
  const fajr = hhmmToMinutes(timings?.Fajr, 5 * 60 + 30);
  const sunrise = hhmmToMinutes(timings?.Sunrise, 7 * 60);
  const maghrib = hhmmToMinutes(timings?.Maghrib, 17 * 60);
  const isha = hhmmToMinutes(timings?.Isha, 18 * 60 + 30);

  if (mins >= fajr - 45 && mins < sunrise + 30) return 'fajr';
  if (mins >= sunrise + 30 && mins < maghrib - 55) return 'day';
  if (mins >= maghrib - 55 && mins < isha) return 'maghrib';
  return 'night';
}

export function getSkyArcProgress(
  timings: Pick<PrayerTimesData['timings'], 'Fajr' | 'Sunrise' | 'Maghrib'> | null | undefined,
  now = new Date()
): { progress: number; isDaytime: boolean } {
  const mins = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const sunrise = hhmmToMinutes(timings?.Sunrise, 7 * 60);
  const maghrib = hhmmToMinutes(timings?.Maghrib, 17 * 60);

  if (mins >= sunrise && mins <= maghrib) {
    const span = Math.max(1, maghrib - sunrise);
    return { progress: Math.min(1, Math.max(0, (mins - sunrise) / span)), isDaytime: true };
  }
  const nightSpan = Math.max(1, 1440 - (maghrib - sunrise));
  const elapsed = mins > maghrib ? mins - maghrib : 1440 - maghrib + mins;
  return { progress: Math.min(1, Math.max(0, elapsed / nightSpan)), isDaytime: false };
}

export type MoonPhaseKind =
  | 'new'
  | 'waxing_crescent'
  | 'first_quarter'
  | 'waxing_gibbous'
  | 'full'
  | 'waning_gibbous'
  | 'last_quarter'
  | 'waning_crescent';

export type MoonPhaseOverride = 'auto' | 'crescent' | 'full' | 'new';

export interface MoonPhaseInfo {
  /** Normalized cycle position in [0, 1): 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter */
  phase: number;
  /** Days since last astronomical new moon (0..29.53) */
  ageDays: number;
  /** Lit fraction of the lunar disc (0..1) */
  illumination: number;
  /** True when the moon is visibly lit (hidden during new moon / محاق) */
  isVisible: boolean;
  /** True during waxing half (right side lit in Northern Hemisphere / Kurdistan) */
  isWaxing: boolean;
  kind: MoonPhaseKind;
  labelKu: string;
}

const SYNODIC_MONTH_DAYS = 29.530588853;
const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

/**
 * Computes the astronomical lunar phase for any Date (or manual preview override).
 * Accurate within a couple of hours globally using the J2000 synodic epoch.
 */
export function getMoonPhaseInfo(
  date = new Date(),
  override: MoonPhaseOverride = 'auto'
): MoonPhaseInfo {
  let phase: number;
  if (override === 'new') {
    phase = 0;
  } else if (override === 'crescent') {
    phase = 0.13;
  } else if (override === 'full') {
    phase = 0.5;
  } else {
    const daysSince = (date.getTime() - KNOWN_NEW_MOON_MS) / 86400000;
    const raw = (daysSince % SYNODIC_MONTH_DAYS) / SYNODIC_MONTH_DAYS;
    phase = raw < 0 ? raw + 1 : raw;
  }

  const ageDays = phase * SYNODIC_MONTH_DAYS;
  const illumination = (1 - Math.cos(2 * Math.PI * phase)) / 2;
  const isWaxing = phase < 0.5;
  const isVisible = illumination >= 0.04;

  let kind: MoonPhaseKind;
  let labelKu: string;
  if (illumination < 0.04) {
    kind = 'new';
    labelKu = 'هەیڤا نەدیار';
  } else if (illumination >= 0.95) {
    kind = 'full';
    labelKu = 'هەیڤا تەمام';
  } else if (isWaxing) {
    if (phase < 0.21) {
      kind = 'waxing_crescent';
      labelKu = 'هیلالا نوی';
    } else if (phase < 0.29) {
      kind = 'first_quarter';
      labelKu = 'نیڤا ئێکێ';
    } else {
      kind = 'waxing_gibbous';
      labelKu = 'بەرەڤ تەمامبوونێ';
    }
  } else {
    if (phase < 0.71) {
      kind = 'waning_gibbous';
      labelKu = 'پشتی تەمامبوونێ';
    } else if (phase < 0.79) {
      kind = 'last_quarter';
      labelKu = 'نیڤا دووماهێ';
    } else {
      kind = 'waning_crescent';
      labelKu = 'هیلالا کێمبووی';
    }
  }

  return { phase, ageDays, illumination, isVisible, isWaxing, kind, labelKu };
}

export type RealisticSkyOverride = 'auto' | 'sunrise' | 'day' | 'sunset' | 'night';

export interface RealisticSkyState {
  stage: 'night' | 'dawn' | 'sunrise' | 'day' | 'sunset' | 'dusk';
  /** 0 = pure night photograph, 1 = pure daytime photograph */
  dayOpacity: number;
  /** Warm peach/gold horizon glow intensity during dawn & sunrise (0..1) */
  sunriseGlow: number;
  /** Crimson/amber horizon glow intensity during sunset & dusk (0..1) */
  sunsetGlow: number;
  /** Night star visibility (0..1) */
  starOpacity: number;
  /** Mosque balcony lantern intensity (0.12 quiet day .. 1.0 blazing night) */
  lanternOpacity: number;
  /** Sun disc visibility (0..1) and coordinates inside the 3:4 frame (%) */
  sunOpacity: number;
  sunX: number;
  sunY: number;
  /** Moon visibility multiplier based on ambient sky brightness (0..1) */
  moonSkyOpacity: number;
  stageLabelKu: string;
}

/**
 * Computes continuous, physically grounded lighting, sun trajectory,
 * horizon warmth, lantern brightness, and star/moon visibility from
 * the city's actual prayer times.
 */
export function getRealisticSkyState(
  timings: Pick<PrayerTimesData['timings'], 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Maghrib' | 'Isha'> | null | undefined,
  now = new Date(),
  override: RealisticSkyOverride = 'auto'
): RealisticSkyState {
  const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
  const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp01(t);

  if (override === 'sunrise') {
    return {
      stage: 'sunrise',
      dayOpacity: 0.72,
      sunriseGlow: 0.94,
      sunsetGlow: 0,
      starOpacity: 0.08,
      lanternOpacity: 0,
      sunOpacity: 0.94,
      sunX: 16.5,
      sunY: 46,
      moonSkyOpacity: 0,
      stageLabelKu: 'ڕۆژهەڵات',
    };
  }
  if (override === 'day') {
    return {
      stage: 'day',
      dayOpacity: 1,
      sunriseGlow: 0,
      sunsetGlow: 0,
      starOpacity: 0,
      lanternOpacity: 0,
      sunOpacity: 0.95,
      sunX: 50,
      sunY: 16,
      moonSkyOpacity: 0,
      stageLabelKu: 'ڕۆژ',
    };
  }
  if (override === 'sunset') {
    return {
      stage: 'sunset',
      dayOpacity: 0.42,
      sunriseGlow: 0,
      sunsetGlow: 0.98,
      starOpacity: 0.2,
      lanternOpacity: 0,
      sunOpacity: 0.92,
      sunX: 83.5,
      sunY: 47.5,
      moonSkyOpacity: 0,
      stageLabelKu: 'ڕۆژئاڤا',
    };
  }
  if (override === 'night') {
    return {
      stage: 'night',
      dayOpacity: 0,
      sunriseGlow: 0,
      sunsetGlow: 0,
      starOpacity: 1,
      lanternOpacity: 1,
      sunOpacity: 0,
      sunX: 50,
      sunY: 62,
      moonSkyOpacity: 1,
      stageLabelKu: 'شەڤ',
    };
  }

  const mins = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const fajr = hhmmToMinutes(timings?.Fajr, 5 * 60 + 30);
  const sunrise = hhmmToMinutes(timings?.Sunrise, 7 * 60);
  const maghrib = hhmmToMinutes(timings?.Maghrib, 17 * 60);
  const isha = hhmmToMinutes(timings?.Isha, 18 * 60 + 30);

  // Realistic solar arc from the very bottom left sky horizon (Sunrise)
  // over midday zenith down to the very bottom right sky horizon (Sunset).
  const sunStart = sunrise - 12;
  const sunEnd = maghrib + 8;
  const daySpan = Math.max(1, sunEnd - sunStart);
  const sunT = clamp01((mins - sunStart) / daySpan);
  const invT = 1 - sunT;
  const sunX =
    invT * invT * invT * 9.5 +
    3 * invT * invT * sunT * 28 +
    3 * invT * sunT * sunT * 76 +
    sunT * sunT * sunT * 92.5;
  const sunY =
    invT * invT * invT * 52 +
    3 * invT * invT * sunT * 8 +
    3 * invT * sunT * sunT * 8 +
    sunT * sunT * sunT * 53;

  let stage: RealisticSkyState['stage'] = 'night';
  let dayOpacity = 0;
  let sunriseGlow = 0;
  let sunsetGlow = 0;
  let sunOpacity = 0;
  let lanternOpacity = 1;
  let moonSkyOpacity = 1;
  let stageLabelKu = 'شەڤ';

  if (mins >= fajr - 35 && mins < sunrise - 12) {
    // Pre-dawn twilight: lights stay gently on until sunrise approaches, then fade cleanly off
    const t = (mins - (fajr - 35)) / Math.max(1, sunrise - 12 - (fajr - 35));
    stage = 'dawn';
    dayOpacity = lerp(0, 0.42, t);
    sunriseGlow = lerp(0.18, 0.78, t);
    sunOpacity = 0;
    lanternOpacity = lerp(1, 0, clamp01(t * 1.15));
    moonSkyOpacity = clamp01(1 - t * 1.35);
    stageLabelKu = 'سپێدە';
  } else if (mins >= sunrise - 12 && mins < sunrise + 48) {
    // Golden sunrise emerging directly from the bottom left horizon — ALL mosque & street lights OFF
    const t = (mins - (sunrise - 12)) / 60;
    stage = 'sunrise';
    dayOpacity = lerp(0.42, 1, t);
    sunriseGlow = t < 0.35 ? lerp(0.78, 0.96, t / 0.35) : lerp(0.96, 0, (t - 0.35) / 0.65);
    sunOpacity = lerp(0.28, 0.96, clamp01(t * 1.6));
    lanternOpacity = 0;
    moonSkyOpacity = 0;
    stageLabelKu = 'ڕۆژهەڵات';
  } else if (mins >= sunrise + 48 && mins < maghrib - 65) {
    // Full sunlit daytime — ALL mosque & street lights completely OFF
    stage = 'day';
    dayOpacity = 1;
    sunOpacity = 0.94;
    lanternOpacity = 0;
    moonSkyOpacity = 0;
    stageLabelKu = 'ڕۆژ';
  } else if (mins >= maghrib - 65 && mins < maghrib + 8) {
    // Warm amber-crimson sunset gliding all the way to the bottom horizon; sun vanishes at Maghrib and lights turn ON strictly after
    const t = (mins - (maghrib - 65)) / 73;
    const preMaghribT = clamp01((mins - (maghrib - 65)) / 65);
    stage = 'sunset';
    dayOpacity = lerp(1, 0.24, t);
    sunsetGlow = t < 0.55 ? lerp(0.16, 0.98, t / 0.55) : lerp(0.98, 0.56, (t - 0.55) / 0.45);
    sunOpacity =
      mins >= maghrib
        ? 0
        : preMaghribT < 0.72
        ? lerp(0.95, 0.86, preMaghribT / 0.72)
        : lerp(0.86, 0, (preMaghribT - 0.72) / 0.28);
    lanternOpacity = mins >= maghrib ? clamp01((mins - maghrib) / 8) * 0.82 : 0;
    moonSkyOpacity = 0;
    stageLabelKu = 'ڕۆژئاڤا';
  } else if (mins >= maghrib + 8 && mins < isha) {
    // After Maghrib: mosque & street lights illuminate smoothly up to full night glow
    const t = (mins - (maghrib + 8)) / Math.max(1, isha - (maghrib + 8));
    stage = 'dusk';
    dayOpacity = lerp(0.24, 0, t);
    sunsetGlow = lerp(0.56, 0, t);
    sunOpacity = 0;
    lanternOpacity = lerp(0.78, 1, t);
    moonSkyOpacity = clamp01((t - 0.14) / 0.65);
    stageLabelKu = 'مەغرەب';
  }

  const starOpacity = clamp01(1 - dayOpacity * 1.45);

  return {
    stage,
    dayOpacity,
    sunriseGlow,
    sunsetGlow,
    starOpacity,
    lanternOpacity,
    sunOpacity,
    sunX,
    sunY,
    moonSkyOpacity,
    stageLabelKu,
  };
}

const AUTO_LOCATION_STORAGE_KEY = 'quran_auto_location';

export function getAutoLocationEnabled(): boolean {
  try {
    const saved = localStorage.getItem(AUTO_LOCATION_STORAGE_KEY);
    return saved === 'true';
  } catch {
    return false;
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
    const getPos = (enableHigh: boolean, timeoutMs: number, maxAgeMs: number) =>
      new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: enableHigh,
          timeout: timeoutMs,
          maximumAge: maxAgeMs,
        });
      });

    let permDenied = false;
    try {
      const pos = await getPos(highAccuracy, highAccuracy ? 10500 : 8000, 60000);
      coords = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        source: 'gps',
      };
    } catch (err) {
      const code = (err as GeolocationPositionError | null)?.code;
      if (code === 1) {
        permDenied = true;
      } else if (highAccuracy) {
        // On iPhone indoors, highAccuracy GPS can time out; fall back cleanly to fast Wi-Fi/cell location
        try {
          const fallbackPos = await getPos(false, 8000, 300000);
          coords = {
            lat: fallbackPos.coords.latitude,
            lng: fallbackPos.coords.longitude,
            source: 'gps',
          };
        } catch (fallbackErr) {
          if ((fallbackErr as GeolocationPositionError | null)?.code === 1) {
            permDenied = true;
          }
          coords = null;
        }
      } else {
        coords = null;
      }
    }

    if (permDenied && !allowIpFallback) {
      throw new Error('LOCATION_PERMISSION_DENIED');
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

  // If the user is within 35 km of a known city preset (e.g. Duhok, Zakho, Erbil),
  // snap directly to that preset so official city offsets and exact timetables never break!
  const { preset, distanceKm } = findNearestPreset(coords.lat, coords.lng);
  if (distanceKm <= 35) {
    return {
      source: coords.source,
      city: preset,
    };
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

