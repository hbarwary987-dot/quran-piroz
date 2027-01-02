import { Suspense, useEffect, useRef, useState } from 'react';
import { Bell, BellRing, Square, Volume2, X } from 'lucide-react';
import { SectionErrorBoundary } from './components/SectionErrorBoundary';
import { lazyWithRetry } from './utils/lazyWithRetry';
import {
  AppTab,
  AyahData,
  BookmarkItem,
  CityPreset,
  HifzBookmark,
  KhatmaState,
  LastReadState,
  PrayerTimesData,
  ReaderMode,
  UILanguage,
} from './types/quran';
import { I18N } from './data/i18n';
import { JUZ_LIST, RECITERS, SURAHS } from './data/surahs';
import {
  MUEZZIN_LIST,
  formatTime12h,
  getMuezzinById,
  getMuezzinForPrayer,
  getPrayerMuezzinMap,
  normalizeMuezzinId,
} from './data/muezzins';
import {
  CITY_PRESETS,
  applyPrayerOffsets,
  detectUserLocationCity,
  fetchPrayerTimesByCity,
  getAutoLocationEnabled,
  getPrayerCalcPrefs,
  getPrayerOffsets,
  haversineDistanceKm,
  setAutoLocationEnabled,
  shiftTimeHHMM,
} from './services/prayerApi';
import {
  fetchAyahPageNumber,
  fetchMushafPage,
  getAudioUrl,
} from './services/quranApi';
import {
  cacheSingleAudioInBackground,
  getCachedAudioBlobUrlSync,
  getCachedMushafStats,
  getOfflineAudioMap,
  normalizeOfflineReciterId,
  resolvePlayableAudioUrl,
} from './services/offlineStorage';
import {
  restoreBackupFromNativeIfMissing,
  scheduleNativeBackupSync,
  syncBackupToNativeData,
} from './services/backupStorage';
import {
  showAppNotification,
  syncBrowserNotificationSchedules,
} from './services/notifications';
import { syncExistingWebPush } from './services/webPush';
import { SectionTransitionShell } from './components/SectionTransitionShell';
import { TopHeader } from './components/TopHeader';
import { HomeDashboard } from './components/HomeDashboard';
const QuranIndexView = lazyWithRetry(() =>
  import('./components/QuranIndexView').then((m) => ({ default: m.QuranIndexView }))
);
const AudioPlayerBar = lazyWithRetry(() =>
  import('./components/AudioPlayerBar').then((m) => ({ default: m.AudioPlayerBar }))
);
const SurahReader = lazyWithRetry(() =>
  import('./components/SurahReader').then((m) => ({ default: m.SurahReader }))
);
const KidsQuranView = lazyWithRetry(() =>
  import('./components/KidsQuranView').then((m) => ({ default: m.KidsQuranView }))
);
const SearchView = lazyWithRetry(() =>
  import('./components/SearchView').then((m) => ({ default: m.SearchView }))
);
const KhatmaBookmarksView = lazyWithRetry(() =>
  import('./components/KhatmaBookmarksView').then((m) => ({ default: m.KhatmaBookmarksView }))
);
const PrayerQiblaView = lazyWithRetry(() =>
  import('./components/PrayerQiblaView').then((m) => ({ default: m.PrayerQiblaView }))
);
const AdhkarTasbihView = lazyWithRetry(() =>
  import('./components/AdhkarTasbihView').then((m) => ({ default: m.AdhkarTasbihView }))
);
const DuasRuqyahView = lazyWithRetry(() =>
  import('./components/IslamicSectionsViews').then((m) => ({ default: m.DuasRuqyahView }))
);
const HadithView = lazyWithRetry(() =>
  import('./components/IslamicSectionsViews').then((m) => ({ default: m.HadithView }))
);
const HijriCalendarView = lazyWithRetry(() =>
  import('./components/IslamicSectionsViews').then((m) => ({ default: m.HijriCalendarView }))
);
const ScholarDoskiView = lazyWithRetry(() =>
  import('./components/IslamicSectionsViews').then((m) => ({ default: m.ScholarDoskiView }))
);
const SeerahNamesView = lazyWithRetry(() =>
  import('./components/IslamicSectionsViews').then((m) => ({ default: m.SeerahNamesView }))
);
const TajweedView = lazyWithRetry(() =>
  import('./components/IslamicSectionsViews').then((m) => ({ default: m.TajweedView }))
);
const ZakatView = lazyWithRetry(() =>
  import('./components/IslamicSectionsViews').then((m) => ({ default: m.ZakatView }))
);
const ReciterPickerModal = lazyWithRetry(() =>
  import('./components/ReciterPickerModal').then((m) => ({ default: m.ReciterPickerModal }))
);
const OfflineManagerModal = lazyWithRetry(() =>
  import('./components/OfflineManagerModal').then((m) => ({ default: m.OfflineManagerModal }))
);
const AdultQuizView = lazyWithRetry(() =>
  import('./components/ExtendedIslamicViews').then((m) => ({ default: m.AdultQuizView }))
);
const FiqhQAView = lazyWithRetry(() =>
  import('./components/ExtendedIslamicViews').then((m) => ({ default: m.FiqhQAView }))
);
const WuduPrayerGuideView = lazyWithRetry(() =>
  import('./components/ExtendedIslamicViews').then((m) => ({ default: m.WuduPrayerGuideView }))
);
import { OfflineIndicator } from './components/PWAInstallButton';
import { ApkAutoUpdateMonitor } from './components/ApkUpdateBanner';
import { PrivacyPolicyFooterLink } from './components/PrivacyPolicyModal';
import { ReminderSettings, loadReminderSettings } from './data/newSections';
import { App as CapApp } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  bindMediaSessionActions,
  clearMediaSession,
  initNativeChrome,
  isCapacitorNative,
  updateMediaSessionMetadata,
} from './services/platform';
import {
  cancelNativeNotificationById,
  computePrayerNotificationId,
  syncNativePrayerAndReminderSchedules,
} from './services/nativeAdhanScheduler';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    if (parsed === null || parsed === undefined) return fallback;
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}

function readSession<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function subtractMinutesFromHHMM(hhmm: string, mins: number): string {
  const parts = hhmm.split(':');
  if (parts.length !== 2) return hhmm;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const total = (h * 60 + m - mins + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function isWithinMinuteWindow(targetHHMM: string, now: Date, catchupMins = 2): boolean {
  const [h, m] = targetHHMM.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return false;
  const targetTotal = h * 60 + m;
  const nowTotal = now.getHours() * 60 + now.getMinutes();
  const diff = (nowTotal - targetTotal + 1440) % 1440;
  return diff >= 0 && diff <= catchupMins;
}

export default function App() {
  const [lang] = useState<UILanguage>(() => readStorage('quran_lang', 'ku'));
  const pendingPushAdhanRef = useRef<{
    prayerLabel: string;
    muezzinId: string;
    timeHHMM?: string;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlTab = params.get('tab');
      const playAdhan = params.get('playAdhan');
      const adhanPrayer = params.get('adhanPrayer');
      if (playAdhan === '1' && adhanPrayer) {
        pendingPushAdhanRef.current = {
          prayerLabel: adhanPrayer.slice(0, 32),
          muezzinId: params.get('adhanMuezzin') || '',
          timeHHMM: params.get('adhanTime') || undefined,
        };
      }
      if (
        urlTab === 'prayer' ||
        urlTab === 'adhkar' ||
        urlTab === 'quran' ||
        urlTab === 'home' ||
        playAdhan === '1'
      ) {
        params.delete('tab');
        params.delete('playAdhan');
        params.delete('adhanPrayer');
        params.delete('adhanMuezzin');
        params.delete('adhanTime');
        const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash}`;
        window.history.replaceState(null, '', nextUrl);
        if (urlTab === 'prayer' || urlTab === 'adhkar' || urlTab === 'quran' || urlTab === 'home') {
          return urlTab;
        }
        return 'prayer';
      }
    } catch {
      // ignore URL parsing errors
    }
    const saved = readSession<string>('quran_session_tab', 'home');
    if (saved === 'tracker') return 'home';
    if (saved === 'notifications') return 'prayer';
    return saved as AppTab;
  });
  const [selectedCity, setSelectedCity] = useState<CityPreset>(() => {
    try {
      const migrated = localStorage.getItem('quran_default_duhok_v1');
      if (!migrated) {
        localStorage.setItem('quran_default_duhok_v1', '1');
        localStorage.setItem('quran_auto_location', 'false');
        localStorage.setItem('quran_city', JSON.stringify(CITY_PRESETS[0]));
        return CITY_PRESETS[0];
      }
    } catch {
      // ignore storage errors
    }
    return readStorage('quran_city', CITY_PRESETS[0]);
  });

  const [indexOpen, setIndexOpen] = useState<boolean>(() =>
    readSession<boolean>('quran_session_index_open', false)
  );
  const [lastRead, setLastRead] = useState<LastReadState>(() =>
    readStorage('quran_last_read', {
      surahNumber: 1,
      ayahNumberInSurah: 1,
      page: 1,
      mode: 'mushaf',
      updatedAt: Date.now(),
    })
  );

  const [hifzBookmark, setHifzBookmark] = useState<HifzBookmark | null>(() =>
    readStorage<HifzBookmark | null>('quran_hifz_bookmark', null)
  );

  const [selectedSurah, setSelectedSurah] = useState<number>(() =>
    readSession<number>(
      'quran_session_surah',
      hifzBookmark?.surahNumber || lastRead.surahNumber || 1
    )
  );
  const [targetAyah, setTargetAyah] = useState<number | undefined>(
    () => hifzBookmark?.ayahNumberInSurah || lastRead.ayahNumberInSurah || 1
  );
  const [readerMode, setReaderMode] = useState<ReaderMode>(() =>
    readSession<ReaderMode>('quran_session_mode', 'mushaf')
  );
  const [mushafPage, setMushafPage] = useState<number>(() =>
    readSession<number>(
      'quran_session_page',
      hifzBookmark?.page || lastRead.page || 1
    )
  );

  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    readStorage('quran_bookmarks', [])
  );

  const [khatma, setKhatma] = useState<KhatmaState>(() => {
    const saved = readStorage<KhatmaState>('quran_khatma', {
      completedJuz: [],
      readPages: [],
      targetDays: 30,
      startDate: new Date().toISOString().slice(0, 10),
      dailyPagesRead: 0,
    });
    return {
      ...saved,
      readPages: Array.isArray(saved.readPages) ? saved.readPages : [],
    };
  });

  const [lifetimeTasbih, setLifetimeTasbih] = useState<number>(() =>
    readStorage('quran_tasbih_total', 0)
  );

  const [reciterId, setReciterId] = useState<string>(() => {
    const legacyMap: Record<string, string> = {
      'ar.alafasy': 'Alafasy_128kbps',
      'ar.husary': 'Husary_128kbps',
      'ar.minshawi': 'Minshawy_Murattal_128kbps',
      'ar.abdulbasitmurattal': 'Abdul_Basit_Murattal_192kbps',
      'ar.mahermuaiqly': 'MaherAlMuaiqly128kbps',
    };
    const stored = readStorage('quran_reciter', 'Alafasy_128kbps');
    return legacyMap[stored] ?? stored;
  });
  const [reciterPickerOpen, setReciterPickerOpen] = useState(false);
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [offlineModalMounted, setOfflineModalMounted] = useState(false);

  useEffect(() => {
    if (offlineModalOpen && !offlineModalMounted) {
      setOfflineModalMounted(true);
    }
  }, [offlineModalOpen, offlineModalMounted]);
  const [offlineSummary, setOfflineSummary] = useState({
    pagesCount: 0,
    wordsCount: 0,
    surahsAudioCount: 0,
  });

  const refreshOfflineSummary = async () => {
    const stats = await getCachedMushafStats();
    const audioMap = getOfflineAudioMap();
    const normalizedId = normalizeOfflineReciterId(reciterId);
    setOfflineSummary({
      pagesCount: stats.pagesCount,
      wordsCount: stats.wordsCount,
      surahsAudioCount: audioMap[normalizedId]?.length ?? 0,
    });
  };

  useEffect(() => {
    refreshOfflineSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reciterId]);

  // Automatic Capacitor Directory.Data backup mirror & recovery for Android/iOS (no-op on web/PWA)
  useEffect(() => {
    let active = true;
    const initNativeBackup = async () => {
      const { restoredKeys } = await restoreBackupFromNativeIfMissing();
      if (!active) return;
      if (restoredKeys > 0) {
        try {
          if (!sessionStorage.getItem('quran_native_restore_reloaded')) {
            sessionStorage.setItem('quran_native_restore_reloaded', '1');
            window.location.reload();
            return;
          }
        } catch {
          // ignore sessionStorage error
        }
      }
      scheduleNativeBackupSync(2000);
    };
    void initNativeBackup();

    const handleSyncTrigger = () => scheduleNativeBackupSync(1500);
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void syncBackupToNativeData();
      }
    };
    const handlePageHide = () => {
      void syncBackupToNativeData();
    };

    window.addEventListener('adhan-settings-updated', handleSyncTrigger);
    window.addEventListener('prayer-offsets-updated', handleSyncTrigger);
    window.addEventListener('reminder-settings-updated', handleSyncTrigger);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncBackupToNativeData();
      }
    }, 60000);

    return () => {
      active = false;
      window.removeEventListener('adhan-settings-updated', handleSyncTrigger);
      window.removeEventListener('prayer-offsets-updated', handleSyncTrigger);
      window.removeEventListener('reminder-settings-updated', handleSyncTrigger);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      window.clearInterval(intervalId);
    };
  }, []);

  // Persistent Audio Player State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeAudioSourceKeyRef = useRef<string>('');
  const autoAdvancePageRef = useRef<boolean>(true);
  const [autoAdvancePage, setAutoAdvancePage] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('quran_auto_advance_page');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const autoAdvanceSettingRef = useRef<boolean>(autoAdvancePage);
  autoAdvanceSettingRef.current = autoAdvancePage;
  const audioRetryRef = useRef<number>(0);
  const [audioQueue, setAudioQueue] = useState<AyahData[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [repeatCount, setRepeatCount] = useState(1);
  const [repeatRemaining, setRepeatRemaining] = useState(1);
  const [audioProgress, setAudioProgress] = useState(0);

  // Global Adhan Notification & Auto-Playback State
  const [globalPrayerData, setGlobalPrayerData] = useState<PrayerTimesData | null>(null);
  const [globalPrayerOffsets, setGlobalPrayerOffsets] = useState(() =>
    getPrayerOffsets(selectedCity.id)
  );
  const [prayerCalcPrefs, setPrayerCalcPrefs] = useState(() => getPrayerCalcPrefs());
  const [prayerMuezzinMap, setPrayerMuezzinMap] = useState(() => getPrayerMuezzinMap());
  const [autoAdhanEnabled, setAutoAdhanEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('quran_auto_adhan');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [adhanMuezzinId, setAdhanMuezzinId] = useState<string>(() => {
    try {
      return normalizeMuezzinId(localStorage.getItem('quran_muezzin'), MUEZZIN_LIST[0].id);
    } catch {
      return MUEZZIN_LIST[0].id;
    }
  });
  const [adhanBanner, setAdhanBanner] = useState<{
    prayerLabel: string;
    timeLabel: string;
    muezzinName: string;
    muezzinId: string;
    isPlaying: boolean;
    audioBlocked: boolean;
  } | null>(null);

  const globalAdhanAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastAdhanKeyRef = useRef<string>(
    (() => {
      try {
        return localStorage.getItem('quran_last_adhan_slot') || '';
      } catch {
        return '';
      }
    })()
  );
  const loadedPrayerDateRef = useRef<string>('');
  const adhanAudioUnlockedRef = useRef<boolean>(false);
  const adhanPlaybackActiveRef = useRef<boolean>(false);
  const lastPreAdhanKeyRef = useRef<string>('');
  const lastMorningAzkarKeyRef = useRef<string>('');
  const lastEveningAzkarKeyRef = useRef<string>('');
  const lastFridayKahfKeyRef = useRef<string>('');
  const adhanFallbackStageRef = useRef<0 | 1 | 2>(0);

  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>(() =>
    loadReminderSettings()
  );
  const [reminderToast, setReminderToast] = useState<{
    id: string;
    title: string;
    body: string;
    actionTab?: AppTab;
    actionLabel?: string;
    surahNumber?: number;
  } | null>(null);
  const reminderTimeoutRef = useRef<number | null>(null);

  const t = I18N[lang];
  const currentPlayingAyah = audioQueue[queueIndex] ?? null;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.documentElement.classList.add('dark');
  }, [lang]);

  useEffect(() => {
    try {
      sessionStorage.setItem('quran_session_tab', JSON.stringify(activeTab));
      sessionStorage.setItem('quran_session_index_open', JSON.stringify(indexOpen));
      sessionStorage.setItem('quran_session_surah', JSON.stringify(selectedSurah));
      sessionStorage.setItem('quran_session_mode', JSON.stringify(readerMode));
      sessionStorage.setItem('quran_session_page', JSON.stringify(mushafPage));
    } catch {
      // ignore storage errors
    }
  }, [activeTab, indexOpen, selectedSurah, readerMode, mushafPage]);

  useEffect(() => {
    localStorage.setItem('quran_city', JSON.stringify(selectedCity));
  }, [selectedCity]);

  useEffect(() => {
    localStorage.setItem('quran_last_read', JSON.stringify(lastRead));
  }, [lastRead]);

  useEffect(() => {
    try {
      if (hifzBookmark) {
        localStorage.setItem('quran_hifz_bookmark', JSON.stringify(hifzBookmark));
      } else {
        localStorage.removeItem('quran_hifz_bookmark');
      }
    } catch {
      // ignore
    }
  }, [hifzBookmark]);

  useEffect(() => {
    localStorage.setItem('quran_bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    localStorage.setItem('quran_khatma', JSON.stringify(khatma));
  }, [khatma]);

  useEffect(() => {
    localStorage.setItem('quran_tasbih_total', JSON.stringify(lifetimeTasbih));
  }, [lifetimeTasbih]);

  useEffect(() => {
    localStorage.setItem('quran_reciter', JSON.stringify(reciterId));
  }, [reciterId]);

  const handleSelectCity = (city: CityPreset) => {
    setSelectedCity(city);
    setAutoLocationEnabled(city.id === 'gps');
  };

  const selectedCityRef = useRef<CityPreset>(selectedCity);
  selectedCityRef.current = selectedCity;
  const lastAutoLocCheckRef = useRef<number>(0);
  const autoLocBusyRef = useRef<boolean>(false);

  const refreshAutoLocation = async (force = false) => {
    if (autoLocBusyRef.current) return;
    if (!getAutoLocationEnabled()) return;
    const current = selectedCityRef.current;
    const hasPlaceholder = current.id === 'gps' && current.nameKu === 'جهێ من (GPS)';
    const nowMs = Date.now();
    if (!force && !hasPlaceholder && nowMs - lastAutoLocCheckRef.current < 4 * 60 * 1000) {
      return;
    }
    autoLocBusyRef.current = true;
    lastAutoLocCheckRef.current = nowMs;
    try {
      const detected = await detectUserLocationCity({
        allowIpFallback: false,
        highAccuracy: false,
      });
      const prev = selectedCityRef.current;
      const movedKm = haversineDistanceKm(prev.lat, prev.lng, detected.city.lat, detected.city.lng);
      const needsUpdate =
        prev.id !== detected.city.id ||
        prev.nameKu === 'جهێ من (GPS)' ||
        prev.nameKu !== detected.city.nameKu ||
        movedKm > 2;
      if (needsUpdate && getAutoLocationEnabled()) {
        setSelectedCity(detected.city);
        if (detected.city.id !== 'gps') {
          setAutoLocationEnabled(false);
        }
      }
    } catch {
      // keep existing city if both GPS and IP lookup fail (e.g. offline)
    } finally {
      autoLocBusyRef.current = false;
    }
  };

  useEffect(() => {
    refreshAutoLocation(true);
    const onResume = () => {
      if (document.visibilityState === 'visible') {
        refreshAutoLocation(false);
      }
    };
    const onFocus = () => refreshAutoLocation(false);
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'prayer') {
      refreshAutoLocation(false);
    }
  }, [activeTab]);

  useEffect(() => {
    const now = new Date();
    loadedPrayerDateRef.current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
    fetchPrayerTimesByCity(selectedCity)
      .then(setGlobalPrayerData)
      .catch(() => null);
  }, [selectedCity, prayerCalcPrefs]);

  // Unlock HTMLAudioElement on first user tap without ever interrupting active Adhan playback
  useEffect(() => {
    const detachUnlockListeners = () => {
      window.removeEventListener('touchend', unlockAudioOnFirstGesture);
      window.removeEventListener('click', unlockAudioOnFirstGesture);
      window.removeEventListener('keydown', unlockAudioOnFirstGesture);
    };

    const unlockAudioOnFirstGesture = () => {
      if (adhanAudioUnlockedRef.current || adhanPlaybackActiveRef.current) return;
      const el = globalAdhanAudioRef.current;
      if (!el) return;
        if (!el.paused || el.currentSrc) {
        adhanAudioUnlockedRef.current = true;
        detachUnlockListeners();
        return;
      }
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => null);
          }
          ctx.close().catch(() => null);
        }
      } catch {
        // ignore AudioContext warmup errors
      }
      try {
        el.src = '/audio/adhan/dua_after_adhan.mp3';
        el.muted = true;
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            adhanAudioUnlockedRef.current = true;
            if (!adhanPlaybackActiveRef.current) {
              el.pause();
              el.currentTime = 0;
              el.muted = false;
            }
            detachUnlockListeners();
          }).catch(() => {
            if (!adhanPlaybackActiveRef.current) {
              el.muted = false;
            }
          });
        } else {
          el.muted = false;
        }
      } catch {
        if (!adhanPlaybackActiveRef.current) {
          el.muted = false;
        }
      }
    };

    window.addEventListener('touchend', unlockAudioOnFirstGesture, { passive: true });
    window.addEventListener('click', unlockAudioOnFirstGesture, { passive: true });
    window.addEventListener('keydown', unlockAudioOnFirstGesture, { passive: true });
    return () => {
      detachUnlockListeners();
    };
  }, []);

  // Sync PWA / Browser OS Notification Triggers + Server Web Push subscription (no-op if not permitted yet)
  useEffect(() => {
    if (isCapacitorNative()) return;
    const syncWebPushAndTriggers = () => {
      syncBrowserNotificationSchedules({
        city: selectedCity,
        offsets: globalPrayerOffsets,
        autoAdhanEnabled,
        muezzinId: adhanMuezzinId,
        reminderSettings,
      }).catch(() => null);

      syncExistingWebPush({
        city: selectedCity,
        offsets: globalPrayerOffsets,
        calcPrefs: prayerCalcPrefs,
        autoAdhanEnabled,
        muezzinId: adhanMuezzinId,
        prayerMuezzinMap,
        reminderSettings,
      }).catch(() => null);
    };
    syncWebPushAndTriggers();
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncWebPushAndTriggers();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', syncWebPushAndTriggers);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', syncWebPushAndTriggers);
    };
  }, [
    selectedCity,
    globalPrayerOffsets,
    prayerCalcPrefs,
    autoAdhanEnabled,
    adhanMuezzinId,
    prayerMuezzinMap,
    reminderSettings,
  ]);

  // Handle Service Worker Web Push messages when app is open or tapped from a push notification
  useEffect(() => {
    if (isCapacitorNative() || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }
    const onSwMessage = (event: MessageEvent) => {
      const data = event.data as {
        type?: string;
        payload?: {
          slotKey?: string;
          prayerLabel?: string;
          timeHHMM?: string;
          muezzinId?: string;
          url?: string;
        };
      } | null;
      if (!data) return;

      if (data.type === 'PUSH_NOTIFICATION_RECEIVED' && data.payload?.slotKey) {
        if (lastAdhanKeyRef.current !== data.payload.slotKey && data.payload.prayerLabel) {
          lastAdhanKeyRef.current = data.payload.slotKey;
          try {
            localStorage.setItem('quran_last_adhan_slot', data.payload.slotKey);
          } catch {
            // ignore
          }
          triggerAdhanAlert(
            data.payload.prayerLabel,
            data.payload.muezzinId || adhanMuezzinId,
            data.payload.timeHHMM,
            { skipOsNotification: true }
          );
        }
      } else if (data.type === 'PUSH_NOTIFICATION_CLICKED') {
        const target = data.payload?.url || '';
        if (target.includes('tab=adhkar')) setActiveTab('adhkar');
        else if (target.includes('tab=quran')) setActiveTab('quran');
        else setActiveTab('prayer');
        if (data.payload?.prayerLabel && !adhanPlaybackActiveRef.current) {
          triggerAdhanAlert(
            data.payload.prayerLabel,
            data.payload.muezzinId || adhanMuezzinId,
            data.payload.timeHHMM,
            { skipOsNotification: true }
          );
        }
      } else if (data.type === 'PUSH_SUBSCRIPTION_CHANGED') {
        syncExistingWebPush({
          city: selectedCity,
          offsets: globalPrayerOffsets,
          calcPrefs: prayerCalcPrefs,
          autoAdhanEnabled,
          muezzinId: adhanMuezzinId,
          prayerMuezzinMap,
          reminderSettings,
        }).catch(() => null);
      }
    };

    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', onSwMessage);
    };
  }, [
    selectedCity,
    globalPrayerOffsets,
    prayerCalcPrefs,
    autoAdhanEnabled,
    adhanMuezzinId,
    prayerMuezzinMap,
    reminderSettings,
  ]);

  useEffect(() => {
    const pending = pendingPushAdhanRef.current;
    if (!pending) return;
    pendingPushAdhanRef.current = null;
    triggerAdhanAlert(
      pending.prayerLabel,
      pending.muezzinId || adhanMuezzinId,
      pending.timeHHMM,
      { skipOsNotification: true }
    );
  }, []);

  // Sync 7-day native Android & iOS background Adhan & reminder alarms (and re-sync on app resume)
  useEffect(() => {
    if (!isCapacitorNative()) return;

    const runSync = (allowPrompt: boolean) => {
      syncNativePrayerAndReminderSchedules({
        city: selectedCity,
        offsets: globalPrayerOffsets,
        autoAdhanEnabled,
        muezzinId: adhanMuezzinId,
        reminderSettings,
        promptPermissionsIfMissing: allowPrompt,
      })
        .then(() => window.dispatchEvent(new Event('native-schedule-synced')))
        .catch(() => null);
    };

    let promptIfMissing = false;
    try {
      if (!localStorage.getItem('quran_native_notif_prompted_v1')) {
        promptIfMissing = true;
        localStorage.setItem('quran_native_notif_prompted_v1', '1');
      }
    } catch {
      // ignore
    }

    runSync(promptIfMissing);

    const onResumeSync = () => {
      if (document.visibilityState === 'visible') {
        runSync(false);
      }
    };
    const onFocusSync = () => runSync(false);

    document.addEventListener('visibilitychange', onResumeSync);
    window.addEventListener('focus', onFocusSync);
    return () => {
      document.removeEventListener('visibilitychange', onResumeSync);
      window.removeEventListener('focus', onFocusSync);
    };
  }, [
    selectedCity,
    globalPrayerOffsets,
    prayerCalcPrefs,
    autoAdhanEnabled,
    adhanMuezzinId,
    prayerMuezzinMap,
    reminderSettings,
  ]);

  // Listen to native Capacitor notification delivery & tap actions on Android & iOS
  useEffect(() => {
    if (!isCapacitorNative()) return;
    let disposed = false;
    const handles: Array<{ remove: () => Promise<void> }> = [];

    const setup = async () => {
      try {
        const recv = await LocalNotifications.addListener('localNotificationReceived', (notif) => {
          const extra = notif.extra as
            | {
                type?: string;
                dateISO?: string;
                prayerKey?: string;
                prayerLabel?: string;
                timeHHMM?: string;
                muezzinId?: string;
              }
            | undefined;
          if (extra?.type === 'adhan' && extra.prayerLabel) {
            if (extra.dateISO && extra.prayerKey && extra.timeHHMM) {
              const slotKey = `${extra.dateISO}_${extra.prayerKey}_${extra.timeHHMM}`;
              lastAdhanKeyRef.current = slotKey;
              try {
                localStorage.setItem('quran_last_adhan_slot', slotKey);
              } catch {
                // ignore
              }
            }
            const m = getMuezzinById(extra.muezzinId);
            setAdhanBanner({
              prayerLabel: extra.prayerLabel,
              timeLabel: formatTime12h(extra.timeHHMM || ''),
              muezzinName: m.nameKu,
              muezzinId: m.id,
              isPlaying: true,
              audioBlocked: false,
            });
          }
        });
        const act = await LocalNotifications.addListener('localNotificationActionPerformed', (ev) => {
          const extra = ev.notification?.extra as
            | {
                type?: string;
                prayerLabel?: string;
                timeHHMM?: string;
                muezzinId?: string;
                actionTab?: AppTab;
                surahNumber?: number;
              }
            | undefined;
          if (extra?.type === 'adhan' && extra.prayerLabel) {
            const m = getMuezzinById(extra.muezzinId);
            setAdhanBanner({
              prayerLabel: extra.prayerLabel,
              timeLabel: formatTime12h(extra.timeHHMM || ''),
              muezzinName: m.nameKu,
              muezzinId: m.id,
              isPlaying: false,
              audioBlocked: false,
            });
            setActiveTab('prayer');
          } else if (extra?.actionTab) {
            setActiveTab(extra.actionTab);
          }
        });
        if (disposed) {
          await recv.remove();
          await act.remove();
        } else {
          handles.push(recv, act);
        }
      } catch {
        // ignore listener errors on web
      }
    };

    setup();
    return () => {
      disposed = true;
      handles.forEach((h) => h.remove().catch(() => null));
    };
  }, []);

  useEffect(() => {
    setGlobalPrayerOffsets(getPrayerOffsets(selectedCity.id));
  }, [selectedCity.id]);

  useEffect(() => {
    const syncAdhanPrefs = () => {
      try {
        const autoSaved = localStorage.getItem('quran_auto_adhan');
        setAutoAdhanEnabled(autoSaved === null ? true : autoSaved === 'true');
        const muezzinSaved = localStorage.getItem('quran_muezzin');
        if (muezzinSaved) setAdhanMuezzinId(normalizeMuezzinId(muezzinSaved));
        setPrayerMuezzinMap(getPrayerMuezzinMap());
        setGlobalPrayerOffsets(getPrayerOffsets(selectedCityRef.current.id));
        setPrayerCalcPrefs(getPrayerCalcPrefs());
        setReminderSettings(loadReminderSettings());
      } catch {
        // ignore
      }
    };
    window.addEventListener('adhan-settings-updated', syncAdhanPrefs);
    window.addEventListener('prayer-offsets-updated', syncAdhanPrefs);
    window.addEventListener('prayer-calc-updated', syncAdhanPrefs);
    window.addEventListener('reminder-settings-updated', syncAdhanPrefs);
    window.addEventListener('storage', syncAdhanPrefs);
    return () => {
      window.removeEventListener('adhan-settings-updated', syncAdhanPrefs);
      window.removeEventListener('prayer-offsets-updated', syncAdhanPrefs);
      window.removeEventListener('prayer-calc-updated', syncAdhanPrefs);
      window.removeEventListener('reminder-settings-updated', syncAdhanPrefs);
      window.removeEventListener('storage', syncAdhanPrefs);
    };
  }, []);

  useEffect(() => {
    const muezzin = getMuezzinById(adhanMuezzinId);
    if (muezzin?.url) {
      cacheSingleAudioInBackground(muezzin.url).catch(() => null);
    }
    const fajrMuezzin = getMuezzinForPrayer('Fajr', adhanMuezzinId);
    if (fajrMuezzin?.url) {
      cacheSingleAudioInBackground(fajrMuezzin.url).catch(() => null);
    }
  }, [adhanMuezzinId, prayerMuezzinMap]);

  const stopGlobalAdhan = () => {
    adhanPlaybackActiveRef.current = false;
    const el = globalAdhanAudioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    if (isCapacitorNative()) {
      LocalNotifications.removeAllDeliveredNotifications().catch(() => null);
    }
    setAdhanBanner((prev) => (prev ? { ...prev, isPlaying: false } : null));
  };

  const triggerAdhanAlert = (
    prayerLabel: string,
    muezzinId: string,
    timeHHMM?: string,
    options?: { skipOsNotification?: boolean }
  ) => {
    const muezzin = getMuezzinById(muezzinId);
    const now = new Date();
    const fallbackTime = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const timeLabel = formatTime12h(timeHHMM || fallbackTime);

    // Pause Quran ayah audio so Adhan is heard clearly
    audioRef.current?.pause();
    setIsPlaying(false);

    if (!options?.skipOsNotification) {
      showAppNotification(
        `دەمێ بانگێ ${prayerLabel} هات`,
        `${selectedCity.nameKu} (${timeLabel}) · ب دەنگێ ${muezzin.nameKu}`,
        `adhan-${prayerLabel}`
      ).catch(() => null);
    }

    const el = globalAdhanAudioRef.current;
    if (!el) {
      adhanPlaybackActiveRef.current = false;
      setAdhanBanner({
        prayerLabel,
        timeLabel,
        muezzinName: muezzin.nameKu,
        muezzinId: muezzin.id,
        isPlaying: false,
        audioBlocked: true,
      });
      return;
    }

    adhanFallbackStageRef.current = 0;
    adhanPlaybackActiveRef.current = true;
    el.pause();
    el.muted = false;

    setAdhanBanner({
      prayerLabel,
      timeLabel,
      muezzinName: muezzin.nameKu,
      muezzinId: muezzin.id,
      isPlaying: true,
      audioBlocked: false,
    });

    const playUrl = (srcUrl: string) => {
      el.src = srcUrl;
      el.load();
      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: `بانگێ ${prayerLabel} (${timeLabel})`,
            artist: muezzin.nameKu,
            album: `${selectedCity.nameKu} · قورئانا پیرۆز`,
          });
        } catch {
          // ignore MediaSession errors
        }
      }
      return el.play();
    };

    const handlePlayFailure = async () => {
      if (muezzin.localUrl && muezzin.localUrl !== muezzin.url) {
        try {
          adhanFallbackStageRef.current = 2;
          await playUrl(muezzin.localUrl);
          adhanAudioUnlockedRef.current = true;
          return;
        } catch {
          // fall through to blocked banner
        }
      }
      adhanPlaybackActiveRef.current = false;
      setAdhanBanner((prev) =>
        prev ? { ...prev, isPlaying: false, audioBlocked: true } : null
      );
    };

    // Use synchronous URL whenever cached or local so mobile browsers preserve the click gesture token
    const immediateUrl =
      getCachedAudioBlobUrlSync(muezzin.url) ??
      (muezzin.url.startsWith('/') ? muezzin.url : null);

    if (immediateUrl) {
      playUrl(immediateUrl)
        .then(() => {
          adhanAudioUnlockedRef.current = true;
        })
        .catch(() => {
          handlePlayFailure();
        });
    } else {
      resolvePlayableAudioUrl(muezzin.url)
        .then((playable) =>
          playUrl(playable).then(() => {
            adhanAudioUnlockedRef.current = true;
          })
        )
        .catch(() => {
          handlePlayFailure();
        });
    }
  };

  const triggerReminderNotification = (
    title: string,
    body: string,
    actionTab?: AppTab,
    actionLabel?: string,
    surahNumber?: number
  ) => {
    showAppNotification(title, body, `reminder-${actionTab || 'general'}`).catch(() => null);
    if (reminderTimeoutRef.current) {
      window.clearTimeout(reminderTimeoutRef.current);
    }
    setReminderToast({
      id: String(Date.now()),
      title,
      body,
      actionTab,
      actionLabel,
      surahNumber,
    });
    reminderTimeoutRef.current = window.setTimeout(() => {
      setReminderToast(null);
    }, 18000);
  };

  useEffect(() => {
    const adjustedTimings = globalPrayerData
      ? applyPrayerOffsets(globalPrayerData.timings, globalPrayerOffsets)
      : null;

    const prayerList: Array<{
      key: keyof ReminderSettings['prayerAlerts'];
      label: string;
      time: string;
    }> = adjustedTimings
      ? [
          { key: 'Fajr', label: 'سپێدە', time: adjustedTimings.Fajr },
          { key: 'Dhuhr', label: 'نیڤرۆ', time: adjustedTimings.Dhuhr },
          { key: 'Asr', label: 'ئێڤار', time: adjustedTimings.Asr },
          { key: 'Maghrib', label: 'مەغرەب', time: adjustedTimings.Maghrib },
          { key: 'Isha', label: 'عەیشا', time: adjustedTimings.Isha },
        ]
      : [];

    const effectiveMorningAzkarTime =
      reminderSettings.azkarScheduleMode === 'prayer'
        ? adjustedTimings
          ? shiftTimeHHMM(adjustedTimings.Fajr, 15)
          : null
        : reminderSettings.morningAzkarTime;

    const effectiveEveningAzkarTime =
      reminderSettings.azkarScheduleMode === 'prayer'
        ? adjustedTimings
          ? shiftTimeHHMM(adjustedTimings.Asr, 15)
          : null
        : reminderSettings.eveningAzkarTime;

    const runScheduleCheck = () => {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')}`;
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;

      // Refresh daily prayer times & native 7-day alarms whenever calendar date rolls over
      if (loadedPrayerDateRef.current && loadedPrayerDateRef.current !== today) {
        loadedPrayerDateRef.current = today;
        fetchPrayerTimesByCity(selectedCity)
          .then(setGlobalPrayerData)
          .catch(() => null);
        if (isCapacitorNative()) {
          syncNativePrayerAndReminderSchedules({
            city: selectedCity,
            offsets: globalPrayerOffsets,
            autoAdhanEnabled,
            muezzinId: adhanMuezzinId,
            reminderSettings,
          }).catch(() => null);
        }
      }

      // 1) Exact Prayer Adhan (with 3-minute wake catch-up) & Optional Lead Reminder
      for (const p of prayerList) {
        if (!reminderSettings.prayerAlerts[p.key]) continue;

        const prayerSlotKey = `${today}_${p.key}_${p.time}`;
        if (
          autoAdhanEnabled &&
          isWithinMinuteWindow(p.time, now, 3) &&
          lastAdhanKeyRef.current !== prayerSlotKey
        ) {
          lastAdhanKeyRef.current = prayerSlotKey;
          try {
            localStorage.setItem('quran_last_adhan_slot', prayerSlotKey);
          } catch {
            // ignore
          }
          // Cancel this exact slot's pending native notification so foreground playback never echoes
          if (isCapacitorNative()) {
            cancelNativeNotificationById(computePrayerNotificationId(today, p.key, 'adhan')).catch(
              () => null
            );
          }
          const prayerMuezzin = getMuezzinForPrayer(p.key, adhanMuezzinId);
          triggerAdhanAlert(p.label, prayerMuezzin.id, p.time);
          break;
        }

        if (reminderSettings.prayerLeadMinutes > 0) {
          const leadHHMM = subtractMinutesFromHHMM(p.time, reminderSettings.prayerLeadMinutes);
          const preKey = `${today}_${p.key}_${leadHHMM}`;
          if (
            isWithinMinuteWindow(leadHHMM, now, 1) &&
            lastPreAdhanKeyRef.current !== preKey
          ) {
            lastPreAdhanKeyRef.current = preKey;
            triggerReminderNotification(
              `پێش بانگێ ${p.label} (${reminderSettings.prayerLeadMinutes} خولەک)`,
              `${selectedCity.nameKu} · نڤێژ دێ ل دەمژمێر ${formatTime12h(p.time)} هێت`,
              'prayer',
              'دەمێن نڤێژێ'
            );
            break;
          }
        }
      }

      // 2) Morning Azkar Reminder (only at Fajr+15m / Morning)
      if (
        reminderSettings.morningAzkarEnabled &&
        effectiveMorningAzkarTime &&
        isWithinMinuteWindow(effectiveMorningAzkarTime, now, 2) &&
        lastMorningAzkarKeyRef.current !== today
      ) {
        lastMorningAzkarKeyRef.current = today;
        triggerReminderNotification(
          'دەمێ زیکرێن سپێدێ یە',
          'زیکرێن سپێدێ بخوینە دا خودێ تە بپارێزیت و بەرەکەتێ بێخیتە ڕۆژا تە',
          'adhkar',
          'زیکرێن سپێدێ'
        );
      }

      // 3) Evening Azkar Reminder (only at Asr+15m / ئێڤار, never at Maghrib)
      if (
        reminderSettings.eveningAzkarEnabled &&
        effectiveEveningAzkarTime &&
        isWithinMinuteWindow(effectiveEveningAzkarTime, now, 2) &&
        (!adjustedTimings || hhmm !== adjustedTimings.Maghrib) &&
        lastEveningAzkarKeyRef.current !== today
      ) {
        lastEveningAzkarKeyRef.current = today;
        triggerReminderNotification(
          'دەمێ زیکرێن ئێڤارێ یە',
          'دەمێ خاندنا زیکرێن ئێڤارێ هات، خودێ قەبوول بکەت',
          'adhkar',
          'زیکرێن ئێڤارێ'
        );
      }

      // 4) Friday Surah Al-Kahf & Salawat Reminder
      if (
        reminderSettings.fridayKahfEnabled &&
        now.getDay() === 5 &&
        isWithinMinuteWindow(reminderSettings.fridayKahfTime, now, 2) &&
        lastFridayKahfKeyRef.current !== today
      ) {
        lastFridayKahfKeyRef.current = today;
        triggerReminderNotification(
          'ئەڤرۆ ئەینی یە: سۆرەتا الکهف و سەلاواتان',
          'سۆرەتا الکهف بخوینە و گەلەک سەلاواتان ل سەر پێغەمبەری (ﷺ) بدە',
          'quran',
          'سۆرەتا الکهف',
          18
        );
      }
    };

    runScheduleCheck();
    const interval = setInterval(runScheduleCheck, 1000);
    const onWake = () => {
      if (document.visibilityState === 'visible') {
        runScheduleCheck();
      }
    };
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', runScheduleCheck);
    window.addEventListener('pageshow', runScheduleCheck);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', runScheduleCheck);
      window.removeEventListener('pageshow', runScheduleCheck);
    };
  }, [
    autoAdhanEnabled,
    globalPrayerData,
    globalPrayerOffsets,
    adhanMuezzinId,
    prayerMuezzinMap,
    selectedCity.nameKu,
    reminderSettings,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem('quran_auto_advance_page', String(autoAdvancePage));
    } catch {
      // ignore
    }
  }, [autoAdvancePage]);

  const advanceNextPageOrSurah = async () => {
    if (
      autoAdvancePageRef.current &&
      autoAdvanceSettingRef.current &&
      activeTab === 'quran' &&
      mushafPage < 604
    ) {
      const nextPage = mushafPage + 1;
      try {
        const nextData = await fetchMushafPage(nextPage);
        if (nextData.ayahs.length > 0) {
          setMushafPage(nextPage);
          setSelectedSurah(nextData.ayahs[0].surahNumber);
          setTargetAyah(undefined);
          setAudioQueue(nextData.ayahs);
          setQueueIndex(0);
          setRepeatRemaining(repeatCount);
          setIsPlaying(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
      } catch {
        // fallback stop below
      }
    }
    setIsPlaying(false);
    setAudioProgress(0);
  };

  useEffect(() => {
    // Prefetch next Mushaf page & first ayah audio whenever reading/playing near the end or on short pages (e.g., Al-Fatihah -> Al-Baqarah)
    if (
      activeTab === 'quran' &&
      isPlaying &&
      autoAdvancePage &&
      mushafPage < 604 &&
      audioQueue.length > 0 &&
      (audioQueue.length <= 7 || queueIndex >= audioQueue.length - 3)
    ) {
      fetchMushafPage(mushafPage + 1)
        .then((nextPg) => {
          const firstNext = nextPg.ayahs[0];
          if (firstNext) {
            const firstUrl = getAudioUrl(
              reciterId,
              firstNext.number,
              firstNext.surahNumber,
              firstNext.numberInSurah
            );
            cacheSingleAudioInBackground(firstUrl).catch(() => null);
          }
        })
        .catch(() => null);
    }
  }, [activeTab, isPlaying, autoAdvancePage, mushafPage, audioQueue.length, queueIndex, reciterId]);

  const handleEndedRef = useRef<() => void>(() => {});
  handleEndedRef.current = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (repeatRemaining > 1) {
      setRepeatRemaining((r) => (r >= 999 ? 999 : r - 1));
      audio.currentTime = 0;
      audio.play().catch(() => setIsPlaying(false));
      return;
    }

    if (queueIndex + 1 < audioQueue.length) {
      setRepeatRemaining(repeatCount);
      setQueueIndex((idx) => idx + 1);
    } else {
      advanceNextPageOrSurah();
    }
  };

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const handleErrorRef = useRef<() => void>(() => {});
  handleErrorRef.current = () => {
    const audio = audioRef.current;
    if (!audio || !isPlayingRef.current) return;
    const failedSrc = audio.src;
    if (audioRetryRef.current < 1) {
      audioRetryRef.current += 1;
      setTimeout(() => {
        const el = audioRef.current;
        if (!el || !isPlayingRef.current || el.src !== failedSrc) return;
        el.load();
        el.play().catch(() => {
          handleEndedRef.current();
        });
      }, 250);
      return;
    }
    handleEndedRef.current();
  };

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = 'auto';
    }
    const audio = audioRef.current;

    const onTimeUpdate = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        setAudioProgress((audio.currentTime / audio.duration) * 100);
      }
    };
    const onEnded = () => handleEndedRef.current();
    const onError = () => handleErrorRef.current();

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentPlayingAyah) return;
    const url = getAudioUrl(
      reciterId,
      currentPlayingAyah.number,
      currentPlayingAyah.surahNumber,
      currentPlayingAyah.numberInSurah
    );
    let cancelled = false;

    const syncAndPlay = async () => {
      if (activeAudioSourceKeyRef.current !== url) {
        activeAudioSourceKeyRef.current = url;
        audioRetryRef.current = 0;
        setAudioProgress(0);
        const playableUrl = await resolvePlayableAudioUrl(url);
        if (cancelled) return;
        audio.src = playableUrl;
        audio.currentTime = 0;
        audio.load();
      } else if (audio.ended && isPlaying) {
        audio.currentTime = 0;
      }
      audio.playbackRate = playbackRate;
      if (isPlaying) {
        audio.play().catch((err) => {
          if (cancelled) return;
          if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
            return;
          }
          setIsPlaying(false);
        });
      } else {
        audio.pause();
      }
    };

    syncAndPlay();
    return () => {
      cancelled = true;
    };
  }, [currentPlayingAyah, isPlaying, playbackRate, reciterId]);

  const handlePlayQueue = (
    ayahs: AyahData[],
    startIndex: number,
    autoAdvancePage = true
  ) => {
    autoAdvancePageRef.current = autoAdvancePage;
    setAudioQueue(ayahs);
    setQueueIndex(startIndex);
    setRepeatRemaining(repeatCount);
    setIsPlaying(true);
  };

  const handlePlaySingleAyah = (ayah: AyahData) => {
    handlePlayQueue([ayah], 0, false);
  };

  const handleOpenSurah = (
    surahNumber: number,
    ayahNumber?: number,
    mode: ReaderMode = readerMode
  ) => {
    setActiveTab('quran');
    setIndexOpen(false);
    setSelectedSurah(surahNumber);
    setTargetAyah(ayahNumber);
    setReaderMode(mode);
    const matchingHifzPage =
      hifzBookmark &&
      hifzBookmark.surahNumber === surahNumber &&
      hifzBookmark.ayahNumberInSurah === ayahNumber &&
      hifzBookmark.page
        ? hifzBookmark.page
        : null;
    const startPage =
      matchingHifzPage ?? SURAHS.find((s) => s.number === surahNumber)?.startPage ?? 1;
    setMushafPage(startPage);
    if (!matchingHifzPage && ayahNumber && ayahNumber > 1) {
      fetchAyahPageNumber(surahNumber, ayahNumber).then((pg) => setMushafPage(pg));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPage = (pageNumber: number, mode?: ReaderMode) => {
    setActiveTab('quran');
    setIndexOpen(false);
    setMushafPage(pageNumber);
    setTargetAyah(undefined);
    if (mode) {
      setReaderMode(mode);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBookmark = (ayah: AyahData, note = '') => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.globalAyahNumber === ayah.number);
      if (exists && !note) {
        return prev.filter((b) => b.globalAyahNumber !== ayah.number);
      }
      if (exists) {
        return prev.map((b) =>
          b.globalAyahNumber === ayah.number ? { ...b, note } : b
        );
      }
      const next: BookmarkItem = {
        id: `${ayah.surahNumber}-${ayah.numberInSurah}`,
        surahNumber: ayah.surahNumber,
        ayahNumberInSurah: ayah.numberInSurah,
        globalAyahNumber: ayah.number,
        page: ayah.page,
        textAr: ayah.textAr,
        textKu: ayah.textKu,
        note,
        createdAt: Date.now(),
      };
      return [next, ...prev];
    });
  };

  const handleUpdateBookmarkNote = (globalAyahNumber: number, note: string) => {
    setBookmarks((prev) =>
      prev.map((b) => (b.globalAyahNumber === globalAyahNumber ? { ...b, note } : b))
    );
  };

  const handleCycleSpeed = () => {
    const speeds = [0.75, 1, 1.25, 1.5];
    const next = speeds[(speeds.indexOf(playbackRate) + 1) % speeds.length];
    setPlaybackRate(next);
  };

  const handleCycleRepeat = () => {
    const modes = [1, 3, 5, 10, 999];
    const next = modes[(modes.indexOf(repeatCount) + 1) % modes.length];
    setRepeatCount(next);
    setRepeatRemaining(next);
  };

  const handleSelectRepeatCount = (count: number) => {
    setRepeatCount(count);
    setRepeatRemaining(count);
  };

  const handleToggleHifzBookmark = (ayah: AyahData) => {
    setHifzBookmark((prev) => {
      if (prev && prev.globalAyahNumber === ayah.number) {
        return null;
      }
      const surah = SURAHS.find((s) => s.number === ayah.surahNumber);
      return {
        surahNumber: ayah.surahNumber,
        surahNameAr: surah?.nameAr ?? ayah.surahNameAr ?? '',
        ayahNumberInSurah: ayah.numberInSurah,
        globalAyahNumber: ayah.number,
        page: ayah.page || mushafPage,
        textAr: ayah.textAr,
        updatedAt: Date.now(),
      };
    });
  };

  const handleBackupRestored = () => {
    setSelectedCity(readStorage('quran_city', CITY_PRESETS[0]));
    const restoredLast = readStorage<LastReadState>('quran_last_read', {
      surahNumber: 1,
      ayahNumberInSurah: 1,
      page: 1,
      mode: 'mushaf',
      updatedAt: Date.now(),
    });
    setLastRead(restoredLast);
    const restoredHifz = readStorage<HifzBookmark | null>('quran_hifz_bookmark', null);
    setHifzBookmark(restoredHifz);
    setBookmarks(readStorage('quran_bookmarks', []));
    const restoredKhatma = readStorage<KhatmaState>('quran_khatma', {
      completedJuz: [],
      readPages: [],
      targetDays: 30,
      startDate: new Date().toISOString().slice(0, 10),
      dailyPagesRead: 0,
    });
    setKhatma({
      ...restoredKhatma,
      readPages: Array.isArray(restoredKhatma.readPages) ? restoredKhatma.readPages : [],
    });
    setLifetimeTasbih(readStorage('quran_tasbih_total', 0));
    setReciterId(readStorage('quran_reciter', 'Alafasy_128kbps'));
    try {
      const autoSaved = localStorage.getItem('quran_auto_adhan');
      setAutoAdhanEnabled(autoSaved === null ? true : autoSaved === 'true');
      const muezzinSaved = localStorage.getItem('quran_muezzin');
      if (muezzinSaved) setAdhanMuezzinId(muezzinSaved);
    } catch {
      // ignore
    }
    setPrayerMuezzinMap(getPrayerMuezzinMap());
    const restoredCity = readStorage('quran_city', CITY_PRESETS[0]);
    setGlobalPrayerOffsets(getPrayerOffsets(restoredCity.id));
    setPrayerCalcPrefs(getPrayerCalcPrefs());
    setReminderSettings(loadReminderSettings());
  };

  const navigateTab = (tab: AppTab) => {
    if (tab === 'quran' && hifzBookmark && (activeTab !== 'quran' || indexOpen)) {
      setSelectedSurah(hifzBookmark.surahNumber);
      setTargetAyah(hifzBookmark.ayahNumberInSurah);
      setMushafPage(hifzBookmark.page);
    }
    setActiveTab(tab);
    setIndexOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Initialize native StatusBar and pause ambient animations when tab is hidden.
  // Skip duplicate eager new Image() preload bursts on mount to avoid proxy 429 rate limits in dev preview.
  useEffect(() => {
    initNativeChrome();

    const syncVisibilityClass = () => {
      document.documentElement.classList.toggle('app-hidden', document.hidden);
    };
    syncVisibilityClass();
    document.addEventListener('visibilitychange', syncVisibilityClass);

    return () => {
      document.removeEventListener('visibilitychange', syncVisibilityClass);
    };
  }, []);

  // Keep latest navigation/modal state in refs for the hardware backButton listener
  const navStateRef = useRef({
    activeTab,
    indexOpen,
    reciterPickerOpen,
    offlineModalOpen,
  });
  navStateRef.current = {
    activeTab,
    indexOpen,
    reciterPickerOpen,
    offlineModalOpen,
  };

  useEffect(() => {
    if (!isCapacitorNative()) return;
    let disposed = false;
    let removeFn: (() => Promise<void>) | null = null;

    CapApp.addListener('backButton', () => {
      const s = navStateRef.current;
      if (s.reciterPickerOpen) {
        setReciterPickerOpen(false);
        return;
      }
      if (s.offlineModalOpen) {
        setOfflineModalOpen(false);
        return;
      }
      if (s.activeTab === 'quran' && !s.indexOpen) {
        setIndexOpen(true);
        return;
      }
      if (s.activeTab !== 'home') {
        setActiveTab('home');
        setIndexOpen(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      CapApp.minimizeApp().catch(() => {
        // ignore if unsupported
      });
    })
      .then((handle) => {
        if (disposed) {
          handle.remove().catch(() => null);
        } else {
          removeFn = () => handle.remove();
        }
      })
      .catch(() => null);

    return () => {
      disposed = true;
      if (removeFn) {
        removeFn().catch(() => null);
      }
    };
  }, []);

  // Lock-screen & notification shade MediaSession metadata
  useEffect(() => {
    if (!currentPlayingAyah) {
      clearMediaSession();
      return;
    }
    const surah = SURAHS.find((s) => s.number === currentPlayingAyah.surahNumber);
    const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
    updateMediaSessionMetadata({
      title: `سورة ${surah?.nameAr ?? ''} · ئایەت ${currentPlayingAyah.numberInSurah}`,
      artist: reciter.nameAr,
      album: 'قورئانا پیرۆز · تەفسیرا بادینی',
      isPlaying,
    });
  }, [currentPlayingAyah, isPlaying, reciterId]);

  // Keep MediaSession transport handlers fresh without tearing down metadata
  const mediaHandlersRef = useRef({
    queueIndex,
    queueLength: audioQueue.length,
    repeatCount,
    advanceNextPageOrSurah,
  });
  mediaHandlersRef.current = {
    queueIndex,
    queueLength: audioQueue.length,
    repeatCount,
    advanceNextPageOrSurah,
  };

  useEffect(() => {
    return bindMediaSessionActions({
      onPlay: () => setIsPlaying(true),
      onPause: () => setIsPlaying(false),
      onNext: () => {
        const h = mediaHandlersRef.current;
        if (h.queueIndex + 1 < h.queueLength) {
          setRepeatRemaining(h.repeatCount);
          setQueueIndex((i) => i + 1);
          setIsPlaying(true);
        } else {
          h.advanceNextPageOrSurah();
        }
      },
      onPrev: () => {
        const h = mediaHandlersRef.current;
        if (h.queueIndex > 0) {
          setRepeatRemaining(h.repeatCount);
          setQueueIndex((i) => i - 1);
          setIsPlaying(true);
        }
      },
    });
  }, []);

  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col">
      <audio
        ref={globalAdhanAudioRef}
        preload="none"
        playsInline
        className="hidden"
        onEnded={() => {
          adhanPlaybackActiveRef.current = false;
          setAdhanBanner((prev) => (prev ? { ...prev, isPlaying: false } : null));
        }}
        onError={() => {
          const el = globalAdhanAudioRef.current;
          if (!el || !adhanBanner) return;
          const m = getMuezzinById(adhanBanner.muezzinId);
          if (!m) return;
          if (adhanFallbackStageRef.current === 0 && m.fallbackUrl) {
            adhanFallbackStageRef.current = 1;
            el.src = m.fallbackUrl;
            el.load();
            el.play().catch(() => {
              if (m.localUrl && el.src !== m.localUrl) {
                adhanFallbackStageRef.current = 2;
                el.src = m.localUrl;
                el.load();
                el.play().catch(() =>
                  setAdhanBanner((prev) =>
                    prev ? { ...prev, isPlaying: false, audioBlocked: true } : null
                  )
                );
              }
            });
            return;
          }
          if (adhanFallbackStageRef.current < 2 && m.localUrl) {
            adhanFallbackStageRef.current = 2;
            el.src = m.localUrl;
            el.load();
            el.play().catch(() =>
              setAdhanBanner((prev) =>
                prev ? { ...prev, isPlaying: false, audioBlocked: true } : null
              )
            );
            return;
          }
          setAdhanBanner((prev) =>
            prev ? { ...prev, isPlaying: false, audioBlocked: true } : null
          );
        }}
      />

      <TopHeader activeTab={activeTab} onSelectTab={navigateTab} />

      {adhanBanner && (
        <div className="sticky top-16 z-40 px-3 pt-2 max-w-3xl mx-auto w-full">
          <div className="emerald-card-featured rounded-2xl border border-[#e4ba5a]/75 px-4 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl gold-cta flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5 text-[#1c1405]" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#efd077]">
                  دەمێ بانگێ {adhanBanner.prayerLabel} هات ({adhanBanner.timeLabel})
                </p>
                <p className="text-xs text-[#d6e0d9]">
                  {selectedCity.nameKu} · دەنگێ {adhanBanner.muezzinName}
                  {adhanBanner.audioBlocked && !adhanBanner.isPlaying
                    ? ' · ل سەر گوهداریێ بدە بۆ دەنگێ بانگی'
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {adhanBanner.isPlaying ? (
                <button
                  type="button"
                  onClick={stopGlobalAdhan}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full bg-rose-500/25 border border-rose-400/50 text-xs font-bold text-rose-100 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>ڕاگرتنا بانگی</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => triggerAdhanAlert(adhanBanner.prayerLabel, adhanBanner.muezzinId)}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full gold-cta text-xs font-bold cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>لێدانا بانگی</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  stopGlobalAdhan();
                  setAdhanBanner(null);
                }}
                aria-label="گرتن"
                className="w-10 h-10 rounded-full bg-[#102619] border border-white/10 text-[#c8d4cc] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {reminderToast && !adhanBanner && (
        <div className="sticky top-16 z-40 px-3 pt-2 max-w-3xl mx-auto w-full">
          <div className="emerald-card-featured rounded-2xl border border-emerald-400/50 px-4 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5 text-emerald-300" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#efd077]">{reminderToast.title}</p>
                <p className="text-xs text-[#d6e0d9]">{reminderToast.body}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {reminderToast.actionTab && reminderToast.actionLabel && (
                <button
                  type="button"
                  onClick={() => {
                    const targetTab = reminderToast.actionTab!;
                    const surahNum = reminderToast.surahNumber;
                    setReminderToast(null);
                    if (targetTab === 'quran' && surahNum) {
                      handleOpenSurah(surahNum, 1, 'mushaf');
                    } else {
                      navigateTab(targetTab);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full gold-cta text-xs font-bold cursor-pointer"
                >
                  <span>{reminderToast.actionLabel}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setReminderToast(null)}
                aria-label="گرتن"
                className="w-8 h-8 rounded-full bg-[#102619] border border-white/10 text-[#c8d4cc] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        <SectionTransitionShell
          sectionKey={
            activeTab === 'quran'
              ? indexOpen
                ? 'quran-index'
                : 'quran-reader'
              : activeTab
          }
          activeTab={activeTab}
        >
        <SectionErrorBoundary
          resetKey={`${activeTab}-${indexOpen ? 'idx' : 'view'}`}
          onGoHome={() => navigateTab('home')}
        >
        <Suspense fallback={null}>
        {activeTab === 'home' && (
          <HomeDashboard
            khatma={khatma}
            lastRead={lastRead}
            hifzBookmark={hifzBookmark}
            lifetimeTasbih={lifetimeTasbih}
            selectedCity={selectedCity}
            onSelectCity={handleSelectCity}
            onNavigate={navigateTab}
            onOpenMushafPage={(pg) => handleOpenPage(pg, 'mushaf')}
            onOpenSurah={(surah, ayah) => handleOpenSurah(surah, ayah, 'mushaf')}
            onOpenOfflineManager={() => setOfflineModalOpen(true)}
            offlineSummary={offlineSummary}
            onPlayGlobalAyah={(globalNumber, surahNumber, ayahNumber, textAr, textKu) =>
              handlePlaySingleAyah({
                number: globalNumber,
                numberInSurah: ayahNumber,
                surahNumber,
                textAr,
                textKu,
                textEn: '',
                tafsirAr: '',
                page: 1,
                juz: 1,
                hizbQuarter: 1,
                sajda: false,
              })
            }
          />
        )}

        {activeTab === 'quran' && indexOpen && (
          <QuranIndexView
            lang={lang}
            lastRead={lastRead}
            khatma={khatma}
            t={t}
            onOpenSurah={handleOpenSurah}
            onOpenPage={(pg) => handleOpenPage(pg, 'mushaf')}
            onOpenReciterList={() => setReciterPickerOpen(true)}
            onClose={() => setIndexOpen(false)}
            onBack={() => navigateTab('home')}
          />
        )}

        {activeTab === 'quran' && !indexOpen && (
          <SurahReader
            surahNumber={selectedSurah}
            targetAyah={targetAyah}
            mode={readerMode}
            mushafPage={mushafPage}
            lang={lang}
            reciterId={reciterId}
            playingGlobalAyah={currentPlayingAyah?.number ?? null}
            isAudioPlaying={isPlaying}
            repeatCount={repeatCount}
            autoAdvancePage={autoAdvancePage}
            bookmarks={bookmarks}
            khatma={khatma}
            hifzBookmark={hifzBookmark}
            t={t}
            onOpenIndex={() => setIndexOpen(true)}
            onOpenReciterList={() => setReciterPickerOpen(true)}
            onChangeMode={setReaderMode}
            onSelectSurah={(num, ayah) => handleOpenSurah(num, ayah, readerMode)}
            onSelectPage={(pg) => handleOpenPage(pg)}
            onChangeReciter={setReciterId}
            onSelectRepeatCount={handleSelectRepeatCount}
            onToggleAutoAdvancePage={() => setAutoAdvancePage((v) => !v)}
            onPlayQueue={handlePlayQueue}
            onTogglePlayPause={() => setIsPlaying((p) => !p)}
            onPauseAyahAudio={() => {
              audioRef.current?.pause();
              setIsPlaying(false);
            }}
            onToggleBookmark={handleToggleBookmark}
            onToggleHifzBookmark={handleToggleHifzBookmark}
            onJumpToHifzBookmark={() => {
              if (hifzBookmark) {
                handleOpenSurah(
                  hifzBookmark.surahNumber,
                  hifzBookmark.ayahNumberInSurah,
                  readerMode
                );
              }
            }}
            onUpdateBookmarkNote={handleUpdateBookmarkNote}
            onToggleReadPage={(pageNum, pageJuz) => {
              setKhatma((prev) => {
                const prevPages = prev.readPages ?? [];
                const exists = prevPages.includes(pageNum);
                const nextPages = exists
                  ? prevPages.filter((p) => p !== pageNum)
                  : [...prevPages, pageNum].sort((a, b) => a - b);

                const juzMeta = JUZ_LIST.find((j) => j.number === pageJuz);
                const nextJuzMeta = JUZ_LIST.find((j) => j.number === pageJuz + 1);
                let nextCompletedJuz = prev.completedJuz;
                if (juzMeta) {
                  const startPg = juzMeta.startPage;
                  const endPg = nextJuzMeta ? nextJuzMeta.startPage - 1 : 604;
                  let allRead = true;
                  for (let p = startPg; p <= endPg; p++) {
                    if (!nextPages.includes(p)) {
                      allRead = false;
                      break;
                    }
                  }
                  if (allRead && !nextCompletedJuz.includes(pageJuz)) {
                    nextCompletedJuz = [...nextCompletedJuz, pageJuz].sort((a, b) => a - b);
                  }
                }

                return {
                  ...prev,
                  readPages: nextPages,
                  completedJuz: nextCompletedJuz,
                  dailyPagesRead: nextPages.length,
                };
              });
            }}
            onToggleJuzComplete={(juzNum) =>
              setKhatma((prev) => ({
                ...prev,
                completedJuz: prev.completedJuz.includes(juzNum)
                  ? prev.completedJuz.filter((j) => j !== juzNum)
                  : [...prev.completedJuz, juzNum].sort((a, b) => a - b),
              }))
            }
            onUpdateLastRead={(surahNumber, ayahNumberInSurah, page, mode) => {
              setSelectedSurah(surahNumber);
              setLastRead({
                surahNumber,
                ayahNumberInSurah,
                page,
                mode,
                updatedAt: Date.now(),
              });
            }}
          />
        )}

        {activeTab === 'kids' && (
          <KidsQuranView
            playingGlobalAyah={currentPlayingAyah?.number ?? null}
            isAudioPlaying={isPlaying}
            onPlayQueue={handlePlayQueue}
            onTogglePlayPause={() => setIsPlaying((p) => !p)}
            onBack={() => navigateTab('home')}
          />
        )}

        {activeTab === 'prayer' && (
          <PrayerQiblaView
            lang={lang}
            t={t}
            selectedCity={selectedCity}
            onSelectCity={handleSelectCity}
            khatma={khatma}
            onOpenMushafPage={(pg) => handleOpenPage(pg, 'mushaf')}
            onOpenHijriCalendar={() => navigateTab('calendar')}
            onTriggerTestAdhan={(prayerLabel, muezzinId) =>
              triggerAdhanAlert(prayerLabel, muezzinId)
            }
            onTestReminder={(title, body) => triggerReminderNotification(title, body)}
            onBack={() => navigateTab('home')}
          />
        )}

        {activeTab === 'khatma' && (
          <KhatmaBookmarksView
            khatma={khatma}
            bookmarks={bookmarks}
            lang={lang}
            t={t}
            onToggleJuz={(juzNum) =>
              setKhatma((prev) => ({
                ...prev,
                completedJuz: prev.completedJuz.includes(juzNum)
                  ? prev.completedJuz.filter((j) => j !== juzNum)
                  : [...prev.completedJuz, juzNum].sort((a, b) => a - b),
              }))
            }
            onChangeTargetDays={(days) =>
              setKhatma((prev) => ({ ...prev, targetDays: days }))
            }
            onResetKhatma={() =>
              setKhatma((prev) => ({
                ...prev,
                completedJuz: [],
                readPages: [],
                dailyPagesRead: 0,
              }))
            }
            onRemoveBookmark={(globalAyah) =>
              setBookmarks((prev) =>
                prev.filter((b) => b.globalAyahNumber !== globalAyah)
              )
            }
            onJumpToAyah={(surah, ayah) => handleOpenSurah(surah, ayah, 'mushaf')}
            onBackupRestored={handleBackupRestored}
            onBack={() => navigateTab('home')}
          />
        )}

        {activeTab === 'zakat' && <ZakatView onBack={() => navigateTab('home')} />}

        {activeTab === 'duas' && (
          <DuasRuqyahView
            onBack={() => navigateTab('home')}
            onPlayAyah={handlePlaySingleAyah}
            onJumpToMushaf={(surah, ayah) => handleOpenSurah(surah, ayah, 'mushaf')}
          />
        )}

        {activeTab === 'adhkar' && (
          <AdhkarTasbihView
            lang={lang}
            t={t}
            lifetimeTasbih={lifetimeTasbih}
            onIncrementLifetimeTasbih={() => setLifetimeTasbih((n) => n + 1)}
            onBack={() => navigateTab('home')}
          />
        )}

        {activeTab === 'seerah' && <SeerahNamesView onBack={() => navigateTab('home')} />}

        {activeTab === 'tajweed' && (
          <TajweedView
            onBack={() => navigateTab('home')}
            onPlayAyah={handlePlaySingleAyah}
            onJumpToMushaf={(surah, ayah) => handleOpenSurah(surah, ayah, 'mushaf')}
          />
        )}

        {activeTab === 'calendar' && <HijriCalendarView onBack={() => navigateTab('home')} />}

        {activeTab === 'search' && (
          <SearchView
            lang={lang}
            t={t}
            onJumpToAyah={(surah, ayah) => handleOpenSurah(surah, ayah, 'mushaf')}
            onPlayAyah={handlePlaySingleAyah}
            onBack={() => navigateTab('home')}
          />
        )}

        {activeTab === 'scholar' && (
          <ScholarDoskiView
            onBack={() => navigateTab('home')}
            onJumpToMushaf={(surah, ayah) => handleOpenSurah(surah, ayah, 'mushaf')}
          />
        )}

        {activeTab === 'hadith' && <HadithView onBack={() => navigateTab('home')} />}

        {activeTab === 'wudu_prayer' && (
          <WuduPrayerGuideView onBack={() => navigateTab('home')} />
        )}

        {activeTab === 'fiqh_qa' && <FiqhQAView onBack={() => navigateTab('home')} />}

        {activeTab === 'quiz' && <AdultQuizView onBack={() => navigateTab('home')} />}
        </Suspense>
        </SectionErrorBoundary>
        </SectionTransitionShell>
      </main>

      {currentPlayingAyah && (
        <Suspense fallback={null}>
          <AudioPlayerBar
            currentAyah={currentPlayingAyah}
            isPlaying={isPlaying}
            reciterId={reciterId}
            playbackRate={playbackRate}
            repeatCount={repeatCount}
            repeatRemaining={repeatRemaining}
            progressPercent={audioProgress}
            lang={lang}
            t={t}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onNextAyah={() => {
              if (queueIndex + 1 < audioQueue.length) {
                setRepeatRemaining(repeatCount);
                setQueueIndex((i) => i + 1);
                setIsPlaying(true);
              } else {
                advanceNextPageOrSurah();
              }
            }}
            onPrevAyah={() => {
              if (queueIndex > 0) {
                setRepeatRemaining(repeatCount);
                setQueueIndex((i) => i - 1);
                setIsPlaying(true);
              }
            }}
            onChangeSpeed={handleCycleSpeed}
            onCycleRepeat={handleCycleRepeat}
            onOpenReciterList={() => setReciterPickerOpen(true)}
            onJumpToPlaying={() => {
              if (currentPlayingAyah) {
                handleOpenPage(currentPlayingAyah.page);
              }
            }}
            onClose={() => {
              audioRef.current?.pause();
              setIsPlaying(false);
              setAudioQueue([]);
            }}
          />
        </Suspense>
      )}

      <Suspense fallback={null}>
        {reciterPickerOpen && (
          <ReciterPickerModal
            open={reciterPickerOpen}
            reciterId={reciterId}
            onSelectReciter={setReciterId}
            onClose={() => setReciterPickerOpen(false)}
          />
        )}

        {(offlineModalOpen || offlineModalMounted) && (
          <OfflineManagerModal
            isOpen={offlineModalOpen}
            onClose={() => {
              setOfflineModalOpen(false);
              refreshOfflineSummary();
            }}
            reciterId={reciterId}
            onChangeReciter={setReciterId}
            activeSurahNumber={selectedSurah}
            onOfflineStateChanged={refreshOfflineSummary}
          />
        )}
      </Suspense>

      <OfflineIndicator />
      <ApkAutoUpdateMonitor />

      {activeTab !== 'home' && (
        <footer className="py-3 pb-[max(6rem,calc(5rem+env(safe-area-inset-bottom)))] text-center text-xs text-[#8ba092] border-t border-white/5 space-y-1.5">
          <p>قورئانا پیرۆز و تەفسیرا بادینی (م. تەحسین دوسکی)</p>
          <p className="text-[#efd077]/90 font-semibold" dir="ltr">
            copyright © hejarhelweyi
          </p>
          <div>
            <PrivacyPolicyFooterLink />
          </div>
        </footer>
      )}
    </div>
  );
}
