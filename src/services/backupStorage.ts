import {
  isNativeFilesystemAvailable,
  readNativeBackupJson,
  writeNativeBackupJson,
} from './nativeFilesystem';

const BACKUP_KEYS = [
  'quran_last_read',
  'quran_hifz_bookmark',
  'quran_bookmarks',
  'quran_khatma',
  'quran_tasbih_total',
  'quran_custom_tasbihs',
  'quran_ibadah_tracker_v1',
  'quran_hadith_favs',
  'quran_adult_quiz_stats_v1',
  'quran_kids_memorized',
  'quran_kids_letters',
  'quran_kids_words',
  'quran_kids_duas',
  'quran_kids_quiz_ids',
  'quran_city',
  'quran_reciter',
  'quran_muezzin',
  'quran_prayer_muezzins',
  'quran_auto_adhan',
  'quran_prayer_offsets',
  'quran_prayer_offsets_by_city',
  'quran_prayer_calc_prefs',
  'quran_reminder_settings',
  'quran_reminder_settings_v1',
  'quran_hijri_offset',
  'quran_font_scale',
  'quran_wide_mushaf',
  'quran_mushaf_paper',
  'quran_eye_comfort_tint',
  'quran_auto_advance_page',
  'quran_page_turn_sound',
  'quran_pen_continuous',
  'quran_seerah_book_page',
] as const;

let nativeSyncTimer: ReturnType<typeof setTimeout> | null = null;
let lastSyncedSnapshot = '';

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
  scheduleNativeBackupSync();

  return { restoredKeys };
}

/**
 * Persists a compact JSON snapshot of user preferences, bookmarks, Khatma,
 * tasbihs, and favorites into Capacitor Directory.Data on Android/iOS.
 */
export async function syncBackupToNativeData(force = false): Promise<boolean> {
  if (!isNativeFilesystemAvailable()) return false;
  const payload = createBackupPayload();
  if (Object.keys(payload.data).length === 0) return false;
  const dataSnapshot = JSON.stringify(payload.data);
  if (!force && dataSnapshot === lastSyncedSnapshot) return true;
  const ok = await writeNativeBackupJson(JSON.stringify(payload));
  if (ok) {
    lastSyncedSnapshot = dataSnapshot;
  }
  return ok;
}

export function scheduleNativeBackupSync(delayMs = 1500): void {
  if (!isNativeFilesystemAvailable()) return;
  if (nativeSyncTimer) clearTimeout(nativeSyncTimer);
  nativeSyncTimer = setTimeout(() => {
    nativeSyncTimer = null;
    void syncBackupToNativeData();
  }, delayMs);
}

/**
 * On native app startup, recovers any missing user keys from Directory.Data
 * if the WebView localStorage was ever cleared by Android or iOS.
 * Never overwrites keys that already exist in localStorage.
 */
export async function restoreBackupFromNativeIfMissing(): Promise<{ restoredKeys: number }> {
  if (!isNativeFilesystemAvailable()) return { restoredKeys: 0 };
  try {
    const raw = await readNativeBackupJson();
    if (!raw) return { restoredKeys: 0 };
    const parsed = JSON.parse(raw) as Partial<QuranBackupPayload>;
    if (!parsed || parsed.app !== 'quran-piroz' || !parsed.data || typeof parsed.data !== 'object') {
      return { restoredKeys: 0 };
    }

    const allowed = new Set<string>(BACKUP_KEYS);
    let restoredKeys = 0;
    for (const [key, value] of Object.entries(parsed.data)) {
      if (!allowed.has(key) || typeof value !== 'string') continue;
      if (localStorage.getItem(key) === null) {
        localStorage.setItem(key, value);
        restoredKeys += 1;
      }
    }

    if (restoredKeys > 0) {
      window.dispatchEvent(new Event('adhan-settings-updated'));
      window.dispatchEvent(new Event('prayer-offsets-updated'));
      window.dispatchEvent(new Event('reminder-settings-updated'));
      window.dispatchEvent(new Event('native-backup-restored'));
    }

    lastSyncedSnapshot = JSON.stringify(createBackupPayload().data);
    return { restoredKeys };
  } catch {
    return { restoredKeys: 0 };
  }
}
