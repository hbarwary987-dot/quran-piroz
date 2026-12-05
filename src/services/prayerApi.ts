import { CityPreset, PrayerTimesData } from '../types/quran';

export const KAABA_COORDS = {
  lat: 21.422487,
  lng: 39.826206,
};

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
  const res = await fetch(
    `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(
      preset.cityQuery
    )}&country=${encodeURIComponent(preset.countryQuery)}&method=3`
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const d = json.data;
  return {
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
}

export async function fetchPrayerTimesByCoords(
  lat: number,
  lng: number,
  label = 'GPS Location'
): Promise<PrayerTimesData> {
  const timestamp = Math.floor(Date.now() / 1000);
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
  const todayStr = formatDDMMYYYY(new Date());
  const res = await fetch(`https://api.aladhan.com/v1/gToH/${todayStr}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const h = json.data.hijri;
  return {
    day: Number(h.day),
    month: Number(h.month.number),
    year: Number(h.year),
    monthAr: h.month.ar,
    weekdayAr: h.weekday.ar,
    gregorianDate: todayStr,
  };
}

export async function fetchHijriMonthCalendar(
  hijriMonth: number,
  hijriYear: number
): Promise<HijriCalendarDay[]> {
  const res = await fetch(
    `https://api.aladhan.com/v1/hToGCalendar/${hijriMonth}/${hijriYear}`
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return (json.data ?? []).map(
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
}

export async function convertGregorianToHijri(isoDate: string): Promise<string> {
  // isoDate: YYYY-MM-DD
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return '';
  const res = await fetch(`https://api.aladhan.com/v1/gToH/${d}-${m}-${y}`);
  if (!res.ok) throw new Error('Conversion failed');
  const json = await res.json();
  const h = json.data.hijri;
  return `${h.weekday.ar} · ${h.day} ${h.month.ar} ${h.year} هـ`;
}

export async function convertHijriToGregorian(
  day: number,
  month: number,
  year: number
): Promise<string> {
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const res = await fetch(`https://api.aladhan.com/v1/hToG/${dd}-${mm}-${year}`);
  if (!res.ok) throw new Error('Conversion failed');
  const json = await res.json();
  const g = json.data.gregorian;
  return `${g.weekday.en} · ${g.day} / ${g.month.number} / ${g.year}`;
}
