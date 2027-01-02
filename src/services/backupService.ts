const BACKUP_FORMAT = 'quran-piroz-backup-v1';
const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const ALLOWED_KEY_PREFIXES = [
  'quran',
  'khatma',
  'tasbih',
  'prayer',
  'ramadan',
  'kids',
  'hifz',
  'bookmark',
  'theme',
  'city',
  'reciter',
  'reading',
  'azkar',
  'adhkar',
  'hijri',
  'reminder',
  'lastRead',
];

export interface BackupPayload {
  format: typeof BACKUP_FORMAT;
  exportedAt: string;
  entries: Record<string, string>;
}

function isAllowedKey(key: string): boolean {
  const lower = key.toLowerCase();
  return ALLOWED_KEY_PREFIXES.some((prefix) => lower.startsWith(prefix.toLowerCase()));
}

/** Collects app progress, bookmarks, khatma, tasbih, and preferences into a portable JSON file. */
export function exportAppBackup(): { count: number; filename: string } {
  const entries: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !isAllowedKey(key)) continue;
    const val = localStorage.getItem(key);
    if (typeof val === 'string') {
      entries[key] = val;
    }
  }

  const payload: BackupPayload = {
    format: BACKUP_FORMAT,
    exportedAt: new Date().toISOString(),
    entries,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `quran-piroz-backup-${dateStamp}.json`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { count: Object.keys(entries).length, filename };
}

/** Validates and restores a previously exported JSON backup safely into localStorage. */
export async function importAppBackupFile(file: File): Promise<{ restored: number }> {
  if (file.size > MAX_BACKUP_BYTES) {
    throw new Error('BACKUP_TOO_LARGE');
  }
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('INVALID_JSON');
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    (parsed as BackupPayload).format !== BACKUP_FORMAT ||
    !('entries' in parsed) ||
    typeof (parsed as BackupPayload).entries !== 'object' ||
    (parsed as BackupPayload).entries === null
  ) {
    throw new Error('INVALID_FORMAT');
  }

  const entries = (parsed as BackupPayload).entries;
  let restored = 0;
  for (const [key, value] of Object.entries(entries)) {
    if (!key || key.length > 160 || !isAllowedKey(key)) continue;
    if (typeof value !== 'string') continue;
    localStorage.setItem(key, value);
    restored += 1;
  }

  return { restored };
}
