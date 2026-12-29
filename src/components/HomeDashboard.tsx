import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  CloudDownload,
  Copy,
  Loader2,
  MapPin,
  Pause,
  Play,
  SkipForward,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { PrivacyPolicyFooterLink } from './PrivacyPolicyModal';
import {
  AppTab,
  CityPreset,
  HifzBookmark,
  KhatmaState,
  LastReadState,
  PrayerTimesData,
} from '../types/quran';
import { DAILY_AYAH_QUOTES, DAILY_ZIKR_QUOTES } from '../data/islamicModules';
import {
  CITY_PRESETS,
  HERO_THEME_EVENT,
  HIJRI_OFFSET_EVENT,
  HeroThemeId,
  PrayerSkyPhase,
  applyPrayerOffsets,
  detectUserLocationCity,
  fetchPrayerTimesByCity,
  getActiveHeroTheme,
  getEidGreetingLabel,
  getHeroThemePreference,
  getHijriDayOffset,
  getMoonPhaseInfo,
  getPrayerOffsets,
  getPrayerSkyPhase,
  getRamadanStatus,
  getRealisticSkyState,
  getSkyArcProgress,
  setHeroThemePreference,
  shiftTimeHHMM,
} from '../services/prayerApi';
import { PWAInstallButton } from './PWAInstallButton';
import { ApkUpdateFooterAction } from './ApkUpdateBanner';
import { SectionEmblem } from './SectionEmblem';
import { PrayerIcon, PrayerIconKey } from './PrayerIcon';
import { SectionCardArt } from './SectionCardArt';
import { RamadanCompanionCard } from './RamadanCompanionCard';
import { RealisticMoon, RealisticSun } from './RealisticSkyCelestials';
import { KurdistanPrayerScene } from './KurdistanPrayerScene';
import { SeasonalMihrabHero } from './SeasonalMihrabHero';
import { LiveCountdown } from './LiveCountdown';
import { TOTAL_QUIZ_COUNT } from '../data/quizBank';
import { JUZ_LIST, SURAHS } from '../data/surahs';

import heroNabawiNightImg from '../assets/images/hero_nabawi_v2_night_1798516427511.jpg';
import heroNabawiDayImg from '../assets/images/hero_nabawi_v2_day_1798516445943.jpg';
import heroRamadanNightImg from '../assets/images/hero_ramadan_v2_night_1798544172417.jpg';
import heroRamadanDayImg from '../assets/images/hero_ramadan_v2_day_1798544172311.jpg';

const HERO_NIGHT_IMG = heroNabawiNightImg;
const HERO_DAY_IMG = heroNabawiDayImg;
const HERO_RAMADAN_NIGHT_IMG = heroRamadanNightImg;
const HERO_RAMADAN_DAY_IMG = heroRamadanDayImg;

interface HomeDashboardProps {
  khatma: KhatmaState;
  lastRead: LastReadState;
  hifzBookmark?: HifzBookmark | null;
  lifetimeTasbih: number;
  selectedCity: CityPreset;
  onSelectCity: (city: CityPreset) => void;
  onNavigate: (tab: AppTab) => void;
  onOpenMushafPage: (pageNumber: number) => void;
  onOpenSurah?: (surahNumber: number, ayahNumber?: number) => void;
  onOpenOfflineManager?: () => void;
  offlineSummary?: {
    pagesCount: number;
    wordsCount: number;
    surahsAudioCount: number;
  };
  onPlayGlobalAyah: (
    globalAyah: number,
    surahNumber: number,
    ayahNumber: number,
    textAr: string,
    textKu: string
  ) => void;
}

const SKY_PHASE_META: Record<PrayerSkyPhase, { alt: string; badge: string }> = {
  fajr: { alt: 'ئاسۆیا مزگەفتێ د دەمێ سپێدێ دا', badge: 'سپێدە' },
  day: { alt: 'ئاسۆیا مزگەفتێ د ڕۆناهیا ڕۆژێ دا', badge: 'ڕۆژ' },
  maghrib: { alt: 'ئاسۆیا مزگەفتێ د دەمێ مەغرەبێ دا', badge: 'مەغرەب' },
  night: { alt: 'ئاسۆیا مزگەفتێ د شەڤا ئەستێران دا', badge: 'شەڤ' },
};

const MinaretIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M13.8 2.4A1.8 1.8 0 1 1 11.2 4" />
    <path d="M12 4.4L9.6 7.8H14.4L12 4.4Z" fill="currentColor" fillOpacity="0.24" />
    <path d="M8.5 10.6H15.5M9.6 7.8V10.6M14.4 7.8V10.6" />
    <path d="M9 15.2H15M9.4 10.6V15.2M14.6 10.6V15.2" />
    <path d="M9 15.2L8.4 21.5H15.6L15 15.2" fill="currentColor" fillOpacity="0.16" />
    <path d="M12 17.5V21.5M6.5 21.5H17.5" />
  </svg>
);

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  khatma,
  lastRead,
  hifzBookmark,
  lifetimeTasbih,
  selectedCity,
  onSelectCity,
  onNavigate,
  onOpenMushafPage,
  onOpenSurah,
  onOpenOfflineManager,
  offlineSummary,
  onPlayGlobalAyah,
}) => {
  const [dailyMode, setDailyMode] = useState<'ayah' | 'zikr'>('ayah');
  const [quoteIdx, setQuoteIdx] = useState(() =>
    Math.floor(Math.random() * DAILY_AYAH_QUOTES.length)
  );
  const [zikrIdx, setZikrIdx] = useState(() =>
    Math.floor(Math.random() * DAILY_ZIKR_QUOTES.length)
  );
  const [autoRotate, setAutoRotate] = useState(true);
  const [copiedQuote, setCopiedQuote] = useState(false);
  const [prayerData, setPrayerData] = useState<PrayerTimesData | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [gpsDetecting, setGpsDetecting] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [zikrPlaying, setZikrPlaying] = useState(false);
  const [ignitedCard, setIgnitedCard] = useState<string | null>(null);
  const [ignitedAction, setIgnitedAction] = useState<string | null>(null);
  const [hijriOffset, setHijriOffset] = useState<number>(() => getHijriDayOffset());
  const zikrAudioRef = useRef<HTMLAudioElement | null>(null);
  const navTimerRef = useRef<number | null>(null);
  const heroCardRef = useRef<HTMLElement | null>(null);
  const prayerSceneWrapRef = useRef<HTMLDivElement | null>(null);
  const heroRafRef = useRef<number | null>(null);

  useEffect(() => {
    if (getHeroThemePreference() !== 'auto') {
      setHeroThemePreference('auto');
    }
    const syncTheme = () => {
      setHijriOffset(getHijriDayOffset());
    };
    window.addEventListener(HERO_THEME_EVENT, syncTheme);
    window.addEventListener(HIJRI_OFFSET_EVENT, syncTheme);
    window.addEventListener('storage', syncTheme);
    return () => {
      window.removeEventListener(HERO_THEME_EVENT, syncTheme);
      window.removeEventListener(HIJRI_OFFSET_EVENT, syncTheme);
      window.removeEventListener('storage', syncTheme);
    };
  }, []);

  const autoHeroTheme = useMemo(
    () => getActiveHeroTheme(now, hijriOffset),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now.getFullYear(), now.getMonth(), now.getDate(), hijriOffset]
  );

  const activeHeroTheme: HeroThemeId = autoHeroTheme;

  const ramadanMeta = useMemo(
    () => getRamadanStatus(now, hijriOffset),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now.getFullYear(), now.getMonth(), now.getDate(), hijriOffset]
  );

  const eidGreeting = useMemo(
    () => getEidGreetingLabel(now, hijriOffset),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now.getFullYear(), now.getMonth(), now.getDate(), hijriOffset]
  );

  const heroAlt =
    activeHeroTheme === 'ramadan'
      ? 'میحرابا شاهانە یا ڕەمەزانێ دگەل هەیڤ و فانوسان'
      : activeHeroTheme === 'eid'
      ? 'میحرابا شاهانە یا جەژنا پیرۆز ب ڕۆناهیا سپێدێ'
      : 'میحرابا شاهانە و قورئانا پیرۆز';

  const heroCrownLabel =
    activeHeroTheme === 'eid'
      ? eidGreeting
      : activeHeroTheme === 'ramadan'
      ? ramadanMeta.phase === 'active'
        ? `ڕەمەزانا پیرۆز · ڕۆژا ${ramadanMeta.currentDay} · ${prayerData?.hijriDate ?? ''}`
        : ramadanMeta.phase === 'countdown'
        ? `${ramadanMeta.daysUntilStart} ڕۆژ بۆ ڕەمەزانێ · ${prayerData?.hijriDate ?? ''}`
        : `کەشوهەوایێ ڕەمەزانێ · ${prayerData?.hijriDate ?? 'دەمێ کۆچی'}`
      : prayerData?.hijriDate ?? 'دەمێ کۆچی';

  const handleHeroPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    const el = heroCardRef.current;
    if (!el) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (heroRafRef.current !== null) return;
    heroRafRef.current = window.requestAnimationFrame(() => {
      heroRafRef.current = null;
      const target = heroCardRef.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (clientX - rect.left) / rect.width - 0.5;
      const ny = (clientY - rect.top) / rect.height - 0.5;
      target.style.setProperty('--hero-ry', `${(nx * 4.4).toFixed(2)}deg`);
      target.style.setProperty('--hero-rx', `${(-ny * 3.4).toFixed(2)}deg`);
    });
  }, []);

  const handleHeroPointerLeave = useCallback(() => {
    if (heroRafRef.current !== null) {
      window.cancelAnimationFrame(heroRafRef.current);
      heroRafRef.current = null;
    }
    const el = heroCardRef.current;
    if (!el) return;
    el.style.setProperty('--hero-ry', '0deg');
    el.style.setProperty('--hero-rx', '0deg');
  }, []);

  const quote = DAILY_AYAH_QUOTES[quoteIdx];
  const dailyZikr = DAILY_ZIKR_QUOTES[zikrIdx];
  const khatmaPercent = Math.round((khatma.completedJuz.length / 30) * 100);
  const isFriday = now.getDay() === 5;

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const targets = [heroCardRef.current, prayerSceneWrapRef.current].filter(
      (n): n is HTMLElement => Boolean(n)
    );
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          if (entry.isIntersecting) {
            el.removeAttribute('data-hero-paused');
          } else {
            el.setAttribute('data-hero-paused', 'true');
          }
        }
      },
      { rootMargin: '80px 0px' }
    );

    for (const target of targets) {
      observer.observe(target);
    }
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (zikrAudioRef.current) {
        zikrAudioRef.current.pause();
      }
      if (navTimerRef.current) {
        window.clearTimeout(navTimerRef.current);
      }
      if (heroRafRef.current !== null) {
        window.cancelAnimationFrame(heroRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!autoRotate || zikrPlaying) return;
    const timer = window.setInterval(() => {
      if (dailyMode === 'ayah') {
        setQuoteIdx((i) => (i + 1) % DAILY_AYAH_QUOTES.length);
      } else {
        setZikrIdx((i) => (i + 1) % DAILY_ZIKR_QUOTES.length);
      }
    }, 12000);
    return () => window.clearInterval(timer);
  }, [autoRotate, zikrPlaying, dailyMode, quoteIdx, zikrIdx]);

  useEffect(() => {
    const load = () => {
      fetchPrayerTimesByCity(selectedCity)
        .then(setPrayerData)
        .catch(() => null);
    };
    load();
    window.addEventListener('prayer-calc-updated', load);
    window.addEventListener(HIJRI_OFFSET_EVENT, load);
    window.addEventListener('storage', load);
    return () => {
      window.removeEventListener('prayer-calc-updated', load);
      window.removeEventListener(HIJRI_OFFSET_EVENT, load);
      window.removeEventListener('storage', load);
    };
  }, [selectedCity]);

  const handlePrayerRollover = useCallback(() => {
    setNow(new Date());
  }, []);

  useEffect(() => {
    const syncIfMinuteChanged = () => {
      const next = new Date();
      setNow((prev) =>
        prev.getMinutes() === next.getMinutes() && prev.getHours() === next.getHours() ? prev : next
      );
    };
    const t = window.setInterval(syncIfMinuteChanged, 15000);
    const onVis = () => {
      if (document.visibilityState === 'visible') syncIfMinuteChanged();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const [prayerOffsets, setPrayerOffsets] = useState(() => getPrayerOffsets(selectedCity.id));

  useEffect(() => {
    setPrayerOffsets(getPrayerOffsets(selectedCity.id));
    const syncOffsets = () => setPrayerOffsets(getPrayerOffsets(selectedCity.id));
    window.addEventListener('prayer-offsets-updated', syncOffsets);
    window.addEventListener('storage', syncOffsets);
    return () => {
      window.removeEventListener('prayer-offsets-updated', syncOffsets);
      window.removeEventListener('storage', syncOffsets);
    };
  }, [selectedCity.id]);

  const adjustedTimings = useMemo(
    () => (prayerData ? applyPrayerOffsets(prayerData.timings, prayerOffsets) : null),
    [prayerData, prayerOffsets]
  );

  const skyPhase: PrayerSkyPhase = useMemo(
    () => getPrayerSkyPhase(adjustedTimings, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [adjustedTimings, now.getHours(), now.getMinutes()]
  );

  const realisticSky = useMemo(
    () => getRealisticSkyState(adjustedTimings, now, 'auto'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [adjustedTimings, now.getHours(), now.getMinutes()]
  );

  const moonPhaseInfo = useMemo(
    () => getMoonPhaseInfo(now, 'auto'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now.getFullYear(), now.getMonth(), now.getDate(), now.getHours()]
  );

  const isHeroDayMode = realisticSky.dayOpacity >= 0.52;
  const showNightLayer = realisticSky.dayOpacity < 0.98;
  const showDayLayer = realisticSky.dayOpacity > 0.02;

  const normalHeroImgSrc = isHeroDayMode ? HERO_DAY_IMG : HERO_NIGHT_IMG;
  const normalHeroAlt = isHeroDayMode
    ? 'مزگەفتا پێغەمبەری ﷺ (مەدینە) د ڕۆناهیا ڕۆژێ دا دگەل قورئانا پیرۆز و فانووسا برونزی'
    : 'مزگەفتا پێغەمبەری ﷺ (مەدینە) ل شەڤێ دگەل هەیڤا ڕاستەقینە و قورئانا پیرۆز و فانووسا گەش';

  const ramadanHeroImgSrc = isHeroDayMode ? HERO_RAMADAN_DAY_IMG : HERO_RAMADAN_NIGHT_IMG;
  const ramadanHeroAlt = isHeroDayMode
    ? 'میحرابا ڕەمەزانا پیرۆز د ڕۆناهیا سپێدێ دا دگەل قورئان و فانووسان'
    : 'میحرابا ڕەمەزانا پیرۆز د شەڤا گەش دا دگەل فانووسێن زێڕین و قورئان و هەیڤا ئاسمانی';

  const skyArc = useMemo(
    () => getSkyArcProgress(adjustedTimings, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [adjustedTimings, now.getHours(), now.getMinutes()]
  );

  const skyArcTheta = Math.PI * (1 - skyArc.progress);
  const skyArcCx = 48 + 42 * Math.cos(skyArcTheta);
  const skyArcCy = 38 - 32 * Math.sin(skyArcTheta);
  const showMosqueLamps = skyPhase !== 'day';
  const isRamadanActive = ramadanMeta.phase === 'active';

  const prayerItems = useMemo(() => {
    if (!adjustedTimings) {
      return [
        { key: 'Fajr', label: 'سپێدە', time: '05:33' },
        { key: 'Dhuhr', label: 'نیڤرۆ', time: '11:58' },
        { key: 'Asr', label: 'ئێڤار', time: '14:34' },
        { key: 'Maghrib', label: 'مەغرەب', time: '16:52' },
        { key: 'Isha', label: 'عەیشا', time: '18:19' },
      ];
    }
    return [
      { key: 'Fajr', label: 'سپێدە', time: adjustedTimings.Fajr },
      { key: 'Dhuhr', label: 'نیڤرۆ', time: adjustedTimings.Dhuhr },
      { key: 'Asr', label: 'ئێڤار', time: adjustedTimings.Asr },
      { key: 'Maghrib', label: 'مەغرەب', time: adjustedTimings.Maghrib },
      { key: 'Isha', label: 'عەیشا', time: adjustedTimings.Isha },
    ];
  }, [adjustedTimings]);

  const format12h = (hhmm: string) => {
    const [hStr, mStr] = hhmm.split(':');
    const h = Number(hStr);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${mStr} ${suffix}`;
  };

  const nextPrayerInfo = useMemo(() => {
    const nowSecs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    for (let i = 0; i < prayerItems.length; i++) {
      const p = prayerItems[i];
      const [h, m] = p.time.split(':').map(Number);
      const target = h * 3600 + m * 60;
      if (target > nowSecs) {
        const diff = target - nowSecs;
        const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
        const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
        const secs = String(diff % 60).padStart(2, '0');
        const prev = i === 0 ? prayerItems[prayerItems.length - 1] : prayerItems[i - 1];
        const [ph, pm] = prev.time.split(':').map(Number);
        const prevSecs = ph * 3600 + pm * 60;
        const span = i === 0 ? 24 * 3600 - prevSecs + target : Math.max(1, target - prevSecs);
        const elapsed = i === 0 ? 24 * 3600 - prevSecs + nowSecs : Math.max(0, nowSecs - prevSecs);
        const progress = Math.min(1, Math.max(0.06, elapsed / span));
        return { key: p.key, label: p.label, time: p.time, countdown: `${hrs}:${mins}:${secs}`, progress };
      }
    }
    const fajr = prayerItems[0];
    const [h, m] = fajr.time.split(':').map(Number);
    const isha = prayerItems[prayerItems.length - 1];
    const [ih, im] = isha.time.split(':').map(Number);
    const diff = 24 * 3600 - nowSecs + h * 3600 + m * 60;
    const span = Math.max(1, 24 * 3600 - (ih * 3600 + im * 60) + h * 3600 + m * 60);
    const elapsed = Math.max(0, nowSecs - (ih * 3600 + im * 60));
    const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
    const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    const secs = String(diff % 60).padStart(2, '0');
    return {
      key: fajr.key,
      label: fajr.label,
      time: fajr.time,
      countdown: `${hrs}:${mins}:${secs}`,
      progress: Math.min(1, Math.max(0.06, elapsed / span)),
    };
  }, [now, prayerItems]);

  const pulseActionGlow = (actionKey: string, callback: () => void) => {
    setIgnitedAction(actionKey);
    callback();
    window.setTimeout(() => {
      setIgnitedAction((prev) => (prev === actionKey ? null : prev));
    }, 320);
  };

  const igniteAndNavigate = (cardId: string, tab: AppTab) => {
    if (navTimerRef.current) {
      window.clearTimeout(navTimerRef.current);
    }
    setIgnitedCard(cardId);
    navTimerRef.current = window.setTimeout(() => {
      setIgnitedCard(null);
      onNavigate(tab);
    }, 185);
  };

  const igniteAndRun = (cardId: string, fn: () => void) => {
    if (navTimerRef.current) {
      window.clearTimeout(navTimerRef.current);
    }
    setIgnitedCard(cardId);
    navTimerRef.current = window.setTimeout(() => {
      setIgnitedCard(null);
      fn();
    }, 185);
  };

  const handleCopyQuote = () => {
    const text =
      dailyMode === 'ayah'
        ? `${quote.arabic}\n${quote.badini}`
        : `${dailyZikr.arabic}\n${dailyZikr.badini}\n(${dailyZikr.virtueKu})`;
    navigator.clipboard.writeText(text);
    setCopiedQuote(true);
    setTimeout(() => setCopiedQuote(false), 1800);
  };

  const stopZikrAudio = () => {
    if (zikrAudioRef.current) {
      zikrAudioRef.current.pause();
      zikrAudioRef.current.currentTime = 0;
    }
    setZikrPlaying(false);
  };

  const handleToggleZikrAudio = (audioUrl: string) => {
    if (!audioUrl) return;
    if (zikrPlaying && zikrAudioRef.current) {
      stopZikrAudio();
      return;
    }
    try {
      if (!zikrAudioRef.current) {
        zikrAudioRef.current = new Audio();
      }
      const el = zikrAudioRef.current;
      el.pause();
      el.src = audioUrl;
      el.onended = () => setZikrPlaying(false);
      el.onerror = () => setZikrPlaying(false);
      el.play()
        .then(() => setZikrPlaying(true))
        .catch(() => setZikrPlaying(false));
    } catch {
      setZikrPlaying(false);
    }
  };

  const sectionGroups = useMemo<
    Array<{
      id: string;
      heading: string;
      gridClass: string;
      cards: Array<{ id: AppTab; title: string; subtitle: string; featuredWide?: boolean; featuredGlow?: boolean }>;
    }>
  >(
    () => [
      {
        id: 'daily_worship',
        heading: 'عیبادەت و پێداویستیێن ڕۆژانە',
        gridClass: 'grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3',
        cards: [
          { id: 'khatma', title: 'خەتما قورئانێ', subtitle: `${khatmaPercent}٪ تەمام` },
          { id: 'prayer', title: 'دەمێن بانگان', subtitle: 'بانگ · قیبلە · ئاگادارکەر' },
          { id: 'adhkar', title: 'زکر و تەسبیح', subtitle: `${lifetimeTasbih} تەسبیح` },
          { id: 'duas', title: 'دوعا و ڕوقیە', subtitle: 'قورئانی و ڕوقیە' },
        ],
      },
      {
        id: 'knowledge',
        heading: 'تەفسیر، فەرموودە و زانست',
        gridClass: 'grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3',
        cards: [
          {
            id: 'scholar',
            title: 'م. تەحسین دوسکی',
            subtitle: 'تەفسیر و ژیاننامە و کتێبێن زانای ب دەنگ و نڤیسین',
            featuredWide: true,
            featuredGlow: true,
          },
          { id: 'hadith', title: 'فەرموودە', subtitle: '٢٥ سەحیح' },
          { id: 'tajweed', title: 'فێربوونا تەجویدی', subtitle: 'ب ڕەنگێن تەجویدی' },
          { id: 'wudu_prayer', title: 'دەستنڤێژ و نڤێژ', subtitle: 'ڕێبەر · دەنگ' },
          { id: 'fiqh_qa', title: 'شڕۆڤەکرنا فقهی', subtitle: '١٩٢ لاپەڕە · الدرر البهية' },
        ],
      },
      {
        id: 'family_service',
        heading: 'پەروەردە، ژیاننامە و ئامراز',
        gridClass: 'grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3',
        cards: [
          { id: 'kids', title: 'قورئان بۆ زارۆکان', subtitle: 'ئەکادیمیا · جزء عمّ', featuredGlow: true },
          { id: 'quiz', title: 'پێشبڕکێیا ئایینی', subtitle: `${TOTAL_QUIZ_COUNT} پرسیار ب چاڤکانی` },
          { id: 'seerah', title: 'ژیاننامە و ٩٩ ناڤ', subtitle: 'پەرتووکا ژیاننامێ · ٩٩ ناڤ' },
          { id: 'zakat', title: 'هژمارتنا زەکاتێ', subtitle: '٢.٥٪ · نیساب' },
          { id: 'calendar', title: 'ڕۆژ ژمێریا کۆچی', subtitle: 'هەلکەفت · گوهۆڕین' },
          { id: 'search', title: 'لێگەڕیانا قورئانی', subtitle: 'ب تنێ د دەقێ قورئانێ دا' },
        ],
      },
    ],
    [khatmaPercent, lifetimeTasbih]
  );

  const mushafProgressPct = Math.max(2, Math.min(100, Math.round(((lastRead.page || 1) / 604) * 100)));
  const currentReadingInfo = useMemo(() => {
    const page = Math.max(1, Math.min(604, lastRead.page || 1));
    const juz = [...JUZ_LIST].reverse().find((j) => page >= j.startPage) ?? JUZ_LIST[0];
    if (hifzBookmark) {
      return {
        label: `نیشانا حفظێ · ${hifzBookmark.surahNameAr} (${hifzBookmark.ayahNumberInSurah})`,
      };
    }
    const surah = [...SURAHS].reverse().find((s) => page >= s.startPage) ?? SURAHS[0];
    return {
      label:
        page > 1
          ? `سورة ${surah.nameAr} · جوزئێ ${juz.number} · پەڕا ${page} / ٦٠٤`
          : `سورة الفاتحة · جوزئێ ١ · پەڕا ١ / ٦٠٤`,
    };
  }, [lastRead.page, hifzBookmark]);

  const nextPrayerItem = prayerItems.find((p) => p.key === nextPrayerInfo.key) ?? prayerItems[0];
  const otherPrayerItems = prayerItems.filter((p) => p.key !== nextPrayerInfo.key);

  return (
    <div className="relative isolate pb-28">
      {/* Live Sky Mood Ambient Veil — smoothly cross-fades across the Home screen */}
      <div
        aria-hidden="true"
        className="live-sky-veil pointer-events-none absolute -inset-x-4 sm:-inset-x-6 -top-6 h-[680px] -z-10 overflow-hidden"
      >
        <div
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            skyPhase === 'fajr' ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(ellipse 88% 72% at 50% 8%, rgba(114, 128, 206, 0.32) 0%, rgba(196, 142, 168, 0.18) 38%, rgba(18, 42, 54, 0.14) 68%, transparent 100%)',
          }}
        />
        <div
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            skyPhase === 'day' ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(ellipse 90% 70% at 50% 4%, rgba(250, 224, 152, 0.22) 0%, rgba(52, 138, 110, 0.24) 40%, rgba(12, 54, 42, 0.1) 70%, transparent 100%)',
          }}
        />
        <div
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            skyPhase === 'maghrib' ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(ellipse 88% 72% at 50% 8%, rgba(232, 142, 74, 0.28) 0%, rgba(168, 92, 108, 0.18) 38%, rgba(22, 42, 36, 0.12) 68%, transparent 100%)',
          }}
        />
        <div
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            skyPhase === 'night' ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(ellipse 90% 74% at 50% 6%, rgba(26, 62, 92, 0.38) 0%, rgba(14, 46, 38, 0.26) 44%, rgba(4, 16, 14, 0.14) 74%, transparent 100%)',
          }}
        />
        {/* Delicate live twilight stars across upper sky during Night / Fajr / Maghrib */}
        <div
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            skyPhase === 'night'
              ? 'opacity-70'
              : skyPhase === 'fajr'
              ? 'opacity-40'
              : skyPhase === 'maghrib'
              ? 'opacity-30'
              : 'opacity-0'
          }`}
        >
          <span className="hero-real-star absolute top-[12%] start-[14%] w-1 h-1 rounded-full bg-[#fff3c4]" />
          <span className="hero-real-star absolute top-[18%] end-[18%] w-1 h-1 rounded-full bg-[#fde8a6]" style={{ animationDelay: '1.1s' }} />
          <span className="hero-real-star absolute top-[8%] start-[46%] w-[3px] h-[3px] rounded-full bg-white" style={{ animationDelay: '2.2s' }} />
          <span className="hero-real-star absolute top-[26%] start-[28%] w-[2px] h-[2px] rounded-full bg-[#fae7a5]" style={{ animationDelay: '1.8s' }} />
          <span className="hero-real-star absolute top-[24%] end-[34%] w-[2.5px] h-[2.5px] rounded-full bg-white/90" style={{ animationDelay: '0.6s' }} />
          <span className="hero-real-star absolute top-[34%] end-[10%] w-[2px] h-[2px] rounded-full bg-[#fae7a5]/80" style={{ animationDelay: '2.9s' }} />
        </div>
        {/* Bottom soft fade into body background */}
        <div
          className="absolute inset-x-0 bottom-0 h-32"
          style={{
            background: 'linear-gradient(180deg, transparent 0%, rgba(4, 17, 14, 0.35) 100%)',
          }}
        />
      </div>

      {/* Portaled City Picker Modal Sheet (Always Unclipped & Accessible) */}
      {cityPickerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[85] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => {
              setGpsError(null);
              setCityPickerOpen(false);
            }}
          >
            <div
              dir="rtl"
              onClick={(e) => e.stopPropagation()}
              className="mushaf-sheet-enter w-full sm:max-w-md max-h-[80dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#071c16]/95 backdrop-blur-md border border-[#fae39c]/38 p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3 shadow-[inset_0_1px_0_rgba(255,250,224,0.22),0_24px_54px_rgba(0,0,0,0.9)]"
            >
              <div className="flex items-center justify-between border-b border-[#d7b264]/25 pb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#f5d27b]" />
                  <h3 className="text-sm font-bold text-[#fae7a5]">هەلبژارتنا باژێڕی</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setGpsError(null);
                    setCityPickerOpen(false);
                  }}
                  aria-label="گرتن"
                  className="w-10 h-10 rounded-full bg-white/8 border border-white/15 text-[#f4f1e8] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={gpsDetecting}
                onClick={async () => {
                  setGpsDetecting(true);
                  setGpsError(null);
                  try {
                    const detected = await detectUserLocationCity({
                      allowIpFallback: false,
                      highAccuracy: true,
                    });
                    onSelectCity(detected.city);
                    setGpsError(null);
                    setCityPickerOpen(false);
                  } catch (err) {
                    const isDenied =
                      err instanceof Error && err.message === 'LOCATION_PERMISSION_DENIED';
                    setGpsError(
                      isDenied
                        ? 'ڕێپێدانا GPS نەهاتیە دان؛ د ئایفۆنێ دا ژ Settings ← Privacy ← Location Services ← Safari Websites چالاک بکە یان باژێڕێ خۆ ل خوارێ هەلبژێرە.'
                        : 'نەشیا ب GPS جهێ تە دیار بکەت؛ باژێڕێ خۆ ژ لیستا خوارێ هەلبژێرە.'
                    );
                  } finally {
                    setGpsDetecting(false);
                  }
                }}
                className={`w-full flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold cursor-pointer border transition-colors ${
                  selectedCity.id === 'gps'
                    ? 'gold-cta border-transparent'
                    : 'bg-[#0e2d23] border-[#d7b264]/45 text-[#fae7a5] hover:border-[#f5d27b]'
                }`}
              >
                {gpsDetecting ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <MapPin className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {gpsDetecting
                    ? 'دیارکرنا جهی...'
                    : selectedCity.id === 'gps' && selectedCity.nameKu !== 'جهێ من (GPS)'
                    ? `ئۆتۆماتیک چالاکە · ${selectedCity.nameKu}`
                    : 'جهێ من ب ئۆتۆماتیک دیاربکە'}
                </span>
              </button>

              {gpsError && (
                <p className="rounded-xl border border-amber-400/35 bg-amber-500/12 px-3 py-2 text-[11px] text-amber-200 leading-relaxed">
                  {gpsError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
                {CITY_PRESETS.map((city) => {
                  const active = city.id === selectedCity.id;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => {
                        setGpsError(null);
                        onSelectCity(city);
                        setCityPickerOpen(false);
                      }}
                      className={`flex items-center justify-between px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm transition-colors cursor-pointer border ${
                        active
                          ? 'gold-cta border-transparent font-bold'
                          : 'bg-[#0b231c] border-[#d7b264]/25 text-[#e8e4d8] hover:border-[#f2d289]/60'
                      }`}
                    >
                      <span className="truncate">{city.nameKu}</span>
                      {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Main Imperial Content Column */}
      <div className="relative z-10 max-w-5xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 space-y-5">
        {/* Evergreen Ramadan Hub (auto-activates 30 days before 1 Ramadan, hides on 1 Shawwal) */}
        <RamadanCompanionCard
          selectedCity={selectedCity}
          khatma={khatma}
          offsets={prayerOffsets}
          onOpenMushafPage={onOpenMushafPage}
          onOpenHijriCalendar={() => onNavigate('calendar')}
        />

        {/* 1. 3D Sculpted Emerald Horseshoe Archway Portal Fusion Hero Card (Normal / Ramadan / Eid) */}
        <div className="hero-3d-stage">
          <section
            ref={heroCardRef}
            onPointerMove={handleHeroPointerMove}
            onPointerLeave={handleHeroPointerLeave}
            className={`hero-3d-card relative rounded-[28px] border ring-1 shadow-[0_32px_76px_-18px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(255,248,214,0.34)] transition-colors duration-500 ${
              activeHeroTheme === 'ramadan'
                ? 'border-[#f5d57a]/58 ring-[#fff8dc]/18 bg-[#041611]'
                : activeHeroTheme === 'eid'
                ? 'border-[#ffe599]/68 ring-[#fff8dc]/28 bg-[#0c1a12]'
                : 'border-[#fae39c]/52 ring-[#fff8dc]/14 bg-[#04130f]'
            }`}
          >
            {/* Subtle Sculpted Apex Crest Peak Sitting Above Top Border */}
            <div
              aria-hidden="true"
              className="pointer-events-none flex absolute -top-[9px] left-1/2 -translate-x-1/2 z-30 items-center justify-center"
            >
              <svg width="68" height="12" viewBox="0 0 74 14" fill="none">
                <path
                  d="M2 14C14 14 25 8 37 1C49 8 60 14 72 14Z"
                  fill={
                    activeHeroTheme === 'ramadan'
                      ? '#061a14'
                      : activeHeroTheme === 'eid'
                      ? '#0f2217'
                      : '#061a14'
                  }
                  stroke={
                    activeHeroTheme === 'ramadan'
                      ? '#f5d57a'
                      : activeHeroTheme === 'eid'
                      ? '#ffe599'
                      : '#fae39c'
                  }
                  strokeOpacity="0.72"
                  strokeWidth="1.3"
                />
              </svg>
            </div>

            {/* Clipped Architectural Portal Container */}
            <div
              className={`relative rounded-[27px] overflow-hidden transition-colors duration-500 ${
                activeHeroTheme === 'ramadan'
                  ? 'bg-[#041611]'
                  : activeHeroTheme === 'eid'
                  ? 'bg-gradient-to-b from-[#0f2217] via-[#0b1912] to-[#06100b]'
                  : 'bg-[#041611]'
              }`}
            >
              {activeHeroTheme === 'normal' ? (
                /* Masjid an-Nabawi Mashrabiya Terrace Sanctuary (Pixel-Aligned Night & Day Photographs + Integrated Bottom Velvet Plinth) */
                <div className="relative w-full aspect-[3/4] max-sm:min-h-[486px] sm:aspect-auto sm:h-[568px] lg:h-[612px] overflow-hidden bg-[#041611]">
                  {/* Desktop Wide Ambient Blurred Sanctuary Backdrop */}
                  <img
                    src={normalHeroImgSrc}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    className={`hidden sm:block pointer-events-none absolute inset-0 w-full h-full object-cover scale-105 blur-md select-none transition-opacity duration-700 ${
                      isHeroDayMode
                        ? 'brightness-[0.44] saturate-[1.1]'
                        : 'brightness-[0.34] saturate-[1.18]'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="hidden sm:block pointer-events-none absolute inset-0 bg-gradient-to-r from-[#03140f]/92 via-transparent to-[#03140f]/92"
                  />

                  {/* Crisp Pixel-Locked 3:4 Sanctuary Frame (keeps dome, moon, lantern, qandil & Quran aligned on every screen width) */}
                  <div className="relative w-full h-full sm:w-auto sm:aspect-[3/4] sm:mx-auto sm:border-x sm:border-[#fae39c]/36 sm:shadow-[0_0_64px_rgba(0,0,0,0.92)] overflow-hidden">
                    {/* Base Night Photograph */}
                    {showNightLayer && (
                      <div className="absolute inset-0 contrast-[1.03] saturate-[1.05]">
                        <img
                          src={HERO_NIGHT_IMG}
                          alt={normalHeroAlt}
                          loading="eager"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover select-none"
                        />
                      </div>
                    )}

                    {/* Crossfaded Day Photograph */}
                    {showDayLayer && (
                      <div
                        className="absolute inset-0 transition-opacity duration-1000 contrast-[1.03] saturate-[1.06]"
                        style={{ opacity: showNightLayer ? realisticSky.dayOpacity : 1 }}
                      >
                        <img
                          src={HERO_DAY_IMG}
                          alt={showNightLayer ? '' : normalHeroAlt}
                          aria-hidden={showNightLayer}
                          loading="eager"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover select-none"
                        />
                      </div>
                    )}

                    {/* Soft Golden Morning / Midday Sunbeam Wash Streaming Across Courtyard */}
                    {realisticSky.dayOpacity > 0.15 && (
                      <div
                        aria-hidden="true"
                        style={{
                          opacity: realisticSky.dayOpacity * 0.34,
                          background:
                            'linear-gradient(128deg, rgba(255,232,164,0.34) 0%, rgba(250,204,92,0.12) 32%, transparent 62%)',
                        }}
                        className="mix-blend-screen pointer-events-none absolute inset-0 transition-opacity duration-1000"
                      />
                    )}

                    {/* Atmospheric Sunrise Horizon Wash */}
                    {realisticSky.sunriseGlow > 0.02 && (
                      <div
                        aria-hidden="true"
                        style={{
                          opacity: realisticSky.sunriseGlow,
                          background:
                            'radial-gradient(ellipse 85% 48% at 16% 26%, rgba(255,214,130,0.58) 0%, rgba(251,146,60,0.3) 40%, rgba(190,108,132,0.14) 66%, transparent 88%), linear-gradient(180deg, rgba(253,186,116,0.16) 0%, rgba(251,146,60,0.18) 32%, transparent 54%)',
                        }}
                        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
                      />
                    )}

                    {/* Atmospheric Sunset Horizon Wash */}
                    {realisticSky.sunsetGlow > 0.02 && (
                      <div
                        aria-hidden="true"
                        style={{
                          opacity: realisticSky.sunsetGlow,
                          background:
                            'radial-gradient(ellipse 88% 50% at 84% 38%, rgba(255,190,92,0.58) 0%, rgba(234,88,12,0.36) 38%, rgba(153,27,76,0.18) 66%, transparent 88%), linear-gradient(180deg, rgba(234,88,12,0.18) 0%, rgba(251,146,60,0.2) 34%, transparent 56%)',
                        }}
                        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
                      />
                    )}

                    {/* Real Solar Disc Traveling From Left Horizon (Sunrise) -> Overhead -> Behind Right Palm Tree (Sunset) */}
                    <div
                      aria-hidden="true"
                      style={{
                        WebkitMaskImage:
                          'linear-gradient(180deg, #000 0%, #000 31%, rgba(0,0,0,0.45) 35.5%, transparent 39.5%)',
                        maskImage:
                          'linear-gradient(180deg, #000 0%, #000 31%, rgba(0,0,0,0.45) 35.5%, transparent 39.5%)',
                      }}
                      className="pointer-events-none absolute inset-0"
                    >
                      <RealisticSun
                        stage={realisticSky.stage}
                        opacity={realisticSky.sunOpacity}
                        x={realisticSky.sunX}
                        y={realisticSky.sunY}
                      />
                    </div>

                    {/* 1. Astronomical Pinpoint Stars (Clear of Top Crown & Minarets) */}
                    {realisticSky.starOpacity > 0.04 && (
                      <div
                        aria-hidden="true"
                        style={{ opacity: realisticSky.starOpacity }}
                        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
                      >
                        {[
                          { left: '8%', top: '12%', s: 1.1, c: '#dbeafe', delay: '-0.4s', dur: '5.6s', glint: false },
                          { left: '14%', top: '24%', s: 1.3, c: '#ffffff', delay: '-2.1s', dur: '4.9s', glint: false },
                          { left: '17%', top: '10%', s: 1.6, c: '#fff8e7', delay: '-1.2s', dur: '6.3s', glint: true },
                          { left: '25%', top: '8%', s: 1.0, c: '#e0f2fe', delay: '-3.4s', dur: '4.5s', glint: false },
                          { left: '30%', top: '23%', s: 1.4, c: '#fffdf5', delay: '-0.8s', dur: '6.8s', glint: false },
                          { left: '36%', top: '17%', s: 1.1, c: '#f8fafc', delay: '-2.7s', dur: '5.1s', glint: false },
                          { left: '42%', top: '26%', s: 1.3, c: '#e8f1ff', delay: '-1.5s', dur: '4.7s', glint: false },
                          { left: '47%', top: '19%', s: 1.8, c: '#fffbf0', delay: '-3.1s', dur: '7.1s', glint: true },
                          { left: '53%', top: '15%', s: 1.0, c: '#dbeafe', delay: '-0.9s', dur: '5.2s', glint: false },
                          { left: '63%', top: '18%', s: 1.3, c: '#fff7e6', delay: '-2.5s', dur: '4.8s', glint: false },
                          { left: '69%', top: '14%', s: 1.1, c: '#e0f2fe', delay: '-1.1s', dur: '5.9s', glint: false },
                          { left: '74%', top: '9%', s: 1.7, c: '#ffffff', delay: '-3.6s', dur: '6.2s', glint: true },
                          { left: '80%', top: '15%', s: 1.1, c: '#f1f5f9', delay: '-0.6s', dur: '4.6s', glint: false },
                          { left: '85%', top: '9%', s: 1.2, c: '#fffaf0', delay: '-1.7s', dur: '6.4s', glint: false },
                          { left: '11%', top: '31%', s: 1.0, c: '#fff8e7', delay: '-2.9s', dur: '5.5s', glint: false },
                          { left: '39%', top: '32%', s: 1.2, c: '#dbeafe', delay: '-1.4s', dur: '6.0s', glint: false },
                        ].map((star, idx) => (
                          <span
                            key={idx}
                            style={{
                              left: star.left,
                              top: star.top,
                              width: `${star.s}px`,
                              height: `${star.s}px`,
                              backgroundColor: star.c,
                              boxShadow: star.glint
                                ? `0 0 4px ${star.c}cc, 0 0 9px rgba(219,234,254,0.35)`
                                : `0 0 2.5px ${star.c}aa`,
                              animationDelay: star.delay,
                              animationDuration: star.dur,
                            }}
                            className="hero-real-star absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center"
                          >
                            {star.glint && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="absolute w-3 h-[0.6px] bg-gradient-to-r from-transparent via-white/55 to-transparent"
                                />
                                <span
                                  aria-hidden="true"
                                  className="absolute h-3 w-[0.6px] bg-gradient-to-b from-transparent via-white/55 to-transparent"
                                />
                              </>
                            )}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Exact Astronomical Moon Phase in Open Upper-Left Sky (Strictly Hidden While Sun Is Visible) */}
                    {realisticSky.sunOpacity <= 0.02 && realisticSky.moonSkyOpacity > 0.02 && (
                      <div
                        style={{ left: '21.5%', top: '18.5%' }}
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                      >
                        <RealisticMoon
                          moon={moonPhaseInfo}
                          skyOpacity={realisticSky.moonSkyOpacity}
                          isDaytime={false}
                        />
                      </div>
                    )}

                    {/* 2. Serene Nighttime Green Dome Ambient Aura (Al-Masjid an-Nabawi) */}
                    {showMosqueLamps && (
                      <div
                        aria-hidden="true"
                        style={{
                          left: '68.6%',
                          top: '42.4%',
                          opacity: isHeroDayMode ? 0.16 : 0.72,
                          background:
                            'radial-gradient(ellipse, rgba(52,211,153,0.34) 0%, rgba(250,224,140,0.18) 44%, transparent 74%)',
                        }}
                        className="royal-emblem-pulse pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-36 sm:w-44 h-28 rounded-full transition-opacity duration-700"
                      />
                    )}

                    {/* 3. Grounded Left Sandstone Pillar Brass Lantern Glow */}
                    <div
                      aria-hidden="true"
                      style={{ left: '29.0%', top: '45.2%', opacity: realisticSky.lanternOpacity }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-opacity duration-1000"
                    >
                      <div
                        style={{
                          background:
                            'radial-gradient(circle, rgba(255,228,138,0.74) 0%, rgba(245,158,11,0.34) 42%, rgba(217,119,6,0.1) 66%, transparent 80%)',
                        }}
                        className="royal-lantern-light w-28 h-36 sm:w-36 sm:h-44 rounded-full"
                      />
                      <div
                        style={{
                          background:
                            'radial-gradient(circle, rgba(255,253,235,0.92) 0%, rgba(253,210,72,0.46) 48%, transparent 76%)',
                        }}
                        className="royal-candle-core absolute w-7 h-10 sm:w-9 sm:h-12 rounded-full"
                      />
                    </div>

                    {/* 4. Upper-Right Arch Hanging Brass Qandil Flame */}
                    <div
                      aria-hidden="true"
                      style={{
                        left: '88.6%',
                        top: '22.8%',
                        opacity: Math.max(0, realisticSky.lanternOpacity * 0.95),
                      }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-opacity duration-1000"
                    >
                      <div
                        style={{
                          background:
                            'radial-gradient(circle, rgba(255,228,138,0.68) 0%, rgba(245,158,11,0.26) 48%, transparent 78%)',
                        }}
                        className="royal-lantern-light w-14 h-16 rounded-full"
                      />
                      <div
                        style={{
                          background:
                            'radial-gradient(circle, rgba(255,253,235,0.94) 0%, rgba(253,210,72,0.5) 50%, transparent 78%)',
                        }}
                        className="royal-candle-core absolute w-3.5 h-5 rounded-full"
                      />
                    </div>

                    {/* 5. Warm Reverent Glow Lifting the Open Gilded Quran */}
                    <div
                      aria-hidden="true"
                      style={{
                        left: '70.8%',
                        top: '56.0%',
                        background: isHeroDayMode
                          ? 'radial-gradient(ellipse, rgba(255,250,224,0.34) 0%, rgba(250,204,92,0.12) 48%, transparent 76%)'
                          : 'radial-gradient(ellipse, rgba(255,236,158,0.38) 0%, rgba(217,119,6,0.12) 48%, transparent 76%)',
                      }}
                      className="royal-emblem-pulse pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-44 sm:w-52 h-28 rounded-full"
                    />

                    {/* Serene Floating Golden Motes Rising Over the Open Mushaf */}
                    {[
                      { left: '63%', top: '48%', delay: '0s', size: 'w-1.5 h-1.5' },
                      { left: '70%', top: '43%', delay: '-1.4s', size: 'w-1.5 h-1.5' },
                      { left: '76%', top: '50%', delay: '-2.7s', size: 'w-1 h-1' },
                      { left: '34%', top: '39%', delay: '-0.9s', size: 'w-1 h-1' },
                      { left: '43%', top: '34%', delay: '-3.3s', size: 'w-1.5 h-1.5' },
                    ].map((mote, idx) => (
                      <span
                        key={idx}
                        aria-hidden="true"
                        style={{ left: mote.left, top: mote.top, animationDelay: mote.delay }}
                        className={`royal-mote pointer-events-none absolute ${mote.size} rounded-full bg-[#fff8dc] shadow-[0_0_10px_#fae39c] ${
                          isHeroDayMode ? 'opacity-50' : 'opacity-90'
                        }`}
                      />
                    ))}

                    {/* Subtle Corner Vignette Keeping Sanctuary & Quran Razor-Sharp */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_30px_rgba(0,0,0,0.34)]"
                    />
                  </div>

                  {/* Soft Top Scrim for Crisp Unboxed Hijri + Next Prayer Crown Readability (Both Night & Bright Day) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#02120d]/74 via-[#02120d]/30 to-transparent z-10"
                  />

                  {/* Unboxed Centered Hijri Date + Live Sky Stage + Next Prayer Micro-Bar */}
                  <div className="pointer-events-none absolute inset-x-0 top-3.5 flex flex-col items-center justify-center gap-0.5 z-20 px-5 text-center">
                    <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wide text-[#fff7dc] drop-shadow-[0_2px_10px_rgba(0,0,0,0.96)]">
                      <span className="h-px w-4 sm:w-8 bg-gradient-to-l from-[#fae39c]/90 to-transparent shrink-0" aria-hidden="true" />
                      <span className="truncate">{heroCrownLabel}</span>
                      <span className="h-px w-4 sm:w-8 bg-gradient-to-r from-[#fae39c]/90 to-transparent shrink-0" aria-hidden="true" />
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0 text-[10px] sm:text-[11px] font-medium text-[#f2e2b5]/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.98)]">
                      <span>{realisticSky.stageLabelKu}</span>
                      {realisticSky.sunOpacity <= 0.02 && realisticSky.moonSkyOpacity > 0.08 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{moonPhaseInfo.labelKu}</span>
                          {moonPhaseInfo.isVisible && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-num tabular-nums">
                                {Math.round(moonPhaseInfo.illumination * 100)}٪
                              </span>
                            </>
                          )}
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="text-[#fae7a5]">
                        {nextPrayerItem.label} پشتی{' '}
                        <span className="font-mono-num tabular-nums">
                          {nextPrayerInfo.countdown.slice(0, 5)}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Unified Velvet Dark-Emerald Bottom Plinth Floating Seamlessly Over the Built-In Emerald Band */}
                  <div className="hero-3d-depth-mid absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#031510]/96 via-[#05241b]/88 to-transparent pt-7 sm:pt-9 pb-3.5 sm:pb-5 px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col min-[380px]:flex-row min-[380px]:items-end justify-between gap-2.5 sm:gap-5">
                      {/* Right Side (RTL Start): Sculpted Gold Calligraphy Title + Surah & Juz Reading Progress */}
                      <div className="flex flex-col items-start min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <h1 className="font-amiri text-[27px] sm:text-[34px] lg:text-[38px] font-bold leading-none bg-gradient-to-b from-[#fffef2] via-[#f2ca6b] to-[#ab751c] bg-clip-text text-transparent [filter:drop-shadow(0_2px_0_rgba(64,38,4,0.92))_drop-shadow(0_6px_14px_rgba(0,0,0,0.92))]">
                            قورئانا پیرۆز
                          </h1>
                          <span className="text-[10.5px] sm:text-xs text-[#e6dfd0]/85 whitespace-nowrap">
                            ٦٠٤ پەڕە · تەجوید · تەفسیرا بادینی
                          </span>
                        </div>

                        <div className="w-full max-w-sm space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[10.5px] sm:text-[11px] text-[#fae7a5] font-medium">
                            <span className="truncate">{currentReadingInfo.label}</span>
                            <span className="font-mono-num tabular-nums text-[#f2d289] font-bold shrink-0">
                              {mushafProgressPct}٪
                            </span>
                          </div>
                          <progress
                            value={mushafProgressPct}
                            max={100}
                            aria-label="پێشکەفتنا خاندنا قورئانێ"
                            className="block h-1.5 w-full overflow-hidden rounded-full bg-[#020a07]/90 border border-[#d7b264]/32 shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)] [&::-webkit-progress-bar]:bg-[#020a07] [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fff7d6] [&::-webkit-progress-value]:via-[#e5b95b] [&::-webkit-progress-value]:to-[#a6711c] [&::-moz-progress-bar]:bg-[#e5b95b]"
                          />
                        </div>
                      </div>

                      {/* Left Side (RTL End): Bevelled Gold CTA + Compact Offline & Install Controls */}
                      <div className="flex items-center justify-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            igniteAndRun('mushaf-continue', () => {
                              if (hifzBookmark && onOpenSurah) {
                                onOpenSurah(hifzBookmark.surahNumber, hifzBookmark.ayahNumberInSurah);
                              } else {
                                onOpenMushafPage(lastRead.page || 1);
                              }
                            })
                          }
                          className="group inline-flex items-center gap-1.5 sm:gap-2 min-h-[42px] sm:min-h-[44px] px-4 sm:px-5 py-2 rounded-xl gold-cta border-b-[3px] border-[#8b5e16] text-xs sm:text-sm font-bold shadow-[inset_0_1px_0_rgba(255,252,235,0.72),0_10px_28px_rgba(227,182,90,0.4)] cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-transform duration-150 whitespace-nowrap shrink-0"
                        >
                          <BookOpen
                            className={`w-4 h-4 transition-transform ${
                              ignitedCard === 'mushaf-continue'
                                ? 'royal-icon-ignited'
                                : 'royal-emblem-float group-hover:scale-110'
                            }`}
                          />
                          <span>بەردەوامیا خاندنێ</span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>

                        {onOpenOfflineManager && (() => {
                          const fullMushafOk =
                            (offlineSummary?.pagesCount ?? 0) >= 604 &&
                            (offlineSummary?.wordsCount ?? 0) >= 604;
                          const fullAudioOk = (offlineSummary?.surahsAudioCount ?? 0) >= 114;
                          const isPackComplete = fullMushafOk && fullAudioOk;
                          const hasAnyOffline =
                            (offlineSummary?.pagesCount ?? 0) > 0 ||
                            (offlineSummary?.surahsAudioCount ?? 0) > 0;
                          const offlineTitle = isPackComplete
                            ? 'بێ ئینتەرنێت ئامادەیە'
                            : hasAnyOffline
                            ? `بێ ئینتەرنێت (${offlineSummary?.surahsAudioCount ?? 0}/١١٤)`
                            : 'دابەزاندنا بێ ئینتەرنێت (١ کلیک)';
                          return (
                            <button
                              type="button"
                              onClick={() => pulseActionGlow('offline-pack', onOpenOfflineManager)}
                              aria-label={offlineTitle}
                              title={offlineTitle}
                              className={`group inline-flex items-center justify-center gap-1.5 min-h-[42px] sm:min-h-[44px] min-w-[42px] sm:min-w-[44px] px-2.5 sm:px-3.5 rounded-xl border border-b-[3px] text-xs font-semibold cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-[transform,border-color] duration-150 whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_rgba(255,248,214,0.16),0_8px_20px_rgba(0,0,0,0.45)] ${
                                isPackComplete
                                  ? 'bg-emerald-500/20 border-emerald-400/50 border-b-emerald-700 text-emerald-100 hover:border-emerald-300'
                                  : 'bg-[#08221b]/90 border-[#d7b264]/45 border-b-[#695220] hover:border-[#fff3c4] text-[#fae7a5]'
                              }`}
                            >
                              {isPackComplete ? (
                                <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                              ) : (
                                <CloudDownload
                                  className={`w-4 h-4 text-[#f2d289] shrink-0 transition-transform duration-150 ${
                                    ignitedAction === 'offline-pack'
                                      ? 'royal-icon-ignited'
                                      : 'group-hover:scale-110 group-hover:text-[#fff3c4]'
                                  }`}
                                />
                              )}
                              <span className="hidden lg:inline">
                                {isPackComplete
                                  ? 'ئۆفلاین ئامادەیە'
                                  : hasAnyOffline
                                  ? `ئۆفلاین (${offlineSummary?.surahsAudioCount ?? 0}/١١٤)`
                                  : 'ئۆفلاین'}
                              </span>
                            </button>
                          );
                        })()}

                        <PWAInstallButton />
                      </div>
                    </div>
                  </div>
                </div>
              ) : activeHeroTheme === 'ramadan' ? (
                /* Ramadan Sanctuary Terrace Portal (Pixel-Aligned Night & Day Photographs + Seamless Velvet Emerald Plinth) */
                <div className="relative w-full aspect-[3/4] max-sm:min-h-[486px] sm:aspect-auto sm:h-[568px] lg:h-[612px] overflow-hidden bg-[#041611]">
                  {/* Desktop Wide Ambient Blurred Sanctuary Backdrop */}
                  <img
                    src={ramadanHeroImgSrc}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    className={`hidden sm:block pointer-events-none absolute inset-0 w-full h-full object-cover scale-105 blur-md select-none transition-opacity duration-700 ${
                      isHeroDayMode
                        ? 'brightness-[0.44] saturate-[1.08]'
                        : 'brightness-[0.34] saturate-[1.15]'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="hidden sm:block pointer-events-none absolute inset-0 bg-gradient-to-r from-[#03140f]/92 via-transparent to-[#03140f]/92"
                  />

                  {/* Crisp Pixel-Locked 3:4 Ramadan Sanctuary Frame */}
                  <div className="relative w-full h-full sm:w-auto sm:aspect-[3/4] sm:mx-auto sm:border-x sm:border-[#fae39c]/36 sm:shadow-[0_0_64px_rgba(0,0,0,0.92)] overflow-hidden">
                    {/* Base Night Ramadan Photograph */}
                    {showNightLayer && (
                      <div className="absolute inset-0 contrast-[1.03] saturate-[1.06]">
                        <img
                          src={HERO_RAMADAN_NIGHT_IMG}
                          alt={ramadanHeroAlt}
                          loading="eager"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover select-none"
                        />
                      </div>
                    )}

                    {/* Crossfaded Day Ramadan Photograph */}
                    {showDayLayer && (
                      <div
                        className="absolute inset-0 transition-opacity duration-1000 contrast-[1.02] saturate-[1.05]"
                        style={{ opacity: showNightLayer ? realisticSky.dayOpacity : 1 }}
                      >
                        <img
                          src={HERO_RAMADAN_DAY_IMG}
                          alt={showNightLayer ? '' : ramadanHeroAlt}
                          aria-hidden={showNightLayer}
                          loading="eager"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover select-none"
                        />
                      </div>
                    )}

                    {/* Soft Golden Morning Sunbeam Wash */}
                    {realisticSky.dayOpacity > 0.15 && (
                      <div
                        aria-hidden="true"
                        style={{
                          opacity: realisticSky.dayOpacity * 0.3,
                          background:
                            'linear-gradient(126deg, rgba(255,232,164,0.34) 0%, rgba(250,204,92,0.12) 34%, transparent 64%)',
                        }}
                        className="mix-blend-screen pointer-events-none absolute inset-0 transition-opacity duration-1000"
                      />
                    )}

                    {/* Atmospheric Sunrise Horizon Wash */}
                    {realisticSky.sunriseGlow > 0.02 && (
                      <div
                        aria-hidden="true"
                        style={{
                          opacity: realisticSky.sunriseGlow,
                          background:
                            'radial-gradient(ellipse 85% 48% at 18% 36%, rgba(255,214,130,0.52) 0%, rgba(251,146,60,0.28) 40%, rgba(190,108,132,0.12) 66%, transparent 88%), linear-gradient(180deg, rgba(253,186,116,0.14) 0%, rgba(251,146,60,0.16) 32%, transparent 54%)',
                        }}
                        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
                      />
                    )}

                    {/* Atmospheric Sunset Horizon Wash */}
                    {realisticSky.sunsetGlow > 0.02 && (
                      <div
                        aria-hidden="true"
                        style={{
                          opacity: realisticSky.sunsetGlow,
                          background:
                            'radial-gradient(ellipse 88% 50% at 80% 38%, rgba(255,190,92,0.56) 0%, rgba(234,88,12,0.34) 38%, rgba(153,27,76,0.16) 66%, transparent 88%), linear-gradient(180deg, rgba(234,88,12,0.16) 0%, rgba(251,146,60,0.18) 34%, transparent 56%)',
                        }}
                        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
                      />
                    )}

                    {/* Real Solar Disc Masked Into Open Upper Sky */}
                    <div
                      aria-hidden="true"
                      style={{
                        WebkitMaskImage:
                          'linear-gradient(180deg, #000 0%, #000 32%, rgba(0,0,0,0.42) 37%, transparent 41%)',
                        maskImage:
                          'linear-gradient(180deg, #000 0%, #000 32%, rgba(0,0,0,0.42) 37%, transparent 41%)',
                      }}
                      className="pointer-events-none absolute inset-0"
                    >
                      <RealisticSun
                        stage={realisticSky.stage}
                        opacity={realisticSky.sunOpacity}
                        x={realisticSky.sunX}
                        y={realisticSky.sunY}
                      />
                    </div>

                    {/* Astronomical Pinpoint Stars in Open Night Sky Arch */}
                    {realisticSky.starOpacity > 0.04 && (
                      <div
                        aria-hidden="true"
                        style={{ opacity: realisticSky.starOpacity }}
                        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
                      >
                        {[
                          { left: '34%', top: '14%', s: 1.2, c: '#dbeafe', delay: '-0.5s', dur: '5.5s', glint: false },
                          { left: '41%', top: '11%', s: 1.5, c: '#fff8e7', delay: '-1.3s', dur: '6.2s', glint: true },
                          { left: '46%', top: '26%', s: 1.1, c: '#e0f2fe', delay: '-2.4s', dur: '5.0s', glint: false },
                          { left: '58%', top: '13%', s: 1.6, c: '#fffdf5', delay: '-0.9s', dur: '6.7s', glint: true },
                          { left: '63%', top: '24%', s: 1.2, c: '#f8fafc', delay: '-2.9s', dur: '5.3s', glint: false },
                          { left: '69%', top: '17%', s: 1.4, c: '#fffbf0', delay: '-1.8s', dur: '6.0s', glint: false },
                          { left: '75%', top: '22%', s: 1.1, c: '#dbeafe', delay: '-3.2s', dur: '4.8s', glint: false },
                          { left: '55%', top: '29%', s: 1.0, c: '#fff8e7', delay: '-1.1s', dur: '5.7s', glint: false },
                        ].map((star, idx) => (
                          <span
                            key={idx}
                            style={{
                              left: star.left,
                              top: star.top,
                              width: `${star.s}px`,
                              height: `${star.s}px`,
                              backgroundColor: star.c,
                              boxShadow: star.glint
                                ? `0 0 4px ${star.c}cc, 0 0 9px rgba(219,234,254,0.35)`
                                : `0 0 2.5px ${star.c}aa`,
                              animationDelay: star.delay,
                              animationDuration: star.dur,
                            }}
                            className="hero-real-star absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center"
                          >
                            {star.glint && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="absolute w-3 h-[0.6px] bg-gradient-to-r from-transparent via-white/55 to-transparent"
                                />
                                <span
                                  aria-hidden="true"
                                  className="absolute h-3 w-[0.6px] bg-gradient-to-b from-transparent via-white/55 to-transparent"
                                />
                              </>
                            )}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Exact Astronomical Moon Phase in Open Arch Night Sky */}
                    {realisticSky.sunOpacity <= 0.02 && realisticSky.moonSkyOpacity > 0.02 && (
                      <div
                        style={{ left: '52%', top: '21%' }}
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                      >
                        <RealisticMoon
                          moon={moonPhaseInfo}
                          skyOpacity={realisticSky.moonSkyOpacity}
                          isDaytime={false}
                        />
                      </div>
                    )}

                    {/* Illuminated Brass Ramadan Fanous Lanterns + Glass Candle Glows (Fading Smoothly With Night) */}
                    {showNightLayer && (
                      <div
                        aria-hidden="true"
                        style={{
                          opacity: (1 - realisticSky.dayOpacity) * Math.max(0.28, realisticSky.lanternOpacity),
                        }}
                        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
                      >
                        {[
                          { left: '18.4%', top: '17.5%', halo: 'w-28 h-36 sm:w-36 sm:h-44', core: 'w-7 h-10 sm:w-8 sm:h-12', delay: '0s' },
                          { left: '37.0%', top: '21.3%', halo: 'w-16 h-20 sm:w-20 sm:h-24', core: 'w-4 h-6', delay: '-1.1s' },
                          { left: '86.4%', top: '21.6%', halo: 'w-16 h-20 sm:w-20 sm:h-24', core: 'w-4 h-6', delay: '-2.2s' },
                          { left: '58.0%', top: '63.0%', halo: 'w-16 h-20', core: 'w-3.5 h-5', delay: '-0.6s' },
                        ].map((lantern, idx) => (
                          <div
                            key={idx}
                            style={{ left: lantern.left, top: lantern.top }}
                            className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                          >
                            <div
                              style={{
                                animationDelay: lantern.delay,
                                background:
                                  'radial-gradient(circle, rgba(255,224,132,0.74) 0%, rgba(245,158,11,0.34) 44%, rgba(217,119,6,0.08) 68%, transparent 82%)',
                              }}
                              className={`royal-lantern-light rounded-full ${lantern.halo}`}
                            />
                            <div
                              style={{
                                animationDelay: lantern.delay,
                                background:
                                  'radial-gradient(circle, rgba(255,253,235,0.95) 0%, rgba(253,212,78,0.52) 50%, transparent 78%)',
                              }}
                              className={`royal-candle-core absolute rounded-full ${lantern.core}`}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Warm Reverent Glow Lifting the Open Gilded Quran */}
                    <div
                      aria-hidden="true"
                      style={{
                        left: '69%',
                        top: '59%',
                        background: isHeroDayMode
                          ? 'radial-gradient(ellipse, rgba(255,250,224,0.34) 0%, rgba(250,204,92,0.12) 48%, transparent 76%)'
                          : 'radial-gradient(ellipse, rgba(255,236,158,0.4) 0%, rgba(217,119,6,0.14) 48%, transparent 76%)',
                      }}
                      className="royal-emblem-pulse pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-44 sm:w-52 h-28 rounded-full"
                    />

                    {/* Serene Floating Golden Motes Rising Over the Open Mushaf */}
                    {[
                      { left: '61%', top: '52%', delay: '0s', size: 'w-1.5 h-1.5' },
                      { left: '68%', top: '47%', delay: '-1.5s', size: 'w-1.5 h-1.5' },
                      { left: '74%', top: '54%', delay: '-2.8s', size: 'w-1 h-1' },
                      { left: '25%', top: '28%', delay: '-1.0s', size: 'w-1 h-1' },
                    ].map((mote, idx) => (
                      <span
                        key={idx}
                        aria-hidden="true"
                        style={{ left: mote.left, top: mote.top, animationDelay: mote.delay }}
                        className={`royal-mote pointer-events-none absolute ${mote.size} rounded-full bg-[#fff8dc] shadow-[0_0_10px_#fae39c] ${
                          isHeroDayMode ? 'opacity-45' : 'opacity-90'
                        }`}
                      />
                    ))}

                    {/* Subtle Inner Vignette */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_30px_rgba(0,0,0,0.34)]"
                    />
                  </div>

                  {/* Soft Top Scrim for Unboxed Ramadan Crown Legibility */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#02120d]/76 via-[#02120d]/32 to-transparent z-10"
                  />

                  {/* Unboxed Centered Ramadan Crown + Sky Stage + Suhoor/Iftar Countdown */}
                  <div className="pointer-events-none absolute inset-x-0 top-3.5 flex flex-col items-center justify-center gap-0.5 z-20 px-5 text-center">
                    <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wide text-[#fff7dc] drop-shadow-[0_2px_10px_rgba(0,0,0,0.96)]">
                      <span className="h-px w-4 sm:w-8 bg-gradient-to-l from-[#fae39c]/90 to-transparent shrink-0" aria-hidden="true" />
                      <span className="truncate">{heroCrownLabel}</span>
                      <span className="h-px w-4 sm:w-8 bg-gradient-to-r from-[#fae39c]/90 to-transparent shrink-0" aria-hidden="true" />
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0 text-[10px] sm:text-[11px] font-medium text-[#f2e2b5]/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.98)]">
                      <span>{realisticSky.stageLabelKu}</span>
                      {realisticSky.sunOpacity <= 0.02 && realisticSky.moonSkyOpacity > 0.08 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{moonPhaseInfo.labelKu}</span>
                          {moonPhaseInfo.isVisible && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-num tabular-nums">
                                {Math.round(moonPhaseInfo.illumination * 100)}٪
                              </span>
                            </>
                          )}
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="text-[#fae7a5]">
                        {isRamadanActive && nextPrayerItem.key === 'Maghrib'
                          ? 'فتار (مەغرەب)'
                          : isRamadanActive && nextPrayerItem.key === 'Fajr'
                          ? 'پاشێڤ (سپێدە)'
                          : nextPrayerItem.label}{' '}
                        پشتی{' '}
                        <span className="font-mono-num tabular-nums">
                          {nextPrayerInfo.countdown.slice(0, 5)}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Unified Velvet Dark-Emerald Bottom Plinth Melting Seamlessly Over the Built-In Emerald Band */}
                  <div className="hero-3d-depth-mid absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#031510]/96 via-[#05241b]/88 to-transparent pt-7 sm:pt-9 pb-3.5 sm:pb-5 px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col min-[380px]:flex-row min-[380px]:items-end justify-between gap-2.5 sm:gap-5">
                      {/* Right Side (RTL Start): Sculpted Gold Calligraphy Title + Ramadan Suhoor/Iftar & Reading Progress */}
                      <div className="flex flex-col items-start min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <h1 className="font-amiri text-[27px] sm:text-[34px] lg:text-[38px] font-bold leading-none bg-gradient-to-b from-[#fffef2] via-[#f2ca6b] to-[#ab751c] bg-clip-text text-transparent [filter:drop-shadow(0_2px_0_rgba(64,38,4,0.92))_drop-shadow(0_6px_14px_rgba(0,0,0,0.92))]">
                            ڕەمەزانا پیرۆز
                          </h1>
                          <span className="text-[10.5px] sm:text-xs text-[#e6dfd0]/88 whitespace-nowrap font-mono-num tabular-nums">
                            {isRamadanActive
                              ? `پاشێڤ ${format12h(prayerItems[0].time)} · فتار ${format12h(prayerItems[3].time)}`
                              : '٦٠٤ پەڕە · خەتما قورئانێ'}
                          </span>
                        </div>

                        <div className="w-full max-w-sm space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[10.5px] sm:text-[11px] text-[#fae7a5] font-medium">
                            <span className="truncate">{currentReadingInfo.label}</span>
                            <span className="font-mono-num tabular-nums text-[#f2d289] font-bold shrink-0">
                              {mushafProgressPct}٪
                            </span>
                          </div>
                          <progress
                            value={mushafProgressPct}
                            max={100}
                            aria-label="پێشکەفتنا خاندنا قورئانێ"
                            className="block h-1.5 w-full overflow-hidden rounded-full bg-[#020a07]/90 border border-[#d7b264]/32 shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)] [&::-webkit-progress-bar]:bg-[#020a07] [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fff7d6] [&::-webkit-progress-value]:via-[#e5b95b] [&::-webkit-progress-value]:to-[#a6711c] [&::-moz-progress-bar]:bg-[#e5b95b]"
                          />
                        </div>
                      </div>

                      {/* Left Side (RTL End): Bevelled Gold CTA + Compact Offline & Install Controls */}
                      <div className="flex items-center justify-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            igniteAndRun('mushaf-continue', () => {
                              if (hifzBookmark && onOpenSurah) {
                                onOpenSurah(hifzBookmark.surahNumber, hifzBookmark.ayahNumberInSurah);
                              } else {
                                onOpenMushafPage(lastRead.page || 1);
                              }
                            })
                          }
                          className="group inline-flex items-center gap-1.5 sm:gap-2 min-h-[42px] sm:min-h-[44px] px-4 sm:px-5 py-2 rounded-xl gold-cta border-b-[3px] border-[#8b5e16] text-xs sm:text-sm font-bold shadow-[inset_0_1px_0_rgba(255,252,235,0.72),0_10px_28px_rgba(227,182,90,0.4)] cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-transform duration-150 whitespace-nowrap shrink-0"
                        >
                          <BookOpen
                            className={`w-4 h-4 transition-transform ${
                              ignitedCard === 'mushaf-continue'
                                ? 'royal-icon-ignited'
                                : 'royal-emblem-float group-hover:scale-110'
                            }`}
                          />
                          <span>بەردەوامیا خاندنێ</span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>

                        {onOpenOfflineManager && (() => {
                          const fullMushafOk =
                            (offlineSummary?.pagesCount ?? 0) >= 604 &&
                            (offlineSummary?.wordsCount ?? 0) >= 604;
                          const fullAudioOk = (offlineSummary?.surahsAudioCount ?? 0) >= 114;
                          const isPackComplete = fullMushafOk && fullAudioOk;
                          const hasAnyOffline =
                            (offlineSummary?.pagesCount ?? 0) > 0 ||
                            (offlineSummary?.surahsAudioCount ?? 0) > 0;
                          const offlineTitle = isPackComplete
                            ? 'بێ ئینتەرنێت ئامادەیە'
                            : hasAnyOffline
                            ? `بێ ئینتەرنێت (${offlineSummary?.surahsAudioCount ?? 0}/١١٤)`
                            : 'دابەزاندنا بێ ئینتەرنێت (١ کلیک)';
                          return (
                            <button
                              type="button"
                              onClick={() => pulseActionGlow('offline-pack', onOpenOfflineManager)}
                              aria-label={offlineTitle}
                              title={offlineTitle}
                              className={`group inline-flex items-center justify-center gap-1.5 min-h-[42px] sm:min-h-[44px] min-w-[42px] sm:min-w-[44px] px-2.5 sm:px-3.5 rounded-xl border border-b-[3px] text-xs font-semibold cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-[transform,border-color] duration-150 whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_rgba(255,248,214,0.16),0_8px_20px_rgba(0,0,0,0.45)] ${
                                isPackComplete
                                  ? 'bg-emerald-500/20 border-emerald-400/50 border-b-emerald-700 text-emerald-100 hover:border-emerald-300'
                                  : 'bg-[#08221b]/90 border-[#d7b264]/45 border-b-[#695220] hover:border-[#fff3c4] text-[#fae7a5]'
                              }`}
                            >
                              {isPackComplete ? (
                                <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                              ) : (
                                <CloudDownload
                                  className={`w-4 h-4 text-[#f2d289] shrink-0 transition-transform duration-150 ${
                                    ignitedAction === 'offline-pack'
                                      ? 'royal-icon-ignited'
                                      : 'group-hover:scale-110 group-hover:text-[#fff3c4]'
                                  }`}
                                />
                              )}
                              <span className="hidden lg:inline">
                                {isPackComplete
                                  ? 'ئۆفلاین ئامادەیە'
                                  : hasAnyOffline
                                  ? `ئۆفلاین (${offlineSummary?.surahsAudioCount ?? 0}/١١٤)`
                                  : 'ئۆفلاین'}
                              </span>
                            </button>
                          );
                        })()}

                        <PWAInstallButton />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Seasonal Eid Clean 3:4 Emerald Marble Mihrab With External Plinth */
                <>
                  <SeasonalMihrabHero
                    theme={activeHeroTheme}
                    realisticSky={realisticSky}
                    moonPhaseInfo={moonPhaseInfo}
                    crownLabel={heroCrownLabel}
                    alt={heroAlt}
                  />

                  <div
                    className="hero-3d-depth-mid relative z-20 px-4 sm:px-6 lg:px-8 py-4 sm:py-4.5 border-t transition-colors duration-500 border-[#ffe599]/52 shadow-[inset_0_1px_0_rgba(255,250,224,0.22),0_-8px_24px_rgba(0,0,0,0.55)]"
                    style={{
                      backgroundImage:
                        'radial-gradient(ellipse at 20% 0%, rgba(250,224,140,0.2) 0%, transparent 52%), radial-gradient(ellipse at 82% 100%, rgba(52,211,153,0.14) 0%, transparent 55%), linear-gradient(125deg, #132c1d 0%, #0a1b12 45%, #163221 76%, #07140d 100%)',
                    }}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 1000 100"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 w-full h-full opacity-22"
                      fill="none"
                    >
                      <path d="M-20 85 Q180 20 390 55 T790 22 T1040 60" stroke="#7fd1b9" strokeWidth="1" strokeOpacity="0.45" />
                      <path d="M60 110 Q280 50 510 78 T920 18" stroke="#fae7a5" strokeWidth="0.7" strokeOpacity="0.35" />
                      <path d="M-10 22 Q240 68 460 16 T880 80" stroke="#52b69a" strokeWidth="0.8" strokeOpacity="0.28" />
                    </svg>

                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 sm:gap-5">
                      <div className="flex flex-col items-center sm:items-start text-center sm:text-start min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-baseline justify-center sm:justify-start gap-x-2.5 gap-y-0.5">
                          <h1 className="font-amiri text-[30px] sm:text-[34px] lg:text-[38px] font-bold leading-none bg-gradient-to-b from-[#fffbe8] via-[#f0c768] to-[#9e6c1a] bg-clip-text text-transparent [filter:drop-shadow(0_2px_0_rgba(74,44,6,0.95))_drop-shadow(0_6px_14px_rgba(0,0,0,0.9))]">
                            قورئانا پیرۆز
                          </h1>
                          <span className="text-[11px] sm:text-xs text-[#e6dfd0]/85 whitespace-nowrap">
                            ٦٠٤ پەڕە · تەجوید · تەفسیرا بادینی
                          </span>
                        </div>

                        <div className="w-full max-w-sm space-y-1">
                          <div className="flex items-center justify-between gap-3 text-[11px] text-[#fae7a5] font-medium">
                            <span className="truncate">{currentReadingInfo.label}</span>
                            <span className="font-mono-num tabular-nums text-[#f2d289] font-bold shrink-0">
                              {mushafProgressPct}٪
                            </span>
                          </div>
                          <progress
                            value={mushafProgressPct}
                            max={100}
                            aria-label="پێشکەفتنا خاندنا قورئانێ"
                            className="block h-1.5 w-full overflow-hidden rounded-full bg-[#020a07] border border-[#d7b264]/30 shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)] [&::-webkit-progress-bar]:bg-[#020a07] [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fff7d6] [&::-webkit-progress-value]:via-[#e5b95b] [&::-webkit-progress-value]:to-[#a6711c] [&::-moz-progress-bar]:bg-[#e5b95b]"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            igniteAndRun('mushaf-continue', () => {
                              if (hifzBookmark && onOpenSurah) {
                                onOpenSurah(hifzBookmark.surahNumber, hifzBookmark.ayahNumberInSurah);
                              } else {
                                onOpenMushafPage(lastRead.page || 1);
                              }
                            })
                          }
                          className="group inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl gold-cta border-b-[3px] border-[#8b5e16] text-xs sm:text-sm font-bold shadow-[inset_0_1px_0_rgba(255,252,235,0.72),0_10px_28px_rgba(227,182,90,0.4)] cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-transform duration-150 whitespace-nowrap shrink-0"
                        >
                          <BookOpen
                            className={`w-4 h-4 transition-transform ${
                              ignitedCard === 'mushaf-continue'
                                ? 'royal-icon-ignited'
                                : 'royal-emblem-float group-hover:scale-110'
                            }`}
                          />
                          <span>بەردەوامیا خاندنێ</span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>

                        {onOpenOfflineManager && (() => {
                          const fullMushafOk =
                            (offlineSummary?.pagesCount ?? 0) >= 604 &&
                            (offlineSummary?.wordsCount ?? 0) >= 604;
                          const fullAudioOk = (offlineSummary?.surahsAudioCount ?? 0) >= 114;
                          const isPackComplete = fullMushafOk && fullAudioOk;
                          const hasAnyOffline =
                            (offlineSummary?.pagesCount ?? 0) > 0 ||
                            (offlineSummary?.surahsAudioCount ?? 0) > 0;
                          const offlineTitle = isPackComplete
                            ? 'بێ ئینتەرنێت ئامادەیە'
                            : hasAnyOffline
                            ? `بێ ئینتەرنێت (${offlineSummary?.surahsAudioCount ?? 0}/١١٤)`
                            : 'دابەزاندنا بێ ئینتەرنێت (١ کلیک)';
                          return (
                            <button
                              type="button"
                              onClick={() => pulseActionGlow('offline-pack', onOpenOfflineManager)}
                              aria-label={offlineTitle}
                              title={offlineTitle}
                              className={`group inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 sm:px-3.5 rounded-xl border border-b-[3px] text-xs font-semibold cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-[transform,border-color] duration-150 whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_rgba(255,248,214,0.16),0_8px_20px_rgba(0,0,0,0.45)] ${
                                isPackComplete
                                  ? 'bg-emerald-500/20 border-emerald-400/50 border-b-emerald-700 text-emerald-100 hover:border-emerald-300'
                                  : 'bg-[#08221b]/95 border-[#d7b264]/45 border-b-[#695220] hover:border-[#fff3c4] text-[#fae7a5]'
                              }`}
                            >
                              {isPackComplete ? (
                                <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                              ) : (
                                <CloudDownload
                                  className={`w-4 h-4 text-[#f2d289] shrink-0 transition-transform duration-150 ${
                                    ignitedAction === 'offline-pack'
                                      ? 'royal-icon-ignited'
                                      : 'group-hover:scale-110 group-hover:text-[#fff3c4]'
                                  }`}
                                />
                              )}
                              <span className="sm:hidden lg:inline">
                                {isPackComplete
                                  ? 'ئۆفلاین ئامادەیە'
                                  : hasAnyOffline
                                  ? `ئۆفلاین (${offlineSummary?.surahsAudioCount ?? 0}/١١٤)`
                                  : 'ئۆفلاین'}
                              </span>
                            </button>
                          );
                        })()}

                        <PWAInstallButton />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>

        {/* Dedicated iPhone / iPad Add to Home Screen Card (Auto-Hidden When Installed or Non-iOS) */}
        <PWAInstallButton variant="ios-card" />

        {/* 2. Friday-Only Smart Surah Al-Kahf Smoked Jade Ribbon */}
        {isFriday && (
          <section className="emerald-card-featured rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#f8f4eb]">
              <div className="w-10 h-10 rounded-xl bg-[#09241c]/90 border border-[#fae39c]/42 shadow-[inset_0_1px_0_rgba(255,248,214,0.24)] flex items-center justify-center shrink-0">
                <MinaretIcon className="w-4.5 h-4.5 text-[#fae7a5]" />
              </div>
              <span className="font-semibold">ئەڤرۆ ئەینی یە، سورەتا الکهف ژبیر نەکە</span>
            </div>
            <button
              type="button"
              onClick={() =>
                igniteAndRun('kahf-btn', () =>
                  onOpenSurah ? onOpenSurah(18, 1) : onOpenMushafPage(293)
                )
              }
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-1.5 rounded-xl gold-cta text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] transition-transform duration-150"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>بخوینە</span>
            </button>
          </section>
        )}

        {/* 3. Dynamic 4-Phase Sky Mosque & Celestial Arc Prayer Times Card */}
        <section className="relative rounded-[24px] overflow-hidden border border-[#fae39c]/42 ring-1 ring-[#fff8dc]/10 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,248,214,0.22)] bg-[#04120e]">
          {/* Crystal-Clear Continuous Astronomical Sky Horizon Artwork */}
          <div ref={prayerSceneWrapRef} className="relative aspect-[16/9] sm:aspect-auto sm:h-[268px] lg:h-[312px] w-full overflow-hidden">
            <div className="relative w-full h-full sm:absolute sm:inset-x-0 sm:top-[-12%] sm:aspect-[1376/768]">
              <KurdistanPrayerScene
                timings={adjustedTimings}
                now={now}
                skyPhase={skyPhase}
                alt={SKY_PHASE_META[skyPhase].alt}
              />
            </div>

            {/* Soft Top Scrim for Unboxed Sky Label Readability */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#04120e]/64 via-[#04120e]/22 to-transparent z-10"
            />

            {/* Clean Unboxed Sky Observatory Telemetry (Top Start) */}
            <div className="pointer-events-none absolute top-3 start-4 sm:top-3.5 sm:start-5 z-10 flex items-center gap-1.5 text-[11px] font-semibold text-[#fff5d6]/95 [text-shadow:0_1px_8px_rgba(0,0,0,0.88)]">
              <span>{realisticSky.stageLabelKu}</span>
              {realisticSky.sunOpacity <= 0.02 && realisticSky.moonSkyOpacity > 0.08 && moonPhaseInfo.isVisible && (
                <>
                  <span aria-hidden="true" className="opacity-55">·</span>
                  <span className="text-[#e0f2fe]/95">
                    {moonPhaseInfo.labelKu} {Math.round(moonPhaseInfo.illumination * 100)}٪
                  </span>
                </>
              )}
            </div>

            {/* Whisper-Soft Bottom Horizon Seam Melting Into Emerald Prayer Deck */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#04120e] via-[#04120e]/74 to-transparent z-10"
            />

            {/* Integrated Borderless Celestial Horizon Progress Indicator (Lower End Corner) */}
            <div
              dir="ltr"
              aria-label={`دەمێ نها: ${realisticSky.stageLabelKu}`}
              className="pointer-events-none absolute bottom-2.5 end-3.5 sm:bottom-3 sm:end-5 z-10 flex flex-col items-center gap-0.5 px-1.5 py-1 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
            >
              <svg viewBox="0 0 96 44" className="w-[88px] sm:w-[104px] h-[34px] sm:h-[38px] overflow-visible">
                <line
                  x1="4"
                  y1="38"
                  x2="92"
                  y2="38"
                  stroke="#fae39c"
                  strokeOpacity="0.3"
                  strokeWidth="1"
                />
                <path
                  d="M 6 38 A 42 32 0 0 1 90 38"
                  fill="none"
                  stroke="#fae39c"
                  strokeOpacity="0.32"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                {skyArc.progress > 0.004 && (
                  <path
                    d={`M 6 38 A 42 32 0 0 1 ${skyArcCx.toFixed(1)} ${skyArcCy.toFixed(1)}`}
                    fill="none"
                    stroke={realisticSky.sunOpacity > 0.02 ? '#f6d475' : '#bae6fd'}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
                <circle cx="6" cy="38" r="1.7" fill="#fae39c" fillOpacity="0.6" />
                <circle cx="90" cy="38" r="1.7" fill="#fae39c" fillOpacity="0.6" />
                <text
                  x="48"
                  y="32"
                  textAnchor="middle"
                  fill={realisticSky.sunOpacity > 0.02 ? '#fae7a5' : '#bae6fd'}
                  fillOpacity="0.9"
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {realisticSky.sunOpacity > 0.02 ? 'ڕۆژ' : 'شەڤ'}
                </text>
                <circle
                  cx={skyArcCx}
                  cy={skyArcCy}
                  r="5.6"
                  fill={realisticSky.sunOpacity > 0.02 ? '#facc15' : '#e0f2fe'}
                  fillOpacity="0.3"
                />
                <circle
                  cx={skyArcCx}
                  cy={skyArcCy}
                  r="3"
                  fill={realisticSky.sunOpacity > 0.02 ? '#fff4bd' : '#f0f9ff'}
                  stroke={realisticSky.sunOpacity > 0.02 ? '#d97706' : '#38bdf8'}
                  strokeWidth="0.9"
                />
              </svg>
              <div className="flex items-center justify-between w-full text-[9px] font-bold leading-none px-0.5 gap-2 whitespace-nowrap">
                <span className={realisticSky.sunOpacity > 0.02 ? 'text-[#fae7a5]/95' : 'text-[#e9c87a]/95'}>
                  {realisticSky.sunOpacity > 0.02 ? 'ڕۆژهەڵات' : 'مەغرەب'}
                </span>
                <span className={realisticSky.sunOpacity > 0.02 ? 'text-[#e9c87a]/95' : 'text-[#bae6fd]/95'}>
                  {realisticSky.sunOpacity > 0.02 ? 'مەغرەب' : 'ڕۆژهەڵات'}
                </span>
              </div>
            </div>
          </div>

          {/* Sleek Prayer Header & 5-Prayer Tactile Grid Deck */}
          <div className="px-3.5 sm:px-5 pt-2 pb-4 sm:pb-5 bg-gradient-to-b from-[#04120e] via-[#061813] to-[#030e0b] space-y-3">
            {/* Carved Gold Hairline Horizon Divider */}
            <div className="flex items-center justify-center gap-2.5 w-full max-w-xs mx-auto" aria-hidden="true">
              <span className="h-px flex-1 bg-gradient-to-l from-[#f2d289]/65 via-[#d7b264]/25 to-transparent" />
              <svg className="w-3 h-3 text-[#fae39c]" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 0L9.9 6.1L16 8L9.9 9.9L8 16L6.1 9.9L0 8L6.1 6.1Z" />
              </svg>
              <span className="h-px flex-1 bg-gradient-to-r from-[#f2d289]/65 via-[#d7b264]/25 to-transparent" />
            </div>

            {/* Header Row: Title + City Selector + Prominent Next Prayer Countdown CTA */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="royal-octagram-seal relative w-12 h-12 rounded-full shadow-[0_8px_18px_rgba(0,0,0,0.68)] flex items-center justify-center shrink-0">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 48 48"
                    fill="none"
                    className="royal-octagram-frame pointer-events-none absolute inset-0 w-full h-full opacity-96 text-[#f8e8b8]"
                  >
                    <rect
                      x="9"
                      y="9"
                      width="30"
                      height="30"
                      rx="2.5"
                      stroke="currentColor"
                      strokeWidth="1.25"
                      fill="rgba(12, 54, 43, 0.8)"
                    />
                    <rect
                      x="9"
                      y="9"
                      width="30"
                      height="30"
                      rx="2.5"
                      transform="rotate(45 24 24)"
                      stroke="#fff9e2"
                      strokeOpacity="0.92"
                      strokeWidth="1.1"
                      fill="rgba(22, 82, 66, 0.66)"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r="16"
                      stroke="currentColor"
                      strokeOpacity="0.48"
                      strokeWidth="0.7"
                    />
                  </svg>
                  <div className="relative z-10 flex items-center justify-center">
                    <SectionEmblem id="prayer" sizeClassName="w-6 h-6 sm:w-7 sm:h-7" />
                  </div>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="text-sm sm:text-base font-bold text-[#fae7a5]">دەمێن بانگان ·</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setGpsError(null);
                        setCityPickerOpen(true);
                      }}
                      className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[38px] px-3 py-1 rounded-lg bg-[#082019] border border-[#d7b264]/45 hover:border-[#fae7a5] text-xs font-bold text-[#fff3c4] cursor-pointer transition-colors"
                    >
                      <MapPin className="w-3 h-3 text-[#f5d27b]" />
                      <span>
                        {selectedCity.nameKu === 'جهێ من (GPS)'
                          ? 'دیارکرنا جهی...'
                          : selectedCity.nameKu}
                      </span>
                      <ChevronDown className="w-3 h-3 text-[#f2d289]" />
                    </button>
                  </div>
                  <p className="text-[11px] text-[#c9c3b6] mt-0.5">بۆ قیبلە و زەنگێ بانگان لێبدە</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => igniteAndNavigate('prayer-cta', 'prayer')}
                className="inline-flex items-center gap-2.5 min-h-[46px] px-4 py-1.5 rounded-xl gold-cta border-b-[3px] border-[#8b5e16] text-xs sm:text-sm font-bold shadow-[inset_0_1px_0_rgba(255,252,235,0.68),0_8px_22px_rgba(227,182,90,0.34)] cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-transform duration-150 shrink-0"
              >
                <span className="text-xs sm:text-sm">{nextPrayerInfo.label}</span>
                <LiveCountdown
                  targetTime={nextPrayerInfo.time}
                  onRollover={handlePrayerRollover}
                  className="font-mono-num text-sm sm:text-base font-extrabold tracking-tight tabular-nums"
                />
              </button>
            </div>

            {/* Mobile-Spacious Layout: Featured Active Prayer + 4 Breathing Tiles; Desktop: 5 Columns */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(() => {
                const isNextFajr = isRamadanActive && nextPrayerItem.key === 'Fajr';
                const isNextMaghrib = isRamadanActive && nextPrayerItem.key === 'Maghrib';
                return (
                  <button
                    type="button"
                    onClick={() => igniteAndNavigate(`prayer-${nextPrayerItem.key}`, 'prayer')}
                    data-ignited={ignitedCard === `prayer-${nextPrayerItem.key}` ? 'true' : undefined}
                    className="royal-medallion-btn col-span-2 sm:col-span-1 py-2.5 px-3 rounded-[14px] bg-gradient-to-b from-[#d7b264]/38 to-[#7a5b21]/24 border border-[#fae39c] ring-1 ring-inset ring-[#fff8dc]/25 text-[#fff4c7] shadow-[0_0_24px_rgba(242,210,137,0.32)] flex sm:flex-col items-center justify-between sm:justify-center text-start sm:text-center min-h-[60px] cursor-pointer active:scale-95 transition-transform duration-150 gap-1"
                  >
                    <div className="flex sm:flex-col items-center gap-2 sm:gap-1">
                      <PrayerIcon
                        prayer={nextPrayerItem.key as PrayerIconKey}
                        active
                        className="w-5 h-5 sm:w-6 sm:h-6 shrink-0"
                      />
                      <div className="flex flex-col items-start sm:items-center">
                        <span className="text-xs sm:text-sm font-bold leading-tight">{nextPrayerItem.label}</span>
                        {isNextFajr ? (
                          <span className="text-[10px] font-semibold text-[#ffe89e] tabular-nums leading-tight mt-0.5">
                            ئیمساک {format12h(shiftTimeHHMM(nextPrayerItem.time, -10))}
                          </span>
                        ) : isNextMaghrib ? (
                          <span className="text-[10px] font-semibold text-[#ffe89e] leading-tight mt-0.5">
                            فتار
                          </span>
                        ) : (
                          <span className="text-[10px] text-[#fae7a5]/85 sm:hidden leading-tight">نڤێژا بهێت</span>
                        )}
                      </div>
                    </div>
                    <p className="font-mono-num text-xs sm:text-sm font-bold mt-0 sm:mt-0.5 tabular-nums" dir="ltr">
                      {format12h(nextPrayerItem.time)}
                    </p>
                  </button>
                );
              })()}

              {otherPrayerItems.map((p) => {
                const isRamadanFajr = isRamadanActive && p.key === 'Fajr';
                const isRamadanMaghrib = isRamadanActive && p.key === 'Maghrib';
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => igniteAndNavigate(`prayer-${p.key}`, 'prayer')}
                    data-ignited={ignitedCard === `prayer-${p.key}` ? 'true' : undefined}
                    className={`royal-medallion-btn py-2.5 px-3 rounded-[14px] border flex sm:flex-col items-center justify-between sm:justify-center text-start sm:text-center min-h-[60px] cursor-pointer active:scale-95 transition-[transform,border-color] duration-150 gap-1 ${
                      isRamadanFajr || isRamadanMaghrib
                        ? 'bg-[#0e261e]/95 border-[#f2d289]/55 text-[#fff4ce] hover:border-[#fae39c]'
                        : 'bg-[#081915]/92 border-[#d7b264]/24 hover:border-[#fae39c]/70 text-[#f5f1e8]'
                    }`}
                  >
                    <div className="flex sm:flex-col items-center gap-1.5 sm:gap-1 min-w-0">
                      <PrayerIcon
                        prayer={p.key as PrayerIconKey}
                        active={isRamadanFajr || isRamadanMaghrib}
                        className="w-4 h-4 sm:w-5 sm:h-5 shrink-0"
                      />
                      <div className="flex flex-col items-start sm:items-center min-w-0">
                        <p className="text-xs font-bold leading-tight">{p.label}</p>
                        {isRamadanFajr && (
                          <span className="text-[9px] font-semibold text-[#fae39c] leading-tight mt-0.5 tabular-nums">
                            ئیمساک {format12h(shiftTimeHHMM(p.time, -10))}
                          </span>
                        )}
                        {isRamadanMaghrib && (
                          <span className="text-[9px] font-semibold text-[#fae39c] leading-tight mt-0.5">
                            فتار
                          </span>
                        )}
                      </div>
                    </div>
                    <p
                      className={`font-mono-num text-[11px] sm:text-xs sm:mt-0.5 tabular-nums shrink-0 ${
                        isRamadanFajr || isRamadanMaghrib ? 'text-[#fae7a5]' : 'text-[#c6bfb2]'
                      }`}
                      dir="ltr"
                    >
                      {format12h(p.time)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Compact Smoked Forest-Jade Daily Ayah & Zikr Tablet (Calm, Clutter-Free) */}
        <section className="emerald-card-featured relative rounded-[22px] overflow-hidden px-4 sm:px-5 py-3.5 sm:py-4 space-y-2.5">
          {/* Whisper-Soft Ambient Gold Crown Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 top-0 h-24 rounded-full opacity-75"
            style={{
              background:
                'radial-gradient(ellipse 75% 80% at 50% 0%, rgba(250,224,140,0.12) 0%, transparent 74%)',
            }}
          />

          {/* Compact Top Strip: Bespoke Emblem Switcher + Quiet Reference Meta */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center p-0.5 rounded-xl bg-[#04120e]/88 border border-[#d7b264]/28 gap-1">
              <button
                type="button"
                onClick={() =>
                  pulseActionGlow('tab-ayah', () => {
                    stopZikrAudio();
                    setDailyMode('ayah');
                  })
                }
                className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 sm:px-3 py-1 rounded-[10px] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  dailyMode === 'ayah'
                    ? 'gold-cta shadow-[0_2px_8px_rgba(242,210,137,0.28)]'
                    : 'text-[#d8e3dc]/85 hover:text-[#fff8df]'
                }`}
              >
                <SectionEmblem
                  id="quran"
                  ignited={dailyMode === 'ayah'}
                  sizeClassName="w-4.5 h-4.5"
                />
                <span>ئایەتا ڕۆژانە</span>
              </button>

              <button
                type="button"
                onClick={() => pulseActionGlow('tab-zikr', () => setDailyMode('zikr'))}
                className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 sm:px-3 py-1 rounded-[10px] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  dailyMode === 'zikr'
                    ? 'gold-cta shadow-[0_2px_8px_rgba(242,210,137,0.28)]'
                    : 'text-[#d8e3dc]/85 hover:text-[#fff8df]'
                }`}
              >
                <SectionEmblem
                  id="adhkar"
                  ignited={dailyMode === 'zikr'}
                  sizeClassName="w-4.5 h-4.5"
                />
                <span>زکرێ ڕۆژانە</span>
              </button>
            </div>

            {dailyMode === 'ayah' ? (
              <div className="flex items-center gap-2 text-[11px] font-medium text-[#e6c984]/90">
                <button
                  type="button"
                  onClick={() =>
                    igniteAndRun('daily-mushaf-link', () =>
                      onOpenSurah ? onOpenSurah(quote.surah, quote.ayah) : onOpenMushafPage(1)
                    )
                  }
                  className="hover:text-[#fff4ce] underline decoration-[#d7b264]/45 underline-offset-4 cursor-pointer transition-colors"
                >
                  {quote.refKu}
                </button>
                <span aria-hidden="true" className="opacity-45">·</span>
                <span className="font-mono-num tabular-nums text-[#cfc7b4]/75">
                  {quoteIdx + 1}/{DAILY_AYAH_QUOTES.length}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-[11px] font-medium text-[#e6c984]/90">
                <span className="truncate max-w-[160px] sm:max-w-none">{dailyZikr.titleKu}</span>
                <span aria-hidden="true" className="opacity-45">·</span>
                <span className="font-mono-num tabular-nums text-[#cfc7b4]/75">
                  {zikrIdx + 1}/{DAILY_ZIKR_QUOTES.length}
                </span>
              </div>
            )}
          </div>

          {/* Focused Arabic Manuscript Text & Concise Badini Meaning */}
          {dailyMode === 'ayah' ? (
            <div className="relative z-10 text-center space-y-1.5 py-0.5">
              <p
                dir="rtl"
                className="font-quran text-xl sm:text-[25px] text-[#fff8e2] leading-[1.9] drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]"
              >
                {quote.arabic}
              </p>
              <p className="text-xs sm:text-[13px] text-[#d6ded6] leading-relaxed max-w-2xl mx-auto">
                {quote.badini}
              </p>
            </div>
          ) : (
            <div className="relative z-10 text-center space-y-1.5 py-0.5">
              <p
                dir="rtl"
                className="font-quran text-lg sm:text-[23px] text-[#fff8e2] leading-[1.85] drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]"
              >
                {dailyZikr.arabic}
              </p>
              <p className="text-xs sm:text-[13px] text-[#d6ded6] leading-relaxed max-w-2xl mx-auto">
                {dailyZikr.badini}
              </p>
            </div>
          )}

          {/* Slim Unified Footer Strip: Quiet Context + Compact Beveled Controls */}
          <div className="relative z-10 flex items-center justify-between gap-2 pt-2 border-t border-[#d7b264]/16">
            {dailyMode === 'ayah' ? (
              <button
                type="button"
                onClick={() =>
                  igniteAndRun('daily-mushaf-link', () =>
                    onOpenSurah ? onOpenSurah(quote.surah, quote.ayah) : onOpenMushafPage(1)
                  )
                }
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#e9cb82]/85 hover:text-[#fff3c4] cursor-pointer transition-colors truncate"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">ڤەکرن د موسحەفێ دا</span>
              </button>
            ) : (
              <p className="text-[11px] text-[#cfc7b4]/85 truncate">
                {dailyZikr.virtueKu}{' '}
                <span className="text-[#e9cb82]/80">· {dailyZikr.reciterKu}</span>
              </p>
            )}

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => pulseActionGlow('auto', () => setAutoRotate((prev) => !prev))}
                aria-label={
                  autoRotate
                    ? 'گوهۆڕینا ئۆتۆ چالاکە — لێبدە بۆ ڕاگرتنێ'
                    : 'گوهۆڕینا ئۆتۆ ڕاگرتیە — لێبدە بۆ دەستپێکرنێ'
                }
                title={
                  autoRotate
                    ? 'گوهۆڕینا ئۆتۆ چالاکە — لێبدە بۆ ڕاگرتنێ'
                    : 'گوهۆڕینا ئۆتۆ ڕاگرتیە — لێبدە بۆ دەستپێکرنێ'
                }
                className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer active:scale-95 transition-[transform,border-color] duration-150 ${
                  autoRotate
                    ? 'bg-[#12392d] border-[#fae39c]/55 text-[#fae7a5]'
                    : 'bg-[#071a14]/90 border-[#d7b264]/24 text-[#b7c2b9] hover:border-[#fae39c]/55 hover:text-[#fff4ce]'
                }`}
              >
                {autoRotate ? (
                  <Pause className={`w-3.5 h-3.5 ${ignitedAction === 'auto' ? 'royal-icon-ignited' : ''}`} />
                ) : (
                  <Play className={`w-3.5 h-3.5 ${ignitedAction === 'auto' ? 'royal-icon-ignited' : ''}`} />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  pulseActionGlow('next', () => {
                    if (dailyMode === 'ayah') {
                      stopZikrAudio();
                      setQuoteIdx((i) => (i + 1) % DAILY_AYAH_QUOTES.length);
                    } else {
                      stopZikrAudio();
                      setZikrIdx((i) => (i + 1) % DAILY_ZIKR_QUOTES.length);
                    }
                  })
                }
                aria-label="بهێت"
                title="بهێت"
                className="w-9 h-9 rounded-xl bg-[#071a14]/90 border border-[#d7b264]/28 hover:border-[#fae39c]/65 text-[#fae7a5] flex items-center justify-center cursor-pointer active:scale-95 transition-[transform,border-color] duration-150"
              >
                <SkipForward className={`w-3.5 h-3.5 ${ignitedAction === 'next' ? 'royal-icon-ignited' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => pulseActionGlow('copy', handleCopyQuote)}
                aria-label={copiedQuote ? 'کۆپی بوو' : 'کۆپیکرن'}
                title={copiedQuote ? 'کۆپی بوو' : 'کۆپیکرن'}
                className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer active:scale-95 transition-[transform,border-color] duration-150 ${
                  copiedQuote
                    ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200'
                    : 'bg-[#071a14]/90 border-[#d7b264]/28 hover:border-[#fae39c]/65 text-[#fae7a5]'
                }`}
              >
                {copiedQuote ? (
                  <Check className="w-3.5 h-3.5 royal-icon-ignited" />
                ) : (
                  <Copy className={`w-3.5 h-3.5 ${ignitedAction === 'copy' ? 'royal-icon-ignited' : ''}`} />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  pulseActionGlow('listen', () => {
                    if (dailyMode === 'ayah') {
                      stopZikrAudio();
                      onPlayGlobalAyah(
                        quote.globalNumber,
                        quote.surah,
                        quote.ayah,
                        quote.arabic,
                        quote.badini
                      );
                    } else {
                      handleToggleZikrAudio(dailyZikr.audioUrl);
                    }
                  })
                }
                title="گوهلێبوون"
                className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-bold cursor-pointer active:scale-95 transition-transform duration-150 whitespace-nowrap shrink-0 ${
                  dailyMode === 'zikr' && zikrPlaying
                    ? 'gold-cta border-[#fae39c]/80'
                    : 'bg-[#12392d] border-[#fae39c]/48 hover:border-[#fff3c4] text-[#fff3c4]'
                }`}
              >
                {dailyMode === 'zikr' && zikrPlaying ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Volume2 className={`w-3.5 h-3.5 ${ignitedAction === 'listen' ? 'royal-icon-ignited' : ''}`} />
                )}
                <span>{dailyMode === 'zikr' && zikrPlaying ? 'ڕاگرتن' : 'گوهلێبوون'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* 5. Three Curated Smoked Forest-Jade Glass Section Groups (16 Cards Preserved Exact) */}
        <div className="perf-defer-section space-y-7 pt-2">
          {sectionGroups.map((group) => (
            <section key={group.id} className="space-y-3.5">
              {/* Architectural Section Heading with Faceted Octagram & Champagne Hairline */}
              <div className="flex items-center gap-2.5 px-1">
                <div className="w-6 h-6 rounded-lg bg-[#0b271f]/90 border border-[#fae39c]/38 flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,248,214,0.22),0_4px_12px_rgba(0,0,0,0.45)]">
                  <svg
                    aria-hidden="true"
                    className="w-3.5 h-3.5 text-[#fae39c]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <rect x="5" y="5" width="14" height="14" />
                    <rect x="5" y="5" width="14" height="14" transform="rotate(45 12 12)" />
                    <circle cx="12" cy="12" r="2.2" fill="currentColor" />
                  </svg>
                </div>
                <h2 className="font-amiri text-[20px] sm:text-[23px] font-bold bg-gradient-to-b from-[#fffaf0] via-[#f4d78b] to-[#d49f3e] bg-clip-text text-transparent whitespace-nowrap">
                  {group.heading}
                </h2>
                <div
                  aria-hidden="true"
                  className="h-px flex-1 bg-gradient-to-l from-transparent via-[#e8c16d]/48 to-[#e8c16d]/16"
                />
                <span className="text-[11px] font-mono-num tabular-nums text-[#e6c984]/78 shrink-0">
                  {group.cards.length} بەش
                </span>
                <span aria-hidden="true" className="w-1.5 h-1.5 rotate-45 bg-[#fae39c]/65 shrink-0" />
              </div>

              <div className={group.gridClass}>
                {group.cards.map((card) => {
                  const isIgnited = ignitedCard === card.id;

                  if (card.featuredWide) {
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => igniteAndNavigate(card.id, card.id)}
                        data-ignited={isIgnited ? 'true' : undefined}
                        className={`group royal-medallion-btn royal-card-interactive royal-card-rim-glint col-span-full relative overflow-hidden rounded-[22px] flex flex-col sm:flex-row items-stretch text-start transition-[transform,border-color] duration-150 cursor-pointer border shadow-[inset_0_1px_0_rgba(255,250,224,0.28),0_18px_38px_-16px_rgba(0,0,0,0.86)] active:scale-[0.99] ${
                          isIgnited
                            ? 'bg-[#133b2f]/96 border-[#fff3c4]/85 shadow-[0_0_30px_rgba(255,243,196,0.42)]'
                            : 'bg-gradient-to-l from-[#103329]/95 via-[#09211a]/97 to-[#051410]/98 border-[#fae39c]/36 hover:border-[#fff3c4]/72'
                        }`}
                      >
                        {/* Topic Artwork Stage */}
                        <div className="relative aspect-[16/9] sm:aspect-auto sm:w-56 md:w-64 shrink-0 overflow-hidden bg-[#04120e]">
                          <SectionCardArt
                            id={card.id}
                            title={card.title}
                            ignited={isIgnited}
                            className="w-full h-full"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#082019] via-transparent to-transparent sm:bg-gradient-to-r sm:from-[#082019] sm:via-[#082019]/15 sm:to-transparent"
                          />
                        </div>

                        {/* Smoked Forest-Jade Content & Sculpted Medallion Panel */}
                        <div className="relative flex-1 p-4 sm:p-5 flex items-center justify-between gap-3.5 min-w-0 bg-gradient-to-l from-[#0b271f]/95 via-[#071c16]/97 to-[#051410]/98">
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-10 start-6 w-52 h-32 rounded-full opacity-35"
                            style={{
                              background:
                                'radial-gradient(circle, rgba(250,224,140,0.36) 0%, transparent 70%)',
                            }}
                          />

                          <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
                            <div className="royal-octagram-seal relative flex items-center justify-center shrink-0">
                              {isIgnited && (
                                <span
                                  aria-hidden="true"
                                  className="royal-burst-ring pointer-events-none absolute -inset-2 rounded-[28%] border border-[#d7b264]/45"
                                />
                              )}
                              <SectionEmblem
                                id={card.id}
                                ignited={isIgnited}
                                sizeClassName="w-12 h-12 sm:w-[52px] sm:h-[52px] shadow-[0_10px_22px_rgba(0,0,0,0.72)]"
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="font-amiri text-lg sm:text-xl font-bold text-[#fff6da] leading-snug">
                                {card.title}
                              </p>
                              <p className="text-xs sm:text-[13px] text-[#dcd2be] mt-0.5 leading-snug">
                                {card.subtitle}
                              </p>
                            </div>
                          </div>

                          <span className="relative z-10 inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#f5e7c8]/12 border border-[#fae39c]/36 group-hover:border-[#fff3c4]/75 group-hover:bg-[#fae39c]/22 text-xs font-bold text-[#fae7a5] transition-colors duration-150 whitespace-nowrap shrink-0">
                            <span className="hidden sm:inline">ڤەکرن</span>
                            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                          </span>
                        </div>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => igniteAndNavigate(card.id, card.id)}
                      data-ignited={isIgnited ? 'true' : undefined}
                      className={`group royal-medallion-btn royal-card-interactive royal-card-rim-glint col-span-1 relative overflow-hidden rounded-[20px] flex flex-col text-start transition-[transform,border-color] duration-150 cursor-pointer border shadow-[inset_0_1px_0_rgba(255,250,224,0.22),0_14px_30px_-14px_rgba(0,0,0,0.82)] active:scale-[0.97] ${
                        isIgnited
                          ? 'bg-[#133b2f]/96 border-[#fff3c4]/85 shadow-[0_0_28px_rgba(255,243,196,0.42)]'
                          : card.featuredGlow
                          ? 'bg-[#09221b]/95 border-[#fae39c]/46 shadow-[inset_0_1px_0_rgba(255,250,224,0.3),0_14px_30px_-14px_rgba(0,0,0,0.82),0_0_18px_-10px_rgba(242,210,137,0.26)] hover:border-[#fff3c4]/78 hover:shadow-[0_16px_32px_-12px_rgba(242,210,137,0.34)]'
                          : 'bg-[#081d17]/95 border-[#fae39c]/28 hover:border-[#fff3c4]/68 hover:shadow-[0_16px_32px_-12px_rgba(242,210,137,0.28)]'
                      }`}
                    >
                      {/* Topic Artwork Scene */}
                      <div className="relative w-full aspect-[16/9] overflow-hidden shrink-0 bg-[#04120e]">
                        <SectionCardArt
                          id={card.id}
                          title={card.title}
                          ignited={isIgnited}
                          className="w-full h-full"
                        />

                        {/* Illuminated Gold-Bezeled Picture Emblem Seal */}
                        <div className="royal-octagram-seal absolute bottom-2 end-2 z-30 flex items-center justify-center">
                          {isIgnited && (
                            <span
                              aria-hidden="true"
                              className="royal-burst-ring pointer-events-none absolute -inset-1.5 rounded-[28%] border border-[#d7b264]/50"
                            />
                          )}
                          <SectionEmblem
                            id={card.id}
                            ignited={isIgnited}
                            sizeClassName="w-10 h-10 sm:w-11 sm:h-11 shadow-[0_8px_18px_rgba(0,0,0,0.84)]"
                          />
                        </div>
                      </div>

                      {/* Whisper-Thin Champagne Hairline Seam */}
                      <div
                        aria-hidden="true"
                        className="h-px w-full bg-gradient-to-r from-transparent via-[#fae39c]/38 to-transparent shrink-0"
                      />

                      {/* Smoked Forest-Jade Glass Caption Tray */}
                      <div className="relative z-10 w-full flex-1 px-3 py-2.5 sm:px-3.5 sm:py-3 flex flex-col justify-center bg-gradient-to-b from-[#09211a]/92 to-[#051410]/96">
                        <p className="text-[13px] sm:text-sm font-bold text-[#fbf7ed] leading-snug truncate">
                          {card.title}
                        </p>
                        <p className="text-[11px] text-[#cfc6b4] mt-0.5 leading-snug line-clamp-1 sm:line-clamp-2">
                          {card.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Illuminated Royal Sanctuary Footer */}
        <footer className="perf-defer-section pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs text-[#9eb3a6] space-y-2">
          <div className="flex items-center justify-center gap-2.5 max-w-xs mx-auto opacity-75" aria-hidden="true">
            <span className="h-px flex-1 bg-gradient-to-l from-[#d7b264]/55 to-transparent" />
            <svg className="w-2.5 h-2.5 text-[#fae39c]" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0L9.9 6.1L16 8L9.9 9.9L8 16L6.1 9.9L0 8L6.1 6.1Z" />
            </svg>
            <span className="h-px flex-1 bg-gradient-to-r from-[#d7b264]/55 to-transparent" />
          </div>
          <p className="text-[#cfc9bc]">قورئانا پیرۆز و تەفسیرا بادینی (م. تەحسین دوسکی)</p>
          <p className="text-[#d7b264] font-semibold" dir="ltr">
            copyright © hejarhelweyi
          </p>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
            <PWAInstallButton variant="footer" />
            <PrivacyPolicyFooterLink />
          </div>
          <ApkUpdateFooterAction />
        </footer>
      </div>
    </div>
  );
};
