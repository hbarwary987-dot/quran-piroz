const BACKUP_KEYS = [
  'quran_last_read',
  'quran_hifz_bookmark',
  'quran_bookmarks',
  'quran_khatma',
  'quran_tasbih_total',
  'quran_ibadah_tracker_v1',
  'quran_hadith_favs',
  'quran_adult_quiz_stats_v1',
  'quran_kids_memorized',
  'quran_kids_letters',
  'quran_kids_duas',
  'quran_kids_quiz_ids',
  'quran_city',
  'quran_reciter',
  'quran_muezzin',
  'quran_prayer_muezzins',
  'quran_auto_adhan',
  'quran_prayer_offsets',
  'quran_prayer_calc_prefs',
  'quran_reminder_settings',
  'quran_reminder_settings_v1',
  'quran_hijri_offset',
  'quran_font_scale',
  'quran_wide_mushaf',
  'quran_pen_continuous',
  'quran_seerah_book_page',
] as const;

export interface QuranBackupPayload {
  app: 'quran-piroz';
  version: number;
  exportedAt: string;
  data: Record<string, string>;
}

export function createBackupPayload(): QuranBackupPayload {
  const data: Record<string, string> = {};
  for (const key of BACKUP_KEYS) {
    try {
      const val = localStorage.getItem(key);
      if (val !== null) {
        data[key] = val;
      }
    } catch {
      // ignore unavailable storage key
    }
  }
  return {
    app: 'quran-piroz',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function countBackupEntries(): number {
  let count = 0;
  for (const key of BACKUP_KEYS) {
    try {
      if (localStorage.getItem(key) !== null) count += 1;
    } catch {
      // ignore
    }
  }
  return count;
}

export function restoreBackupFromText(rawText: string): { restoredKeys: number } {
  const parsed = JSON.parse(rawText) as Partial<QuranBackupPayload>;
  if (!parsed || parsed.app !== 'quran-piroz' || !parsed.data || typeof parsed.data !== 'object') {
    throw new Error('INVALID_BACKUP_FORMAT');
  }

  const allowed = new Set<string>(BACKUP_KEYS);
  let restoredKeys = 0;

  for (const [key, value] of Object.entries(parsed.data)) {
    if (!allowed.has(key) || typeof value !== 'string') continue;
    localStorage.setItem(key, value);
    restoredKeys += 1;
  }

  if (restoredKeys === 0) {
    throw new Error('EMPTY_BACKUP_DATA');
  }

  window.dispatchEvent(new Event('adhan-settings-updated'));
  window.dispatchEvent(new Event('prayer-offsets-updated'));
  window.dispatchEvent(new Event('reminder-settings-updated'));

  return { restoredKeys };
}
