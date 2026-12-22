import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

export type NativePlatform = 'android' | 'ios' | 'web';

export function getCapacitorPlatform(): NativePlatform {
  try {
    if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) {
      return 'web';
    }
    const p = Capacitor.getPlatform();
    if (p === 'ios') return 'ios';
    if (p === 'android') return 'android';
    return 'web';
  } catch {
    return 'web';
  }
}

export function isCapacitorNative(): boolean {
  return getCapacitorPlatform() !== 'web';
}

export function isCapacitorAndroid(): boolean {
  return getCapacitorPlatform() === 'android';
}

export function isCapacitorIOS(): boolean {
  return getCapacitorPlatform() === 'ios';
}

/**
 * Cross-platform light haptic feedback (Tasbih tap, UI confirm):
 * uses native Capacitor Haptics on both Android and iOS, falls back to navigator.vibrate on Web.
 */
export function triggerLightHaptic(): void {
  if (isCapacitorNative()) {
    Haptics.impact({ style: ImpactStyle.Light }).catch(() => {
      // ignore unsupported device haptic errors
    });
    return;
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(16);
    } catch {
      // ignore vibration permission/platform failures
    }
  }
}

/**
 * Cross-platform success haptic feedback (completing a Tasbih round):
 * uses native Capacitor Haptics Notification on Android and iOS, falls back to vibrate pattern on Web.
 */
export function triggerSuccessHaptic(): void {
  if (isCapacitorNative()) {
    Haptics.notification({ type: NotificationType.Success }).catch(() => {
      // ignore
    });
    return;
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([25, 35, 25]);
    } catch {
      // ignore
    }
  }
}

/**
 * Applies native status bar appearance and hides the splash screen once the React UI is ready.
 * Safe no-op on Web/PWA.
 */
export async function initNativeChrome(): Promise<void> {
  if (!isCapacitorNative()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    // ignore
  }
  if (isCapacitorAndroid()) {
    try {
      await StatusBar.setBackgroundColor({ color: '#04110e' });
      await StatusBar.setOverlaysWebView({ overlay: false });
    } catch {
      // ignore
    }
  }
  try {
    await SplashScreen.hide({ fadeOutDuration: 250 });
  } catch {
    // ignore
  }
}

/**
 * Updates lock-screen and notification shade media controls via the Media Session API
 * (works on Android Chrome/WebView, iOS Safari/WKWebView, and desktop browsers).
 */
export function updateMediaSessionMetadata(params: {
  title: string;
  artist: string;
  album?: string;
  isPlaying: boolean;
}): void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    const ms = navigator.mediaSession;
    if (typeof MediaMetadata !== 'undefined') {
      ms.metadata = new MediaMetadata({
        title: params.title,
        artist: params.artist,
        album: params.album || 'قورئانا پیرۆز · تەفسیرا بادینی',
        artwork: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
    }
    ms.playbackState = params.isPlaying ? 'playing' : 'paused';
  } catch {
    // ignore unsupported browsers
  }
}

export function clearMediaSession(): void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = null;
    navigator.mediaSession.playbackState = 'none';
  } catch {
    // ignore
  }
}

export function bindMediaSessionActions(handlers: {
  onPlay?: () => void;
  onPause?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}): () => void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
    return () => {};
  }
  const ms = navigator.mediaSession;
  const pairs: Array<[MediaSessionAction, MediaSessionActionHandler | null]> = [
    ['play', handlers.onPlay ?? null],
    ['pause', handlers.onPause ?? null],
    ['previoustrack', handlers.onPrev ?? null],
    ['nexttrack', handlers.onNext ?? null],
  ];
  pairs.forEach(([action, handler]) => {
    try {
      ms.setActionHandler(action, handler);
    } catch {
      // ignore unsupported action handlers on older WebViews
    }
  });
  return () => {
    pairs.forEach(([action]) => {
      try {
        ms.setActionHandler(action, null);
      } catch {
        // ignore
      }
    });
  };
}

/**
 * Keeps the screen awake while actively reading the Mushaf or Fiqh PDF book.
 * Automatically re-acquires the lock when returning to the app from background.
 */
export function useScreenWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined') return;
    const nav = navigator as Navigator & {
      wakeLock?: {
        request: (type: 'screen') => Promise<{
          released: boolean;
          release: () => Promise<void>;
        }>;
      };
    };
    if (!nav.wakeLock?.request) return;

    let sentinel: { released: boolean; release: () => Promise<void> } | null = null;
    let cancelled = false;

    const acquire = async () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      try {
        sentinel = await nav.wakeLock!.request('screen');
      } catch {
        // ignore battery-saver or unsupported WebView denials
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && (!sentinel || sentinel.released)) {
        acquire();
      }
    };

    acquire();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      if (sentinel && !sentinel.released) {
        sentinel.release().catch(() => {});
      }
    };
  }, [active]);
}
