import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';

const AUDIO_ROOT_DIR = 'quran_audio';
const BACKUP_FILE_PATH = 'quran_backup/user_state.json';
const LEGACY_NATIVE_SIZES_KEY = 'quran_native_audio_sizes_v1';
const NATIVE_TOTAL_BYTES_KEY = 'quran_native_audio_total_bytes_v2';

const resolvedNativeAudioUrls = new Map<string, string>();
let nativeTotalBytesCache: number | null = null;
let nativeTotalSaveTimer: number | null = null;

function loadNativeTotalBytes(): number {
  if (nativeTotalBytesCache !== null) return nativeTotalBytesCache;
  try {
    const rawTotal = localStorage.getItem(NATIVE_TOTAL_BYTES_KEY);
    if (rawTotal !== null) {
      const parsed = Number(rawTotal);
      if (Number.isFinite(parsed) && parsed >= 0) {
        nativeTotalBytesCache = Math.round(parsed);
        return nativeTotalBytesCache;
      }
    }
    // One-time migration from legacy per-file map to avoid 5MB localStorage overflow
    const legacyRaw = localStorage.getItem(LEGACY_NATIVE_SIZES_KEY);
    if (legacyRaw) {
      const legacyMap = JSON.parse(legacyRaw) as Record<string, number>;
      let total = 0;
      for (const key in legacyMap) {
        const v = legacyMap[key];
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) total += v;
      }
      nativeTotalBytesCache = Math.round(total);
      try {
        localStorage.setItem(NATIVE_TOTAL_BYTES_KEY, String(nativeTotalBytesCache));
        localStorage.removeItem(LEGACY_NATIVE_SIZES_KEY);
      } catch {
        // ignore quota issues
      }
      return nativeTotalBytesCache;
    }
  } catch {
    // ignore corrupted storage
  }
  nativeTotalBytesCache = 0;
  return nativeTotalBytesCache;
}

function scheduleSaveNativeTotalBytes(): void {
  if (nativeTotalSaveTimer !== null) return;
  nativeTotalSaveTimer = window.setTimeout(() => {
    nativeTotalSaveTimer = null;
    try {
      localStorage.setItem(NATIVE_TOTAL_BYTES_KEY, String(Math.max(0, loadNativeTotalBytes())));
    } catch {
      // ignore quota issues
    }
  }, 600);
}

function addNativeStorageBytes(bytes: number): void {
  if (!Number.isFinite(bytes) || bytes <= 0) return;
  nativeTotalBytesCache = loadNativeTotalBytes() + Math.round(bytes);
  scheduleSaveNativeTotalBytes();
}

function subtractNativeStorageBytes(bytes: number): void {
  if (!Number.isFinite(bytes) || bytes <= 0) return;
  nativeTotalBytesCache = Math.max(0, loadNativeTotalBytes() - Math.round(bytes));
  scheduleSaveNativeTotalBytes();
}

export function getNativeAudioStorageBytes(): number {
  return loadNativeTotalBytes();
}

export function isNativeFilesystemAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function sanitizeSegment(seg: string): string {
  const cleaned = seg.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return 'item';
  }
  return cleaned.slice(0, 120);
}

function urlToNativeAudioPath(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = sanitizeSegment(parsed.hostname.toLowerCase());
    const segments = parsed.pathname
      .split('/')
      .filter(Boolean)
      .map(sanitizeSegment);
    if (segments.length === 0) return null;
    return `${AUDIO_ROOT_DIR}/${host}/${segments.join('/')}`;
  } catch {
    return null;
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Failed to encode audio blob'));
        return;
      }
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

export function getCachedNativeAudioUrlSync(url: string): string | null {
  return resolvedNativeAudioUrls.get(url) ?? null;
}

export async function hasNativeAudioFile(url: string): Promise<boolean> {
  if (!isNativeFilesystemAvailable()) return false;
  const path = urlToNativeAudioPath(url);
  if (!path) return false;
  try {
    await Filesystem.stat({ path, directory: Directory.Data });
    return true;
  } catch {
    return false;
  }
}

export async function saveNativeAudioBlob(url: string, blob: Blob): Promise<string | null> {
  if (!isNativeFilesystemAvailable()) return null;
  const path = urlToNativeAudioPath(url);
  if (!path) return null;

  const alreadyTracked = resolvedNativeAudioUrls.has(url);
  const base64 = await blobToBase64(blob);
  const res = await Filesystem.writeFile({
    path,
    data: base64,
    directory: Directory.Data,
    recursive: true,
  });

  const playable = res.uri ? Capacitor.convertFileSrc(res.uri) : null;
  if (playable) {
    resolvedNativeAudioUrls.set(url, playable);
  }
  if (!alreadyTracked && blob.size > 0) {
    addNativeStorageBytes(blob.size);
  }
  return playable;
}

export async function resolveNativeAudioUrl(url: string): Promise<string | null> {
  if (!isNativeFilesystemAvailable()) return null;
  const cached = resolvedNativeAudioUrls.get(url);
  if (cached) return cached;

  const path = urlToNativeAudioPath(url);
  if (!path) return null;

  try {
    await Filesystem.stat({ path, directory: Directory.Data });
    const { uri } = await Filesystem.getUri({ path, directory: Directory.Data });
    if (!uri) return null;
    const playable = Capacitor.convertFileSrc(uri);
    resolvedNativeAudioUrls.set(url, playable);
    return playable;
  } catch {
    return null;
  }
}

export async function deleteNativeAudioFile(url: string): Promise<void> {
  resolvedNativeAudioUrls.delete(url);
  if (!isNativeFilesystemAvailable()) return;
  const path = urlToNativeAudioPath(url);
  if (!path) return;
  let removedSize = 0;
  try {
    const info = await Filesystem.stat({ path, directory: Directory.Data });
    if (typeof info.size === 'number' && info.size > 0) {
      removedSize = info.size;
    }
  } catch {
    // ignore missing file
  }
  try {
    await Filesystem.deleteFile({ path, directory: Directory.Data });
    if (removedSize > 0) {
      subtractNativeStorageBytes(removedSize);
    }
  } catch {
    // ignore missing file
  }
}

export async function clearAllNativeAudioFiles(): Promise<void> {
  resolvedNativeAudioUrls.clear();
  nativeTotalBytesCache = 0;
  if (nativeTotalSaveTimer !== null) {
    window.clearTimeout(nativeTotalSaveTimer);
    nativeTotalSaveTimer = null;
  }
  try {
    localStorage.removeItem(LEGACY_NATIVE_SIZES_KEY);
    localStorage.removeItem(NATIVE_TOTAL_BYTES_KEY);
  } catch {
    // ignore
  }
  if (!isNativeFilesystemAvailable()) return;
  try {
    await Filesystem.rmdir({
      path: AUDIO_ROOT_DIR,
      directory: Directory.Data,
      recursive: true,
    });
  } catch {
    // ignore if directory does not exist yet
  }
}

export async function writeNativeBackupJson(rawJson: string): Promise<boolean> {
  if (!isNativeFilesystemAvailable()) return false;
  try {
    await Filesystem.writeFile({
      path: BACKUP_FILE_PATH,
      data: rawJson,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return true;
  } catch {
    return false;
  }
}

export async function readNativeBackupJson(): Promise<string | null> {
  if (!isNativeFilesystemAvailable()) return null;
  try {
    const result = await Filesystem.readFile({
      path: BACKUP_FILE_PATH,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
    return typeof result.data === 'string' ? result.data : null;
  } catch {
    return null;
  }
}
