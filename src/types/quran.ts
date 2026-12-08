export type UILanguage = 'ku' | 'ar' | 'en';
export type MushafPaper = 'parchment' | 'white' | 'night';
export type ThemeMode = 'light' | 'sepia' | 'dark';
export type ReaderMode = 'mushaf' | 'verse';
export type PenMode = 'off' | 'ayah' | 'word';

export type AppTab =
  | 'home'
  | 'quran'
  | 'kids'
  | 'prayer'
  | 'khatma'
  | 'zakat'
  | 'duas'
  | 'adhkar'
  | 'seerah'
  | 'tajweed'
  | 'calendar'
  | 'search'
  | 'scholar'
  | 'hadith'
  | 'wudu_prayer'
  | 'tracker'
  | 'notifications'
  | 'fiqh_qa'
  | 'quiz';

export interface SurahMeta {
  number: number;
  nameAr: string;
  nameEn: string;
  meaningEn: string;
  nameKu: string;
  meaningKu: string;
  revelationType: 'Meccan' | 'Medinan';
  ayahCount: number;
  startPage: number;
  startJuz: number;
}

export interface JuzMeta {
  number: number;
  nameAr: string;
  nameKu: string;
  nameEn: string;
  startSurah: number;
  startAyah: number;
  startPage: number;
}

export interface WordToken {
  id: number;
  position: number;
  textUthmani: string;
  textTajweed?: string;
  audioUrl: string | null;
  fallbackAudioUrl?: string | null;
  transliteration: string;
  translationEn: string;
  charType: string; // 'word' | 'end'
  lineNumber: number; // 1..15 in Madinah Mushaf
  verseKey: string; // e.g. '2:255'
  surahNumber: number;
  ayahNumberInSurah: number;
}

export interface AyahData {
  number: number; // global ayah number (1 - 6236)
  numberInSurah: number;
  surahNumber: number;
  surahNameAr?: string;
  surahNameEn?: string;
  textAr: string;
  textKu: string;
  textEn: string;
  tafsirAr: string;
  page: number;
  juz: number;
  hizbQuarter: number;
  sajda: boolean;
  words?: WordToken[];
}

export interface MushafPageData {
  pageNumber: number;
  ayahs: AyahData[];
}

export interface Reciter {
  id: string;
  nameKu: string;
  nameAr: string;
  nameEn: string;
  styleKu: string;
  styleAr: string;
  styleEn: string;
}

export interface BookmarkItem {
  id: string;
  surahNumber: number;
  ayahNumberInSurah: number;
  globalAyahNumber: number;
  page: number;
  textAr: string;
  textKu: string;
  note: string;
  createdAt: number;
}

export interface LastReadState {
  surahNumber: number;
  ayahNumberInSurah: number;
  page: number;
  mode: ReaderMode;
  updatedAt: number;
}

export interface KhatmaState {
  completedJuz: number[];
  readPages?: number[];
  targetDays: number;
  startDate: string;
  dailyPagesRead: number;
}

export interface HifzBookmark {
  surahNumber: number;
  surahNameAr: string;
  ayahNumberInSurah: number;
  globalAyahNumber: number;
  page: number;
  textAr: string;
  updatedAt: number;
}

export interface SearchMatch {
  number: number;
  numberInSurah: number;
  surahNumber: number;
  surahNameAr: string;
  surahNameEn: string;
  text: string;
  edition: 'ar' | 'ku' | 'en';
}

export interface PrayerTimesData {
  city: string;
  country: string;
  dateReadable: string;
  hijriDate: string;
  hijriMonthAr: string;
  hijriMonthEn: string;
  hijriYear: string;
  timings: {
    Fajr: string;
    Sunrise: string;
    Dhuhr: string;
    Asr: string;
    Maghrib: string;
    Isha: string;
  };
  latitude: number;
  longitude: number;
}

export interface CityPreset {
  id: string;
  nameKu: string;
  nameAr: string;
  nameEn: string;
  cityQuery: string;
  countryQuery: string;
  lat: number;
  lng: number;
}
