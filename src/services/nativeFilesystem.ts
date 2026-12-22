import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';

const AUDIO_ROOT_DIR = 'quran_audio';
const BACKUP_FILE_PATH = 'quran_backup/user_state.json';
const NATIVE_SIZES_KEY = 'quran_native_audio_sizes_v1';

const resolvedNativeAudioUrls = new Map<string, string>();
let nativeSizesCache: Record<string, number> | null = null;
let nativeSizesSaveTimer: number | null = null;

function loadNativeSizes(): Record<string, number> {
  if (nativeSizesCache) return nativeSizesCache;
  try {
    const raw = localStorage.getItem(NATIVE_SIZES_KEY);
    nativeSizesCache = raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    nativeSizesCache = {};
  }
  return nativeSizesCache;
}

function scheduleSaveNativeSizes(): void {
  if (nativeSizesSaveTimer !== null) return;
  nativeSizesSaveTimer = window.setTimeout(() => {
    nativeSizesSaveTimer = null;
    try {
      localStorage.setItem(NATIVE_SIZES_KEY, JSON.stringify(loadNativeSizes()));
    } catch {
      // ignore quota issues
    }
  }, 600);
}

export function getNativeAudioStorageBytes(): number {
  const sizes = loadNativeSizes();
  let total = 0;
  for (const key in sizes) {
    const v = sizes[key];
    if (typeof v === 'number' && v > 0) total += v;
  }
  return total;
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
  loadNativeSizes()[path] = blob.size;
  scheduleSaveNativeSizes();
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
  try {
    await Filesystem.deleteFile({ path, directory: Directory.Data });
  } catch {
    // ignore missing file
  }
  const sizes = loadNativeSizes();
  if (path in sizes) {
    delete sizes[path];
    scheduleSaveNativeSizes();
  }
}

export async function clearAllNativeAudioFiles(): Promise<void> {
  resolvedNativeAudioUrls.clear();
  nativeSizesCache = {};
  try {
    localStorage.removeItem(NATIVE_SIZES_KEY);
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
