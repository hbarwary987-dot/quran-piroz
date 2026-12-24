import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import prayerHorizonImg from '../assets/images/prayer_twilight_horizon_1796818937193.jpg';
import prayerSkyFajrImg from '../assets/images/prayer_sky_fajr_1797690159643.jpg';
import prayerSkyDayImg from '../assets/images/prayer_sky_day_1797690161507.jpg';
import prayerSkyNightImg from '../assets/images/prayer_sky_night_1797690160953.jpg';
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
  HeroThemePreference,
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
  shiftTimeHHMM,
} from '../services/prayerApi';
import { PWAInstallButton } from './PWAInstallButton';
import { ApkUpdateFooterAction } from './ApkUpdateBanner';
import { SectionEmblem } from './SectionEmblem';
import { PrayerIcon, PrayerIconKey } from './PrayerIcon';
import { SectionCardArt } from './SectionCardArt';
import { RamadanCompanionCard } from './RamadanCompanionCard';
import { RealisticMoon, RealisticSun } from './RealisticSkyCelestials';
import { SeasonalMihrabHero } from './SeasonalMihrabHero';
import { TOTAL_QUIZ_COUNT } from '../data/quizBank';

const HERO_NIGHT_IMG = '/assets/aistudio/1797693867121_6d4af221.jpg';
const HERO_DAY_IMG = '/assets/aistudio/1797694255202_76173640.jpg';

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
  const [zikrPlaying, setZikrPlaying] = useState(false);
  const [ignitedCard, setIgnitedCard] = useState<string | null>(null);
  const [ignitedAction, setIgnitedAction] = useState<string | null>(null);
  const [heroThemePref, setHeroThemePref] = useState<HeroThemePreference>(() =>
    getHeroThemePreference()
  );
  const [hijriOffset, setHijriOffset] = useState<number>(() => getHijriDayOffset());
  const zikrAudioRef = useRef<HTMLAudioElement | null>(null);
  const navTimerRef = useRef<number | null>(null);
  const heroCardRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const syncTheme = () => {
      setHeroThemePref(getHeroThemePreference());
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

  const activeHeroTheme: HeroThemeId =
    heroThemePref === 'auto' ? autoHeroTheme : heroThemePref;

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

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    const el = heroCardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty('--hero-ry', `${(nx * 4.4).toFixed(2)}deg`);
    el.style.setProperty('--hero-rx', `${(-ny * 3.4).toFixed(2)}deg`);
  };

  const handleHeroPointerLeave = () => {
    const el = heroCardRef.current;
    if (!el) return;
    el.style.setProperty('--hero-ry', '0deg');
    el.style.setProperty('--hero-rx', '0deg');
  };

  const quote = DAILY_AYAH_QUOTES[quoteIdx];
  const dailyZikr = DAILY_ZIKR_QUOTES[zikrIdx];
  const khatmaPercent = Math.round((khatma.completedJuz.length / 30) * 100);
  const isFriday = now.getDay() === 5;

  useEffect(() => {
    return () => {
      if (zikrAudioRef.current) {
        zikrAudioRef.current.pause();
      }
      if (navTimerRef.current) {
        window.clearTimeout(navTimerRef.current);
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

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const [prayerOffsets, setPrayerOffsets] = useState(() => getPrayerOffsets());

  useEffect(() => {
    const syncOffsets = () => setPrayerOffsets(getPrayerOffsets());
    window.addEventListener('prayer-offsets-updated', syncOffsets);
    window.addEventListener('storage', syncOffsets);
    return () => {
      window.removeEventListener('prayer-offsets-updated', syncOffsets);
      window.removeEventListener('storage', syncOffsets);
    };
  }, []);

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
    ? 'بالکۆنا مەڕمەڕێ ل ڕۆژێ دگەل مزگەفتا مەزن و قورئانا پیرۆز و فانۆس و تەسبیحان'
    : 'بالکۆنا مەڕمەڕێ ل شەڤێ دگەل مزگەفتا مەزن و هەیڤا هیلالێ و قورئان و فانۆسا گەش';

  const skyArc = useMemo(
    () => getSkyArcProgress(adjustedTimings, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [adjustedTimings, now.getHours(), now.getMinutes(), now.getSeconds()]
  );

  const skyArcTheta = Math.PI * (1 - skyArc.progress);
  const skyArcCx = 48 + 42 * Math.cos(skyArcTheta);
  const skyArcCy = 38 - 32 * Math.sin(skyArcTheta);
  const skyPhaseMeta: Record<PrayerSkyPhase, { alt: string; badge: string }> = {
    fajr: { alt: 'ئاسۆیا مزگەفتێ د دەمێ سپێدێ دا', badge: 'سپێدە' },
    day: { alt: 'ئاسۆیا مزگەفتێ د ڕۆناهیا ڕۆژێ دا', badge: 'ڕۆژ' },
    maghrib: { alt: 'ئاسۆیا مزگەفتێ د دەمێ مەغرەبێ دا', badge: 'مەغرەب' },
    night: { alt: 'ئاسۆیا مزگەفتێ د شەڤا ئەستێران دا', badge: 'شەڤ' },
  };
  const showStars = skyPhase === 'night' || skyPhase === 'maghrib' || skyPhase === 'fajr';
  const starOpacityClass =
    skyPhase === 'fajr' ? 'opacity-40' : skyPhase === 'maghrib' ? 'opacity-85' : 'opacity-100';
  const showMosqueLamps = skyPhase !== 'day';
  const lampOpacityClass = skyPhase === 'fajr' ? 'opacity-55' : 'opacity-100';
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

  const sectionGroups: Array<{
    id: string;
    heading: string;
    gridClass: string;
    cards: Array<{ id: AppTab; title: string; subtitle: string; featuredWide?: boolean; featuredGlow?: boolean }>;
  }> = [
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
        { id: 'calendar', title: 'ڕۆژ ژمێریا کۆچی', subtitle: 'بۆنە · گوهۆڕین' },
        { id: 'search', title: 'لێگەڕیانا قورئانی', subtitle: 'ب تنێ د دەقێ قورئانێ دا' },
      ],
    },
  ];

  const mushafProgressPct = Math.max(2, Math.min(100, Math.round(((lastRead.page || 1) / 604) * 100)));
  const nextPrayerItem = prayerItems.find((p) => p.key === nextPrayerInfo.key) ?? prayerItems[0];
  const otherPrayerItems = prayerItems.filter((p) => p.key !== nextPrayerInfo.key);

  const activePrayerSkySrc =
    skyPhase === 'fajr'
      ? prayerSkyFajrImg
      : skyPhase === 'day'
      ? prayerSkyDayImg
      : skyPhase === 'night'
      ? prayerSkyNightImg
      : prayerHorizonImg;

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
            onClick={() => setCityPickerOpen(false)}
          >
            <div
              dir="rtl"
              onClick={(e) => e.stopPropagation()}
              className="mushaf-sheet-enter w-full sm:max-w-md max-h-[80vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#071915] border border-[#f2d289]/55 p-4 sm:p-5 space-y-3 shadow-[0_22px_50px_rgba(0,0,0,0.92)]"
            >
              <div className="flex items-center justify-between border-b border-[#d7b264]/25 pb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#f5d27b]" />
                  <h3 className="text-sm font-bold text-[#fae7a5]">هەلبژارتنا باژێڕی</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCityPickerOpen(false)}
                  aria-label="گرتن"
                  className="w-9 h-9 rounded-full bg-white/8 border border-white/15 text-[#f4f1e8] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={gpsDetecting}
                onClick={async () => {
                  setGpsDetecting(true);
                  try {
                    const detected = await detectUserLocationCity({
                      allowIpFallback: true,
                      highAccuracy: true,
                    });
                    onSelectCity(detected.city);
                    setCityPickerOpen(false);
                  } catch {
                    // ignore and keep modal open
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

              <div className="grid grid-cols-2 gap-2">
                {CITY_PRESETS.map((city) => {
                  const active = city.id === selectedCity.id;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => {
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
                ? 'border-[#8ed8cc]/50 ring-[#9ef0e4]/18 bg-[#031314]'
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
                      ? '#041a1b'
                      : activeHeroTheme === 'eid'
                      ? '#0f2217'
                      : '#061a14'
                  }
                  stroke={
                    activeHeroTheme === 'ramadan'
                      ? '#8ed8cc'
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
                  ? 'bg-gradient-to-b from-[#041718] via-[#031314] to-[#020c0d]'
                  : activeHeroTheme === 'eid'
                  ? 'bg-gradient-to-b from-[#0f2217] via-[#0b1912] to-[#06100b]'
                  : 'bg-gradient-to-b from-[#071f18] via-[#04140f] to-[#030d0a]'
              }`}
            >
              {activeHeroTheme === 'normal' ? (
                /* Primary Ottoman Mosque Balcony Sanctuary (Pixel-Aligned Night & Day Photographs) */
                <div className="relative w-full aspect-[3/4] max-h-[510px] sm:aspect-auto sm:max-h-none sm:h-[476px] lg:h-[520px] overflow-hidden bg-[#020a08]">
                  {/* Desktop Wide Ambient Blurred Sanctuary Backdrop (Zero Harsh Black Bars) */}
                  <img
                    src={normalHeroImgSrc}
                    alt=""
                    aria-hidden="true"
                    className={`hidden sm:block pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-2xl select-none transition-all duration-700 ${
                      isHeroDayMode
                        ? 'brightness-[0.44] saturate-[1.1]'
                        : 'brightness-[0.34] saturate-[1.18]'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="hidden sm:block pointer-events-none absolute inset-0 bg-gradient-to-r from-[#020c09]/92 via-transparent to-[#020c09]/92"
                  />

                  {/* Crisp Pixel-Locked 3:4 Sanctuary Frame (keeps moon, patch, stars, lantern & Quran aligned on every screen width) */}
                  <div className="relative w-full aspect-[3/4] sm:w-auto sm:h-full sm:mx-auto sm:border-x sm:border-[#fae39c]/38 sm:shadow-[0_0_64px_rgba(0,0,0,0.92)] overflow-hidden">
                    {/* Base Night Photograph (Rendered Whenever Sky Isn't Pure Noon Daylight) */}
                    {showNightLayer && (
                      <div className="absolute inset-0 contrast-[1.03] saturate-[1.06]">
                        <img
                          src={HERO_NIGHT_IMG}
                          alt={normalHeroAlt}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover select-none"
                        />
                        {/* Seamless gradient-matched sky veil erasing the baked static crescent moon with zero dark ring */}
                        <span
                          aria-hidden="true"
                          style={{
                            left: '75.3%',
                            top: '16.2%',
                            background:
                              'linear-gradient(180deg, #101a2c 0%, #131e31 24%, #162336 48%, #19273b 70%, #1e2d44 88%, #22324a 100%)',
                            WebkitMaskImage:
                              'radial-gradient(ellipse 50% 48% at 50% 50%, #000 56%, rgba(0,0,0,0.92) 68%, rgba(0,0,0,0.42) 84%, transparent 100%)',
                            maskImage:
                              'radial-gradient(ellipse 50% 48% at 50% 50%, #000 56%, rgba(0,0,0,0.92) 68%, rgba(0,0,0,0.42) 84%, transparent 100%)',
                          }}
                          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[19%] h-[15.5%] blur-[2px]"
                        />
                      </div>
                    )}

                    {/* Crossfaded Day Photograph (Smoothly Blends In During Dawn/Sunrise, Fades Out at Sunset/Dusk) */}
                    {showDayLayer && (
                      <div
                        className="absolute inset-0 transition-opacity duration-1000 contrast-[1.03] saturate-[1.06]"
                        style={{ opacity: showNightLayer ? realisticSky.dayOpacity : 1 }}
                      >
                        <img
                          src={HERO_DAY_IMG}
                          alt={showNightLayer ? '' : normalHeroAlt}
                          aria-hidden={showNightLayer}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover select-none"
                        />
                        {/* Seamless feathered patch erasing the baked static crescent moon on Day photo */}
                        <span
                          aria-hidden="true"
                          style={{
                            left: '75.3%',
                            top: '16.2%',
                            background:
                              'radial-gradient(ellipse at 50% 44%, #c4d7e6 0%, #cfdce8 54%, rgba(207,220,232,0.58) 74%, transparent 100%)',
                          }}
                          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[20%] aspect-square rounded-full blur-[1px]"
                        />
                      </div>
                    )}

                    {/* Atmospheric Sunrise Horizon Wash (Warm Apricot-Gold From Upper Left Sky) */}
                    {realisticSky.sunriseGlow > 0.02 && (
                      <div
                        aria-hidden="true"
                        style={{
                          opacity: realisticSky.sunriseGlow,
                          background:
                            'radial-gradient(ellipse 85% 48% at 16% 24%, rgba(255,214,130,0.62) 0%, rgba(251,146,60,0.34) 40%, rgba(190,108,132,0.16) 66%, transparent 88%), linear-gradient(180deg, rgba(253,186,116,0.18) 0%, rgba(251,146,60,0.22) 34%, transparent 56%)',
                        }}
                        className="mix-blend-screen pointer-events-none absolute inset-0 transition-opacity duration-1000"
                      />
                    )}

                    {/* Atmospheric Sunset Horizon Wash (Rich Crimson-Amber Over Distant Right City) */}
                    {realisticSky.sunsetGlow > 0.02 && (
                      <div
                        aria-hidden="true"
                        style={{
                          opacity: realisticSky.sunsetGlow,
                          background:
                            'radial-gradient(ellipse 88% 50% at 86% 42%, rgba(255,190,92,0.66) 0%, rgba(234,88,12,0.42) 38%, rgba(153,27,76,0.22) 66%, transparent 88%), linear-gradient(180deg, rgba(234,88,12,0.2) 0%, rgba(251,146,60,0.24) 36%, transparent 58%)',
                        }}
                        className="mix-blend-screen pointer-events-none absolute inset-0 transition-opacity duration-1000"
                      />
                    )}

                    {/* Real Solar Disc Traveling From Sunrise (East) -> Zenith -> Sunset (West) */}
                    <RealisticSun
                      stage={realisticSky.stage}
                      opacity={realisticSky.sunOpacity}
                      x={realisticSky.sunX}
                      y={realisticSky.sunY}
                    />

                    {/* 1. Delicate Astronomical Pinpoint Stars (Natural Varying Sizes, Tints & Twinkle) */}
                    {realisticSky.starOpacity > 0.04 && (
                      <div
                        aria-hidden="true"
                        style={{ opacity: realisticSky.starOpacity }}
                        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
                      >
                        {[
                          { left: '6%', top: '11%', s: 1.0, c: '#dbeafe', delay: '-0.4s', dur: '5.6s', glint: false },
                          { left: '11%', top: '19%', s: 1.2, c: '#ffffff', delay: '-2.1s', dur: '4.9s', glint: false },
                          { left: '15%', top: '9%', s: 1.5, c: '#fff8e7', delay: '-1.2s', dur: '6.3s', glint: false },
                          { left: '19%', top: '15%', s: 1.0, c: '#e0f2fe', delay: '-3.4s', dur: '4.5s', glint: false },
                          { left: '24%', top: '7%', s: 1.8, c: '#fffdf5', delay: '-0.8s', dur: '6.8s', glint: true },
                          { left: '28%', top: '14%', s: 1.0, c: '#f8fafc', delay: '-2.7s', dur: '5.1s', glint: false },
                          { left: '33%', top: '10%', s: 1.3, c: '#e8f1ff', delay: '-1.5s', dur: '4.7s', glint: false },
                          { left: '37%', top: '18%', s: 1.0, c: '#fff6e0', delay: '-3.9s', dur: '6.0s', glint: false },
                          { left: '41%', top: '6%', s: 1.1, c: '#dbeafe', delay: '-0.2s', dur: '5.4s', glint: false },
                          { left: '44%', top: '13%', s: 1.4, c: '#ffffff', delay: '-2.3s', dur: '6.6s', glint: false },
                          { left: '48%', top: '21%', s: 1.0, c: '#e2e8f0', delay: '-1.8s', dur: '4.4s', glint: false },
                          { left: '52%', top: '8%', s: 1.9, c: '#fffbf0', delay: '-3.1s', dur: '7.1s', glint: true },
                          { left: '56%', top: '16%', s: 1.1, c: '#e0f2fe', delay: '-0.9s', dur: '5.2s', glint: false },
                          { left: '60%', top: '11%', s: 1.4, c: '#fff7e6', delay: '-2.5s', dur: '4.8s', glint: false },
                          { left: '63%', top: '22%', s: 1.0, c: '#dbeafe', delay: '-1.1s', dur: '5.9s', glint: false },
                          { left: '66%', top: '7%', s: 1.2, c: '#ffffff', delay: '-3.6s', dur: '6.2s', glint: false },
                          { left: '68.5%', top: '14.5%', s: 1.0, c: '#f1f5f9', delay: '-0.6s', dur: '4.6s', glint: false },
                          { left: '70.5%', top: '19.5%', s: 1.1, c: '#e0f2fe', delay: '-2.9s', dur: '5.5s', glint: false },
                          { left: '73.5%', top: '10.8%', s: 1.0, c: '#fffaf0', delay: '-1.7s', dur: '6.4s', glint: false },
                          { left: '77%', top: '11.4%', s: 1.1, c: '#dbeafe', delay: '-3.2s', dur: '5.0s', glint: false },
                          { left: '80.5%', top: '21.8%', s: 1.0, c: '#f8fafc', delay: '-0.3s', dur: '5.8s', glint: false },
                          { left: '82.8%', top: '14.2%', s: 1.3, c: '#fff8e7', delay: '-2.0s', dur: '4.9s', glint: false },
                          { left: '85.5%', top: '8.5%', s: 1.7, c: '#f0f7ff', delay: '-1.4s', dur: '6.9s', glint: true },
                          { left: '89%', top: '16.5%', s: 1.0, c: '#e2e8f0', delay: '-3.7s', dur: '4.3s', glint: false },
                          { left: '92.5%', top: '12%', s: 1.3, c: '#fff7e6', delay: '-0.7s', dur: '5.7s', glint: false },
                          { left: '94.5%', top: '23%', s: 1.0, c: '#dbeafe', delay: '-2.4s', dur: '5.3s', glint: false },
                          { left: '8.5%', top: '25%', s: 1.1, c: '#fffaf0', delay: '-1.9s', dur: '6.1s', glint: false },
                          { left: '22%', top: '22%', s: 1.0, c: '#e0f2fe', delay: '-3.0s', dur: '4.8s', glint: false },
                          { left: '30%', top: '26%', s: 1.1, c: '#f8fafc', delay: '-0.5s', dur: '5.6s', glint: false },
                          { left: '47%', top: '27%', s: 1.0, c: '#dbeafe', delay: '-2.6s', dur: '6.5s', glint: false },
                          { left: '58%', top: '24%', s: 1.2, c: '#fff8e7', delay: '-1.3s', dur: '5.1s', glint: false },
                          { left: '66%', top: '28%', s: 1.0, c: '#e0f2fe', delay: '-3.8s', dur: '4.7s', glint: false },
                          { left: '78%', top: '26.5%', s: 1.1, c: '#ffffff', delay: '-1.0s', dur: '5.9s', glint: false },
                          { left: '88%', top: '27.5%', s: 1.5, c: '#fffdf2', delay: '-2.8s', dur: '7.3s', glint: true },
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
                            className="hero-real-star mix-blend-screen absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center"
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

                    {/* Exact Astronomical Moon Phase (Hidden Completely in Daytime & New Moon) */}
                    {!isHeroDayMode && realisticSky.moonSkyOpacity > 0.02 && (
                      <div
                        style={{ left: '75.3%', top: '16.2%' }}
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                      >
                        <RealisticMoon
                          moon={moonPhaseInfo}
                          skyOpacity={realisticSky.moonSkyOpacity}
                          isDaytime={false}
                        />
                      </div>
                    )}

                    {/* 2. Living Stained-Glass Lantern Glow + Cast Golden Reflection (Scales Smoothly Night -> Day) */}
                    <div
                      aria-hidden="true"
                      style={{ left: '75%', top: '64.5%', opacity: realisticSky.lanternOpacity }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-opacity duration-1000"
                    >
                      <div
                        style={{
                          background:
                            'radial-gradient(circle, rgba(255,228,138,0.72) 0%, rgba(245,158,11,0.34) 42%, rgba(217,119,6,0.12) 64%, transparent 78%)',
                        }}
                        className="royal-lantern-light mix-blend-screen w-36 h-44 sm:w-44 sm:h-52 rounded-full blur-xl"
                      />
                      <div
                        style={{
                          background:
                            'radial-gradient(circle, rgba(255,253,235,0.92) 0%, rgba(253,210,72,0.55) 48%, transparent 78%)',
                        }}
                        className="royal-candle-core mix-blend-screen absolute w-10 h-14 sm:w-12 sm:h-16 rounded-full blur-[5px]"
                      />
                    </div>

                    <div
                      aria-hidden="true"
                      style={{
                        left: '71%',
                        top: '83.5%',
                        opacity: Math.max(0, (realisticSky.lanternOpacity - 0.25) * 1.3),
                        background:
                          'radial-gradient(ellipse, rgba(255,222,125,0.42) 0%, rgba(234,158,38,0.18) 52%, transparent 76%)',
                      }}
                      className="royal-lantern-light mix-blend-screen pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-40 sm:w-48 h-16 rounded-full blur-xl transition-opacity duration-1000"
                    />

                    {/* 3. Lit Brass Mabkhara: Glowing Charcoal Ember + Realistic Rising Oud Smoke Plume */}
                    {/* 3a. Warm Glowing Charcoal Light Through the Pierced Brass Dome Lattice */}
                    <div
                      aria-hidden="true"
                      style={{
                        left: '59.0%',
                        top: '69.3%',
                        background: isHeroDayMode
                          ? 'radial-gradient(ellipse at 50% 52%, rgba(255,140,42,0.52) 0%, rgba(234,88,12,0.22) 48%, transparent 78%)'
                          : 'radial-gradient(ellipse at 50% 52%, rgba(255,142,40,0.88) 0%, rgba(234,88,12,0.5) 42%, rgba(194,65,12,0.18) 68%, transparent 86%)',
                      }}
                      className="mabkhara-ember-glow mix-blend-screen pointer-events-none absolute w-8 h-6 sm:w-10 sm:h-7 rounded-full blur-[5px]"
                    />
                    <div
                      aria-hidden="true"
                      style={{
                        left: '59.0%',
                        top: '69.0%',
                        background: isHeroDayMode
                          ? 'radial-gradient(circle, rgba(255,214,120,0.34) 0%, rgba(249,115,22,0.12) 48%, transparent 76%)'
                          : 'radial-gradient(circle, rgba(255,210,115,0.58) 0%, rgba(245,108,24,0.26) 44%, transparent 76%)',
                      }}
                      className="mabkhara-ember-glow mix-blend-screen pointer-events-none absolute w-14 h-12 sm:w-16 sm:h-14 rounded-full blur-lg"
                    />
                    {/* Pinpoint Glowing Coals Visible Through Pierced Filigree Vents */}
                    {[
                      { left: '58.0%', top: '69.3%', s: 'w-[2.5px] h-[2.5px]', delay: '-0.3s', dur: '2.7s' },
                      { left: '58.7%', top: '68.9%', s: 'w-[3px] h-[3px]', delay: '-1.4s', dur: '3.2s' },
                      { left: '59.4%', top: '69.0%', s: 'w-[3px] h-[3px]', delay: '-0.9s', dur: '2.5s' },
                      { left: '60.0%', top: '69.4%', s: 'w-[2.5px] h-[2.5px]', delay: '-2.1s', dur: '3.4s' },
                      { left: '59.0%', top: '69.8%', s: 'w-[2.5px] h-[2.5px]', delay: '-1.7s', dur: '2.9s' },
                    ].map((coal, idx) => (
                      <span
                        key={`coal-${idx}`}
                        aria-hidden="true"
                        style={{
                          left: coal.left,
                          top: coal.top,
                          animationDelay: coal.delay,
                          animationDuration: coal.dur,
                        }}
                        className={`mabkhara-ember-glow mix-blend-screen pointer-events-none absolute ${coal.s} rounded-full bg-[#ffcb6b] ${
                          isHeroDayMode
                            ? 'opacity-65 shadow-[0_0_4px_rgba(249,115,22,0.75)]'
                            : 'opacity-95 shadow-[0_0_6px_rgba(255,132,36,0.95),0_0_10px_rgba(234,88,12,0.7)]'
                        }`}
                      />
                    ))}
                    {/* Subtle Rising Ember Sparks Above Burner Rim */}
                    {[
                      { left: '58.8%', top: '67.4%', delay: '-0.4s', dur: '3.9s' },
                      { left: '59.3%', top: '67.2%', delay: '-2.1s', dur: '4.5s' },
                      { left: '58.5%', top: '67.8%', delay: '-3.3s', dur: '3.6s' },
                    ].map((spark, idx) => (
                      <span
                        key={`spark-${idx}`}
                        aria-hidden="true"
                        style={{
                          left: spark.left,
                          top: spark.top,
                          animationDelay: spark.delay,
                          animationDuration: spark.dur,
                        }}
                        className={`mabkhara-coal-spark mix-blend-screen pointer-events-none absolute w-[2px] h-[2px] rounded-full bg-[#ffd27d] shadow-[0_0_4px_#f97316] ${
                          isHeroDayMode ? 'opacity-50' : 'opacity-95'
                        }`}
                      />
                    ))}

                    {/* 3b. Realistic Multi-Layer Rising Oud Smoke Plume Emerging Directly From Finial Tip */}
                    <div
                      aria-hidden="true"
                      style={{
                        left: '59.0%',
                        bottom: '32.6%',
                      }}
                      className={`pointer-events-none absolute -translate-x-1/2 w-[24%] h-[42%] overflow-visible ${
                        isHeroDayMode ? 'opacity-55' : 'opacity-95'
                      }`}
                    >
                      {/* Warm Ember-Lit Smoke Base Glow Right Over Finial */}
                      <span
                        style={{
                          left: '50%',
                          bottom: '-1%',
                          background: isHeroDayMode
                            ? 'radial-gradient(ellipse at 50% 80%, rgba(255,244,224,0.45) 0%, transparent 72%)'
                            : 'radial-gradient(ellipse at 50% 80%, rgba(255,196,120,0.48) 0%, rgba(255,232,196,0.22) 45%, transparent 78%)',
                        }}
                        className="mabkhara-ember-glow mix-blend-screen absolute w-7 h-10 rounded-full blur-[5px]"
                      />

                      {/* Sinuous Laminar SVG Smoke Ribbons With Subtle Organic Curl Warp */}
                      <svg
                        viewBox="0 0 120 220"
                        fill="none"
                        className="absolute inset-0 w-full h-full overflow-visible"
                      >
                        <defs>
                          <linearGradient id="mabkharaSmokeGradMain" x1="0" y1="1" x2="0" y2="0">
                            <stop offset="0%" stopColor={isHeroDayMode ? '#ffffff' : '#ffe8c2'} stopOpacity="0.82" />
                            <stop offset="22%" stopColor={isHeroDayMode ? '#f8fafc' : '#f3f1ec'} stopOpacity="0.62" />
                            <stop offset="58%" stopColor={isHeroDayMode ? '#eef2f6' : '#dfe7f0'} stopOpacity="0.34" />
                            <stop offset="100%" stopColor="#d8e3ee" stopOpacity="0" />
                          </linearGradient>
                          <linearGradient id="mabkharaSmokeGradSoft" x1="0" y1="1" x2="0" y2="0">
                            <stop offset="0%" stopColor={isHeroDayMode ? '#ffffff' : '#ffdca6'} stopOpacity="0.58" />
                            <stop offset="32%" stopColor="#edf2f7" stopOpacity="0.38" />
                            <stop offset="72%" stopColor="#d6e0ea" stopOpacity="0.16" />
                            <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0" />
                          </linearGradient>
                          <filter id="mabkharaSmokeWarp" x="-30%" y="-20%" width="160%" height="140%">
                            <feTurbulence
                              type="fractalNoise"
                              baseFrequency="0.028 0.018"
                              numOctaves="2"
                              seed="7"
                              result="noise"
                            />
                            <feDisplacementMap in="SourceGraphic" in2="noise" scale="11" xChannelSelector="R" yChannelSelector="G" />
                            <feGaussianBlur stdDeviation="2.6" />
                          </filter>
                        </defs>

                        <g filter="url(#mabkharaSmokeWarp)">
                          <path
                            d="M60 218 C59 194, 46 176, 56 150 C68 122, 42 96, 62 66 C76 44, 52 24, 58 2"
                            stroke="url(#mabkharaSmokeGradMain)"
                            strokeWidth="6.5"
                            strokeLinecap="round"
                            className="mabkhara-ribbon-wisp"
                            style={{ animationDelay: '0s', animationDuration: '6.6s', transformOrigin: '60px 218px' }}
                          />
                          <path
                            d="M60 218 C64 196, 74 174, 62 146 C48 118, 76 92, 54 62 C38 40, 68 20, 62 0"
                            stroke="url(#mabkharaSmokeGradSoft)"
                            strokeWidth="9.5"
                            strokeLinecap="round"
                            className="mabkhara-ribbon-wisp"
                            style={{ animationDelay: '-2.3s', animationDuration: '7.4s', transformOrigin: '60px 218px' }}
                          />
                          <path
                            d="M60 218 C57 198, 52 178, 63 152 C74 126, 48 98, 66 72 C80 50, 56 26, 60 6"
                            stroke="url(#mabkharaSmokeGradMain)"
                            strokeWidth="4.2"
                            strokeLinecap="round"
                            className="mabkhara-ribbon-wisp"
                            style={{ animationDelay: '-4.5s', animationDuration: '6.1s', transformOrigin: '60px 218px' }}
                          />
                        </g>
                      </svg>

                      {/* Layered Translucent Billowing Smoke Curls (Narrow Hot Base -> Wide Silky Drift) */}
                      {[
                        { size: 'w-7 h-10', bottom: '1%', delay: '0s', dur: '7.8s', alt: false, warm: true },
                        { size: 'w-9 h-12', bottom: '0%', delay: '-1.3s', dur: '8.6s', alt: true, warm: true },
                        { size: 'w-11 h-14', bottom: '1%', delay: '-2.8s', dur: '9.1s', alt: false, warm: false },
                        { size: 'w-10 h-13', bottom: '2%', delay: '-4.2s', dur: '8.2s', alt: true, warm: false },
                        { size: 'w-12 h-16', bottom: '0%', delay: '-5.7s', dur: '9.5s', alt: false, warm: false },
                        { size: 'w-8 h-12', bottom: '1%', delay: '-6.9s', dur: '7.5s', alt: true, warm: true },
                      ].map((wisp, idx) => (
                        <span
                          key={`smoke-puff-${idx}`}
                          style={{
                            left: '50%',
                            bottom: wisp.bottom,
                            marginLeft: idx % 2 === 0 ? '-14px' : '-20px',
                            animationDelay: wisp.delay,
                            animationDuration: wisp.dur,
                            background: isHeroDayMode
                              ? 'radial-gradient(ellipse at 50% 64%, rgba(255,255,255,0.44) 0%, rgba(241,245,249,0.22) 48%, transparent 78%)'
                              : wisp.warm
                              ? 'radial-gradient(ellipse at 56% 62%, rgba(255,240,210,0.42) 0%, rgba(226,232,240,0.2) 48%, transparent 78%)'
                              : 'radial-gradient(ellipse at 44% 58%, rgba(241,245,249,0.34) 0%, rgba(203,213,225,0.16) 52%, transparent 80%)',
                          }}
                          className={`${
                            wisp.alt ? 'balcony-incense-wisp-alt' : 'balcony-incense-wisp'
                          } pointer-events-none absolute ${wisp.size} rounded-full blur-md mix-blend-screen`}
                        />
                      ))}
                    </div>

                    {/* 4. Warm Reverent Glow Lifting the Open Quran on the Carved Wooden Rehal */}
                    <div
                      aria-hidden="true"
                      style={{
                        left: '34%',
                        top: '69%',
                        background: isHeroDayMode
                          ? 'radial-gradient(ellipse, rgba(255,250,224,0.42) 0%, rgba(250,204,92,0.16) 52%, transparent 76%)'
                          : 'radial-gradient(ellipse, rgba(255,236,158,0.46) 0%, rgba(217,119,6,0.16) 50%, transparent 76%)',
                      }}
                      className="royal-emblem-pulse mix-blend-screen pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-40 sm:w-48 h-24 rounded-full blur-2xl"
                    />

                    {/* Serene Floating Golden Motes Rising Over the Quran & Balcony */}
                    {[
                      { left: '28%', top: '61%', delay: '0s', size: 'w-1.5 h-1.5' },
                      { left: '36%', top: '54%', delay: '-1.4s', size: 'w-1.5 h-1.5' },
                      { left: '43%', top: '62%', delay: '-2.7s', size: 'w-1 h-1' },
                      { left: '66%', top: '52%', delay: '-0.9s', size: 'w-1 h-1' },
                      { left: '78%', top: '48%', delay: '-3.3s', size: 'w-1.5 h-1.5' },
                    ].map((mote, idx) => (
                      <span
                        key={idx}
                        aria-hidden="true"
                        style={{ left: mote.left, top: mote.top, animationDelay: mote.delay }}
                        className={`royal-mote pointer-events-none absolute ${mote.size} rounded-full bg-[#fff8dc] shadow-[0_0_10px_#fae39c] ${
                          isHeroDayMode ? 'opacity-55' : 'opacity-90'
                        }`}
                      />
                    ))}

                    {/* Subtle Corner Vignette Keeping Center Mosque & Quran Razor-Sharp */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_30px_rgba(0,0,0,0.38)]"
                    />
                  </div>

                  {/* Soft Top Scrim for Crisp Unboxed Hijri Crown Readability Without Darkening the Moon */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#020c09]/56 via-[#020c09]/18 to-transparent z-10"
                  />

                  {/* Smooth Bottom Edge Blend Into Emerald Veined Marble Plinth */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#051a14] via-[#051a14]/42 to-transparent z-10"
                  />

                  {/* Unboxed Centered Hijri Date + Live Sky Stage + Real Moon Phase Crown (100% Automatic, Zero Buttons On Screen) */}
                  <div className="pointer-events-none absolute inset-x-0 top-3.5 flex flex-col items-center justify-center gap-0.5 z-20 px-6 text-center">
                    <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wide text-[#fff7dc] drop-shadow-[0_2px_10px_rgba(0,0,0,0.96)]">
                      <span className="h-px w-4 sm:w-8 bg-gradient-to-l from-[#fae39c]/90 to-transparent shrink-0" aria-hidden="true" />
                      <span className="truncate">{heroCrownLabel}</span>
                      <span className="h-px w-4 sm:w-8 bg-gradient-to-r from-[#fae39c]/90 to-transparent shrink-0" aria-hidden="true" />
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium text-[#f2e2b5]/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.98)]">
                      <span>{realisticSky.stageLabelKu}</span>
                      {realisticSky.moonSkyOpacity > 0.08 && (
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
                    </div>
                  </div>
                </div>
              ) : (
                /* Seasonal Ramadan & Eid Clean 3:4 Emerald Marble Mihrab With Live Day/Night Atmosphere */
                <SeasonalMihrabHero
                  theme={activeHeroTheme}
                  realisticSky={realisticSky}
                  moonPhaseInfo={moonPhaseInfo}
                  crownLabel={heroCrownLabel}
                  alt={heroAlt}
                />
              )}

              {/* Polished Emerald Veined Marble Plinth Threshold */}
              <div
                className={`hero-3d-depth-mid relative z-20 px-4 sm:px-6 lg:px-8 py-4 sm:py-4.5 border-t transition-colors duration-500 ${
                  activeHeroTheme === 'ramadan'
                    ? 'border-[#8ed8cc]/38'
                    : activeHeroTheme === 'eid'
                    ? 'border-[#ffe599]/52'
                    : isHeroDayMode
                    ? 'border-[#ffe49e]/55'
                    : 'border-[#fae39c]/42'
                } shadow-[inset_0_1px_0_rgba(255,250,224,0.22),0_-8px_24px_rgba(0,0,0,0.55)]`}
                style={{
                  backgroundImage:
                    activeHeroTheme === 'ramadan'
                      ? 'radial-gradient(ellipse at 18% 0%, rgba(45,212,191,0.16) 0%, transparent 55%), radial-gradient(ellipse at 78% 120%, rgba(250,224,140,0.1) 0%, transparent 52%), linear-gradient(125deg, #062122 0%, #031516 42%, #072221 72%, #020e0f 100%)'
                      : activeHeroTheme === 'eid'
                      ? 'radial-gradient(ellipse at 20% 0%, rgba(250,224,140,0.2) 0%, transparent 52%), radial-gradient(ellipse at 82% 100%, rgba(52,211,153,0.14) 0%, transparent 55%), linear-gradient(125deg, #132c1d 0%, #0a1b12 45%, #163221 76%, #07140d 100%)'
                      : isHeroDayMode
                      ? 'radial-gradient(ellipse at 22% 0%, rgba(255,226,145,0.2) 0%, transparent 54%), radial-gradient(ellipse at 76% 110%, rgba(52,168,128,0.18) 0%, transparent 52%), linear-gradient(125deg, #0f2c22 0%, #071b15 44%, #113529 76%, #04120e 100%)'
                      : 'radial-gradient(ellipse at 16% 0%, rgba(45,155,120,0.22) 0%, transparent 52%), radial-gradient(ellipse at 74% 110%, rgba(240,200,105,0.12) 0%, transparent 50%), linear-gradient(125deg, #0a2920 0%, #051812 44%, #0d3226 76%, #03100c 100%)',
                }}
              >
                {/* Subtle Sculpted Marble Vein Diagonal Highlights */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 1000 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 w-full h-full opacity-25 mix-blend-screen"
                  fill="none"
                >
                  <path d="M-20 85 Q180 20 390 55 T790 22 T1040 60" stroke="#7fd1b9" strokeWidth="1" strokeOpacity="0.45" />
                  <path d="M60 110 Q280 50 510 78 T920 18" stroke="#fae7a5" strokeWidth="0.7" strokeOpacity="0.35" />
                  <path d="M-10 22 Q240 68 460 16 T880 80" stroke="#52b69a" strokeWidth="0.8" strokeOpacity="0.28" />
                </svg>

                {/* Balanced Marble Plinth Layout: Title + Progress | Actions */}
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 sm:gap-5">
                  {/* Right Side (RTL Start): Calligraphic Title + Reading Progress Track */}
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
                        <span className="truncate">
                          {hifzBookmark
                            ? `نیشانا حفظێ · ${hifzBookmark.surahNameAr} (${hifzBookmark.ayahNumberInSurah})`
                            : lastRead.page > 1
                            ? `دووماهی پەڕ · پەڕا ${lastRead.page} / ٦٠٤`
                            : 'ئامادەیە بۆ خاندنێ · پەڕا ١ / ٦٠٤'}
                        </span>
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

                  {/* Left Side (RTL End): Bevelled Gold CTA + Compact Offline Control */}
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
                      className="group inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl gold-cta border-b-[3px] border-[#8b5e16] text-xs sm:text-sm font-bold shadow-[inset_0_1px_0_rgba(255,252,235,0.72),0_10px_28px_rgba(227,182,90,0.4)] cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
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
                          className={`group inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 sm:px-3.5 rounded-xl border border-b-[3px] text-xs font-semibold cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_rgba(255,248,214,0.16),0_8px_20px_rgba(0,0,0,0.45)] ${
                            isPackComplete
                              ? 'bg-emerald-500/20 border-emerald-400/50 border-b-emerald-700 text-emerald-100 hover:border-emerald-300'
                              : 'bg-[#08221b]/95 border-[#d7b264]/45 border-b-[#695220] hover:border-[#fff3c4] text-[#fae7a5]'
                          }`}
                        >
                          {isPackComplete ? (
                            <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                          ) : (
                            <CloudDownload
                              className={`w-4 h-4 text-[#f2d289] shrink-0 transition-all ${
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
            </div>
          </section>
        </div>

        {/* 2. Friday-Only Smart Surah Al-Kahf Jewel Ribbon */}
        {isFriday && (
          <section className="rounded-[20px] bg-gradient-to-l from-[#0a231c] via-[#0e2d24] to-[#143b30] border border-[#fae39c]/42 ring-1 ring-[#fff8dc]/10 px-4 py-3 flex items-center justify-between gap-3 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,248,214,0.18)]">
            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#f7f2e7]">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#1a493b] to-[#071814] border border-[#f2d289]/50 shadow-[inset_0_1px_0_rgba(255,248,214,0.22)] flex items-center justify-center shrink-0">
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
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-1.5 rounded-xl gold-cta border-b-[3px] border-[#8b5e16] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer shadow-[inset_0_1px_0_rgba(255,252,235,0.68),0_6px_18px_rgba(227,182,90,0.3)] active:translate-y-[1px] active:scale-[0.98] transition-all"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>بخوینە</span>
            </button>
          </section>
        )}

        {/* 3. Dynamic 4-Phase Sky Mosque & Celestial Arc Prayer Times Card */}
        <section className="relative rounded-[24px] overflow-hidden border border-[#fae39c]/42 ring-1 ring-[#fff8dc]/10 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,248,214,0.22)] bg-[#04120e]">
          {/* Crystal-Clear Crossfading Sky Horizon Artwork */}
          <div className="relative aspect-[1376/768] sm:aspect-auto sm:h-[245px] lg:h-[310px] w-full overflow-hidden">
            <div className="relative w-full h-full sm:absolute sm:left-0 sm:top-1/2 sm:-translate-y-1/2 sm:aspect-[1376/768] sm:h-auto">
              <div className="relative w-full h-full">
                <img
                  key={skyPhase}
                  src={activePrayerSkySrc}
                  alt={skyPhaseMeta[skyPhase].alt}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover select-none contrast-[1.05] saturate-[1.08] transition-opacity duration-500"
                />

                {/* Soft Radiant Crescent Moon Aura (Night & Maghrib) */}
                {(skyPhase === 'night' || skyPhase === 'maghrib') && (
                  <div
                    aria-hidden="true"
                    style={{
                      left: skyPhase === 'maghrib' ? '80.4%' : '76%',
                      top: skyPhase === 'maghrib' ? '28%' : '26%',
                      background:
                        skyPhase === 'night'
                          ? 'radial-gradient(circle, rgba(224,242,254,0.34) 0%, rgba(125,211,252,0.14) 45%, transparent 74%)'
                          : 'radial-gradient(circle, rgba(255,244,196,0.42) 0%, rgba(250,204,21,0.16) 45%, transparent 74%)',
                    }}
                    className="royal-emblem-pulse mix-blend-screen pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 sm:w-36 sm:h-36 rounded-full blur-xl"
                  />
                )}

                {/* Faint Dawn Mist Glow (Fajr) */}
                {skyPhase === 'fajr' && (
                  <div
                    aria-hidden="true"
                    style={{
                      left: '74%',
                      top: '58%',
                      background:
                        'radial-gradient(ellipse, rgba(253,186,116,0.34) 0%, rgba(244,114,182,0.16) 42%, transparent 76%)',
                    }}
                    className="royal-emblem-pulse mix-blend-screen pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-48 h-28 sm:w-72 sm:h-40 rounded-full blur-2xl"
                  />
                )}

                {/* Warm Midday Solar Shimmer (Day) */}
                {skyPhase === 'day' && (
                  <div
                    aria-hidden="true"
                    style={{
                      left: '76%',
                      top: '28%',
                      background:
                        'radial-gradient(circle, rgba(255,250,220,0.46) 0%, rgba(250,204,21,0.18) 46%, transparent 76%)',
                    }}
                    className="royal-emblem-pulse mix-blend-screen pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-32 h-32 sm:w-48 sm:h-48 rounded-full blur-2xl"
                  />
                )}

                {/* Realistic Astronomical Pinpoint Sky Stars (Hidden in Bright Daylight) */}
                {showStars && (
                  <div className={`transition-opacity duration-700 ${starOpacityClass}`}>
                    {[
                      { left: '28.0%', top: '24.5%', bright: true, delay: '0s', dur: '4.1s' },
                      { left: '34.4%', top: '31.2%', bright: true, delay: '-1.4s', dur: '4.6s' },
                      { left: '11.2%', top: '37.8%', bright: false, delay: '-0.6s', dur: '3.7s' },
                      { left: '35.0%', top: '50.8%', bright: true, delay: '-2.3s', dur: '4.4s' },
                      { left: '45.8%', top: '40.5%', bright: false, delay: '-0.9s', dur: '4.8s' },
                      { left: '49.6%', top: '29.8%', bright: false, delay: '-1.9s', dur: '3.9s' },
                      { left: '59.8%', top: '43.2%', bright: false, delay: '-2.7s', dur: '4.5s' },
                      { left: '61.1%', top: '52.6%', bright: false, delay: '-0.4s', dur: '3.6s' },
                      { left: '64.2%', top: '47.0%', bright: false, delay: '-1.6s', dur: '4.9s' },
                      { left: '67.1%', top: '42.1%', bright: true, delay: '-3.1s', dur: '4.3s' },
                      { left: '71.2%', top: '38.4%', bright: false, delay: '-1.0s', dur: '3.8s' },
                      { left: '21.8%', top: '28.8%', bright: false, delay: '-2.2s', dur: '4.7s' },
                      { left: '54.5%', top: '21.5%', bright: false, delay: '-0.7s', dur: '4.2s' },
                      { left: '88.5%', top: '44.5%', bright: false, delay: '-2.5s', dur: '3.9s' },
                      { left: '19.4%', top: '20.2%', bright: false, delay: '-1.3s', dur: '4.5s' },
                      { left: '42.2%', top: '22.8%', bright: false, delay: '-2.9s', dur: '4.0s' },
                    ].map((star, idx) => (
                      <div
                        key={`sky-star-${idx}`}
                        aria-hidden="true"
                        style={{
                          left: star.left,
                          top: star.top,
                          animationDelay: star.delay,
                          animationDuration: star.dur,
                        }}
                        className="prayer-star-twinkle mix-blend-screen pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                      >
                        <div
                          className={`rounded-full blur-[2px] ${
                            star.bright ? 'w-3.5 h-3.5 sm:w-5 sm:h-5' : 'w-2 h-2 sm:w-3 sm:h-3'
                          }`}
                          style={{
                            background: star.bright
                              ? 'radial-gradient(circle, rgba(255,252,235,0.88) 0%, rgba(255,232,160,0.34) 42%, transparent 76%)'
                              : 'radial-gradient(circle, rgba(255,250,228,0.75) 0%, rgba(250,224,140,0.22) 48%, transparent 76%)',
                          }}
                        />
                        {star.bright && (
                          <>
                            <span className="absolute h-px w-3 sm:w-4 bg-gradient-to-r from-transparent via-[#fffbe8]/75 to-transparent" />
                            <span className="absolute w-px h-3 sm:h-4 bg-gradient-to-b from-transparent via-[#fffbe8]/75 to-transparent" />
                          </>
                        )}
                        <span
                          className={`absolute rounded-full bg-[#fffef8] ${
                            star.bright
                              ? 'w-[2.5px] h-[2.5px] sm:w-[3px] sm:h-[3px] shadow-[0_0_6px_rgba(255,248,214,0.95)]'
                              : 'w-[1.5px] h-[1.5px] sm:w-[2px] sm:h-[2px] shadow-[0_0_4px_rgba(255,244,196,0.8)]'
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Shimmering Golden Twilight Stardust Particles Above Horizon (Maghrib & Night) */}
                {(skyPhase === 'maghrib' || skyPhase === 'night') &&
                  [
                    { left: '24%', top: '44%', size: 'w-[2px] h-[2px]', delay: '0s', dur: '5.2s' },
                    { left: '31%', top: '38%', size: 'w-[1.5px] h-[1.5px]', delay: '-1.4s', dur: '6.1s' },
                    { left: '38%', top: '48%', size: 'w-[2.5px] h-[2.5px]', delay: '-2.6s', dur: '5.5s' },
                    { left: '44%', top: '53%', size: 'w-[2px] h-[2px]', delay: '-0.8s', dur: '6.4s' },
                    { left: '49%', top: '46%', size: 'w-[1.5px] h-[1.5px]', delay: '-3.2s', dur: '5.8s' },
                    { left: '53%', top: '55%', size: 'w-[2.5px] h-[2.5px]', delay: '-1.9s', dur: '5.1s' },
                    { left: '57%', top: '49%', size: 'w-[2px] h-[2px]', delay: '-4.0s', dur: '6.2s' },
                    { left: '62%', top: '58%', size: 'w-[2px] h-[2px]', delay: '-0.5s', dur: '5.7s' },
                    { left: '66%', top: '52%', size: 'w-[1.5px] h-[1.5px]', delay: '-2.3s', dur: '6.0s' },
                    { left: '52%', top: '39%', size: 'w-[1.5px] h-[1.5px]', delay: '-3.6s', dur: '5.4s' },
                    { left: '33%', top: '57%', size: 'w-[2px] h-[2px]', delay: '-1.1s', dur: '5.9s' },
                    { left: '69%', top: '56%', size: 'w-[2px] h-[2px]', delay: '-2.8s', dur: '5.3s' },
                  ].map((dust, idx) => (
                    <span
                      key={`twilight-dust-${idx}`}
                      aria-hidden="true"
                      style={{
                        left: dust.left,
                        top: dust.top,
                        animationDelay: dust.delay,
                        animationDuration: dust.dur,
                      }}
                      className={`twilight-dust-shimmer mix-blend-screen pointer-events-none absolute ${dust.size} rounded-full bg-[#ffe89e] shadow-[0_0_8px_rgba(255,224,130,0.85)]`}
                    />
                  ))}

                {/* Distant Grand Mosque Illuminated Sanctuary & Wall Lanterns (Dusk, Night, Faint Dawn) */}
                {showMosqueLamps && (
                  <div className={`transition-opacity duration-700 ${lampOpacityClass}`}>
                    <div
                      aria-hidden="true"
                      style={{
                        left: '29.8%',
                        top: '68.8%',
                        background:
                          'radial-gradient(ellipse, rgba(255,224,130,0.68) 0%, rgba(245,158,11,0.34) 45%, transparent 76%)',
                      }}
                      className="mosque-wall-lamp mix-blend-screen pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-8 h-10 sm:w-14 sm:h-16 rounded-full blur-[4px]"
                    />

                    {[
                      { left: '6.2%', top: '70.2%', delay: '0s', size: 'sm' },
                      { left: '10.4%', top: '70.2%', delay: '-0.8s', size: 'sm' },
                      { left: '13.8%', top: '70.0%', delay: '-1.5s', size: 'sm' },
                      { left: '19.6%', top: '70.2%', delay: '-0.4s', size: 'md' },
                      { left: '23.0%', top: '70.0%', delay: '-1.9s', size: 'md' },
                      { left: '25.8%', top: '69.8%', delay: '-1.1s', size: 'md' },
                      { left: '27.9%', top: '67.2%', delay: '-0.2s', size: 'lg' },
                      { left: '31.7%', top: '67.2%', delay: '-1.4s', size: 'lg' },
                      { left: '34.4%', top: '70.2%', delay: '-0.9s', size: 'md' },
                      { left: '36.8%', top: '70.4%', delay: '-2.2s', size: 'sm' },
                      { left: '38.9%', top: '70.6%', delay: '-0.5s', size: 'sm' },
                      { left: '44.3%', top: '72.2%', delay: '-1.6s', size: 'sm' },
                      { left: '46.5%', top: '72.2%', delay: '-0.3s', size: 'sm' },
                      { left: '48.8%', top: '72.2%', delay: '-1.3s', size: 'sm' },
                      { left: '51.6%', top: '72.2%', delay: '-2.0s', size: 'sm' },
                      { left: '53.6%', top: '72.0%', delay: '-0.7s', size: 'sm' },
                      { left: '3.6%', top: '39.2%', delay: '-0.5s', size: 'xs' },
                      { left: '3.6%', top: '48.2%', delay: '-1.7s', size: 'xs' },
                      { left: '16.5%', top: '27.8%', delay: '-0.9s', size: 'sm' },
                      { left: '16.5%', top: '38.8%', delay: '-2.1s', size: 'sm' },
                      { left: '28.0%', top: '43.2%', delay: '-1.2s', size: 'xs' },
                      { left: '41.4%', top: '39.2%', delay: '-0.3s', size: 'sm' },
                      { left: '41.4%', top: '48.6%', delay: '-1.8s', size: 'sm' },
                    ].map((lamp, idx) => (
                      <div
                        key={`mosque-lamp-${idx}`}
                        aria-hidden="true"
                        style={{ left: lamp.left, top: lamp.top, animationDelay: lamp.delay }}
                        className="mosque-wall-lamp mix-blend-screen pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                      >
                        <div
                          className={`rounded-full blur-[3px] ${
                            lamp.size === 'lg'
                              ? 'w-4 h-5 sm:w-6 sm:h-7'
                              : lamp.size === 'md'
                              ? 'w-3 h-4 sm:w-5 sm:h-6'
                              : 'w-2.5 h-3 sm:w-4 sm:h-4.5'
                          }`}
                          style={{
                            background:
                              'radial-gradient(circle, rgba(255,232,145,0.82) 0%, rgba(245,172,54,0.42) 48%, transparent 78%)',
                          }}
                        />
                        <span
                          className={`absolute rounded-full bg-[#fff9dc] shadow-[0_0_6px_#fde047] ${
                            lamp.size === 'lg'
                              ? 'w-1 h-1.5 sm:w-1.5 sm:h-2'
                              : 'w-[3px] h-[3px] sm:w-1 sm:h-1'
                          }`}
                        />
                      </div>
                    ))}

                    <div
                      aria-hidden="true"
                      style={{
                        left: '31%',
                        top: '80%',
                        background:
                          'radial-gradient(ellipse, rgba(250,204,88,0.28) 0%, rgba(217,119,6,0.1) 50%, transparent 76%)',
                      }}
                      className="royal-lantern-light mix-blend-screen pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-36 h-7 sm:w-60 sm:h-10 rounded-full blur-md"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Whisper-Soft Bottom Horizon Seam Melting Into Emerald Prayer Deck */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#04120e] via-[#04120e]/70 to-transparent"
            />

            {/* Subtle Celestial Sun/Moon Arc Progress Indicator (Lower End Corner) */}
            <div
              dir="ltr"
              aria-label={`دەمێ نها: ${skyPhaseMeta[skyPhase].badge}`}
              className="pointer-events-none absolute bottom-2 end-3 sm:bottom-3 sm:end-5 z-10 flex flex-col items-center gap-0.5 rounded-xl bg-[#04120e]/68 backdrop-blur-sm border border-[#fae39c]/32 px-2.5 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.48)]"
            >
              <svg viewBox="0 0 96 44" className="w-[96px] sm:w-[112px] h-[38px] sm:h-[42px] overflow-visible">
                <line
                  x1="4"
                  y1="38"
                  x2="92"
                  y2="38"
                  stroke="#fae39c"
                  strokeOpacity="0.28"
                  strokeWidth="1"
                />
                <path
                  d="M 6 38 A 42 32 0 0 1 90 38"
                  fill="none"
                  stroke="#fae39c"
                  strokeOpacity="0.3"
                  strokeWidth="1.25"
                  strokeDasharray="3 3"
                />
                {skyArc.progress > 0.004 && (
                  <path
                    d={`M 6 38 A 42 32 0 0 1 ${skyArcCx.toFixed(1)} ${skyArcCy.toFixed(1)}`}
                    fill="none"
                    stroke={skyArc.isDaytime ? '#f6d475' : '#bae6fd'}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
                <circle cx="6" cy="38" r="1.8" fill="#fae39c" fillOpacity="0.55" />
                <circle cx="90" cy="38" r="1.8" fill="#fae39c" fillOpacity="0.55" />
                <text
                  x="48"
                  y="32"
                  textAnchor="middle"
                  fill={skyArc.isDaytime ? '#fae7a5' : '#bae6fd'}
                  fillOpacity="0.88"
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {skyArc.isDaytime ? 'ڕۆژ' : 'شەڤ'}
                </text>
                <circle
                  cx={skyArcCx}
                  cy={skyArcCy}
                  r="6"
                  fill={skyArc.isDaytime ? '#facc15' : '#e0f2fe'}
                  fillOpacity="0.28"
                />
                <circle
                  cx={skyArcCx}
                  cy={skyArcCy}
                  r="3.2"
                  fill={skyArc.isDaytime ? '#fff4bd' : '#f0f9ff'}
                  stroke={skyArc.isDaytime ? '#d97706' : '#38bdf8'}
                  strokeWidth="0.9"
                />
              </svg>
              <div className="flex items-center justify-between w-full text-[9px] font-bold leading-none px-0.5 gap-2 whitespace-nowrap">
                <span className={skyArc.isDaytime ? 'text-[#fae7a5]/90' : 'text-[#e9c87a]/95'}>
                  {skyArc.isDaytime ? 'ڕۆژهەڵات' : 'مەغرەب'}
                </span>
                <span className={skyArc.isDaytime ? 'text-[#e9c87a]/95' : 'text-[#bae6fd]/90'}>
                  {skyArc.isDaytime ? 'مەغرەب' : 'ڕۆژهەڵات'}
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
                    className="royal-octagram-frame pointer-events-none absolute inset-0 w-full h-full opacity-96 text-[#f2d289]"
                  >
                    <rect
                      x="9"
                      y="9"
                      width="30"
                      height="30"
                      rx="2.5"
                      stroke="currentColor"
                      strokeWidth="1.25"
                      fill="rgba(11, 38, 30, 0.78)"
                    />
                    <rect
                      x="9"
                      y="9"
                      width="30"
                      height="30"
                      rx="2.5"
                      transform="rotate(45 24 24)"
                      stroke="#fff4c4"
                      strokeOpacity="0.92"
                      strokeWidth="1.1"
                      fill="rgba(16, 54, 42, 0.62)"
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
                      onClick={() => setCityPickerOpen(true)}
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
                className="inline-flex items-center gap-2.5 min-h-[46px] px-4 py-1.5 rounded-xl gold-cta border-b-[3px] border-[#8b5e16] text-xs sm:text-sm font-bold shadow-[inset_0_1px_0_rgba(255,252,235,0.68),0_8px_22px_rgba(227,182,90,0.34)] cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-all shrink-0"
              >
                <span className="text-xs sm:text-sm">{nextPrayerInfo.label}</span>
                <span className="font-mono-num text-sm sm:text-base font-extrabold tracking-tight tabular-nums" dir="ltr">
                  {nextPrayerInfo.countdown}
                </span>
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
                    className="royal-medallion-btn col-span-2 sm:col-span-1 py-2.5 px-3 rounded-[14px] bg-gradient-to-b from-[#d7b264]/38 to-[#7a5b21]/24 border border-[#fae39c] ring-1 ring-inset ring-[#fff8dc]/25 text-[#fff4c7] shadow-[0_0_24px_rgba(242,210,137,0.32)] flex sm:flex-col items-center justify-between sm:justify-center text-start sm:text-center min-h-[60px] cursor-pointer active:scale-95 transition-all gap-1"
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
                    className={`royal-medallion-btn py-2.5 px-3 rounded-[14px] border flex sm:flex-col items-center justify-between sm:justify-center text-start sm:text-center min-h-[60px] cursor-pointer active:scale-95 transition-all gap-1 ${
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

        {/* 4. Royal Illuminated Manuscript Daily Ayah & Zikr Sanctuary */}
        <section className="relative rounded-[24px] overflow-hidden border border-[#fae39c]/42 ring-1 ring-[#fff8dc]/10 shadow-[0_24px_56px_-18px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,248,214,0.2)] bg-gradient-to-b from-[#071f18] via-[#051611] to-[#030e0b] px-4 sm:px-10 pt-5 pb-6 space-y-4">
          {/* Warm Manuscript Halo & 4 Corner Arabesque Flourishes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-12 top-10 bottom-8 rounded-full blur-2xl opacity-35"
            style={{
              background: 'radial-gradient(ellipse at center, rgba(242,210,137,0.24) 0%, transparent 72%)',
            }}
          />
          <svg aria-hidden="true" className="pointer-events-none absolute top-3 start-3 w-5 h-5 text-[#fae39c]/45" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3">
            <path d="M2 12V2H12M5 9V5H9" />
          </svg>
          <svg aria-hidden="true" className="pointer-events-none absolute top-3 end-3 w-5 h-5 text-[#fae39c]/45" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3">
            <path d="M12 2H22V12M15 5H19V9" />
          </svg>
          <svg aria-hidden="true" className="pointer-events-none absolute bottom-3 start-3 w-5 h-5 text-[#fae39c]/45" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3">
            <path d="M2 12V22H12M5 15V19H9" />
          </svg>
          <svg aria-hidden="true" className="pointer-events-none absolute bottom-3 end-3 w-5 h-5 text-[#fae39c]/45" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3">
            <path d="M22 12V22H12M19 15V19H15" />
          </svg>

          {/* Integrated Royal Segmented Mode Switcher */}
          <div className="relative z-10 flex justify-center">
            <div className="inline-flex items-center p-1 rounded-2xl bg-[#03100c] border border-[#d7b264]/45 shadow-[inset_0_2px_6px_rgba(0,0,0,0.75)] gap-1">
              <button
                type="button"
                onClick={() =>
                  pulseActionGlow('tab-ayah', () => {
                    stopZikrAudio();
                    setDailyMode('ayah');
                  })
                }
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  dailyMode === 'ayah'
                    ? 'gold-cta border-b-2 border-[#8b5e16] shadow-[0_2px_12px_rgba(242,210,137,0.35)]'
                    : 'text-[#cfd9d2] hover:text-[#fff7d6]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="tabular-nums">ئایەتا ڕۆژانە ({DAILY_AYAH_QUOTES.length})</span>
              </button>

              <button
                type="button"
                onClick={() => pulseActionGlow('tab-zikr', () => setDailyMode('zikr'))}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  dailyMode === 'zikr'
                    ? 'gold-cta border-b-2 border-[#8b5e16] shadow-[0_2px_12px_rgba(242,210,137,0.35)]'
                    : 'text-[#cfd9d2] hover:text-[#fff7d6]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="tabular-nums">زکرێ ڕۆژانە ({DAILY_ZIKR_QUOTES.length})</span>
              </button>
            </div>
          </div>

          {/* Illuminated Hairline Divider */}
          <div className="flex items-center justify-center gap-2.5 w-full max-w-xs mx-auto opacity-85" aria-hidden="true">
            <span className="h-px flex-1 bg-gradient-to-l from-[#f2d289]/65 via-[#d7b264]/25 to-transparent" />
            <svg className="w-2.5 h-2.5 text-[#fae39c]" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0L9.9 6.1L16 8L9.9 9.9L8 16L6.1 9.9L0 8L6.1 6.1Z" />
            </svg>
            <span className="h-px flex-1 bg-gradient-to-r from-[#f2d289]/65 via-[#d7b264]/25 to-transparent" />
          </div>

          {dailyMode === 'ayah' ? (
            <div className="space-y-3 relative z-10 text-center">
              <p
                dir="rtl"
                className="font-quran text-2xl sm:text-[32px] text-[#fff6d6] leading-[2.05] drop-shadow-[0_3px_14px_rgba(0,0,0,0.65)]"
              >
                {quote.arabic}
              </p>
              <p className="text-xs sm:text-sm text-[#efeae0]/95 leading-relaxed max-w-2xl mx-auto">
                {quote.badini}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#d7b264]">
                <span className="tabular-nums">
                  ئایەت {quoteIdx + 1} ژ {DAILY_AYAH_QUOTES.length}
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() =>
                    igniteAndRun('daily-mushaf-link', () =>
                      onOpenSurah ? onOpenSurah(quote.surah, quote.ayah) : onOpenMushafPage(1)
                    )
                  }
                  className="underline decoration-[#d7b264]/60 underline-offset-4 hover:text-[#fae7a5] cursor-pointer py-1 transition-colors"
                >
                  ڤەکرنا د موسحەفێ دا ({quote.refKu})
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 relative z-10 text-center">
              <div className="flex items-center justify-center gap-2 text-xs text-[#d7b264]">
                <span className="font-semibold text-[#fae7a5]">{dailyZikr.titleKu}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  زکر {zikrIdx + 1} ژ {DAILY_ZIKR_QUOTES.length}
                </span>
              </div>
              <p
                dir="rtl"
                className="font-quran text-xl sm:text-[26px] text-[#fff3ca] leading-[1.9] drop-shadow-[0_3px_12px_rgba(0,0,0,0.6)]"
              >
                {dailyZikr.arabic}
              </p>
              <p className="text-xs sm:text-sm text-[#ebe6da]/95 leading-relaxed max-w-2xl mx-auto">
                {dailyZikr.badini}
              </p>
              <p className="text-xs text-[#d7b264]/90 leading-relaxed">
                {dailyZikr.virtueKu} <span aria-hidden="true">·</span>{' '}
                <span className="text-[#b7afa2]">ب دەنگێ {dailyZikr.reciterKu}</span>
              </p>
            </div>
          )}

          {/* Tactile 3D Manuscript Action Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 relative z-10">
            <button
              type="button"
              onClick={() => pulseActionGlow('auto', () => setAutoRotate((prev) => !prev))}
              title={
                autoRotate
                  ? 'گوهۆڕینا ئۆتۆ چالاکە — لێبدە بۆ ڕاگرتنێ'
                  : 'گوهۆڕینا ئۆتۆ ڕاگرتیە — لێبدە بۆ دەستپێکرنێ'
              }
              className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-1.5 rounded-xl border border-b-[2px] text-xs font-semibold transition-all cursor-pointer active:translate-y-[1px] active:scale-[0.98] whitespace-nowrap shrink-0 ${
                autoRotate
                  ? 'bg-[#d7b264]/20 border-[#f2d289]/60 border-b-[#8b5e16] text-[#fae7a5]'
                  : 'bg-[#092019] border-[#d7b264]/28 border-b-[#040e0b] text-[#b7afa2] hover:text-white'
              }`}
            >
              {autoRotate ? (
                <Pause className={`w-3.5 h-3.5 ${ignitedAction === 'auto' ? 'royal-icon-ignited' : ''}`} />
              ) : (
                <Play className={`w-3.5 h-3.5 ${ignitedAction === 'auto' ? 'royal-icon-ignited' : ''}`} />
              )}
              <span>ئۆتۆ</span>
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
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-1.5 rounded-xl bg-[#0a231c] border border-[#d7b264]/38 border-b-[2px] border-b-[#5a461b] text-xs font-semibold text-[#fae7a5] hover:border-[#fff3c4] hover:shadow-[0_0_16px_rgba(242,210,137,0.28)] cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <span>بهێت</span>
              <SkipForward className={`w-3.5 h-3.5 ${ignitedAction === 'next' ? 'royal-icon-ignited' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => pulseActionGlow('copy', handleCopyQuote)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-1.5 rounded-xl bg-[#0a231c] border border-[#d7b264]/38 border-b-[2px] border-b-[#5a461b] text-xs font-semibold text-[#fae7a5] hover:border-[#fff3c4] hover:shadow-[0_0_16px_rgba(242,210,137,0.28)] cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <span>{copiedQuote ? 'کۆپی بوو' : 'کۆپی'}</span>
              {copiedQuote ? (
                <Check className="w-3.5 h-3.5 text-emerald-300 royal-icon-ignited" />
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
              className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 py-1.5 rounded-xl border border-b-[3px] text-xs font-semibold cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 ${
                dailyMode === 'zikr' && zikrPlaying
                  ? 'gold-cta border-[#fff3c4] border-b-[#8b5e16] font-bold shadow-[0_0_18px_rgba(250,227,156,0.45)]'
                  : 'bg-[#0c2920] border-[#d7b264]/45 border-b-[#695220] text-[#fae7a5] hover:border-[#fff3c4] hover:shadow-[0_0_16px_rgba(242,210,137,0.3)]'
              }`}
            >
              {dailyMode === 'zikr' && zikrPlaying ? (
                <Square className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Volume2 className={`w-3.5 h-3.5 ${ignitedAction === 'listen' ? 'royal-icon-ignited' : ''}`} />
              )}
              <span>گوهلێبوون</span>
            </button>
          </div>
        </section>

        {/* 5. Three Curated Royal Sanctuary Sections with Sculpted Jewel Medallions */}
        <div className="space-y-7 pt-2">
          {sectionGroups.map((group) => (
            <section key={group.id} className="space-y-3.5">
              {/* Architectural Section Heading with Octagram Jewel & Filigree Hairline */}
              <div className="flex items-center gap-2.5 px-1">
                <div className="w-6 h-6 rounded-lg bg-[#09211b] border border-[#f2d289]/45 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(242,210,137,0.2)]">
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
                <h2 className="font-amiri text-[20px] sm:text-[23px] font-bold bg-gradient-to-b from-[#fff7d6] to-[#d9a742] bg-clip-text text-transparent whitespace-nowrap">
                  {group.heading}
                </h2>
                <div
                  aria-hidden="true"
                  className="h-px flex-1 bg-gradient-to-l from-transparent via-[#e3b659]/55 to-[#e3b659]/20"
                />
                <span className="text-[11px] font-mono-num tabular-nums text-[#d7b264]/75 shrink-0">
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
                        className={`group royal-medallion-btn royal-card-interactive royal-card-rim-glint col-span-full relative overflow-hidden rounded-[22px] flex flex-col sm:flex-row items-stretch text-start transition-all duration-200 cursor-pointer border border-b-[3px] shadow-[inset_0_1px_0_rgba(255,248,214,0.24),0_18px_38px_-16px_rgba(0,0,0,0.88)] active:translate-y-[1px] active:scale-[0.99] ${
                          isIgnited
                            ? 'bg-[#143d31] border-[#fff3c4] border-b-[#9e6c1a] shadow-[0_0_32px_rgba(255,243,196,0.55)]'
                            : 'bg-gradient-to-l from-[#0c2d23] via-[#082019] to-[#051410] border-[#fae39c]/50 border-b-[#6b5320] hover:border-[#fff3c4]'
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
                            className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#071c16] via-transparent to-transparent sm:bg-gradient-to-r sm:from-[#071c16] sm:via-[#071c16]/15 sm:to-transparent"
                          />
                        </div>

                        {/* Content & Sculpted Medallion Panel */}
                        <div className="relative flex-1 p-4 sm:p-5 flex items-center justify-between gap-3.5 min-w-0 bg-gradient-to-l from-[#071c16] via-[#061813] to-[#04110d]">
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-10 start-6 w-48 h-28 rounded-full blur-2xl opacity-35"
                            style={{
                              background:
                                'radial-gradient(circle, rgba(250,224,140,0.45) 0%, transparent 72%)',
                            }}
                          />
                          <svg aria-hidden="true" className="pointer-events-none absolute bottom-2.5 end-2.5 w-4 h-4 text-[#fae39c]/45" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3">
                            <path d="M18 10V18H10" />
                          </svg>

                          <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
                            <div className="royal-octagram-seal relative w-12 h-12 sm:w-[52px] sm:h-[52px] rounded-full shadow-[0_8px_18px_rgba(0,0,0,0.68)] flex items-center justify-center shrink-0">
                              <svg
                                aria-hidden="true"
                                viewBox="0 0 48 48"
                                fill="none"
                                className="royal-octagram-frame pointer-events-none absolute inset-0 w-full h-full opacity-92 text-[#f2d289]"
                              >
                                <rect
                                  x="9"
                                  y="9"
                                  width="30"
                                  height="30"
                                  rx="2.5"
                                  stroke="currentColor"
                                  strokeWidth="1.25"
                                  fill="rgba(11, 38, 30, 0.72)"
                                />
                                <rect
                                  x="9"
                                  y="9"
                                  width="30"
                                  height="30"
                                  rx="2.5"
                                  transform="rotate(45 24 24)"
                                  stroke="#fff2bd"
                                  strokeOpacity="0.88"
                                  strokeWidth="1.1"
                                  fill="rgba(14, 48, 38, 0.55)"
                                />
                                <circle
                                  cx="24"
                                  cy="24"
                                  r="16.2"
                                  stroke="currentColor"
                                  strokeOpacity="0.45"
                                  strokeWidth="0.7"
                                />
                              </svg>
                              {isIgnited && (
                                <span
                                  aria-hidden="true"
                                  className="royal-burst-ring pointer-events-none absolute -inset-2 rounded-full border-2 border-[#fff3c4]"
                                />
                              )}
                              <div className="relative z-10 flex items-center justify-center">
                                <SectionEmblem id={card.id} ignited={isIgnited} />
                              </div>
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="font-amiri text-lg sm:text-xl font-bold text-[#fff4ce] leading-snug">
                                {card.title}
                              </p>
                              <p className="text-xs sm:text-[13px] text-[#d9d0be] mt-0.5 leading-snug">
                                {card.subtitle}
                              </p>
                            </div>
                          </div>

                          <span className="relative z-10 inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#d7b264]/16 border border-[#f2d289]/45 group-hover:border-[#fff3c4] group-hover:bg-[#d7b264]/26 text-xs font-bold text-[#fae7a5] transition-all whitespace-nowrap shrink-0">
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
                      className={`group royal-medallion-btn royal-card-interactive royal-card-rim-glint col-span-1 relative overflow-hidden rounded-[20px] flex flex-col text-start transition-all duration-200 cursor-pointer border border-b-[3px] shadow-[inset_0_1px_0_rgba(255,248,214,0.16),0_12px_28px_-14px_rgba(0,0,0,0.85)] active:translate-y-[1px] active:scale-[0.97] ${
                        isIgnited
                          ? 'bg-[#143d31] border-[#fff3c4] border-b-[#9e6c1a] shadow-[0_0_30px_rgba(255,243,196,0.55)]'
                          : card.featuredGlow
                          ? 'bg-[#071b15] border-[#fae39c]/68 border-b-[#856224] shadow-[inset_0_1px_0_rgba(255,248,214,0.28),0_12px_28px_-14px_rgba(0,0,0,0.85),0_0_18px_-10px_rgba(242,210,137,0.34)] hover:border-[#fff3c4] hover:shadow-[0_14px_30px_-12px_rgba(242,210,137,0.42)]'
                          : 'bg-[#071b15] border-[#fae39c]/55 border-b-[#695220] hover:border-[#fff3c4] hover:shadow-[0_14px_30px_-12px_rgba(242,210,137,0.34)]'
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

                        {/* Octagram 8-Point Islamic Star Jewel Crest (Leaves emblem unchanged) */}
                        <div className="royal-octagram-seal absolute bottom-1.5 end-2 z-30 w-10 h-10 rounded-full shadow-[0_6px_14px_rgba(0,0,0,0.85)] flex items-center justify-center">
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 40 40"
                            fill="none"
                            className="royal-octagram-frame pointer-events-none absolute inset-0 w-full h-full opacity-92 text-[#f2d289]"
                          >
                            <rect
                              x="7.5"
                              y="7.5"
                              width="25"
                              height="25"
                              rx="2"
                              stroke="currentColor"
                              strokeWidth="1.2"
                              fill="rgba(7, 25, 20, 0.88)"
                            />
                            <rect
                              x="7.5"
                              y="7.5"
                              width="25"
                              height="25"
                              rx="2"
                              transform="rotate(45 20 20)"
                              stroke="#fff2bd"
                              strokeOpacity="0.9"
                              strokeWidth="1.05"
                              fill="rgba(13, 45, 36, 0.72)"
                            />
                            <circle
                              cx="20"
                              cy="20"
                              r="13.2"
                              stroke="currentColor"
                              strokeOpacity="0.42"
                              strokeWidth="0.65"
                            />
                          </svg>
                          {isIgnited && (
                            <span
                              aria-hidden="true"
                              className="royal-burst-ring pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#fff3c4]"
                            />
                          )}
                          <div className="relative z-10 flex items-center justify-center">
                            <SectionEmblem id={card.id} ignited={isIgnited} sizeClassName="w-[21px] h-[21px]" />
                          </div>
                        </div>
                      </div>

                      {/* Carved Gold Seam */}
                      <div
                        aria-hidden="true"
                        className="h-px w-full bg-gradient-to-r from-transparent via-[#e3b659]/45 to-transparent shrink-0"
                      />

                      {/* Emerald Deck Typography */}
                      <div className="relative z-10 w-full flex-1 px-3 py-2.5 sm:px-3.5 sm:py-3 flex flex-col justify-center bg-gradient-to-b from-[#071c16] to-[#04110d]">
                        <p className="text-[13px] sm:text-sm font-bold text-[#f8f4eb] leading-snug truncate">
                          {card.title}
                        </p>
                        <p className="text-[11px] text-[#c7bfb2] mt-0.5 leading-snug line-clamp-1 sm:line-clamp-2">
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
        <footer className="pt-8 pb-3 text-center text-xs text-[#9eb3a6] space-y-2">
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
          <div className="pt-0.5">
            <PrivacyPolicyFooterLink />
          </div>
          <ApkUpdateFooterAction />
        </footer>
      </div>
    </div>
  );
};
