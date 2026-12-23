export const APK_DOWNLOAD_URL =
  'https://github.com/hbarwary987-dot/quran-piroz/releases/latest/download/quran-piroz.apk';

const RELEASE_ENDPOINTS = [
  'https://api.github.com/repos/hbarwary987-dot/quran-piroz/releases/tags/latest',
  'https://api.github.com/repos/hbarwary987-dot/quran-piroz/releases/latest',
];

const CACHE_KEY = 'quran_apk_release_cache_v1';
const DISMISSED_KEY = 'quran_apk_dismissed_release_v1';
const CACHE_TTL_MS = 30 * 60 * 1000;
const BUILD_GRACE_MS = 15 * 60 * 1000;

interface GitHubReleaseAsset {
  name?: string;
  size?: number;
  updated_at?: string;
  browser_download_url?: string;
}

interface GitHubReleasePayload {
  tag_name?: string;
  body?: string;
  published_at?: string;
  created_at?: string;
  assets?: GitHubReleaseAsset[];
}

export interface ApkReleaseInfo {
  updatedAt: string;
  sizeBytes: number | null;
  releaseCommit: string;
  downloadUrl: string;
}

export interface ApkUpdateStatus {
  hasUpdate: boolean;
  isDismissed: boolean;
  release: ApkReleaseInfo | null;
  error: boolean;
}

interface CachedReleaseRecord {
  fetchedAt: number;
  release: ApkReleaseInfo;
}

export function isPlayStoreBuild(): boolean {
  try {
    return import.meta.env.VITE_PLAY_STORE_BUILD === 'true';
  } catch {
    return false;
  }
}

export function isCapacitorAndroidApp(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const cap = (
      window as unknown as {
        Capacitor?: {
          isNativePlatform?: () => boolean;
          getPlatform?: () => string;
        };
      }
    ).Capacitor;
    if (cap?.isNativePlatform?.()) {
      const platform = cap.getPlatform?.();
      return !platform || platform === 'android';
    }
    return false;
  } catch {
    return false;
  }
}

export function getDismissedReleaseTag(): string {
  try {
    return localStorage.getItem(DISMISSED_KEY) || '';
  } catch {
    return '';
  }
}

export function dismissApkRelease(updatedAt: string): void {
  try {
    if (updatedAt) {
      localStorage.setItem(DISMISSED_KEY, updatedAt);
    }
  } catch {
    // Ignore storage errors
  }
}

function readCachedRelease(): ApkReleaseInfo | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedReleaseRecord;
    if (!parsed || typeof parsed.fetchedAt !== 'number' || !parsed.release) return null;
    if (Date.now() - parsed.fetchedAt > CACHE_TTL_MS) return null;
    return parsed.release;
  } catch {
    return null;
  }
}

function writeCachedRelease(release: ApkReleaseInfo): void {
  try {
    const record: CachedReleaseRecord = {
      fetchedAt: Date.now(),
      release,
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage errors
  }
}

function parseReleaseCommit(body?: string): string {
  if (!body) return '';
  const match = body.match(/commit:([a-f0-9]{7,40})/i);
  return match ? match[1].trim().toLowerCase() : '';
}

function evaluateUpdateAvailable(release: ApkReleaseInfo): boolean {
  const remoteMs = release.updatedAt ? Date.parse(release.updatedAt) : 0;
  if (!Number.isFinite(remoteMs) || remoteMs <= 0) return false;

  const buildMs = typeof __APP_BUILD_TIME__ === 'number' ? __APP_BUILD_TIME__ : 0;
  const localSha =
    typeof __APP_COMMIT_SHA__ === 'string' ? __APP_COMMIT_SHA__.trim().toLowerCase() : '';

  if (localSha && release.releaseCommit) {
    if (
      localSha === release.releaseCommit ||
      localSha.startsWith(release.releaseCommit) ||
      release.releaseCommit.startsWith(localSha)
    ) {
      return false;
    }
    return remoteMs > buildMs;
  }

  return remoteMs > buildMs + BUILD_GRACE_MS;
}

async function fetchLatestReleaseFromGitHub(): Promise<ApkReleaseInfo | null> {
  for (const endpoint of RELEASE_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        headers: {
          Accept: 'application/vnd.github+json',
        },
        cache: 'no-store',
      });
      if (!response.ok) continue;

      const data = (await response.json()) as GitHubReleasePayload;
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const apkAsset =
        assets.find((a) => a.name === 'quran-piroz.apk') ||
        assets.find((a) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk'));

      const updatedAt = apkAsset?.updated_at || data.published_at || data.created_at || '';
      if (!updatedAt) continue;

      return {
        updatedAt,
        sizeBytes: typeof apkAsset?.size === 'number' ? apkAsset.size : null,
        releaseCommit: parseReleaseCommit(data.body),
        downloadUrl: APK_DOWNLOAD_URL,
      };
    } catch {
      // Try fallback endpoint
    }
  }
  return null;
}

export async function checkForApkUpdate(force = false): Promise<ApkUpdateStatus> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      hasUpdate: false,
      isDismissed: false,
      release: null,
      error: true,
    };
  }

  let release = force ? null : readCachedRelease();
  if (!release) {
    release = await fetchLatestReleaseFromGitHub();
    if (release) {
      writeCachedRelease(release);
    }
  }

  if (!release) {
    return {
      hasUpdate: false,
      isDismissed: false,
      release: null,
      error: true,
    };
  }

  const hasUpdate = evaluateUpdateAvailable(release);
  const dismissedTag = getDismissedReleaseTag();
  const isDismissed = Boolean(!force && dismissedTag && dismissedTag === release.updatedAt);

  return {
    hasUpdate,
    isDismissed,
    release,
    error: false,
  };
}

export function formatApkSizeMb(sizeBytes: number | null): string | null {
  if (!sizeBytes || sizeBytes <= 0) return null;
  const mb = sizeBytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function formatReleaseDateKu(isoDate: string): string | null {
  const ms = Date.parse(isoDate);
  if (!Number.isFinite(ms)) return null;
  try {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(ms));
  } catch {
    return isoDate.slice(0, 10);
  }
}
