import React, { ComponentType, lazy } from 'react';

const RELOAD_STAMP_KEY = 'quran_chunk_reload_ts';
const RELOAD_COOLDOWN_MS = 15_000;

export function isChunkLoadError(err: unknown): boolean {
  if (!err) return false;
  const msg = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return (
    /ChunkLoadError/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /Unable to preload CSS/i.test(msg)
  );
}

export function reloadOnceForStaleChunk(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  try {
    const last = Number(sessionStorage.getItem(RELOAD_STAMP_KEY) || '0');
    const now = Date.now();
    if (now - last < RELOAD_COOLDOWN_MS) return false;
    sessionStorage.setItem(RELOAD_STAMP_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await factory();
    } catch (firstErr) {
      await new Promise((r) => setTimeout(r, 250));
      try {
        return await factory();
      } catch (secondErr) {
        if (isChunkLoadError(secondErr) && reloadOnceForStaleChunk()) {
          // Keep Suspense pending briefly while browser navigates to fresh index.html
          return await new Promise<{ default: T }>(() => undefined);
        }
        throw secondErr;
      }
    }
  });
}
