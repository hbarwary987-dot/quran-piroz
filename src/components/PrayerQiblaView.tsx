import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Loader2,
  MapPin,
  Minus,
  Moon,
  Navigation,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
} from 'lucide-react';
import { CityPreset, KhatmaState, PrayerTimesData, UILanguage } from '../types/quran';
import { Translations } from '../data/i18n';
import { triggerSuccessHaptic } from '../services/platform';
import { LiveCountdown } from './LiveCountdown';
import {
  CALCULATION_METHODS,
  CITY_PRESETS,
  DEFAULT_PRAYER_OFFSETS,
  DailyPrayerSchedule,
  HIJRI_OFFSET_EVENT,
  KURDISTAN_TIMETABLE_METHOD_ID,
  PrayerCalculationPrefs,
  PrayerOffsetKey,
  PrayerOffsets,
  PrayerSkyPhase,
  applyPrayerOffsets,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  detectUserLocationCity,
  fetchPrayerTimesByCity,
  fetchPrayerTimesRangeByCity,
  getAutoLocationEnabled,
  getDefaultPrayerOffsetsForCity,
  getHijriDayOffset,
  getMoonPhaseInfo,
  getPrayerCalcPrefs,
  getPrayerOffsets,
  getPrayerSkyPhase,
  getRamadanStatus,
  getSkyArcProgress,
  savePrayerCalcPrefs,
  savePrayerOffsets,
  setAutoLocationEnabled,
  shiftTimeHHMM,
} from '../services/prayerApi';
import { RamadanCompanionCard } from './RamadanCompanionCard';
import { PrayerIcon, PrayerIconKey } from './PrayerIcon';
import { RealisticMoon } from './RealisticSkyCelestials';

import {
  DUA_AFTER_ADHAN_AUDIO,
  FAJR_MUEZZINS,
  MAIN_MUEZZINS,
  MUEZZIN_LIST,
  MuezzinOption,
  PerPrayerMuezzins,
  PrayerAdhanKey,
  formatTime12h,
  getMuezzinById,
  getMuezzinForPrayer,
  getPrayerMuezzinMap,
  normalizeMuezzinId,
  savePrayerMuezzinMap,
} from '../data/muezzins';
import {
  NativeNotificationDiagnostics,
  getNativeNotificationDiagnostics,
  requestNativeNotificationAndExactAlarmPermissions,
  triggerNativeAdhanTestNotification,
} from '../services/nativeAdhanScheduler';
import {
  ReminderSettings,
  loadReminderSettings,
  saveReminderSettings,
} from '../data/newSections';
import {
  enableAndSubscribeWebPush,
  getWebPushStatus,
  triggerWebPushTest,
} from '../services/webPush';
import prayerHorizonImg from '../assets/images/kurdistan_prayer_maghrib_1798290090397.jpg';
import prayerSkyFajrImg from '../assets/images/kurdistan_prayer_fajr_1798290090488.jpg';
import prayerSkyDayImg from '../assets/images/kurdistan_prayer_day_1798290091991.jpg';
import prayerSkyNightImg from '../assets/images/kurdistan_prayer_night_1798290072029.jpg';

interface PrayerQiblaViewProps {
  lang: UILanguage;
  t: Translations;
  selectedCity: CityPreset;
  onSelectCity: (city: CityPreset) => void;
  khatma?: KhatmaState;
  onOpenMushafPage?: (pageNumber: number) => void;
  onOpenHijriCalendar?: () => void;
  onTriggerTestAdhan?: (prayerLabel: string, muezzinId: string) => void;
  onTestReminder?: (title: string, body: string) => void;
}

function addMinutesToTime(hhmm: string, minutesToAdd: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const total = ((h * 60 + m + minutesToAdd) % (24 * 60) + 24 * 60) % (24 * 60);
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function computeNightMilestones(maghrib: string, fajr: string) {
  const [mh, mm] = maghrib.split(':').map(Number);
  const [fh, fm] = fajr.split(':').map(Number);
  if (Number.isNaN(mh) || Number.isNaN(fh)) return null;

  const maghribMins = mh * 60 + mm;
  const fajrMins = fh * 60 + fm + 24 * 60;
  const nightDuration = fajrMins - maghribMins;

  const formatMins = (total: number) => {
    const normalized = ((Math.round(total) % (24 * 60)) + 24 * 60) % (24 * 60);
    const h = Math.floor(normalized / 60);
    const m = normalized % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  return {
    midnight: formatMins(maghribMins + nightDuration / 2),
    lastThird: formatMins(fajrMins - nightDuration / 3),
  };
}

export const PrayerQiblaView: React.FC<PrayerQiblaViewProps> = ({
  lang,
  t,
  selectedCity,
  onSelectCity,
  khatma,
  onOpenMushafPage,
  onOpenHijriCalendar,
  onTriggerTestAdhan,
  onTestReminder,
}) => {
  const [prayerData, setPrayerData] = useState<PrayerTimesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [phoneTilt, setPhoneTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [compassActive, setCompassActive] = useState(false);
  const [compassNote, setCompassNote] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState(false);
  const [offsets, setOffsets] = useState<PrayerOffsets>(() => getPrayerOffsets(selectedCity.id));
  const [calcPrefs, setCalcPrefs] = useState<PrayerCalculationPrefs>(() => getPrayerCalcPrefs());
  const [perPrayerMuezzins, setPerPrayerMuezzins] = useState<PerPrayerMuezzins>(() =>
    getPrayerMuezzinMap()
  );
  const [weeklyOpen, setWeeklyOpen] = useState(false);
  const [calcSettingsOpen, setCalcSettingsOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [showExtraAdhans, setShowExtraAdhans] = useState(false);
  const [scheduleDays, setScheduleDays] = useState<7 | 15 | 30>(30);
  const [weeklySchedule, setWeeklySchedule] = useState<DailyPrayerSchedule[]>([]);
  const [weeklyLoading, setWeeklyLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [autoLocOn, setAutoLocOn] = useState<boolean>(() => getAutoLocationEnabled());

  const unwrappedHeadingRef = useRef<number | null>(null);
  const compassCleanupRef = useRef<(() => void) | null>(null);
  const wasLockedRef = useRef(false);

  const [selectedMuezzinId, setSelectedMuezzinId] = useState<string>(() => {
    try {
      return normalizeMuezzinId(localStorage.getItem('quran_muezzin'), MAIN_MUEZZINS[0].id);
    } catch {
      return MAIN_MUEZZINS[0].id;
    }
  });
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const [adhanBuffering, setAdhanBuffering] = useState(false);
  const [adhanError, setAdhanError] = useState(false);
  const [duaPlaying, setDuaPlaying] = useState(false);
  const [autoAdhanEnabled, setAutoAdhanEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('quran_auto_adhan');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>(() =>
    loadReminderSettings()
  );
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [nativeDiag, setNativeDiag] = useState<NativeNotificationDiagnostics | null>(null);
  const [webPushSubscribed, setWebPushSubscribed] = useState(false);
  const [webPushBusy, setWebPushBusy] = useState(false);
  const [hijriOffset, setHijriOffset] = useState<number>(() => getHijriDayOffset());

  const isIOSDevice = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }, []);

  const isStandalonePwa = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const nav = window.navigator as Navigator & { standalone?: boolean };
    return Boolean(nav.standalone) || window.matchMedia('(display-mode: standalone)').matches;
  }, []);

  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);
  const duaAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewingMuezzinRef = useRef<MuezzinOption>(MAIN_MUEZZINS[0]);
  const fallbackStageRef = useRef<0 | 1 | 2>(0);

  useEffect(() => {
    const refreshDiag = () => {
      getNativeNotificationDiagnostics()
        .then((diag) => {
          setNativeDiag(diag);
          if (diag.isNativeAndroid) {
            setNotifStatus(diag.notificationsPermission);
          } else {
            getWebPushStatus()
              .then((wp) => {
                setNotifStatus(wp.permission);
                setWebPushSubscribed(wp.subscribed);
              })
              .catch(() => null);
          }
        })
        .catch(() => null);
    };
    const syncReminders = () => {
      setReminderSettings(loadReminderSettings());
    };
    refreshDiag();
    window.addEventListener('native-schedule-synced', refreshDiag);
    window.addEventListener('web-push-updated', refreshDiag);
    window.addEventListener('focus', refreshDiag);
    window.addEventListener('reminder-settings-updated', syncReminders);
    window.addEventListener('storage', syncReminders);
    return () => {
      window.removeEventListener('native-schedule-synced', refreshDiag);
      window.removeEventListener('web-push-updated', refreshDiag);
      window.removeEventListener('focus', refreshDiag);
      window.removeEventListener('reminder-settings-updated', syncReminders);
      window.removeEventListener('storage', syncReminders);
    };
  }, []);

  const updateReminderSettings = (next: ReminderSettings) => {
    setReminderSettings(next);
    saveReminderSettings(next);
  };

  const updateOffset = (key: PrayerOffsetKey, delta: number) => {
    setOffsets((prev) => {
      const nextVal = Math.max(-60, Math.min(60, (prev[key] ?? 0) + delta));
      const next: PrayerOffsets = { ...prev, [key]: nextVal };
      savePrayerOffsets(next, selectedCity.id);
      return next;
    });
  };

  const resetAllOffsets = () => {
    const clean = getDefaultPrayerOffsetsForCity(selectedCity.id, calcPrefs.method);
    setOffsets(clean);
    savePrayerOffsets(clean, selectedCity.id);
  };

  const selectedMuezzin = useMemo(
    () =>
      MAIN_MUEZZINS.find((m) => m.id === selectedMuezzinId) ??
      getMuezzinById(selectedMuezzinId),
    [selectedMuezzinId]
  );

  const activeFajrMuezzin = useMemo(
    () => getMuezzinForPrayer('Fajr', selectedMuezzin.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedMuezzin.id, perPrayerMuezzins]
  );

  useEffect(() => {
    try {
      localStorage.setItem('quran_muezzin', selectedMuezzinId);
      window.dispatchEvent(new Event('adhan-settings-updated'));
    } catch {
      // ignore
    }
  }, [selectedMuezzinId]);

  useEffect(() => {
    try {
      localStorage.setItem('quran_auto_adhan', String(autoAdhanEnabled));
      window.dispatchEvent(new Event('adhan-settings-updated'));
    } catch {
      // ignore
    }
  }, [autoAdhanEnabled]);

  useEffect(() => {
    setOffsets(getPrayerOffsets(selectedCity.id));
  }, [selectedCity.id]);

  useEffect(() => {
    const syncAll = () => {
      setReminderSettings(loadReminderSettings());
      setCalcPrefs(getPrayerCalcPrefs());
      setOffsets(getPrayerOffsets(selectedCity.id));
      setPerPrayerMuezzins(getPrayerMuezzinMap());
      setAutoLocOn(getAutoLocationEnabled());
    };
    window.addEventListener('reminder-settings-updated', syncAll);
    window.addEventListener('prayer-calc-updated', syncAll);
    window.addEventListener('prayer-offsets-updated', syncAll);
    window.addEventListener('adhan-settings-updated', syncAll);
    window.addEventListener('auto-location-updated', syncAll);
    window.addEventListener('storage', syncAll);
    return () => {
      window.removeEventListener('reminder-settings-updated', syncAll);
      window.removeEventListener('prayer-calc-updated', syncAll);
      window.removeEventListener('prayer-offsets-updated', syncAll);
      window.removeEventListener('adhan-settings-updated', syncAll);
      window.removeEventListener('auto-location-updated', syncAll);
      window.removeEventListener('storage', syncAll);
    };
  }, [selectedCity.id]);

  const loadByCity = async (preset: CityPreset) => {
    setLoading(true);
    setError(false);
    try {
      const data = await fetchPrayerTimesByCity(preset);
      setPrayerData(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadByCity(selectedCity);
    const onHijriOffset = () => {
      setHijriOffset(getHijriDayOffset());
      loadByCity(selectedCity);
    };
    window.addEventListener(HIJRI_OFFSET_EVENT, onHijriOffset);
    return () => {
      window.removeEventListener(HIJRI_OFFSET_EVENT, onHijriOffset);
    };
  }, [selectedCity, calcPrefs]);

  useEffect(() => {
    if (!weeklyOpen) return;
    let cancelled = false;
    setWeeklyLoading(true);
    fetchPrayerTimesRangeByCity(selectedCity, scheduleDays)
      .then((list) => {
        if (!cancelled) setWeeklySchedule(list);
      })
      .catch(() => {
        if (!cancelled) setWeeklySchedule([]);
      })
      .finally(() => {
        if (!cancelled) setWeeklyLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [weeklyOpen, selectedCity, calcPrefs, scheduleDays]);

  const handlePrayerRollover = useCallback(() => {
    setNow(new Date());
  }, []);

  useEffect(() => {
    const sync = () => setNow(new Date());
    const timer = window.setInterval(sync, 15000);
    const onVis = () => {
      if (document.visibilityState === 'visible') sync();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const stopDuaAudio = () => {
    if (duaAudioRef.current) {
      duaAudioRef.current.pause();
      setDuaPlaying(false);
    }
  };

  const stopAdhanAudio = () => {
    if (adhanAudioRef.current) {
      adhanAudioRef.current.pause();
    }
    setAdhanPlaying(false);
    setAdhanBuffering(false);
    setPreviewingId(null);
  };

  const playMuezzin = async (muezzin: MuezzinOption) => {
    stopDuaAudio();
    const audio = adhanAudioRef.current;
    if (!audio) return;

    if (adhanPlaying && previewingId === muezzin.id) {
      stopAdhanAudio();
      return;
    }

    previewingMuezzinRef.current = muezzin;
    setPreviewingId(muezzin.id);
    fallbackStageRef.current = 0;
    setAdhanError(false);
    setAdhanBuffering(true);
    audio.src = muezzin.url;
    audio.load();
    try {
      await audio.play();
      setAdhanPlaying(true);
      setAdhanBuffering(false);
    } catch {
      fallbackStageRef.current = 1;
      audio.src = muezzin.fallbackUrl;
      audio.load();
      try {
        await audio.play();
        setAdhanPlaying(true);
        setAdhanBuffering(false);
      } catch {
        if (muezzin.localUrl && muezzin.localUrl !== muezzin.url) {
          fallbackStageRef.current = 2;
          audio.src = muezzin.localUrl;
          audio.load();
          try {
            await audio.play();
            setAdhanPlaying(true);
            setAdhanBuffering(false);
            return;
          } catch {
            // fall through to error
          }
        }
        setAdhanPlaying(false);
        setAdhanBuffering(false);
        setPreviewingId(null);
        setAdhanError(true);
      }
    }
  };

  const toggleAdhanPreview = () => {
    if (adhanPlaying && previewingId === selectedMuezzin.id) {
      stopAdhanAudio();
    } else {
      playMuezzin(selectedMuezzin);
    }
  };

  const toggleDuaAfterAdhan = async () => {
    stopAdhanAudio();
    const audio = duaAudioRef.current;
    if (!audio) return;
    if (duaPlaying) {
      audio.pause();
      setDuaPlaying(false);
      return;
    }
    audio.src = DUA_AFTER_ADHAN_AUDIO;
    audio.load();
    try {
      await audio.play();
      setDuaPlaying(true);
    } catch {
      setDuaPlaying(false);
    }
  };

  const handleEnableNativeAndroidAdhan = async () => {
    const diag = await requestNativeNotificationAndExactAlarmPermissions(true);
    setNativeDiag(diag);
    if (diag.isNativeAndroid) {
      setNotifStatus(diag.notificationsPermission);
      window.dispatchEvent(new Event('adhan-settings-updated'));
    }
  };

  const handleToggleAutoAdhan = async () => {
    const missingNativePerm = Boolean(
      nativeDiag?.isNativeAndroid &&
        (nativeDiag.notificationsPermission !== 'granted' ||
          nativeDiag.exactAlarmPermission !== 'granted')
    );
    const missingWebPerm =
      !nativeDiag?.isNativeAndroid &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'default';

    if (autoAdhanEnabled && (missingNativePerm || missingWebPerm)) {
      if (nativeDiag?.isNativeAndroid) {
        await handleEnableNativeAndroidAdhan();
      } else if (typeof Notification !== 'undefined') {
        try {
          const res = await Notification.requestPermission();
          setNotifStatus(res);
        } catch {
          // ignore
        }
      }
      return;
    }

    const next = !autoAdhanEnabled;
    setAutoAdhanEnabled(next);
    if (next) {
      const anyEnabled = (
        Object.values(reminderSettings.prayerAlerts) as boolean[]
      ).some(Boolean);
      if (!anyEnabled) {
        const allOn: ReminderSettings = {
          ...reminderSettings,
          prayerAlerts: {
            Fajr: true,
            Dhuhr: true,
            Asr: true,
            Maghrib: true,
            Isha: true,
          },
        };
        setReminderSettings(allOn);
        saveReminderSettings(allOn);
      }
      if (nativeDiag?.isNativeAndroid) {
        await handleEnableNativeAndroidAdhan();
      } else if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        try {
          const res = await Notification.requestPermission();
          setNotifStatus(res);
        } catch {
          // ignore
        }
      }
    }
  };

  const togglePrayerAdhan = async (prayerKey: keyof ReminderSettings['prayerAlerts']) => {
    const isCurrentlyActive = autoAdhanEnabled && reminderSettings.prayerAlerts[prayerKey];
    const nextEnabled = !isCurrentlyActive;

    const nextPrayerAlerts: ReminderSettings['prayerAlerts'] = !autoAdhanEnabled
      ? {
          Fajr: prayerKey === 'Fajr',
          Dhuhr: prayerKey === 'Dhuhr',
          Asr: prayerKey === 'Asr',
          Maghrib: prayerKey === 'Maghrib',
          Isha: prayerKey === 'Isha',
        }
      : {
          ...reminderSettings.prayerAlerts,
          [prayerKey]: nextEnabled,
        };

    const nextSettings: ReminderSettings = {
      ...reminderSettings,
      prayerAlerts: nextPrayerAlerts,
    };
    setReminderSettings(nextSettings);
    saveReminderSettings(nextSettings);

    if (nextEnabled) {
      if (!autoAdhanEnabled) {
        setAutoAdhanEnabled(true);
      }
      if (nativeDiag?.isNativeAndroid) {
        await handleEnableNativeAndroidAdhan();
      } else {
        await handleEnableWebPush();
      }
    }
  };

  const setAllPrayersAdhan = async (enabled: boolean) => {
    const nextSettings: ReminderSettings = {
      ...reminderSettings,
      prayerAlerts: {
        Fajr: enabled,
        Dhuhr: enabled,
        Asr: enabled,
        Maghrib: enabled,
        Isha: enabled,
      },
    };
    setReminderSettings(nextSettings);
    saveReminderSettings(nextSettings);
    if (enabled && !autoAdhanEnabled) {
      setAutoAdhanEnabled(true);
      if (nativeDiag?.isNativeAndroid) {
        await handleEnableNativeAndroidAdhan();
      } else {
        await handleEnableWebPush();
      }
    }
  };

  const handleEnableWebPush = async () => {
    if (webPushBusy) return;
    setWebPushBusy(true);
    try {
      const res = await enableAndSubscribeWebPush({
        city: selectedCity,
        offsets,
        calcPrefs,
        autoAdhanEnabled: true,
        muezzinId: selectedMuezzin.id,
        prayerMuezzinMap: perPrayerMuezzins,
        reminderSettings,
      });
      setNotifStatus(res.permission);
      setWebPushSubscribed(res.subscribed);
    } finally {
      setWebPushBusy(false);
    }
  };

  const handleTestAdhanAndNotif = () => {
    const prayerKey = (nextPrayerInfo?.key ?? 'Fajr') as PrayerAdhanKey;
    const label = nextPrayerInfo?.label ?? 'سپێدە';
    const targetMuezzin = getMuezzinForPrayer(prayerKey, selectedMuezzin.id);

    // Start Adhan playback synchronously within user click so mobile browsers never block audio
    if (onTriggerTestAdhan) {
      stopAdhanAudio();
      onTriggerTestAdhan(label, targetMuezzin.id);
    } else {
      playMuezzin(targetMuezzin);
    }

    if (nativeDiag?.isNativeAndroid) {
      handleEnableNativeAndroidAdhan().catch(() => null);
    } else if (webPushSubscribed) {
      triggerWebPushTest(label).catch(() => null);
    } else if (typeof Notification !== 'undefined' && Notification.permission !== 'denied') {
      handleEnableWebPush().catch(() => null);
    }
  };

  const updateCalcPrefs = (patch: Partial<PrayerCalculationPrefs>) => {
    const next: PrayerCalculationPrefs = { ...calcPrefs, ...patch };
    const methodChanged = patch.method !== undefined && patch.method !== calcPrefs.method;
    setCalcPrefs(next);
    savePrayerCalcPrefs(next);
    if (methodChanged) {
      const nextDefaults = getDefaultPrayerOffsetsForCity(selectedCity.id, next.method);
      setOffsets(nextDefaults);
      savePrayerOffsets(nextDefaults, selectedCity.id);
    }
  };

  const updatePerPrayerMuezzin = (prayerKey: PrayerAdhanKey, muezzinId: string) => {
    const next: PerPrayerMuezzins = { ...perPrayerMuezzins };
    if (!muezzinId || muezzinId === 'default') {
      delete next[prayerKey];
    } else {
      next[prayerKey] = muezzinId;
    }
    setPerPrayerMuezzins(next);
    savePrayerMuezzinMap(next);
  };

  const resetPerPrayerMuezzins = () => {
    setPerPrayerMuezzins({});
    savePrayerMuezzinMap({});
  };

  const handleUseGps = async () => {
    setGpsLoading(true);
    setGpsError(null);
    try {
      const detected = await detectUserLocationCity({
        allowIpFallback: false,
        highAccuracy: true,
      });
      const isGpsCustom = detected.city.id === 'gps';
      setAutoLocationEnabled(isGpsCustom);
      setAutoLocOn(isGpsCustom);
      onSelectCity(detected.city);
    } catch {
      setAutoLocationEnabled(false);
      setAutoLocOn(false);
      setGpsError(
        'نەشیا ب GPS جهێ تە دیار بکەت؛ ژ ڕێکخستنێن مۆبایلێ GPS چالاک بکە یان باژێڕێ خۆ ب دەست هەلبژێرە.'
      );
    } finally {
      setGpsLoading(false);
    }
  };

  const disableCompass = () => {
    compassCleanupRef.current?.();
    compassCleanupRef.current = null;
    unwrappedHeadingRef.current = null;
    setCompassActive(false);
    setDeviceHeading(null);
    setPhoneTilt({ x: 0, y: 0 });
  };

  const startCompassListeners = () => {
    compassCleanupRef.current?.();
    compassCleanupRef.current = null;
    setCompassNote(null);

    let gotAbsoluteHeading = false;
    let gotAnySensor = false;
    let absSensorInstance: { stop?: () => void } | null = null;

    const applySmoothUnwrappedHeading = (rawDeg: number) => {
      if (!Number.isFinite(rawDeg)) return;
      const norm = ((rawDeg % 360) + 360) % 360;
      const prev = unwrappedHeadingRef.current;
      if (prev === null) {
        unwrappedHeadingRef.current = norm;
        setDeviceHeading(norm);
        return;
      }
      const prevNorm = ((prev % 360) + 360) % 360;
      const delta = ((norm - prevNorm + 540) % 360) - 180;
      // Adaptive damping: crisp for fast turns, ultra-steady when holding still
      const factor = Math.abs(delta) < 1.5 ? 0.18 : 0.36;
      const next = prev + delta * factor;
      unwrappedHeadingRef.current = next;
      setDeviceHeading(next);
    };

    const getScreenAngle = () => {
      try {
        return window.screen?.orientation?.angle ?? 0;
      } catch {
        return 0;
      }
    };

    // Full 3D Z-X'-Y'' tilt-compensated azimuth from DeviceOrientation (alpha, beta, gamma)
    const computeTiltCompensatedHeading = (
      alpha: number,
      beta: number | null,
      gamma: number | null
    ): number => {
      const sa = getScreenAngle();
      if (beta === null || gamma === null) {
        return 360 - alpha + sa;
      }
      const d2r = Math.PI / 180;
      const a = alpha * d2r;
      const b = beta * d2r;
      const g = gamma * d2r;

      // Top of device [0, 1, 0] projected onto horizontal Earth (East, North)
      const topE = -Math.sin(a) * Math.cos(b);
      const topN = Math.cos(a) * Math.cos(b);
      const topMag = Math.hypot(topE, topN);

      // Back camera [-Z = 0, 0, -1] projected onto horizontal Earth (East, North) when held upright
      const camE = -Math.cos(a) * Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g);
      const camN = -Math.sin(a) * Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g);
      const camMag = Math.hypot(camE, camN);

      const useCam = camMag > topMag;
      const east = useCam ? camE : topE;
      const north = useCam ? camN : topN;
      const az = (Math.atan2(east, north) * 180) / Math.PI;
      return ((az + sa) % 360 + 360) % 360;
    };

    // Priority 1: W3C AbsoluteOrientationSensor (Hardware-fused Accelerometer + Gyroscope + Magnetometer)
    try {
      const AbsSensorCtor = (
        window as unknown as {
          AbsoluteOrientationSensor?: new (opts?: {
            frequency?: number;
            referenceFrame?: string;
          }) => {
            quaternion?: number[];
            addEventListener: (ev: string, cb: () => void) => void;
            removeEventListener?: (ev: string, cb: () => void) => void;
            start: () => void;
            stop: () => void;
          };
        }
      ).AbsoluteOrientationSensor;

      if (AbsSensorCtor) {
        const sensor = new AbsSensorCtor({ frequency: 30, referenceFrame: 'device' });
        const onReading = () => {
          const q = sensor.quaternion;
          if (!q || q.length < 4) return;
          const [qx, qy, qz, qw] = q;
          gotAnySensor = true;
          gotAbsoluteHeading = true;
          setCompassNote(null);

          // Rotate device top [0, 1, 0] & back [0, 0, -1] by quaternion into ENU Earth frame
          const rotVec = (vx: number, vy: number, vz: number) => {
            const tx = 2 * (qy * vz - qz * vy);
            const ty = 2 * (qz * vx - qx * vz);
            const tz = 2 * (qx * vy - qy * vx);
            return [
              vx + qw * tx + (qy * tz - qz * ty),
              vy + qw * ty + (qz * tx - qx * tz),
              vz + qw * tz + (qx * ty - qy * tx),
            ] as const;
          };

          const [topE, topN] = rotVec(0, 1, 0);
          const [camE, camN] = rotVec(0, 0, -1);
          const useCam = Math.hypot(camE, camN) > Math.hypot(topE, topN);
          const az = (Math.atan2(useCam ? camE : topE, useCam ? camN : topN) * 180) / Math.PI;
          const sa = getScreenAngle();
          applySmoothUnwrappedHeading(((az + sa) % 360 + 360) % 360);

          // Approximate spirit level from device Z normal
          const [nx, ny] = rotVec(0, 0, 1);
          setPhoneTilt({
            x: Math.max(-12, Math.min(12, nx * 24)),
            y: Math.max(-12, Math.min(12, -ny * 24)),
          });
        };
        sensor.addEventListener('reading', onReading);
        sensor.start();
        absSensorInstance = sensor;
      }
    } catch {
      // Fall back cleanly to DeviceOrientation listeners
    }

    const absListener = (event: DeviceOrientationEvent) => {
      if (absSensorInstance && gotAbsoluteHeading) return;
      if (typeof event.alpha !== 'number') return;
      gotAnySensor = true;
      gotAbsoluteHeading = true;
      setCompassNote(null);
      if (typeof event.beta === 'number' && typeof event.gamma === 'number') {
        setPhoneTilt({
          x: Math.max(-12, Math.min(12, (event.gamma / 45) * 12)),
          y: Math.max(-12, Math.min(12, (event.beta / 45) * 12)),
        });
      }
      applySmoothUnwrappedHeading(
        computeTiltCompensatedHeading(event.alpha, event.beta, event.gamma)
      );
    };

    const relListener = (event: DeviceOrientationEvent) => {
      if (typeof event.beta === 'number' && typeof event.gamma === 'number') {
        setPhoneTilt({
          x: Math.max(-12, Math.min(12, (event.gamma / 45) * 12)),
          y: Math.max(-12, Math.min(12, (event.beta / 45) * 12)),
        });
      }

      const webkitHeading = (event as unknown as { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        gotAnySensor = true;
        gotAbsoluteHeading = true;
        setCompassNote(null);
        applySmoothUnwrappedHeading(webkitHeading);
        return;
      }
      if (typeof event.alpha === 'number') {
        gotAnySensor = true;
        if (event.absolute === true) {
          gotAbsoluteHeading = true;
          setCompassNote(null);
          applySmoothUnwrappedHeading(
            computeTiltCompensatedHeading(event.alpha, event.beta, event.gamma)
          );
        } else if (!gotAbsoluteHeading) {
          applySmoothUnwrappedHeading(
            computeTiltCompensatedHeading(event.alpha, event.beta, event.gamma)
          );
        }
      }
    };

    window.addEventListener('deviceorientationabsolute', absListener as EventListener, true);
    window.addEventListener('deviceorientation', relListener, true);

    const noSensorTimer = window.setTimeout(() => {
      if (!gotAnySensor) {
        setCompassNote(
          'سەنسەرێ جولەیا مۆبایلێ د ڤی بڕاوزەری دا نەھاتە دیتن؛ ل سەر بازنەیی ئاراستەیا ڕاستەقینە دیارە.'
        );
      }
    }, 2000);

    compassCleanupRef.current = () => {
      window.clearTimeout(noSensorTimer);
      try {
        absSensorInstance?.stop?.();
      } catch {
        // ignore
      }
      window.removeEventListener('deviceorientationabsolute', absListener as EventListener, true);
      window.removeEventListener('deviceorientation', relListener, true);
    };

    setCompassActive(true);
  };

  useEffect(() => {
    const devOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (
      typeof window !== 'undefined' &&
      ('DeviceOrientationEvent' in window || 'AbsoluteOrientationSensor' in window) &&
      typeof devOrient?.requestPermission !== 'function'
    ) {
      startCompassListeners();
    }

    return () => {
      compassCleanupRef.current?.();
      compassCleanupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEnableCompass = async () => {
    if (compassActive) {
      disableCompass();
      setCompassNote(null);
      return;
    }

    setCompassNote(null);
    const devOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (devOrient && typeof devOrient.requestPermission === 'function') {
      try {
        const state = await devOrient.requestPermission();
        if (state !== 'granted') {
          setCompassNote('دەستویریا سەنسەرێ قیبلێ نەهاتە دان.');
          return;
        }
      } catch {
        setCompassNote('نەشیا سەنسەرێ قیبلێ کارا بکەت.');
        return;
      }
    }

    startCompassListeners();
  };

  const qiblaBearing = useMemo(() => {
    const lat = prayerData?.latitude ?? selectedCity.lat;
    const lng = prayerData?.longitude ?? selectedCity.lng;
    return calculateQiblaBearing(lat, lng);
  }, [prayerData, selectedCity]);

  const distanceKm = useMemo(() => {
    const lat = prayerData?.latitude ?? selectedCity.lat;
    const lng = prayerData?.longitude ?? selectedCity.lng;
    return calculateDistanceToKaabaKm(lat, lng);
  }, [prayerData, selectedCity]);

  const adjustedTimings = useMemo(() => {
    if (!prayerData) return null;
    return applyPrayerOffsets(prayerData.timings, offsets);
  }, [prayerData, offsets]);

  const skyPhase: PrayerSkyPhase = useMemo(
    () => getPrayerSkyPhase(adjustedTimings, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [adjustedTimings, now.getHours(), now.getMinutes()]
  );

  const skyArc = useMemo(
    () => getSkyArcProgress(adjustedTimings, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [adjustedTimings, now.getHours(), now.getMinutes()]
  );

  const skyPhaseMeta: Record<PrayerSkyPhase, { alt: string; badge: string }> = {
    fajr: { alt: 'دیمەنێ مزگەفتێ د دەمێ سپێدێ دا', badge: 'سپێدە' },
    day: { alt: 'دیمەنێ مزگەفتێ د ڕۆناهیا ڕۆژێ دا', badge: 'ڕۆژ' },
    maghrib: { alt: 'دیمەنێ مزگەفتێ د دەمێ بانگ و شەفەقێ دا', badge: 'ئێڤار' },
    night: { alt: 'دیمەنێ مزگەفتێ د شەڤا ئەستێران دا', badge: 'شەڤ' },
  };

  // Full 5-prayer living horizon arc (RTL East/Right Fajr -> West/Left Isha)
  const prayerHorizonArc = useMemo(() => {
    const CX = 210;
    const CY = 82;
    const RX = 168;
    const RY = 60;
    const tToPt = (t: number) => {
      // t in [0, 1]: 0 = Right/East (Fajr side), 1 = Left/West (Isha side)
      const theta = Math.PI * t;
      return {
        x: CX + RX * Math.cos(theta),
        y: CY - RY * Math.sin(theta),
      };
    };

    const specs: Array<{ key: 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha'; label: string; t: number }> = [
      { key: 'Fajr', label: t.fajr, t: 0.08 },
      { key: 'Dhuhr', label: t.dhuhr, t: 0.29 },
      { key: 'Asr', label: t.asr, t: 0.50 },
      { key: 'Maghrib', label: t.maghrib, t: 0.71 },
      { key: 'Isha', label: t.isha, t: 0.92 },
    ];

    const toMins = (hhmm: string) => {
      const [h, m] = hhmm.split(':').map(Number);
      return (h || 0) * 60 + (m || 0);
    };

    const nowM = now.getHours() * 60 + now.getMinutes();
    let isNightArc = true;
    let markerT = 0.08;
    let activeKey: 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha' = 'Fajr';
    let completedCount = 0;

    if (adjustedTimings) {
      const times = specs.map((s) => toMins(adjustedTimings[s.key]));
      if (nowM >= times[0] && nowM < times[4]) {
        isNightArc = false;
        for (let i = 0; i < times.length - 1; i++) {
          if (nowM >= times[i] && nowM < times[i + 1]) {
            const span = Math.max(1, times[i + 1] - times[i]);
            const localFrac = Math.min(1, Math.max(0, (nowM - times[i]) / span));
            markerT = specs[i].t + (specs[i + 1].t - specs[i].t) * localFrac;
            activeKey = specs[i + 1].key;
            completedCount = i + 1;
            break;
          }
        }
      } else {
        isNightArc = true;
        activeKey = 'Fajr';
        completedCount = nowM >= times[4] ? 5 : 0;
        const ishaM = times[4];
        const fajrNextM = times[0] + 1440;
        const adjustedNowM = nowM < times[0] ? nowM + 1440 : nowM;
        const nightSpan = Math.max(1, fajrNextM - ishaM);
        const nightFrac = Math.min(1, Math.max(0, (adjustedNowM - ishaM) / nightSpan));
        // During night, the pearl crescent gracefully returns left->right along the arch toward Fajr
        markerT = specs[4].t - (specs[4].t - specs[0].t) * nightFrac;
      }
    }

    const marker = tToPt(markerT);
    const startPt = tToPt(specs[0].t);
    const endPt = tToPt(specs[4].t);
    const nodes = specs.map((s, idx) => ({
      ...s,
      ...tToPt(s.t),
      completed: !isNightArc && idx < completedCount,
      isNext: s.key === activeKey,
    }));

    return {
      rx: RX,
      ry: RY,
      startPt,
      endPt,
      marker,
      isNightArc,
      isSun: skyArc.isDaytime,
      nodes,
      progressPath: isNightArc
        ? `M ${endPt.x.toFixed(1)} ${endPt.y.toFixed(1)} A ${RX} ${RY} 0 0 1 ${marker.x.toFixed(1)} ${marker.y.toFixed(1)}`
        : `M ${startPt.x.toFixed(1)} ${startPt.y.toFixed(1)} A ${RX} ${RY} 0 0 0 ${marker.x.toFixed(1)} ${marker.y.toFixed(1)}`,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adjustedTimings, now.getHours(), now.getMinutes(), skyArc.isDaytime, t.fajr, t.dhuhr, t.asr, t.maghrib, t.isha]);

  const skyStars = useMemo(
    () => [
      { top: '12%', left: '8%', size: 2, delay: '0s', dur: '4.6s', dusk: true },
      { top: '20%', left: '19%', size: 1.5, delay: '1.1s', dur: '5.4s', dusk: false },
      { top: '9%', left: '31%', size: 2.2, delay: '0.5s', dur: '3.9s', dusk: true },
      { top: '26%', left: '41%', size: 1.4, delay: '2.0s', dur: '4.8s', dusk: false },
      { top: '11%', left: '53%', size: 1.8, delay: '1.6s', dur: '5.2s', dusk: true },
      { top: '23%', left: '63%', size: 1.5, delay: '0.3s', dur: '4.1s', dusk: false },
      { top: '14%', left: '74%', size: 2.4, delay: '2.4s', dur: '5.8s', dusk: true },
      { top: '28%', left: '83%', size: 1.4, delay: '0.9s', dur: '4.4s', dusk: false },
      { top: '10%', left: '91%', size: 1.8, delay: '1.9s', dur: '5.0s', dusk: true },
      { top: '36%', left: '12%', size: 1.4, delay: '2.8s', dur: '4.7s', dusk: false },
      { top: '38%', left: '57%', size: 1.2, delay: '0.7s', dur: '5.6s', dusk: false },
      { top: '33%', left: '78%', size: 1.5, delay: '1.4s', dur: '4.3s', dusk: false },
      { top: '18%', left: '46%', size: 1.3, delay: '2.2s', dur: '4.9s', dusk: true },
      { top: '30%', left: '27%', size: 1.2, delay: '1.2s', dur: '5.3s', dusk: false },
    ],
    []
  );
  const isRamadanActive = useMemo(
    () => getRamadanStatus(now, hijriOffset).phase === 'active',
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now.getFullYear(), now.getMonth(), now.getDate(), hijriOffset]
  );

  // Live astronomical lunar phase (matches Home sanctuary hero card)
  const moonPhaseInfo = useMemo(
    () => getMoonPhaseInfo(now, 'auto'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now.getFullYear(), now.getMonth(), now.getDate(), now.getHours()]
  );

  const horizonMoonGeometry = useMemo(() => {
    const r = 5.4;
    const k = Math.cos(2 * Math.PI * moonPhaseInfo.phase);
    const rx = Math.abs(k) * r;
    const isFull = moonPhaseInfo.illumination >= 0.985;
    let litPath = '';
    if (!isFull) {
      if (moonPhaseInfo.isWaxing) {
        const innerSweep = k > 0 ? 0 : 1;
        litPath = `M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} 0 ${-r} Z`;
      } else {
        const innerSweep = k < 0 ? 0 : 1;
        litPath = `M 0 ${-r} A ${r} ${r} 0 0 0 0 ${r} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} 0 ${-r} Z`;
      }
    }
    const tiltFactor = Math.max(0, 1 - moonPhaseInfo.illumination * 0.92);
    const tiltDeg = moonPhaseInfo.isWaxing ? -22 * tiltFactor : 22 * tiltFactor;
    return { r, isFull, litPath, tiltDeg };
  }, [moonPhaseInfo]);

  const prayerRows = useMemo(() => {
    if (!adjustedTimings) return [];
    return [
      { key: 'Fajr' as const, adjustable: true, label: t.fajr, time: adjustedTimings.Fajr },
      { key: 'Sunrise' as const, adjustable: false, label: t.sunrise, time: adjustedTimings.Sunrise },
      { key: 'Dhuhr' as const, adjustable: true, label: t.dhuhr, time: adjustedTimings.Dhuhr },
      { key: 'Asr' as const, adjustable: true, label: t.asr, time: adjustedTimings.Asr },
      { key: 'Maghrib' as const, adjustable: true, label: t.maghrib, time: adjustedTimings.Maghrib },
      { key: 'Isha' as const, adjustable: true, label: t.isha, time: adjustedTimings.Isha },
    ];
  }, [adjustedTimings, t]);

  const nightMilestones = useMemo(() => {
    if (!adjustedTimings) return null;
    return computeNightMilestones(adjustedTimings.Maghrib, adjustedTimings.Fajr);
  }, [adjustedTimings]);

  const duhaStartTime = useMemo(() => {
    if (!adjustedTimings) return null;
    return addMinutesToTime(adjustedTimings.Sunrise, 15);
  }, [adjustedTimings]);

  const imsakTime = useMemo(() => {
    if (!adjustedTimings) return null;
    return addMinutesToTime(adjustedTimings.Fajr, -10);
  }, [adjustedTimings]);

  const spiritualTimeline = useMemo(() => {
    if (!adjustedTimings || !nightMilestones) return null;

    const toMins = (timeStr: string) => {
      const [h, m] = timeStr.split(':').map(Number);
      if (Number.isNaN(h) || Number.isNaN(m)) return 0;
      return h * 60 + m;
    };

    const fajrM = toMins(adjustedTimings.Fajr);
    const sunriseM = toMins(adjustedTimings.Sunrise);
    const dhuhrM = toMins(adjustedTimings.Dhuhr);
    const asrM = toMins(adjustedTimings.Asr);
    const maghribM = toMins(adjustedTimings.Maghrib);

    const duhaStartM = sunriseM + 15;
    const duhaEndM = dhuhrM - 15;
    const nightDur = fajrM + 1440 - maghribM;
    const midnightRaw = maghribM + Math.round(nightDur / 2);
    const lastThirdRaw = fajrM + 1440 - Math.round(nightDur / 3);
    const saharRaw = fajrM + 1440 - 45;

    const normM = (val: number) => ((Math.round(val) % 1440) + 1440) % 1440;
    const nowM = now.getHours() * 60 + now.getMinutes();

    const isInWindow = (start: number, end: number) => {
      const s = normM(start);
      const e = normM(end);
      if (s <= e) return nowM >= s && nowM < e;
      return nowM >= s || nowM < e;
    };

    const formatRemain = (end: number) => {
      let diff = normM(end) - nowM;
      if (diff <= 0) diff += 1440;
      const h = Math.floor(diff / 60);
      const m = diff % 60;
      if (h > 0) return `${h} س ${m} خ مایە`;
      return `${m} خ مایە`;
    };

    const fmtFromMins = (mins: number) => {
      const n = normM(mins);
      return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
    };

    const items = [
      {
        id: 'duha' as const,
        label: 'تێشتەگەهـ',
        sub: 'الضحى',
        time: formatTime12h(fmtFromMins(duhaStartM)),
        endTime: formatTime12h(fmtFromMins(duhaEndM)),
        active: isInWindow(duhaStartM, duhaEndM),
        remain: isInWindow(duhaStartM, duhaEndM) ? formatRemain(duhaEndM) : null,
      },
      {
        id: 'evening' as const,
        label: 'ئێڤاری',
        sub: 'عەسر تا مەغرەب',
        time: formatTime12h(fmtFromMins(asrM)),
        endTime: formatTime12h(fmtFromMins(maghribM)),
        active: isInWindow(asrM, maghribM),
        remain: isInWindow(asrM, maghribM) ? formatRemain(maghribM) : null,
      },
      {
        id: 'midnight' as const,
        label: 'نیڤا شەڤێ',
        sub: 'منتصف الليل',
        time: formatTime12h(nightMilestones.midnight),
        endTime: formatTime12h(nightMilestones.lastThird),
        active: isInWindow(midnightRaw, lastThirdRaw),
        remain: isInWindow(midnightRaw, lastThirdRaw) ? formatRemain(lastThirdRaw) : null,
      },
      {
        id: 'lastThird' as const,
        label: 'سێ یەکا دووماهیێ',
        sub: 'تەهەجود',
        time: formatTime12h(nightMilestones.lastThird),
        endTime: formatTime12h(adjustedTimings.Fajr),
        active: isInWindow(lastThirdRaw, saharRaw),
        remain: isInWindow(lastThirdRaw, saharRaw) ? formatRemain(fajrM) : null,
      },
      {
        id: 'sahar' as const,
        label: 'سەحەر',
        sub: 'بەری سپێدێ',
        time: formatTime12h(fmtFromMins(saharRaw)),
        endTime: formatTime12h(adjustedTimings.Fajr),
        active: isInWindow(saharRaw, fajrM),
        remain: isInWindow(saharRaw, fajrM) ? formatRemain(fajrM) : null,
      },
    ];

    const dayProgressPct = Math.max(0, Math.min(100, Math.round((nowM / 1440) * 100)));
    const activeItem = [...items].reverse().find((it) => it.active) ?? null;

    return { items, dayProgressPct, activeItem };
  }, [adjustedTimings, nightMilestones, now]);

  const autoMorningAzkarTime = adjustedTimings ? addMinutesToTime(adjustedTimings.Fajr, 15) : null;
  const autoEveningAzkarTime = adjustedTimings ? addMinutesToTime(adjustedTimings.Asr, 15) : null;

  const nextPrayerInfo = useMemo(() => {
    if (!prayerRows.length) return null;
    const nowSecs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const obligatory = prayerRows.filter((r) => r.key !== 'Sunrise');

    for (let i = 0; i < obligatory.length; i++) {
      const row = obligatory[i];
      const [h, m] = row.time.split(':').map(Number);
      const targetSecs = h * 3600 + m * 60;
      if (targetSecs > nowSecs) {
        const prevRow = i > 0 ? obligatory[i - 1] : obligatory[obligatory.length - 1];
        const [ph, pm] = prevRow.time.split(':').map(Number);
        let prevSecs = ph * 3600 + pm * 60;
        if (i === 0) prevSecs -= 24 * 3600;
        const totalWindow = Math.max(1, targetSecs - prevSecs);
        const progressPct = Math.min(100, Math.max(0, Math.round(((nowSecs - prevSecs) / totalWindow) * 100)));

        const diff = targetSecs - nowSecs;
        const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
        const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
        const secs = String(diff % 60).padStart(2, '0');
        return { key: row.key, label: row.label, time: row.time, countdown: `${hrs}:${mins}:${secs}`, progressPct };
      }
    }

    const fajr = obligatory[0];
    const isha = obligatory[obligatory.length - 1];
    const [fh, fm] = fajr.time.split(':').map(Number);
    const [ih, im] = isha.time.split(':').map(Number);
    const fajrNextSecs = fh * 3600 + fm * 60 + 24 * 3600;
    const ishaSecs = ih * 3600 + im * 60;
    const diff = fajrNextSecs - nowSecs;
    const totalWindow = Math.max(1, fajrNextSecs - ishaSecs);
    const progressPct = Math.min(100, Math.max(0, Math.round(((nowSecs - ishaSecs) / totalWindow) * 100)));
    const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
    const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    const secs = String(diff % 60).padStart(2, '0');
    return { key: fajr.key, label: fajr.label, time: fajr.time, countdown: `${hrs}:${mins}:${secs}`, progressPct };
  }, [now, prayerRows]);

  const dialRotation = deviceHeading !== null ? -deviceHeading : 0;
  const rawNeedleRotation = qiblaBearing + dialRotation;
  const normalizedHeading =
    deviceHeading !== null ? ((deviceHeading % 360) + 360) % 360 : null;
  // Signed turn delta in [-180, 180]: positive = turn right (clockwise), negative = turn left
  const turnDeltaDeg =
    normalizedHeading !== null
      ? ((qiblaBearing - normalizedHeading + 540) % 360) - 180
      : null;
  const absTurnDelta = turnDeltaDeg !== null ? Math.abs(turnDeltaDeg) : null;
  const isAlignedToQibla = absTurnDelta !== null && absTurnDelta <= 8;
  const isLockedOnQibla = absTurnDelta !== null && absTurnDelta <= 3.5;

  // Magnetic auto-lock snaps the needle cleanly onto the 12-o'clock Kaaba target gate inside ±3.5°
  const needleRotation = isLockedOnQibla ? 0 : rawNeedleRotation;

  useEffect(() => {
    if (isLockedOnQibla && !wasLockedRef.current) {
      triggerSuccessHaptic();
    }
    wasLockedRef.current = isLockedOnQibla;
  }, [isLockedOnQibla]);

  const qiblaCardinalKu = useMemo(() => {
    const b = ((qiblaBearing % 360) + 360) % 360;
    if (b >= 337.5 || b < 22.5) return 'باکور';
    if (b < 67.5) return 'باکور-ڕۆژهەلات';
    if (b < 112.5) return 'ڕۆژهەلات';
    if (b < 157.5) return 'باشوور-ڕۆژهەلات';
    if (b < 202.5) return 'باشوور';
    if (b < 247.5) return 'باشوور-ڕۆژئاوا';
    if (b < 292.5) return 'ڕۆژئاوا';
    return 'باکور-ڕۆژئاوا';
  }, [qiblaBearing]);

  const defaultOffsetsForCity = useMemo(
    () => getDefaultPrayerOffsetsForCity(selectedCity.id, calcPrefs.method),
    [selectedCity.id, calcPrefs.method]
  );
  const hasAnyOffset = (Object.keys(DEFAULT_PRAYER_OFFSETS) as PrayerOffsetKey[]).some(
    (k) => offsets[k] !== defaultOffsetsForCity[k]
  );
  const enabledPrayerCount = (
    Object.values(reminderSettings.prayerAlerts) as boolean[]
  ).filter(Boolean).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 space-y-6">
      {/* Real DOM Audio Elements for Reliable Mobile/Web Playback */}
      <audio
        ref={adhanAudioRef}
        preload="none"
        onPlaying={() => {
          setAdhanPlaying(true);
          setAdhanBuffering(false);
          setAdhanError(false);
        }}
        onEnded={() => {
          setAdhanPlaying(false);
          setAdhanBuffering(false);
          setPreviewingId(null);
        }}
        onError={() => {
          const audio = adhanAudioRef.current;
          if (!audio) return;
          const activePreview = previewingMuezzinRef.current;
          if (fallbackStageRef.current === 0) {
            fallbackStageRef.current = 1;
            audio.src = activePreview.fallbackUrl;
            audio.load();
            audio.play().catch(() => {
              if (activePreview.localUrl && audio.src !== activePreview.localUrl) {
                fallbackStageRef.current = 2;
                audio.src = activePreview.localUrl;
                audio.load();
                audio.play().catch(() => {
                  setAdhanPlaying(false);
                  setAdhanBuffering(false);
                  setPreviewingId(null);
                  setAdhanError(true);
                });
              } else {
                setAdhanPlaying(false);
                setAdhanBuffering(false);
                setPreviewingId(null);
                setAdhanError(true);
              }
            });
            return;
          }
          if (fallbackStageRef.current < 2 && activePreview.localUrl) {
            fallbackStageRef.current = 2;
            audio.src = activePreview.localUrl;
            audio.load();
            audio.play().catch(() => {
              setAdhanPlaying(false);
              setAdhanBuffering(false);
              setPreviewingId(null);
              setAdhanError(true);
            });
            return;
          }
          setAdhanPlaying(false);
          setAdhanBuffering(false);
          setPreviewingId(null);
          setAdhanError(true);
        }}
      />
      <audio
        ref={duaAudioRef}
        preload="none"
        onEnded={() => setDuaPlaying(false)}
        onError={() => setDuaPlaying(false)}
      />

      {/* Evergreen Ramadan Hub (auto-activates 30 days before 1 Ramadan, hides on 1 Shawwal) */}
      <RamadanCompanionCard
        selectedCity={selectedCity}
        khatma={khatma}
        offsets={offsets}
        onOpenMushafPage={onOpenMushafPage}
        onOpenHijriCalendar={onOpenHijriCalendar}
        compact
      />

      {/* Header Observatory Bar + Location Controls */}
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f4d787]">
            {t.prayerTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#c8d4cc]">{t.prayerSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCity.id}
            onChange={(e) => {
              if (e.target.value === 'auto_gps') {
                handleUseGps();
                return;
              }
              const found = CITY_PRESETS.find((c) => c.id === e.target.value);
              if (found) {
                setGpsError(null);
                setAutoLocationEnabled(false);
                setAutoLocOn(false);
                onSelectCity(found);
              }
            }}
            aria-label={t.selectCity}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#c8a951]/35 bg-[#071812] text-xs sm:text-sm font-semibold text-white"
          >
            {selectedCity.id === 'gps' ? (
              <option value="gps">
                📍{' '}
                {selectedCity.nameKu === 'جهێ من (GPS)'
                  ? 'دیارکرنا جهی...'
                  : lang === 'ku'
                  ? selectedCity.nameKu
                  : lang === 'ar'
                  ? selectedCity.nameAr
                  : selectedCity.nameEn}
              </option>
            ) : (
              <option value="auto_gps">📍 جهێ من ب ئۆتۆماتیک دیاربکە</option>
            )}
            {CITY_PRESETS.map((c) => (
              <option key={c.id} value={c.id}>
                {lang === 'ku' ? c.nameKu : lang === 'ar' ? c.nameAr : c.nameEn}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleUseGps}
            disabled={gpsLoading}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gold-cta text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap disabled:opacity-70"
          >
            {gpsLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <MapPin className="w-4 h-4" />
            )}
            <span>
              {gpsLoading
                ? 'دیارکرنا جهی...'
                : autoLocOn && selectedCity.id === 'gps'
                ? 'جهێ من (ئۆتۆ ✓)'
                : 'جهێ من ب ئۆتۆماتیک'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleAutoAdhan}
            className={`min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap ${
              autoAdhanEnabled
                ? 'bg-[#123527] border-[#efd077]/65 text-[#f4d787]'
                : 'bg-[#071812] border-[#c8a951]/25 text-[#c8d4cc]'
            }`}
          >
            {autoAdhanEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
            <span>
              {autoAdhanEnabled
                ? `بانگ و ئیشعار چالاکە${notifStatus === 'granted' ? ' ✓' : ''}`
                : 'بانگ و ئیشعار'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleTestAdhanAndNotif}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#071812] border border-[#c8a951]/35 text-xs font-semibold text-[#efd077] hover:border-[#efd077] cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>تاقیکرنا ئیشعار و بانگی</span>
          </button>
        </div>
      </div>

      {gpsError && (
        <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          {gpsError}
        </div>
      )}

      {nativeDiag?.isNativeAndroid &&
        (nativeDiag.notificationsPermission !== 'granted' ||
          nativeDiag.exactAlarmPermission !== 'granted' ||
          (autoAdhanEnabled && nativeDiag.scheduledCount === 0)) && (
          <div className="emerald-card rounded-2xl border border-amber-400/45 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-bold text-[#efd077]">
                چالاککرنا بانگێ خودکار ل پاشبنەمایێ ئەندرۆید
              </p>
              <p className="text-[11px] text-[#d6e0d9] leading-relaxed">
                بۆ هندێ دەمێ بەرنامە گرتی ژی بیت ل دەمێ خۆ بانگ بدەت، ڕێپێدانا ئاگادارکرن و زەنگێ دقیق (Alarms &amp; reminders) چالاک بکە، و د باتریێ دا بێ سنوور (Unrestricted) هەلبژێرە.
              </p>
            </div>
            <button
              type="button"
              onClick={handleEnableNativeAndroidAdhan}
              className="px-4 min-h-[40px] rounded-xl gold-cta text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              ڕێپێدانێ چالاک بکە
            </button>
          </div>
        )}

      {nativeDiag &&
        !nativeDiag.isNativeAndroid &&
        autoAdhanEnabled &&
        !webPushSubscribed && (
          <div className="emerald-card rounded-2xl border border-[#c8a951]/35 bg-[#0a2319]/85 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-bold text-[#efd077]">
                {isIOSDevice && !isStandalonePwa
                  ? 'ئیشعارێن بانگی بۆ شاشا سەرەکی یا ئایفۆنێ'
                  : notifStatus === 'denied'
                  ? 'ڕێپێدانا ئیشعاران د بڕاوزەری دا هاتیە گرتن'
                  : 'چالاککرنا ئیشعارێن بانگی دەمێ ئەپ گرتی'}
              </p>
              <p className="text-[11px] text-[#d6e0d9] leading-relaxed">
                {isIOSDevice && !isStandalonePwa
                  ? 'بۆ هندێ دەمێ ئەپ گرتی ژی ئیشعارێن بانگی بگەهنە تە، ل بنێ Safari ل سەر Share ← Add to Home Screen بدە و پاشی ژ شاشا سەرەکی ڤەکە.'
                  : notifStatus === 'denied'
                  ? 'د ڕێکخستنێن بڕاوزەری یان ئایفۆنێ دا ڕێپێدانا ئیشعاران (Notifications) ڤەکە.'
                  : 'ئیشعارێن بانگی چالاک بکە دا دەمێ ئەپ گرتی ژی ل دەمێ هەر نڤێژەکێ ئاگادارکرن بگەهیتە تە.'}
              </p>
            </div>
            {notifStatus !== 'denied' &&
              notifStatus !== 'unsupported' &&
              !(isIOSDevice && !isStandalonePwa) && (
                <button
                  type="button"
                  onClick={handleEnableWebPush}
                  disabled={webPushBusy}
                  className="px-4 min-h-[38px] inline-flex items-center gap-1.5 rounded-xl gold-cta text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {webPushBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>ئیشعاران چالاک بکە</span>
                </button>
              )}
          </div>
        )}

      {/* Main 2-Column Observatory: Twilight Prayer Schedule + Brass Astrolabe Qibla */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Twilight Mosque Visual & Daily Prayer Schedule */}
        <div className="lg:col-span-7 emerald-card rounded-3xl overflow-hidden flex flex-col">
          <div className="relative h-56 sm:h-64 bg-[#071812] overflow-hidden">
            {!bannerError ? (
              <img
                key={skyPhase}
                src={
                  skyPhase === 'fajr'
                    ? prayerSkyFajrImg
                    : skyPhase === 'day'
                    ? prayerSkyDayImg
                    : skyPhase === 'night'
                    ? prayerSkyNightImg
                    : prayerHorizonImg
                }
                alt={skyPhaseMeta[skyPhase].alt}
                referrerPolicy="no-referrer"
                onError={() => setBannerError(true)}
                className="prayer-hero-kenburns absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-emerald-950 to-[#07140d]" />
            )}

            {/* Living Sky Atmosphere Overlay (120fps GPU-only: opacity & transform, zero blur/SVG filters) */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {(skyPhase === 'night' || skyPhase === 'fajr') && (
                <>
                  <div
                    className="absolute -top-10 left-1/2 -translate-x-1/2 w-[380px] h-[170px]"
                    style={{
                      background:
                        skyPhase === 'night'
                          ? 'radial-gradient(ellipse at center, rgba(186,230,253,0.16) 0%, rgba(125,211,252,0.05) 45%, transparent 74%)'
                          : 'radial-gradient(ellipse at center, rgba(248,232,184,0.14) 0%, rgba(186,230,253,0.05) 48%, transparent 75%)',
                    }}
                  />
                  {skyPhase === 'fajr' && (
                    <div
                      className="prayer-horizon-breath absolute inset-x-0 bottom-14 h-28"
                      style={{
                        background:
                          'radial-gradient(ellipse 75% 100% at 62% 100%, rgba(251,191,114,0.22) 0%, rgba(244,162,130,0.08) 46%, transparent 78%)',
                      }}
                    />
                  )}
                  {skyStars.map((star, idx) => (
                    <span
                      key={idx}
                      className="hero-real-star absolute rounded-full"
                      style={{
                        top: star.top,
                        left: star.left,
                        width: `${star.size}px`,
                        height: `${star.size}px`,
                        backgroundColor: idx % 3 === 0 ? '#fff9e2' : '#e0f2fe',
                        animationDelay: star.delay,
                        animationDuration: star.dur,
                      }}
                    />
                  ))}
                </>
              )}

              {skyPhase === 'day' && (
                <>
                  <div
                    className="prayer-sun-ray absolute -top-12 right-[6%] w-28 h-[260px] origin-top"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(255,246,204,0.24) 0%, rgba(248,224,148,0.08) 52%, transparent 100%)',
                    }}
                  />
                  <div
                    className="prayer-sun-ray absolute -top-14 right-[22%] w-16 h-[240px] origin-top"
                    style={{
                      animationDelay: '-4s',
                      background:
                        'linear-gradient(180deg, rgba(255,248,218,0.16) 0%, rgba(248,224,148,0.05) 55%, transparent 100%)',
                    }}
                  />
                  <div
                    className="prayer-cloud-drift absolute top-4 left-[8%] w-[240px] h-[54px]"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(255,252,240,0.16) 0%, rgba(255,252,240,0.05) 48%, transparent 72%)',
                    }}
                  />
                  <div
                    className="prayer-cloud-drift-slow absolute top-11 right-[10%] w-[200px] h-[42px]"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(255,250,235,0.13) 0%, rgba(255,250,235,0.04) 48%, transparent 74%)',
                    }}
                  />
                </>
              )}

              {skyPhase === 'maghrib' && (
                <>
                  <div
                    className="prayer-horizon-breath absolute inset-x-0 bottom-12 h-32"
                    style={{
                      background:
                        'radial-gradient(ellipse 80% 100% at 32% 100%, rgba(251,146,60,0.24) 0%, rgba(244,114,94,0.10) 45%, transparent 78%)',
                    }}
                  />
                  <div
                    className="prayer-cloud-drift absolute top-6 left-[12%] w-[250px] h-[48px]"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(254,215,170,0.17) 0%, rgba(251,146,60,0.06) 46%, transparent 72%)',
                    }}
                  />
                  <div
                    className="prayer-cloud-drift-slow absolute top-14 right-[14%] w-[210px] h-[38px]"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(253,186,116,0.13) 0%, rgba(244,114,94,0.05) 48%, transparent 74%)',
                    }}
                  />
                  {skyStars
                    .filter((s) => s.dusk)
                    .map((star, idx) => (
                      <span
                        key={idx}
                        className="hero-real-star absolute rounded-full"
                        style={{
                          top: star.top,
                          left: star.left,
                          width: `${star.size}px`,
                          height: `${star.size}px`,
                          backgroundColor: '#fff6d8',
                          animationDelay: star.delay,
                          animationDuration: star.dur,
                        }}
                      />
                    ))}
                </>
              )}
            </div>

            {/* Real Astronomical Moon Phase in Open Right Sky (Night, Maghrib & Fajr) */}
            {skyPhase !== 'day' && moonPhaseInfo.isVisible && (
              <div className="pointer-events-none absolute top-[11%] right-[13%] sm:top-[12%] sm:right-[14%] z-[5]">
                <RealisticMoon
                  moon={moonPhaseInfo}
                  skyOpacity={skyPhase === 'night' ? 1 : skyPhase === 'maghrib' ? 0.9 : 0.62}
                  isDaytime={skyPhase === 'fajr'}
                  className="scale-[0.82] sm:scale-[0.95]"
                />
              </div>
            )}

            {/* Quiet Sky Phase Kicker (Top Start, Zero-Pill Unboxed Typography) */}
            <div className="pointer-events-none absolute top-3 start-4 sm:top-3.5 sm:start-5 z-10 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#fff5d6]/92 [text-shadow:0_1px_6px_rgba(0,0,0,0.7)]">
              <span>{skyPhaseMeta[skyPhase].badge}</span>
              <span aria-hidden="true" className="opacity-55">·</span>
              <span className="text-[#dce8e1]/85">{prayerData?.city ?? selectedCity.nameKu}</span>
              {skyPhase !== 'day' && moonPhaseInfo.isVisible && (
                <>
                  <span aria-hidden="true" className="opacity-55">·</span>
                  <span className="text-[#e0f2fe]/90">
                    {moonPhaseInfo.labelKu} {Math.round(moonPhaseInfo.illumination * 100)}٪
                  </span>
                </>
              )}
            </div>

            {/* Full 5-Prayer Living Sky Horizon Arc */}
            {adjustedTimings && (
              <div
                aria-label={`قوسا ڕۆژ و هەیڤێ — ${skyPhaseMeta[skyPhase].badge}`}
                className="pointer-events-none absolute inset-x-1 sm:inset-x-4 top-6 sm:top-5 z-10"
              >
                <svg
                  viewBox="0 0 420 104"
                  className="w-full h-[86px] sm:h-[100px] overflow-visible"
                  role="img"
                  aria-hidden="true"
                >
                  <defs>
                    <radialGradient id="prayerSunGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#fff9db" stopOpacity="0.95" />
                      <stop offset="38%" stopColor="#f6d475" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#f6d475" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id="prayerMoonGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#f0f9ff" stopOpacity="0.88" />
                      <stop offset="42%" stopColor="#bae6fd" stopOpacity="0.34" />
                      <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="prayerHorizonLine" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#f8e8b8" stopOpacity="0" />
                      <stop offset="18%" stopColor="#f8e8b8" stopOpacity="0.28" />
                      <stop offset="50%" stopColor="#f8e8b8" stopOpacity="0.4" />
                      <stop offset="82%" stopColor="#f8e8b8" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#f8e8b8" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {/* Soft horizon baseline */}
                  <line
                    x1="20"
                    y1="82"
                    x2="400"
                    y2="82"
                    stroke="url(#prayerHorizonLine)"
                    strokeWidth="0.9"
                  />

                  {/* Subtle dashed full celestial arch */}
                  <path
                    d={`M ${prayerHorizonArc.startPt.x.toFixed(1)} ${prayerHorizonArc.startPt.y.toFixed(1)} A ${prayerHorizonArc.rx} ${prayerHorizonArc.ry} 0 0 0 ${prayerHorizonArc.endPt.x.toFixed(1)} ${prayerHorizonArc.endPt.y.toFixed(1)}`}
                    fill="none"
                    stroke={prayerHorizonArc.isNightArc ? '#bae6fd' : '#fae7a5'}
                    strokeOpacity="0.32"
                    strokeWidth="1.25"
                    strokeDasharray="3.5 4"
                  />

                  {/* Active elapsed arc path */}
                  <path
                    d={prayerHorizonArc.progressPath}
                    fill="none"
                    stroke={prayerHorizonArc.isNightArc ? '#bae6fd' : '#f8e29c'}
                    strokeOpacity={prayerHorizonArc.isNightArc ? '0.68' : '0.92'}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />

                  {/* All 5 Obligatory Prayer Nodes */}
                  {prayerHorizonArc.nodes.map((node) => {
                    const labelDy = node.y < 32 ? -10 : node.y > 55 ? 23 : 16;
                    return (
                      <g key={node.key}>
                        {node.isNext && (
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r="8.5"
                            fill="none"
                            stroke="#fff3c4"
                            strokeWidth="1.1"
                            className="prayer-node-halo"
                          />
                        )}
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={node.isNext ? 4.2 : 2.8}
                          fill={
                            node.isNext
                              ? '#fff7d6'
                              : node.completed
                              ? '#f2d479'
                              : '#081f18'
                          }
                          stroke={
                            node.isNext
                              ? '#d9a441'
                              : node.completed
                              ? '#fff3c4'
                              : '#f8e8b8'
                          }
                          strokeOpacity={node.isNext ? 1 : node.completed ? 0.85 : 0.58}
                          strokeWidth={node.isNext ? 1.3 : 1}
                        />
                        <text
                          x={node.x}
                          y={node.y + labelDy}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight={node.isNext ? '700' : '600'}
                          fill={node.isNext ? '#fff5cf' : '#e6ebe7'}
                          fillOpacity={node.isNext ? 1 : node.completed ? 0.85 : 0.72}
                          style={{ textShadow: '0 1px 4px rgba(0,0,0,0.85)' }}
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Live Traveling Sun / Celestial Pearl Crescent Moon */}
                  <g transform={`translate(${prayerHorizonArc.marker.x.toFixed(1)}, ${prayerHorizonArc.marker.y.toFixed(1)})`}>
                    <circle
                      cx="0"
                      cy="0"
                      r="14"
                      fill={prayerHorizonArc.isSun ? 'url(#prayerSunGlow)' : 'url(#prayerMoonGlow)'}
                    />
                    {prayerHorizonArc.isSun ? (
                      <>
                        <circle cx="0" cy="0" r="5" fill="#fff8d6" stroke="#e5a93c" strokeWidth="1" />
                        <path
                          d="M0 -8.5 L0.8 -5.8 M0 8.5 L0.8 5.8 M-8.5 0 L-5.8 0.8 M8.5 0 L5.8 0.8"
                          stroke="#fff8d6"
                          strokeOpacity="0.8"
                          strokeWidth="0.9"
                          strokeLinecap="round"
                        />
                      </>
                    ) : !moonPhaseInfo.isVisible ? (
                      <circle
                        cx="0"
                        cy="0"
                        r="4.2"
                        fill="#0a201b"
                        stroke="#93c5fd"
                        strokeOpacity="0.48"
                        strokeWidth="0.9"
                        strokeDasharray="1.6 1.6"
                      />
                    ) : horizonMoonGeometry.isFull ? (
                      <circle
                        cx="0"
                        cy="0"
                        r={horizonMoonGeometry.r}
                        fill="#f8f3df"
                        stroke="#fffdf2"
                        strokeOpacity="0.72"
                        strokeWidth="0.7"
                      />
                    ) : (
                      <g transform={`rotate(${horizonMoonGeometry.tiltDeg.toFixed(1)})`}>
                        <path
                          d={horizonMoonGeometry.litPath}
                          fill="#f8f3df"
                          stroke="#e0f2fe"
                          strokeOpacity="0.6"
                          strokeWidth="0.55"
                        />
                      </g>
                    )}
                  </g>
                </svg>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#061511] via-[#061511]/45 to-black/25 p-5 sm:p-6 flex flex-col justify-end text-white space-y-2.5 z-10">
              {prayerData && (
                <>
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#f4d787]">
                        {prayerData.hijriDate} · {prayerData.dateReadable}
                      </p>
                      <p className="font-amiri text-2xl sm:text-3xl font-bold mt-0.5 text-white">
                        {nextPrayerInfo ? `${t.nextPrayer}: ${nextPrayerInfo.label}` : prayerData.city}
                      </p>
                    </div>
                    {nextPrayerInfo && (
                      <div className="px-4 py-2 rounded-2xl gold-cta text-center">
                        <p className="text-[10px] font-bold">{t.timeRemaining}</p>
                        <p className="font-mono-num text-xl sm:text-2xl font-bold tabular-nums">
                          <LiveCountdown targetTime={nextPrayerInfo.time} onRollover={handlePrayerRollover} />
                        </p>
                      </div>
                    )}
                  </div>

                  {nextPrayerInfo && (
                    <progress
                      value={nextPrayerInfo.progressPct}
                      max={100}
                      aria-label={t.timeRemaining}
                      className="w-full h-1.5 rounded-full overflow-hidden appearance-none bg-white/15 [&::-webkit-progress-bar]:bg-white/15 [&::-webkit-progress-value]:bg-[#efd077] [&::-moz-progress-bar]:bg-[#efd077]"
                    />
                  )}
                </>
              )}
            </div>
          </div>

          <div className="p-5 sm:p-6 flex-1 space-y-5">
            {loading ? (
              <div className="py-12 text-center">
                <div className="w-7 h-7 border-2 border-[#efd077] border-t-transparent rounded-full animate-spin mx-auto" />
              </div>
            ) : error ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-[#c8d4cc]">{t.errorLoading}</p>
                <button
                  type="button"
                  onClick={() => loadByCity(selectedCity)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gold-cta text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t.retry}</span>
                </button>
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-[#071812]/80 border border-[#c8a951]/20 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#d6e0d9]">
                    {autoAdhanEnabled && enabledPrayerCount > 0 ? (
                      <Bell className="w-3.5 h-3.5 text-[#efd077] shrink-0" />
                    ) : (
                      <BellOff className="w-3.5 h-3.5 text-[#9eb2a5] shrink-0" />
                    )}
                    <span>
                      {!autoAdhanEnabled
                        ? 'بانگێ خودکار گرتی یە (بۆ چالاککرنێ زەنگێ هەر نڤێژەکێ لێبدە)'
                        : `بانگ بۆ ${enabledPrayerCount} ژ ٥ نڤێژان چالاکە`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {enabledPrayerCount < 5 && (
                      <button
                        type="button"
                        onClick={() => setAllPrayersAdhan(true)}
                        className="px-3 min-h-[32px] rounded-xl bg-[#0c271d] border border-emerald-400/35 text-[11px] font-bold text-emerald-300 hover:border-emerald-300 cursor-pointer whitespace-nowrap"
                      >
                        هەمی چالاک بکە
                      </button>
                    )}
                    {enabledPrayerCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setAllPrayersAdhan(false)}
                        className="px-3 min-h-[32px] rounded-xl bg-[#05120d] border border-white/15 text-[11px] font-semibold text-[#9eb2a5] hover:text-white cursor-pointer whitespace-nowrap"
                      >
                        هەمی بێ دەنگ
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {prayerRows.map((row) => {
                    const isNext = nextPrayerInfo?.label === row.label;
                    const offsetVal = row.adjustable
                      ? offsets[row.key as PrayerOffsetKey] ?? 0
                      : 0;
                    const prayerAlertKey = row.adjustable
                      ? (row.key as keyof ReminderSettings['prayerAlerts'])
                      : null;
                    const isAdhanOnForPrayer = prayerAlertKey
                      ? autoAdhanEnabled && reminderSettings.prayerAlerts[prayerAlertKey]
                      : false;
                    const isRamadanFajr = isRamadanActive && row.key === 'Fajr';
                    const isRamadanMaghrib = isRamadanActive && row.key === 'Maghrib';
                    const formattedTime = formatTime12h(row.time);
                    return (
                      <div
                        key={row.key}
                        className={`py-3 px-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 transition-colors ${
                          isNext
                            ? 'bg-gradient-to-l from-[#e4ba5a]/22 to-[#102a21] border-[#e4ba5a]/65'
                            : isRamadanFajr || isRamadanMaghrib
                              ? 'bg-[#0c241b]/88 border-[#f2d289]/42'
                              : 'bg-[#071812]/65 border-[#c8a951]/15'
                        }`}
                      >
                        {/* Top row (mobile) / Start side (desktop): Full prayer name + mobile time */}
                        <div className="flex items-center justify-between gap-3 min-w-0">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PrayerIcon
                              prayer={row.key as PrayerIconKey}
                              active={isNext || isRamadanFajr || isRamadanMaghrib}
                              className="w-5 h-5 shrink-0"
                            />
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                              <span
                                className={`text-[15px] sm:text-sm font-bold whitespace-nowrap ${
                                  isNext
                                    ? 'text-[#f3d77f]'
                                    : isRamadanFajr || isRamadanMaghrib
                                      ? 'text-[#fae7a5]'
                                      : 'text-[#f4f1e8]'
                                }`}
                              >
                                {row.label}
                              </span>
                              {isRamadanFajr && (
                                <span className="text-[11px] font-semibold text-[#fae39c] tabular-nums whitespace-nowrap">
                                  پاشێڤ / ئیمساک {formatTime12h(shiftTimeHHMM(row.time, -10))}
                                </span>
                              )}
                              {isRamadanMaghrib && (
                                <span className="text-[11px] font-semibold text-[#fae39c] whitespace-nowrap">
                                  فتار
                                </span>
                              )}
                              {offsetVal !== 0 && (
                                <span className="hidden sm:inline text-[11px] font-bold text-[#efd077] tabular-nums whitespace-nowrap">
                                  ({offsetVal > 0 ? `+${offsetVal}` : offsetVal} خ)
                                </span>
                              )}
                            </div>
                          </div>

                          <span
                            dir="ltr"
                            className={`sm:hidden font-mono-num text-base font-bold tabular-nums whitespace-nowrap ${
                              isNext ? 'text-[#f4d787]' : 'text-white'
                            }`}
                          >
                            {formattedTime}
                          </span>
                        </div>

                        {/* Bottom controls row (mobile) / End side (desktop) */}
                        {row.adjustable ? (
                          <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 border-t border-white/8 sm:pt-0 sm:border-t-0 shrink-0">
                            {prayerAlertKey && (
                              <button
                                type="button"
                                onClick={() => togglePrayerAdhan(prayerAlertKey)}
                                aria-pressed={isAdhanOnForPrayer}
                                aria-label={
                                  isAdhanOnForPrayer
                                    ? `بانگێ ${row.label} چالاکە — کلیک بکە بۆ بێدەنگکرنێ`
                                    : `بانگێ ${row.label} گرتی یە — کلیک بکە بۆ چالاککرنێ`
                                }
                                title={
                                  isAdhanOnForPrayer
                                    ? 'بانگ دێ هێتە دان (کلیک بکە بۆ گرتنێ)'
                                    : 'بێ بانگ (کلیک بکە بۆ چالاککرنێ)'
                                }
                                className={`min-h-[34px] px-3 sm:px-2.5 rounded-xl border inline-flex items-center justify-center gap-1.5 text-xs sm:text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                                  isAdhanOnForPrayer
                                    ? 'bg-[#123527] border-emerald-400/50 text-emerald-300 hover:border-emerald-300'
                                    : 'bg-[#05120d] border-white/15 text-[#8ea095] hover:text-[#c8d4cc] hover:border-white/30'
                                }`}
                              >
                                {isAdhanOnForPrayer ? (
                                  <Bell className="w-3.5 h-3.5 shrink-0" />
                                ) : (
                                  <BellOff className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span className="sm:hidden">
                                  {isAdhanOnForPrayer ? 'بانگ چالاکە' : 'بێ بانگ'}
                                </span>
                                <span className="hidden sm:inline">
                                  {isAdhanOnForPrayer ? 'بانگ' : 'گرتی'}
                                </span>
                              </button>
                            )}

                            <div className="inline-flex items-center rounded-xl border border-[#c8a951]/30 bg-[#05120d] overflow-hidden">
                              <button
                                type="button"
                                onClick={() => updateOffset(row.key as PrayerOffsetKey, -1)}
                                aria-label={`کێمکرنا ١ خۆلەک بۆ ${row.label}`}
                                title="١ خۆلەک کێم بکە"
                                className="w-9 sm:w-8 h-[34px] flex items-center justify-center text-[#c8d4cc] hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span
                                className={`sm:hidden px-2.5 text-[11px] font-mono-num font-bold tabular-nums whitespace-nowrap border-x border-[#c8a951]/20 ${
                                  offsetVal !== 0 ? 'text-[#efd077]' : 'text-[#8ea095]'
                                }`}
                              >
                                <span dir="ltr">{offsetVal > 0 ? `+${offsetVal}` : offsetVal}</span> خ
                              </span>
                              <button
                                type="button"
                                onClick={() => updateOffset(row.key as PrayerOffsetKey, 1)}
                                aria-label={`زێدەکرنا ١ خۆلەک بۆ ${row.label}`}
                                title="١ خۆلەک زێدە بکە"
                                className="w-9 sm:w-8 h-[34px] flex items-center justify-center text-[#efd077] hover:bg-white/10 sm:border-s sm:border-[#c8a951]/25 cursor-pointer transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <span
                              dir="ltr"
                              className={`hidden sm:inline-block font-mono-num text-base font-bold tabular-nums min-w-[78px] text-end ${
                                isNext ? 'text-[#f4d787]' : 'text-white'
                              }`}
                            >
                              {formattedTime}
                            </span>
                          </div>
                        ) : (
                          <span
                            dir="ltr"
                            className={`hidden sm:inline-block font-mono-num text-base font-bold tabular-nums min-w-[78px] text-end shrink-0 ${
                              isNext ? 'text-[#f4d787]' : 'text-white'
                            }`}
                          >
                            {formattedTime}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Smart Tahajjud & Spiritual Timeline */}
                {spiritualTimeline && (
                  <div className="rounded-2xl bg-[#071812]/92 border border-[#d7b264]/30 p-3 sm:p-3.5 space-y-3 shadow-[inset_0_1px_0_rgba(255,248,214,0.12)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Sparkles className="w-3.5 h-3.5 text-[#f2d289] shrink-0" />
                        <span className="text-xs font-bold text-[#fae7a5]">
                          هێڵا زەمەنی یا ڕوحانی
                        </span>
                        {spiritualTimeline.activeItem && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-300/45 text-amber-200 whitespace-nowrap">
                            نها: {spiritualTimeline.activeItem.label}
                            {spiritualTimeline.activeItem.remain
                              ? ` · ${spiritualTimeline.activeItem.remain}`
                              : ''}
                          </span>
                        )}
                      </div>
                      {imsakTime && (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#0b231b] border border-[#c8a951]/28">
                          <span className="text-[10px] font-semibold text-[#c8d4cc]">ئیمساک</span>
                          <span
                            dir="ltr"
                            className="font-mono-num text-[11px] font-bold text-[#efd077] tabular-nums"
                          >
                            {formatTime12h(imsakTime)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Live 24h Day-to-Night Golden Timeline Bar */}
                    <div className="relative h-2 rounded-full bg-[#0c2920] overflow-visible border border-[#d7b264]/20" dir="ltr">
                      <div
                        className="absolute inset-0 rounded-full opacity-85"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(251,191,36,0.42) 0%, rgba(110,136,214,0.4) 22%, rgba(250,224,142,0.5) 42%, rgba(232,142,74,0.46) 72%, rgba(30,68,96,0.58) 88%, rgba(242,202,110,0.48) 100%)',
                        }}
                      />
                      <span
                        aria-hidden="true"
                        style={{ left: `${spiritualTimeline.dayProgressPct}%` }}
                        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#fff5cf] border-2 border-[#c99228] shadow-[0_0_12px_rgba(250,224,142,0.95)] transition-all duration-700"
                      />
                    </div>

                    {/* 5 Chronological Spiritual Windows */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {spiritualTimeline.items.map((item) => {
                        const Icon =
                          item.id === 'duha'
                            ? Sunrise
                            : item.id === 'evening'
                            ? Sunset
                            : item.id === 'sahar'
                            ? Sun
                            : Moon;
                        return (
                          <div
                            key={item.id}
                            className={`rounded-xl border px-2.5 py-2 flex flex-col justify-between gap-1 transition-all ${
                              item.active
                                ? 'bg-[#123528] border-[#fae39c]/75 shadow-[0_0_16px_-6px_rgba(242,210,137,0.55)]'
                                : 'bg-[#061510] border-[#c8a951]/20'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-[11px] font-bold truncate ${
                                  item.active ? 'text-[#fff4cc]' : 'text-[#d8e1db]'
                                }`}
                              >
                                {item.label}
                              </span>
                              <Icon
                                className={`w-3 h-3 shrink-0 ${
                                  item.active ? 'text-[#fae39c]' : 'text-[#d7b264]/65'
                                }`}
                              />
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              <span
                                dir="ltr"
                                className={`font-mono-num text-[11px] font-bold tabular-nums ${
                                  item.active ? 'text-[#f8dd89]' : 'text-[#efd077]'
                                }`}
                              >
                                {item.time}
                              </span>
                              {item.active && (
                                <span
                                  aria-hidden="true"
                                  className="w-1.5 h-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]"
                                />
                              )}
                            </div>
                            <span className="text-[9.5px] text-[#9eb3a6] truncate">
                              {item.active && item.remain ? item.remain : item.sub}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Clean Compact Toolbar: Timetable + Azkar/Friday Alerts + Calculation Preferences */}
                <div className="pt-1 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setWeeklyOpen((o) => !o)}
                      className={`min-h-[42px] rounded-2xl border px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer transition-colors ${
                        weeklyOpen
                          ? 'bg-[#0e2a1f] border-[#efd077]/60 text-[#f4d787]'
                          : 'bg-[#071812] border-[#c8a951]/25 text-[#efd077] hover:border-[#efd077]/55'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <CalendarDays className="w-4 h-4 shrink-0" />
                        <span className="truncate">خشتە ({scheduleDays} ڕۆژ)</span>
                      </span>
                      {weeklyOpen ? (
                        <ChevronUp className="w-4 h-4 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setAlertsOpen((o) => !o)}
                      className={`min-h-[42px] rounded-2xl border px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer transition-colors ${
                        alertsOpen
                          ? 'bg-[#0e2a1f] border-[#efd077]/60 text-[#f4d787]'
                          : 'bg-[#071812] border-[#c8a951]/25 text-[#dce5df] hover:border-[#efd077]/55'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <BellRing className="w-4 h-4 text-[#efd077] shrink-0" />
                        <span className="truncate">زەنگ · زیکر · ئەینی</span>
                      </span>
                      {alertsOpen ? (
                        <ChevronUp className="w-4 h-4 shrink-0 text-[#efd077]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0 text-[#efd077]" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setCalcSettingsOpen((o) => !o)}
                      className={`min-h-[42px] rounded-2xl border px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer transition-colors ${
                        calcSettingsOpen
                          ? 'bg-[#0e2a1f] border-[#efd077]/60 text-[#f4d787]'
                          : 'bg-[#071812] border-[#c8a951]/25 text-[#dce5df] hover:border-[#efd077]/55'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <SlidersHorizontal className="w-4 h-4 text-[#efd077] shrink-0" />
                        <span className="truncate">
                          ڕێکخستن · {calcPrefs.school === 1 ? 'عەسر حەنەفی' : 'عەسر شافعی'}
                        </span>
                      </span>
                      {calcSettingsOpen ? (
                        <ChevronUp className="w-4 h-4 shrink-0 text-[#efd077]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0 text-[#efd077]" />
                      )}
                    </button>
                  </div>

                  {alertsOpen && (
                    <div className="rounded-2xl bg-[#071812] border border-[#c8a951]/30 p-3.5 space-y-3.5">
                      {/* Permission & Test Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                        <span className="text-[11px] text-[#9eb2a5] leading-relaxed">
                          {nativeDiag?.isNativeAndroid
                            ? notifStatus === 'granted' &&
                              nativeDiag.exactAlarmPermission === 'granted'
                              ? `ئاگادارکەرێ ئەندرۆید چالاکە (${nativeDiag.scheduledCount} زەنگ هاتینە دانان)`
                              : 'بۆ لێدانا بانگی دەمێ بەرنامە گرتی، ڕێپێدانا ئاگادارکرنێ چالاک بکە.'
                            : webPushSubscribed
                            ? 'ئیشعارێن بانگی ب خودکار چالاکن (دەمێ ئەپ گرتی ژی) ✓'
                            : notifStatus === 'granted'
                            ? 'ڕێپێدانا ئاگادارکرنێ چالاکە'
                            : 'ڕێپێدانێ بدە دا ئاگادارکەرێن بانگ و زیکران بگەهنە تە'}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(nativeDiag?.isNativeAndroid
                            ? notifStatus !== 'granted' ||
                              nativeDiag.exactAlarmPermission !== 'granted'
                            : !webPushSubscribed && notifStatus !== 'unsupported' && notifStatus !== 'denied') && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (nativeDiag?.isNativeAndroid) {
                                  await handleEnableNativeAndroidAdhan();
                                } else {
                                  await handleEnableWebPush();
                                }
                              }}
                              disabled={webPushBusy}
                              className="px-3 min-h-[34px] rounded-xl gold-cta text-[11px] font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
                            >
                              {webPushSubscribed ? 'چالاکە' : 'ڕێپێدانێ بدە'}
                            </button>
                          )}
                          {nativeDiag?.isNativeAndroid && (
                            <button
                              type="button"
                              onClick={() => {
                                const mId = localStorage.getItem('quran_muezzin') || 'ahmad-alnufais';
                                triggerNativeAdhanTestNotification('نڤێژ', mId).catch(() => null);
                              }}
                              className="px-3 min-h-[34px] rounded-xl bg-[#05120d] border border-emerald-400/35 text-[11px] font-bold text-emerald-200 hover:border-emerald-300 cursor-pointer whitespace-nowrap"
                            >
                              تاقیکرنا بانگێ ئەندرۆید
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (!nativeDiag?.isNativeAndroid && webPushSubscribed) {
                                triggerWebPushTest('نڤێژ').catch(() => null);
                              }
                              if (onTestReminder) {
                                onTestReminder(
                                  'تاقیکرنا ئاگادارکەری',
                                  'سیستەمێ ئاگادارکرنا بانگ و زیکران ب دروستی کار دکەت.'
                                );
                              } else {
                                handleTestAdhanAndNotif();
                              }
                            }}
                            className="px-3 min-h-[34px] rounded-xl bg-[#05120d] border border-[#c8a951]/35 text-[11px] font-bold text-[#efd077] hover:border-[#efd077] cursor-pointer whitespace-nowrap"
                          >
                            تاقیکرنا زەنگێ
                          </button>
                        </div>
                      </div>

                      {/* Lead Time before Adhan */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#e8e4d8]">
                          دەمێ ئاگادارکرنا بەری بانگی:
                        </span>
                        <div className="flex flex-wrap items-center gap-1 bg-[#05120d] p-1 rounded-xl border border-[#c8a951]/25">
                          {([0, 5, 10] as const).map((mins) => (
                            <button
                              key={mins}
                              type="button"
                              onClick={() =>
                                updateReminderSettings({
                                  ...reminderSettings,
                                  prayerLeadMinutes: mins,
                                })
                              }
                              className={`px-2.5 min-h-[32px] rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                                reminderSettings.prayerLeadMinutes === mins
                                  ? 'gold-cta'
                                  : 'text-[#c8d4cc] hover:text-white'
                              }`}
                            >
                              {mins === 0 ? 'د دەمێ بانگی دا' : `${mins} خۆلەک بەری بانگی`}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Azkar & Friday Schedule Mode */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#f2d289]">
                          <Clock className="w-3.5 h-3.5 text-amber-300" />
                          <span>ئاگادارکەرێن زیکران و ئەینی</span>
                        </span>
                        <div className="flex items-center gap-1 bg-[#05120d] p-1 rounded-xl border border-[#c8a951]/25">
                          <button
                            type="button"
                            onClick={() =>
                              updateReminderSettings({
                                ...reminderSettings,
                                azkarScheduleMode: 'prayer',
                              })
                            }
                            className={`px-2.5 min-h-[32px] rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                              reminderSettings.azkarScheduleMode === 'prayer'
                                ? 'gold-cta'
                                : 'text-[#c8d4cc] hover:text-white'
                            }`}
                          >
                            خۆکار (پشتی نڤێژان)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateReminderSettings({
                                ...reminderSettings,
                                azkarScheduleMode: 'custom',
                              })
                            }
                            className={`px-2.5 min-h-[32px] rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                              reminderSettings.azkarScheduleMode === 'custom'
                                ? 'gold-cta'
                                : 'text-[#c8d4cc] hover:text-white'
                            }`}
                          >
                            دەمێ دیارکری
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="p-3 rounded-xl bg-[#05120d] border border-[#c8a951]/20 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-white">زکرێ سپێدەهیان</p>
                            <p className="text-[11px] text-[#9eb2a5]">
                              {reminderSettings.azkarScheduleMode === 'prayer' ? (
                                <>
                                  ١٥ خۆلەک پشتی سپێدێ
                                  {autoMorningAzkarTime && (
                                    <>
                                      {' · '}
                                      <span dir="ltr" className="font-mono-num tabular-nums">
                                        {formatTime12h(autoMorningAzkarTime)}
                                      </span>
                                    </>
                                  )}
                                </>
                              ) : (
                                'ئاگادارکرنا ڕۆژانە'
                              )}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {reminderSettings.azkarScheduleMode === 'custom' && (
                              <input
                                type="time"
                                value={reminderSettings.morningAzkarTime}
                                onChange={(e) =>
                                  updateReminderSettings({
                                    ...reminderSettings,
                                    morningAzkarTime: e.target.value,
                                  })
                                }
                                className="px-2 min-h-[32px] rounded-lg bg-[#0e261e] border border-[#c8a951]/30 text-xs text-white font-mono-num"
                                dir="ltr"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                updateReminderSettings({
                                  ...reminderSettings,
                                  morningAzkarEnabled: !reminderSettings.morningAzkarEnabled,
                                })
                              }
                              className={`px-3 min-h-[32px] rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                                reminderSettings.morningAzkarEnabled
                                  ? 'gold-cta'
                                  : 'bg-white/10 text-[#c8d4cc]'
                              }`}
                            >
                              {reminderSettings.morningAzkarEnabled ? 'چالاکە' : 'گرتی یە'}
                            </button>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-[#05120d] border border-[#c8a951]/20 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-white">زکرێ ئێڤاران</p>
                            <p className="text-[11px] text-[#9eb2a5]">
                              {reminderSettings.azkarScheduleMode === 'prayer' ? (
                                <>
                                  ١٥ خۆلەک پشتی عەسرێ
                                  {autoEveningAzkarTime && (
                                    <>
                                      {' · '}
                                      <span dir="ltr" className="font-mono-num tabular-nums">
                                        {formatTime12h(autoEveningAzkarTime)}
                                      </span>
                                    </>
                                  )}
                                </>
                              ) : (
                                'ئاگادارکرنا ڕۆژانە'
                              )}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {reminderSettings.azkarScheduleMode === 'custom' && (
                              <input
                                type="time"
                                value={reminderSettings.eveningAzkarTime}
                                onChange={(e) =>
                                  updateReminderSettings({
                                    ...reminderSettings,
                                    eveningAzkarTime: e.target.value,
                                  })
                                }
                                className="px-2 min-h-[32px] rounded-lg bg-[#0e261e] border border-[#c8a951]/30 text-xs text-white font-mono-num"
                                dir="ltr"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                updateReminderSettings({
                                  ...reminderSettings,
                                  eveningAzkarEnabled: !reminderSettings.eveningAzkarEnabled,
                                })
                              }
                              className={`px-3 min-h-[32px] rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                                reminderSettings.eveningAzkarEnabled
                                  ? 'gold-cta'
                                  : 'bg-white/10 text-[#c8d4cc]'
                              }`}
                            >
                              {reminderSettings.eveningAzkarEnabled ? 'چالاکە' : 'گرتی یە'}
                            </button>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-[#05120d] border border-[#c8a951]/20 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-white">
                              ڕۆژا ئەینی: سوورەتا الكهف و سڵاڤەت
                            </p>
                            <p className="text-[11px] text-[#9eb2a5]">هەر ئەینیەکێ ل دەمێ دیارکری</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={reminderSettings.fridayKahfTime}
                              onChange={(e) =>
                                updateReminderSettings({
                                  ...reminderSettings,
                                  fridayKahfTime: e.target.value,
                                })
                              }
                              className="px-2 min-h-[32px] rounded-lg bg-[#0e261e] border border-[#c8a951]/30 text-xs text-white font-mono-num"
                              dir="ltr"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateReminderSettings({
                                  ...reminderSettings,
                                  fridayKahfEnabled: !reminderSettings.fridayKahfEnabled,
                                })
                              }
                              className={`px-3 min-h-[32px] rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                                reminderSettings.fridayKahfEnabled
                                  ? 'gold-cta'
                                  : 'bg-white/10 text-[#c8d4cc]'
                              }`}
                            >
                              {reminderSettings.fridayKahfEnabled ? 'چالاکە' : 'گرتی یە'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {calcSettingsOpen && (
                    <div className="rounded-2xl bg-[#071812] border border-[#c8a951]/30 p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <label className="text-xs font-semibold text-[#c8d4cc]">
                          شێوازێ هەژمارتنا دەمێن بانگان:
                        </label>
                        <select
                          value={calcPrefs.method}
                          onChange={(e) => updateCalcPrefs({ method: Number(e.target.value) })}
                          aria-label="شێوازێ هەژمارتنا دەمێن بانگان"
                          className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#c8a951]/30 bg-[#05120d] text-xs font-semibold text-[#e8e4d8] max-w-full"
                        >
                          {CALCULATION_METHODS.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.shortKu}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1 bg-[#05120d] p-1 rounded-xl border border-[#c8a951]/25">
                          <button
                            type="button"
                            onClick={() => updateCalcPrefs({ school: 0 })}
                            className={`px-3 min-h-[32px] rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                              calcPrefs.school === 0
                                ? 'gold-cta'
                                : 'text-[#c8d4cc] hover:text-white'
                            }`}
                          >
                            عەسر: شافعی
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCalcPrefs({ school: 1 })}
                            className={`px-3 min-h-[32px] rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                              calcPrefs.school === 1
                                ? 'gold-cta'
                                : 'text-[#c8d4cc] hover:text-white'
                            }`}
                          >
                            عەسر: حەنەفی
                          </button>
                        </div>

                        {hasAnyOffset && (
                          <button
                            type="button"
                            onClick={resetAllOffsets}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#05120d] border border-[#c8a951]/35 text-[11px] font-semibold text-[#efd077] hover:border-[#efd077] cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>
                              {selectedCity.id === 'duhok' &&
                              calcPrefs.method !== KURDISTAN_TIMETABLE_METHOD_ID
                                ? 'زڤڕاندن بۆ ڕێکخستنا دهۆکێ'
                                : 'سفرکرنا جوداهیێ (٠ خۆلەک)'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {weeklyOpen && (
                    <div className="flex items-center justify-between gap-2 px-1">
                      <span className="text-[11px] text-[#9eb2a5]">ماوێ خشتێ هەلبژێرە:</span>
                      <div className="inline-flex items-center gap-1 bg-[#05120d] p-1 rounded-xl border border-[#c8a951]/25">
                        {([7, 15, 30] as const).map((daysCount) => (
                          <button
                            key={daysCount}
                            type="button"
                            onClick={() => {
                              setScheduleDays(daysCount);
                              setWeeklyOpen(true);
                            }}
                            className={`px-2.5 min-h-[30px] rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                              scheduleDays === daysCount
                                ? 'gold-cta'
                                : 'text-[#c8d4cc] hover:text-white'
                            }`}
                          >
                            {daysCount} ڕۆژ
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {weeklyOpen && (
                    <div className="rounded-2xl border border-[#c8a951]/25 bg-[#05120d]/90 overflow-auto max-h-[380px]">
                      {weeklyLoading ? (
                        <div className="py-8 flex justify-center">
                          <Loader2 className="w-5 h-5 text-[#efd077] animate-spin" />
                        </div>
                      ) : (
                        <table className="w-full text-xs text-start border-collapse min-w-[590px]">
                          <thead className="sticky top-0 z-10 bg-[#081b14]">
                            <tr className="border-b border-[#c8a951]/25 text-[#efd077]">
                              <th className="py-2.5 px-3 text-start font-bold">ڕۆژ</th>
                              <th className="py-2.5 px-2 text-center font-bold">ئیمساک</th>
                              <th className="py-2.5 px-2 text-center font-bold">سپێدە</th>
                              <th className="py-2.5 px-2 text-center font-bold">ڕۆژهەلاتن</th>
                              <th className="py-2.5 px-2 text-center font-bold">نیڤڕۆ</th>
                              <th className="py-2.5 px-2 text-center font-bold">ئێڤاری</th>
                              <th className="py-2.5 px-2 text-center font-bold">مەغرەب</th>
                              <th className="py-2.5 px-2 text-center font-bold">عەیشا</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {weeklySchedule.map((day, idx) => {
                              const adj = applyPrayerOffsets(day.timings, offsets);
                              const imsakDay = addMinutesToTime(adj.Fajr, -10);
                              const weekdayKu = [
                                'ئێکشەمب',
                                'دوشەمب',
                                'سێشەمب',
                                'چارشەمب',
                                'پێنجشەمب',
                                'ئەینی',
                                'شەمبی',
                              ][day.date.getDay()];
                              const dayNum = `${day.date.getDate()}/${day.date.getMonth() + 1}`;
                              return (
                                <tr
                                  key={day.dateISO}
                                  className={idx === 0 ? 'bg-[#102d22]/75 text-white' : 'text-[#d6e0d9]'}
                                >
                                  <td className="py-2.5 px-3 font-semibold whitespace-nowrap">
                                    <span>{idx === 0 ? 'ئەڤرۆ' : weekdayKu}</span>
                                    <span className="text-[11px] text-[#9eb2a5] ms-1.5 font-mono-num tabular-nums">
                                      {dayNum}
                                    </span>
                                  </td>
                                  <td dir="ltr" className="py-2.5 px-2 text-center font-mono-num tabular-nums text-sky-300/90 whitespace-nowrap">
                                    {formatTime12h(imsakDay).replace(' AM', '')}
                                  </td>
                                  <td dir="ltr" className="py-2.5 px-2 text-center font-mono-num tabular-nums whitespace-nowrap">
                                    {formatTime12h(adj.Fajr).replace(' AM', '')}
                                  </td>
                                  <td dir="ltr" className="py-2.5 px-2 text-center font-mono-num tabular-nums text-[#9eb2a5] whitespace-nowrap">
                                    {formatTime12h(adj.Sunrise).replace(' AM', '')}
                                  </td>
                                  <td dir="ltr" className="py-2.5 px-2 text-center font-mono-num tabular-nums whitespace-nowrap">
                                    {formatTime12h(adj.Dhuhr).replace(' AM', '').replace(' PM', '')}
                                  </td>
                                  <td dir="ltr" className="py-2.5 px-2 text-center font-mono-num tabular-nums whitespace-nowrap">
                                    {formatTime12h(adj.Asr).replace(' PM', '')}
                                  </td>
                                  <td dir="ltr" className="py-2.5 px-2 text-center font-mono-num tabular-nums whitespace-nowrap">
                                    {formatTime12h(adj.Maghrib).replace(' PM', '')}
                                  </td>
                                  <td dir="ltr" className="py-2.5 px-2 text-center font-mono-num tabular-nums whitespace-nowrap">
                                    {formatTime12h(adj.Isha).replace(' PM', '')}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: Brass Astrolabe Magnetic-Lock Qibla Compass */}
        <div
          className={`lg:col-span-5 rounded-3xl p-6 flex flex-col justify-between items-center text-center space-y-4 transition-colors duration-200 ${
            isAlignedToQibla
              ? 'bg-gradient-to-b from-[#0b3324] via-[#09241a] to-[#05140f] border-2 border-emerald-400 shadow-[0_0_36px_rgba(34,197,94,0.28)]'
              : 'emerald-card'
          }`}
        >
          <div className="space-y-1.5">
            <h2 className="font-amiri text-2xl font-bold text-white flex items-center justify-center gap-2">
              <Compass
                className={`w-5 h-5 transition-colors ${
                  isAlignedToQibla ? 'text-emerald-400' : 'text-[#efd077]'
                }`}
              />
              <span>{t.qiblaTitle}</span>
            </h2>
            <p className="text-xs text-[#9eb2a5]">
              {selectedCity.id === 'gps'
                ? selectedCity.nameKu === 'جهێ من (GPS)'
                  ? 'دیارکرنا جهی...'
                  : selectedCity.nameKu
                : prayerData?.city ?? selectedCity.nameEn}
            </p>

            {isLockedOnQibla ? (
              <p className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-500 text-[#04210f] text-xs font-extrabold mt-1">
                <Check className="w-4 h-4 stroke-[3]" />
                <span>قوفل بوو ل سەر قیبلێ!</span>
              </p>
            ) : isAlignedToQibla ? (
              <p className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-500/90 text-[#04210f] text-xs font-extrabold mt-1">
                <Check className="w-4 h-4 stroke-[3]" />
                <span>ڕوو ب قیبلێ یە!</span>
              </p>
            ) : turnDeltaDeg !== null ? (
              <p className="text-xs font-bold text-[#efd077] mt-1 tabular-nums">
                {turnDeltaDeg > 0
                  ? `↻ ${Math.round(turnDeltaDeg)}° بەر ب ڕاستێ بزڤڕە`
                  : `↺ ${Math.round(Math.abs(turnDeltaDeg))}° بەر ب چەپێ بزڤڕە`}
              </p>
            ) : null}
          </div>

          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center rounded-full bg-radial from-[#0c261c] via-[#061610] to-[#040f0b] border border-[#c8a951]/25 shadow-inner">
            {isLockedOnQibla && (
              <div className="absolute inset-2 rounded-full border-2 border-emerald-400/50 animate-ping pointer-events-none" />
            )}

            <svg viewBox="0 0 220 220" className="w-full h-full">
              {/* Fixed Top Alignment Target Gate (Top of Phone) */}
              <path
                d="M99 4 L110 15 L121 4"
                fill="none"
                stroke={isAlignedToQibla ? '#22c55e' : '#efd077'}
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Outer Instrument Bezel Circle */}
              <circle
                cx="110"
                cy="110"
                r="98"
                fill={isAlignedToQibla ? 'rgba(34, 197, 94, 0.16)' : 'rgba(7, 20, 13, 0.45)'}
                stroke={isAlignedToQibla ? '#22c55e' : '#c8a951'}
                strokeOpacity={isAlignedToQibla ? '1' : '0.5'}
                strokeWidth={isAlignedToQibla ? '3.5' : '2'}
              />
              <circle
                cx="110"
                cy="110"
                r="74"
                fill="none"
                stroke={isAlignedToQibla ? '#4ade80' : '#c8a951'}
                strokeOpacity={isAlignedToQibla ? '0.6' : '0.25'}
                strokeWidth="1"
                strokeDasharray="3 5"
              />

              {/* Rotating 360° Compass Rose (72 precision ticks + Cardinal Labels + True Qibla Gate) */}
              <g
                style={{
                  transform: `rotate(${dialRotation}deg)`,
                  transformOrigin: '110px 110px',
                }}
              >
                {Array.from({ length: 72 }).map((_, idx) => {
                  const deg = idx * 5;
                  const isCardinal = deg % 90 === 0;
                  const isMedium = deg % 15 === 0;
                  return (
                    <line
                      key={deg}
                      x1="110"
                      y1="12"
                      x2="110"
                      y2={isCardinal ? '21' : isMedium ? '18' : '15'}
                      stroke={isAlignedToQibla ? '#4ade80' : '#c8a951'}
                      strokeOpacity={isCardinal ? '0.95' : isMedium ? '0.55' : '0.25'}
                      strokeWidth={isCardinal ? '2.2' : isMedium ? '1.3' : '0.8'}
                      transform={`rotate(${deg}, 110, 110)`}
                    />
                  );
                })}

                {/* True Qibla Bearing Marker fixed onto Compass Rose at exact qiblaBearing */}
                <g transform={`rotate(${qiblaBearing}, 110, 110)`}>
                  <rect
                    x="104.5"
                    y="12"
                    width="11"
                    height="11"
                    rx="2"
                    fill="#22c55e"
                    stroke="#07140d"
                    strokeWidth="1.2"
                  />
                  <line x1="104.5" y1="16" x2="115.5" y2="16" stroke="#fde047" strokeWidth="1" />
                </g>

                <text
                  x="110"
                  y="33"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${-dialRotation}, 110, 33)`}
                  className="fill-[#f3d77f] text-[10px] font-bold"
                >
                  باکور (N)
                </text>
                <text
                  x="110"
                  y="188"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${-dialRotation}, 110, 188)`}
                  className="fill-emerald-300 text-[10px] font-bold"
                >
                  باشوور (S)
                </text>
                <text
                  x="187"
                  y="110"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${-dialRotation}, 187, 110)`}
                  className="fill-[#9eb2a5] text-[10px] font-semibold"
                >
                  E
                </text>
                <text
                  x="33"
                  y="110"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${-dialRotation}, 33, 110)`}
                  className="fill-[#9eb2a5] text-[10px] font-semibold"
                >
                  W
                </text>
              </g>

              {/* Qibla Pointer Needle with Kaaba Emblem (Auto-Locks onto 12 o'clock when aligned) */}
              <g
                style={{
                  transform: `rotate(${needleRotation}deg)`,
                  transformOrigin: '110px 110px',
                  transition: isLockedOnQibla ? 'transform 140ms ease-out' : undefined,
                }}
              >
                <polygon
                  points="110,25 120,110 100,110"
                  fill={isAlignedToQibla ? '#22c55e' : '#f3d77f'}
                />
                <rect x="106" y="42" width="8" height="8" rx="1.2" fill="#07140d" />
                <line
                  x1="106"
                  y1="45"
                  x2="114"
                  y2="45"
                  stroke={isAlignedToQibla ? '#4ade80' : '#efd077'}
                  strokeWidth="1.2"
                />
                <polygon
                  points="110,185 116,110 104,110"
                  fill={isAlignedToQibla ? '#14532d' : '#1c3e2a'}
                />
              </g>

              {/* Centered 2-Axis Spirit Level Target & Bubble */}
              <circle
                cx="110"
                cy="110"
                r="14"
                fill="#07140d"
                stroke={isAlignedToQibla ? '#22c55e' : '#c8a951'}
                strokeWidth="1.6"
              />
              <circle
                cx={110 + phoneTilt.x}
                cy={110 + phoneTilt.y}
                r="5"
                fill={
                  isAlignedToQibla
                    ? '#22c55e'
                    : Math.hypot(phoneTilt.x, phoneTilt.y) <= 4
                    ? '#4ade80'
                    : '#dca842'
                }
              />
            </svg>
          </div>

          <p
            className={`text-xs font-semibold ${
              isAlignedToQibla ? 'text-emerald-300' : 'text-[#efd077]'
            }`}
          >
            ئاراستەیا کەعبەیا پیرۆز: {qiblaCardinalKu} ({qiblaBearing.toFixed(1)}°)
          </p>

          {compassNote && (
            <p className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-400/30 rounded-xl px-3 py-2 leading-relaxed">
              {compassNote}
            </p>
          )}

          <div className="w-full grid grid-cols-3 gap-2 pt-2 border-t border-[#c8a951]/20">
            <div>
              <p className="text-[11px] text-[#9eb2a5]">ئاراستەیا مۆبایلێ</p>
              <p
                className={`font-mono-num text-base font-bold tabular-nums ${
                  isAlignedToQibla ? 'text-emerald-300' : 'text-white'
                }`}
              >
                {normalizedHeading !== null ? `${Math.round(normalizedHeading)}°` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#9eb2a5]">{t.qiblaBearing}</p>
              <p
                className={`font-mono-num text-base font-bold tabular-nums ${
                  isAlignedToQibla ? 'text-emerald-300' : 'text-[#efd077]'
                }`}
              >
                {qiblaBearing.toFixed(1)}°
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#9eb2a5]">{t.distanceToKaaba}</p>
              <p className="font-mono-num text-base font-bold text-white tabular-nums">
                {distanceKm.toLocaleString()} km
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleEnableCompass}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs font-bold transition-colors cursor-pointer ${
              isAlignedToQibla
                ? 'bg-emerald-500 text-[#052010]'
                : compassActive
                ? 'gold-cta'
                : 'bg-[#071812] border border-[#c8a951]/35 text-[#efd077] hover:border-[#efd077]'
            }`}
          >
            <Navigation className="w-4 h-4" />
            <span>{compassActive ? `${t.compassActive} (ڕاوەستاندن)` : t.enableCompass}</span>
          </button>
        </div>
      </div>

      {/* Clean Professional Muezzin Section: Main Adhan + Dedicated Fajr Adhan ("الصلاة خير من النوم") */}
      <section className="emerald-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-amiri text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-[#efd077]" />
              <span>دەنگێ بانگی و بانگبێژ</span>
            </h2>
            <p className="text-xs text-[#9eb2a5] mt-0.5">
              دەنگێن سافی و بێ کێشە — ل سپێدێ ب شێوەیەکێ خودکار «الصلاة خير من النوم» دهێتە گۆتن
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 1: Main Adhan (Dhuhr, Asr, Maghrib, Isha) */}
          <div className="rounded-2xl bg-[#071812] border border-[#c8a951]/30 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-white">بانگێ سەرەکی</p>
                <p className="text-[11px] text-[#9eb2a5]">نیڤڕۆ · ئێڤاری · مەغرەب · عەیشا</p>
              </div>
              <button
                type="button"
                onClick={toggleAdhanPreview}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                  adhanPlaying && previewingId === selectedMuezzin.id
                    ? 'gold-cta'
                    : 'bg-[#0c231a] border border-[#e4ba5a]/45 text-[#efd077] hover:border-[#efd077]'
                }`}
              >
                {adhanBuffering && previewingId === selectedMuezzin.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : adhanPlaying && previewingId === selectedMuezzin.id ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>
                  {adhanBuffering && previewingId === selectedMuezzin.id
                    ? 'باردبیت...'
                    : adhanPlaying && previewingId === selectedMuezzin.id
                    ? 'ڕاوەستینە'
                    : 'گوهداری'}
                </span>
              </button>
            </div>

            <select
              value={selectedMuezzin.id}
              onChange={(e) => setSelectedMuezzinId(e.target.value)}
              aria-label="دەنگێ بانگبێژێ سەرەکی"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#c8a951]/30 bg-[#04110d] text-xs sm:text-sm font-semibold text-white"
            >
              {MAIN_MUEZZINS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nameKu} · {m.locationKu}
                </option>
              ))}
            </select>
          </div>

          {/* Card 2: Dedicated Fajr Adhan ("الصلاة خير من النوم") */}
          <div className="rounded-2xl bg-[#0a2219] border border-[#efd077]/45 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-[#f4d787]">بانگێ سپێدێ (الفجر)</p>
                <p className="text-[11px] text-emerald-200/90">
                  الصلاة خير من النوم — ب شێوەیەکێ خودکار ل سپێدێ
                </p>
              </div>
              <button
                type="button"
                onClick={() => playMuezzin(activeFajrMuezzin)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                  adhanPlaying && previewingId === activeFajrMuezzin.id
                    ? 'gold-cta'
                    : 'bg-[#071812] border border-[#efd077]/50 text-[#f4d787] hover:border-[#efd077]'
                }`}
              >
                {adhanBuffering && previewingId === activeFajrMuezzin.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : adhanPlaying && previewingId === activeFajrMuezzin.id ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>
                  {adhanBuffering && previewingId === activeFajrMuezzin.id
                    ? 'باردبیت...'
                    : adhanPlaying && previewingId === activeFajrMuezzin.id
                    ? 'ڕاوەستینە'
                    : 'گوهداری'}
                </span>
              </button>
            </div>

            <select
              value={activeFajrMuezzin.id}
              onChange={(e) => updatePerPrayerMuezzin('Fajr', e.target.value)}
              aria-label="دەنگێ بانگێ سپێدێ"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#efd077]/35 bg-[#04110d] text-xs sm:text-sm font-semibold text-white"
            >
              {FAJR_MUEZZINS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nameKu}
                </option>
              ))}
            </select>
          </div>
        </div>

        {adhanError && (
          <p className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-xl px-4 py-2.5">
            پەیوەندیا ئینتەرنێتێ بۆ ڤی دەنگی لاوازە؛ بانگ هەڵدێرەکێ دی هەلبژێرە یان دووبارە کلیک بکە.
          </p>
        )}

        {/* Optional Individual Customization for Other Prayers */}
        <div className="pt-1 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowExtraAdhans((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c8d4cc] hover:text-[#efd077] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#efd077]" />
              <span>تایبەتکرنا دەنگێ نڤێژێن دی (ئارەزوومەندانە)</span>
              {showExtraAdhans ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {Object.keys(perPrayerMuezzins).length > 0 && (
              <button
                type="button"
                onClick={resetPerPrayerMuezzins}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0c231a] border border-[#c8a951]/30 text-[11px] font-bold text-[#efd077] hover:border-[#efd077] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>زڤڕاندنا بنەڕەتی</span>
              </button>
            )}
          </div>

          {showExtraAdhans && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {(
                [
                  { key: 'Dhuhr', label: 'نیڤڕۆ (الظهر)' },
                  { key: 'Asr', label: 'ئێڤاری (العصر)' },
                  { key: 'Maghrib', label: 'مەغرەب (المغرب)' },
                  { key: 'Isha', label: 'عەیشا (العشاء)' },
                ] as Array<{ key: PrayerAdhanKey; label: string }>
              ).map((item) => {
                const customVal = perPrayerMuezzins[item.key] || 'default';
                const resolved = getMuezzinForPrayer(item.key, selectedMuezzin.id);
                const isThisPlaying = adhanPlaying && previewingId === resolved.id;
                return (
                  <div
                    key={item.key}
                    className="p-3 rounded-2xl border bg-[#071812]/85 border-[#c8a951]/20 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#e8e4d8]">{item.label}</span>
                      <button
                        type="button"
                        onClick={() => playMuezzin(resolved)}
                        title={`گوهداریا بانگێ ${item.label}`}
                        aria-label={`گوهداریا بانگێ ${item.label}`}
                        className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center cursor-pointer shrink-0 ${
                          isThisPlaying
                            ? 'gold-cta border-[#efd077]'
                            : 'bg-[#0c231a] border-[#c8a951]/30 text-[#efd077] hover:border-[#efd077]'
                        }`}
                      >
                        {isThisPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <select
                      value={customVal}
                      onChange={(e) => updatePerPrayerMuezzin(item.key, e.target.value)}
                      aria-label={`بانگبێژ بۆ ${item.label}`}
                      className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[#c8a951]/25 bg-[#05120d] text-xs text-white"
                    >
                      <option value="default">وەک یێ سەرەکی</option>
                      {MAIN_MUEZZINS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nameKu}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Dua After Adhan */}
        <div className="rounded-2xl bg-[#071812] border border-[#c8a951]/30 p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-bold text-[#efd077]">
              دوعایا پشتی بانگی (<span className="font-amiri text-sm sm:text-base">اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ</span>)
            </span>
            <button
              type="button"
              onClick={toggleDuaAfterAdhan}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                duaPlaying ? 'gold-cta' : 'bg-[#0c231a] border border-[#c8a951]/35 text-[#efd077]'
              }`}
            >
              {duaPlaying ? <Pause className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{duaPlaying ? 'ڕاوەستینە' : 'گوهداریا دوعایێ'}</span>
            </button>
          </div>
          <p dir="rtl" className="font-amiri text-xl sm:text-2xl text-white leading-[2.2]">
            اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ
          </p>
          <p className="text-xs text-[#c8d4cc] leading-relaxed">
            هەچیێ پشتی بانگی ڤێ دوعایێ بێژیت، شەفاعەتا پێغەمبەری ﷺ د ڕۆژا قیامەتێ دا بۆ وی حەلال دبیت (صحيح البخاري).
          </p>
        </div>
      </section>
    </div>
  );
};
