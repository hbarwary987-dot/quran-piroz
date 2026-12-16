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
import royalHeroImg from '../assets/images/royal_mihrab_mushaf_hero_1796818937040.jpg';
import prayerHorizonImg from '../assets/images/prayer_twilight_horizon_1796818937193.jpg';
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
  applyPrayerOffsets,
  detectUserLocationCity,
  fetchPrayerTimesByCity,
  getPrayerOffsets,
} from '../services/prayerApi';
import { PWAInstallButton } from './PWAInstallButton';
import { ApkUpdateFooterAction } from './ApkUpdateBanner';
import { SectionEmblem } from './SectionEmblem';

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
  const zikrAudioRef = useRef<HTMLAudioElement | null>(null);
  const navTimerRef = useRef<number | null>(null);
  const heroCardRef = useRef<HTMLElement | null>(null);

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
    window.addEventListener('storage', load);
    return () => {
      window.removeEventListener('prayer-calc-updated', load);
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

  const prayerItems = useMemo(() => {
    if (!prayerData) {
      return [
        { key: 'Fajr', label: 'سپێدە', time: '05:33' },
        { key: 'Dhuhr', label: 'نیڤرۆ', time: '11:58' },
        { key: 'Asr', label: 'ئێڤار', time: '14:34' },
        { key: 'Maghrib', label: 'مەغرەب', time: '16:52' },
        { key: 'Isha', label: 'عیشا', time: '18:19' },
      ];
    }
    const adj = applyPrayerOffsets(prayerData.timings, prayerOffsets);
    return [
      { key: 'Fajr', label: 'سپێدە', time: adj.Fajr },
      { key: 'Dhuhr', label: 'نیڤرۆ', time: adj.Dhuhr },
      { key: 'Asr', label: 'ئێڤار', time: adj.Asr },
      { key: 'Maghrib', label: 'مەغرەب', time: adj.Maghrib },
      { key: 'Isha', label: 'عیشا', time: adj.Isha },
    ];
  }, [prayerData, prayerOffsets]);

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
          title: 'تەحسین دوسکی',
          subtitle: 'تەفسیر و ژیاننامە و کتێبێن زانای ب دەنگ و نڤیسین',
          featuredWide: true,
          featuredGlow: true,
        },
        { id: 'hadith', title: 'فەرموودە', subtitle: '٢٥ سەحیح' },
        { id: 'tajweed', title: 'فێربوونا تەجویدی', subtitle: 'ب ڕەنگێن تەجویدی' },
        { id: 'wudu_prayer', title: 'دەستنڤێژ و نڤێژ', subtitle: 'ڕێبەر · دەنگ' },
        { id: 'fiqh_qa', title: 'پرسیارێن فقهی', subtitle: '٢٠ بەرسڤ · دەلیل' },
      ],
    },
    {
      id: 'family_service',
      heading: 'پەروەردە، سیرەت و ئامراز',
      gridClass: 'grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3',
      cards: [
        { id: 'kids', title: 'قورئان بۆ زارۆکان', subtitle: 'ئەکادیمیا · جزء عمّ', featuredGlow: true },
        { id: 'quiz', title: 'پێشبرکیا ئایینی', subtitle: '٣٠ پرسیار بۆ گەنجان' },
        { id: 'seerah', title: 'سیرەت و ٩٩ ناڤ', subtitle: 'کتێبا سیرەتێ · ٩٩ ناڤ' },
        { id: 'zakat', title: 'حاسبا زەکاتێ', subtitle: '٢.٥٪ · نیساب' },
        { id: 'calendar', title: 'ڕۆژژمێرا کۆچی', subtitle: 'بۆنە · گوهۆڕین' },
        { id: 'search', title: 'لێگەڕیانا قورئانی', subtitle: 'عەرەبی و بادینی' },
      ],
    },
  ];

  const mushafProgressPct = Math.max(2, Math.min(100, Math.round(((lastRead.page || 1) / 604) * 100)));
  const nextPrayerItem = prayerItems.find((p) => p.key === nextPrayerInfo.key) ?? prayerItems[0];
  const otherPrayerItems = prayerItems.filter((p) => p.key !== nextPrayerInfo.key);

  return (
    <div className="relative pb-28">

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
        {/* 1. 3D Royal Mihrab & Illuminated Mushaf Sanctuary Hero Card */}
        <div className="hero-3d-stage">
          <section
            ref={heroCardRef}
            onPointerMove={handleHeroPointerMove}
            onPointerLeave={handleHeroPointerLeave}
            className="hero-3d-card relative rounded-[28px] border border-[#fae39c]/48 ring-1 ring-[#fff8dc]/12 shadow-[0_32px_74px_-18px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,248,214,0.3)] bg-[#04120e]"
          >
            {/* Inner Clipped Container Preserving 3D Depth Layers Outside */}
            <div className="relative rounded-[27px] overflow-hidden bg-[#04120e]">
              {/* Crystal-Clear Unobstructed 3D Mihrab & Illuminated Mushaf Stage */}
              <div className="relative aspect-[1376/768] sm:aspect-auto sm:h-[290px] lg:h-[340px] w-full overflow-hidden">
                {/* Exact Aspect-Locked Artwork + Wall-Lantern Illumination Stage */}
                <div className="relative w-full h-full sm:absolute sm:left-0 sm:top-1/2 sm:-translate-y-1/2 sm:aspect-[1376/768] sm:h-auto">
                  <div className="hero-3d-artwork-breath relative w-full h-full">
                    <img
                      src={royalHeroImg}
                      alt="میحرابا شاهانە و مصحەفا رۆناک"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-100 select-none contrast-[1.05] saturate-[1.1]"
                    />

                    {/* Living Animated Candlelight Radiating Directly From the 2 Wall Lanterns Inside the Image */}
                    {[
                      { left: '8.3%', top: '49%', glowDelay: '0s' },
                      { left: '91.7%', top: '49%', glowDelay: '-2.1s' },
                    ].map((wallLantern, idx) => (
                      <div
                        key={idx}
                        aria-hidden="true"
                        style={{ left: wallLantern.left, top: wallLantern.top }}
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                      >
                        {/* Wide Warm Amber Spill Onto Adjacent Emerald Columns & Alcoves */}
                        <div
                          style={{
                            animationDelay: wallLantern.glowDelay,
                            background:
                              'radial-gradient(circle, rgba(255,236,158,0.68) 0%, rgba(245,179,66,0.34) 36%, rgba(217,119,6,0.12) 60%, transparent 76%)',
                          }}
                          className="royal-lantern-light mix-blend-screen w-24 h-28 sm:w-40 sm:h-48 rounded-full blur-xl"
                        />
                        {/* Soft Vertical Light Ray Grazing Marble Floor */}
                        <div
                          style={{
                            animationDelay: wallLantern.glowDelay,
                            background:
                              'linear-gradient(to bottom, rgba(255,244,199,0.45) 0%, rgba(245,186,74,0.18) 55%, transparent 100%)',
                          }}
                          className="royal-lantern-light mix-blend-screen absolute top-2 w-8 h-20 sm:w-12 sm:h-32 rounded-full blur-md"
                        />
                        {/* Flickering Bright Candle Core Inside the Wall Lantern Glass */}
                        <div
                          style={{
                            animationDelay: wallLantern.glowDelay,
                            background:
                              'radial-gradient(circle, rgba(255,253,235,0.95) 0%, rgba(253,224,71,0.58) 48%, transparent 78%)',
                          }}
                          className="royal-candle-core mix-blend-screen absolute w-6 h-10 sm:w-10 sm:h-14 rounded-full blur-[3px]"
                        />
                      </div>
                    ))}

                    {/* Subtle Warm Volumetric Light & Motes Rising From the Open Mushaf */}
                    <div
                      aria-hidden="true"
                      className="royal-emblem-pulse mix-blend-screen pointer-events-none absolute left-1/2 top-[60%] -translate-x-1/2 -translate-y-1/2 w-48 sm:w-72 h-28 rounded-full blur-2xl"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(255,232,150,0.28) 0%, rgba(217,119,6,0.1) 48%, transparent 74%)',
                      }}
                    />
                    {[
                      { left: '46%', top: '54%', delay: '0s', size: 'w-1.5 h-1.5' },
                      { left: '50%', top: '47%', delay: '1.1s', size: 'w-2 h-2' },
                      { left: '54%', top: '53%', delay: '2.2s', size: 'w-1.5 h-1.5' },
                      { left: '48%', top: '41%', delay: '1.7s', size: 'w-1 h-1' },
                      { left: '52%', top: '40%', delay: '2.8s', size: 'w-1 h-1' },
                    ].map((mote, idx) => (
                      <span
                        key={idx}
                        aria-hidden="true"
                        style={{ left: mote.left, top: mote.top, animationDelay: mote.delay }}
                        className={`royal-mote pointer-events-none absolute ${mote.size} rounded-full bg-[#fff7d6] shadow-[0_0_10px_#fae39c]`}
                      />
                    ))}
                  </div>
                </div>

                {/* Top Edge Scrim Only (Leaves Central Mihrab & Open Mushaf 100% Clear) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#03100d]/75 via-[#03100d]/30 to-transparent"
                />
                {/* Soft Bottom Seam Blending Marble Floor Into Sanctuary Deck */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#04120e] via-[#04120e]/75 to-transparent"
                />

                {/* 3D Pointed Mihrab Archway Gold Trim Frame */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 900 260"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                  fill="none"
                >
                  <defs>
                    <linearGradient id="archRim3D" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#8d5e14" stopOpacity="0.3" />
                      <stop offset="18%" stopColor="#fae7a5" stopOpacity="0.72" />
                      <stop offset="50%" stopColor="#fff9e2" stopOpacity="0.92" />
                      <stop offset="82%" stopColor="#fae7a5" stopOpacity="0.72" />
                      <stop offset="100%" stopColor="#8d5e14" stopOpacity="0.3" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M14 256 L14 115 Q16 26 146 22 Q325 18 450 5 Q575 18 754 22 Q884 26 886 115 L886 256"
                    stroke="url(#archRim3D)"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M22 252 L22 118 Q24 34 152 30 Q330 26 450 13 Q570 26 748 30 Q876 34 878 118 L878 252"
                    stroke="url(#archRim3D)"
                    strokeWidth="0.7"
                    strokeOpacity="0.55"
                  />
                </svg>

                {/* Quiet Unboxed Hijri Date Perched Cleanly at Top Crown Apex */}
                <div className="pointer-events-none absolute inset-x-0 top-3 sm:top-4 flex items-center justify-center z-20 px-16">
                  <div className="flex items-center gap-2 text-[10px] sm:text-xs font-semibold tracking-wide text-[#fff4c7] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                    <span className="h-px w-4 sm:w-8 bg-gradient-to-l from-[#fae39c]/80 to-transparent" aria-hidden="true" />
                    <span>{prayerData?.hijriDate ?? 'دەمێ کۆچی'}</span>
                    <span className="h-px w-4 sm:w-8 bg-gradient-to-r from-[#fae39c]/80 to-transparent" aria-hidden="true" />
                  </div>
                </div>
              </div>

              {/* Lower 3D Sanctuary Title, Progress & Tactile Actions Deck */}
              <div className="hero-3d-depth-mid relative z-10 px-4 sm:px-10 pt-2 pb-6 sm:pb-8 flex flex-col items-center text-center bg-gradient-to-b from-[#04120e] via-[#051813] to-[#030d0a]">
                {/* Carved 3D Gold Threshold Divider */}
                <div className="mb-3 flex items-center justify-center gap-2.5 w-full max-w-xs" aria-hidden="true">
                  <span className="h-px flex-1 bg-gradient-to-l from-[#f2d289]/80 via-[#d7b264]/35 to-transparent" />
                  <svg className="w-3.5 h-3.5 text-[#fff3c4] drop-shadow-[0_0_8px_rgba(250,227,156,0.75)]" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M8 0L10.1 5.9L16 8L10.1 10.1L8 16L5.9 10.1L0 8L5.9 5.9Z" />
                  </svg>
                  <span className="h-px flex-1 bg-gradient-to-r from-[#f2d289]/80 via-[#d7b264]/35 to-transparent" />
                </div>

                {/* Single 3D Sculpted Gold Calligraphic Headline */}
                <h1 className="font-amiri text-[34px] sm:text-[46px] font-bold leading-tight bg-gradient-to-b from-[#fffbe8] via-[#f0c768] to-[#9e6c1a] bg-clip-text text-transparent [filter:drop-shadow(0_2px_0_rgba(74,44,6,0.95))_drop-shadow(0_10px_22px_rgba(0,0,0,0.95))] text-balance">
                  قورئانا پیرۆز
                </h1>

                {/* Clean Dot-Separated Metadata (Zero Pills) */}
                <p className="mt-1 text-[11px] sm:text-[13px] text-[#e6dfd0]/90">
                  ٦٠٤ پەڕە · تەجوید · تەفسیرا بادینی · ٣٠ قورئان خوین
                </p>

                {/* Unboxed 3D Recessed Groove Progress Track */}
                <div className="w-full max-w-md mt-4 space-y-2">
                  <div className="flex items-center justify-between gap-3 text-[11px] sm:text-xs text-[#fae7a5] font-medium">
                    <span className="truncate">
                      {hifzBookmark
                        ? `نیشانا حفظێ · ${hifzBookmark.surahNameAr} (${hifzBookmark.ayahNumberInSurah})`
                        : lastRead.page > 1
                        ? `دووماهی پەڕێ خواندێ · پەڕا ${lastRead.page} ژ ٦٠٤`
                        : 'ئامادەیە بۆ خواندنێ · پەڕا ١ ژ ٦٠٤'}
                    </span>
                    <span className="font-mono-num tabular-nums text-[#f2d289] shrink-0">{mushafProgressPct}٪</span>
                  </div>
                  <progress
                    value={mushafProgressPct}
                    max={100}
                    aria-label="پێشکەفتنا خواندنا قورئانێ"
                    className="block h-2 w-full overflow-hidden rounded-full bg-[#020a07] border border-[#d7b264]/30 shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)] [&::-webkit-progress-bar]:bg-[#020a07] [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fff7d6] [&::-webkit-progress-value]:via-[#e5b95b] [&::-webkit-progress-value]:to-[#a6711c] [&::-moz-progress-bar]:bg-[#e5b95b]"
                  />
                </div>

                {/* Tactile 3D Bevelled Sanctuary Buttons */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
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
                    className="group inline-flex items-center gap-2 min-h-[44px] px-5 sm:px-6 py-2.5 rounded-xl gold-cta border-b-[3px] border-[#8b5e16] text-xs sm:text-sm font-bold shadow-[inset_0_1px_0_rgba(255,252,235,0.72),0_10px_28px_rgba(227,182,90,0.4)] cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                  >
                    <BookOpen
                      className={`w-4 h-4 transition-transform ${
                        ignitedCard === 'mushaf-continue'
                          ? 'royal-icon-ignited'
                          : 'royal-emblem-float group-hover:scale-110'
                      }`}
                    />
                    <span>بەردەوامیا خواندنێ</span>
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
                    return (
                      <button
                        type="button"
                        onClick={() => pulseActionGlow('offline-pack', onOpenOfflineManager)}
                        className={`group inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-b-[3px] text-xs sm:text-sm font-semibold cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_rgba(255,248,214,0.16),0_8px_20px_rgba(0,0,0,0.45)] ${
                          isPackComplete
                            ? 'bg-emerald-500/20 border-emerald-400/50 border-b-emerald-700 text-emerald-100 hover:border-emerald-300'
                            : 'bg-[#0b261f] border-[#d7b264]/45 border-b-[#695220] hover:border-[#fff3c4] text-[#fae7a5]'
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
                        <span>
                          {isPackComplete
                            ? 'بێ ئینتەرنێت ئامادەیە'
                            : hasAnyOffline
                            ? `بێ ئینتەرنێت (${offlineSummary?.surahsAudioCount ?? 0}/١١٤)`
                            : 'دابەزاندنا بێ ئینتەرنێت (١ کلیک)'}
                        </span>
                      </button>
                    );
                  })()}

                  <PWAInstallButton />
                </div>
              </div>
            </div>

          </section>
        </div>

        {/* 2. Friday-Only Smart Surah Al-Kahf Jewel Ribbon */}
        {isFriday && (
          <section className="rounded-[16px] bg-gradient-to-l from-[#0c2720] to-[#153e33] border border-[#f2d289]/45 px-4 py-3 flex items-center justify-between gap-3 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#f5f1e8]">
              <div className="w-9 h-9 rounded-xl bg-[#071814] border border-[#f2d289]/50 flex items-center justify-center shrink-0">
                <MinaretIcon className="w-4 h-4 text-[#fae7a5]" />
              </div>
              <span className="font-medium">ئەڤرۆ ئەینی یە، سورەتا الکهف ژبیر نەکە</span>
            </div>
            <button
              type="button"
              onClick={() =>
                igniteAndRun('kahf-btn', () =>
                  onOpenSurah ? onOpenSurah(18, 1) : onOpenMushafPage(293)
                )
              }
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-1.5 rounded-xl gold-cta text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>بخوینە</span>
            </button>
          </section>
        )}

        {/* 3. Spacious Twilight Mosque Prayer Times Horizon */}
        <section className="emerald-card rounded-[20px] overflow-hidden">
          <div className="relative px-4 pt-5 pb-4 flex flex-wrap items-center justify-between gap-3 overflow-hidden">
            <img
              src={prayerHorizonImg}
              alt="ئاسۆیا مزگەفتێ د ئێڤارێ دا"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-[50%_38%] opacity-85 pointer-events-none select-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#04110e]/25 via-[#04110e]/45 to-[#061813]/96 pointer-events-none"
            />

            <div className="relative z-10 flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#071814]/85 border border-[#f2d289]/45 flex items-center justify-center shrink-0">
                <SectionEmblem id="prayer" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="text-sm sm:text-base font-bold text-[#fae7a5]">دەمێن بانگان ·</h2>
                  <button
                    type="button"
                    onClick={() => setCityPickerOpen(true)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#071814]/85 border border-[#d7b264]/45 hover:border-[#fae7a5] text-xs font-bold text-[#fff3c4] cursor-pointer"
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
                <p className="text-[11px] text-[#d5d0c4] mt-0.5">بۆ قیبله‌نما و زەنگێ بانگان لێبدە</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => igniteAndNavigate('prayer-cta', 'prayer')}
              className="relative z-10 inline-flex items-center gap-2 min-h-[44px] px-4 py-1.5 rounded-xl gold-cta text-xs sm:text-sm font-bold cursor-pointer active:scale-95 transition-transform shrink-0"
            >
              <span>{nextPrayerInfo.label}</span>
              <span className="font-mono-num tabular-nums" dir="ltr">
                {nextPrayerInfo.countdown}
              </span>
            </button>
          </div>

          <div className="px-3 sm:px-4 pb-4 pt-2 bg-[#061813]/94">
            {/* Mobile-Spacious Layout: Featured Active Prayer + 4 Breathing Tiles; Desktop: 5 Columns */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={() => igniteAndNavigate(`prayer-${nextPrayerItem.key}`, 'prayer')}
                data-ignited={ignitedCard === `prayer-${nextPrayerItem.key}` ? 'true' : undefined}
                className="royal-medallion-btn col-span-2 sm:col-span-1 py-2.5 px-3 rounded-[14px] bg-gradient-to-b from-[#d7b264]/36 to-[#7a5b21]/22 border border-[#fae39c] text-[#fff4c7] shadow-[0_0_24px_rgba(242,210,137,0.3)] flex sm:flex-col items-center justify-between sm:justify-center text-start sm:text-center min-h-[54px] cursor-pointer active:scale-95 transition-all"
              >
                <div className="flex sm:flex-col items-center gap-1.5 sm:gap-0.5">
                  <span className="text-xs sm:text-sm font-bold">{nextPrayerItem.label}</span>
                  <span className="text-[10px] text-[#fae7a5]/85 sm:hidden">نڤێژا بهێت</span>
                </div>
                <p className="font-mono-num text-xs sm:text-sm font-bold mt-0 sm:mt-1 tabular-nums" dir="ltr">
                  {format12h(nextPrayerItem.time)}
                </p>
              </button>

              {otherPrayerItems.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => igniteAndNavigate(`prayer-${p.key}`, 'prayer')}
                  data-ignited={ignitedCard === `prayer-${p.key}` ? 'true' : undefined}
                  className="royal-medallion-btn py-2.5 px-3 rounded-[14px] bg-[#081915]/92 border border-[#d7b264]/24 hover:border-[#fae39c]/70 text-[#f5f1e8] flex sm:flex-col items-center justify-between sm:justify-center text-start sm:text-center min-h-[54px] cursor-pointer active:scale-95 transition-all"
                >
                  <p className="text-xs font-bold">{p.label}</p>
                  <p className="font-mono-num text-[11px] sm:text-xs sm:mt-1 text-[#c6bfb2] tabular-nums" dir="ltr">
                    {format12h(p.time)}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Illuminated Manuscript Daily Ayah & Zikr Cartouche */}
        <section className="relative pt-5">
          <div className="absolute top-0 inset-x-0 flex justify-center z-20">
            <div className="inline-flex items-center p-1 rounded-2xl bg-[#071814] border border-[#d7b264]/65 shadow-[0_8px_22px_rgba(0,0,0,0.75)] gap-1">
              <button
                type="button"
                onClick={() =>
                  pulseActionGlow('tab-ayah', () => {
                    stopZikrAudio();
                    setDailyMode('ayah');
                  })
                }
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  dailyMode === 'ayah' ? 'gold-cta shadow-[0_0_14px_rgba(242,210,137,0.45)]' : 'text-[#cfd9d2] hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>ئایەتا ڕۆژانە ({DAILY_AYAH_QUOTES.length})</span>
              </button>

              <button
                type="button"
                onClick={() => pulseActionGlow('tab-zikr', () => setDailyMode('zikr'))}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  dailyMode === 'zikr' ? 'gold-cta shadow-[0_0_14px_rgba(242,210,137,0.45)]' : 'text-[#cfd9d2] hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>زکرێ ڕۆژانە ({DAILY_ZIKR_QUOTES.length})</span>
              </button>
            </div>
          </div>

          <div className="emerald-card rounded-[20px] pt-10 pb-6 px-5 sm:px-12 relative overflow-hidden space-y-4">
            <div
              aria-hidden="true"
              className="absolute inset-x-10 top-6 bottom-6 rounded-full pointer-events-none blur-2xl opacity-35"
              style={{
                background: 'radial-gradient(ellipse at center, rgba(242,210,137,0.22) 0%, transparent 72%)',
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-1.5 rounded-[15px] border border-[#d7b264]/28 pointer-events-none"
            />
            <svg aria-hidden="true" className="absolute top-3 start-3 w-5 h-5 text-[#fae39c]/45 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M2 12V2H12M5 9V5H9" />
            </svg>
            <svg aria-hidden="true" className="absolute top-3 end-3 w-5 h-5 text-[#fae39c]/45 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M12 2H22V12M15 5H19V9" />
            </svg>
            <svg aria-hidden="true" className="absolute bottom-3 start-3 w-5 h-5 text-[#fae39c]/45 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M2 12V22H12M5 15V19H9" />
            </svg>
            <svg aria-hidden="true" className="absolute bottom-3 end-3 w-5 h-5 text-[#fae39c]/45 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M22 12V22H12M19 15V19H15" />
            </svg>
            <svg
              aria-hidden="true"
              className="hidden sm:block absolute start-2 inset-y-3 h-[calc(100%-1.5rem)] w-5 text-[#d7b264]/35 pointer-events-none"
              viewBox="0 0 24 120"
              preserveAspectRatio="none"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            >
              <path d="M21 0V120M12 0L21 15L12 30L21 45L12 60L21 75L12 90L21 105L12 120M12 0L3 15L12 30L3 45L12 60L3 75L12 90L3 105L12 120" />
            </svg>
            <svg
              aria-hidden="true"
              className="hidden sm:block absolute end-2 inset-y-3 h-[calc(100%-1.5rem)] w-5 text-[#d7b264]/35 pointer-events-none"
              viewBox="0 0 24 120"
              preserveAspectRatio="none"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            >
              <path d="M3 0V120M12 0L3 15L12 30L3 45L12 60L3 75L12 90L3 105L12 120M12 0L21 15L12 30L21 45L12 60L21 75L12 90L21 105L12 120" />
            </svg>

            {dailyMode === 'ayah' ? (
              <div className="space-y-2.5 relative z-10 text-center">
                <p
                  dir="rtl"
                  className="font-quran text-2xl sm:text-[31px] text-[#fff2c8] leading-[2.05] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
                >
                  {quote.arabic}
                </p>
                <p className="text-xs sm:text-sm text-[#efeae0] leading-relaxed max-w-2xl mx-auto">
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
                    className="underline hover:text-[#fae7a5] cursor-pointer py-1"
                  >
                    ڤەکرنا د موسحەفێ دا ({quote.refKu})
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 relative z-10 text-center">
                <div className="flex items-center justify-center gap-2 text-xs text-[#d7b264]">
                  <span>{dailyZikr.titleKu}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    زکر {zikrIdx + 1} ژ {DAILY_ZIKR_QUOTES.length}
                  </span>
                </div>
                <p
                  dir="rtl"
                  className="font-quran text-xl sm:text-2xl text-[#faecc1] leading-relaxed"
                >
                  {dailyZikr.arabic}
                </p>
                <p className="text-xs sm:text-sm text-[#ebe6da] leading-relaxed max-w-2xl mx-auto">
                  {dailyZikr.badini}
                </p>
                <p className="text-xs text-[#d7b264]/90 leading-relaxed">
                  {dailyZikr.virtueKu} · <span className="text-[#b7afa2]">ب دەنگێ {dailyZikr.reciterKu}</span>
                </p>
              </div>
            )}

            {/* Click-Glowing Manuscript Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 relative z-10">
              <button
                type="button"
                onClick={() => pulseActionGlow('auto', () => setAutoRotate((prev) => !prev))}
                title={
                  autoRotate
                    ? 'گوهۆڕینا ئۆتۆ چالاکە — لێبدە بۆ ڕاگرتنێ'
                    : 'گوهۆڕینا ئۆتۆ ڕاگرتیە — لێبدە بۆ دەستپێکرنێ'
                }
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                  autoRotate
                    ? 'bg-[#d7b264]/22 border-[#f2d289]/65 text-[#fae7a5]'
                    : 'bg-[#d7b264]/10 border-[#d7b264]/30 text-[#b7afa2] hover:text-white'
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
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-1.5 rounded-xl bg-[#d7b264]/14 border border-[#d7b264]/38 text-xs font-semibold text-[#fae7a5] hover:border-[#fff3c4] hover:shadow-[0_0_16px_rgba(242,210,137,0.3)] cursor-pointer active:scale-95 transition-all"
              >
                <span>بهێت</span>
                <SkipForward className={`w-3.5 h-3.5 ${ignitedAction === 'next' ? 'royal-icon-ignited' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => pulseActionGlow('copy', handleCopyQuote)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-1.5 rounded-xl bg-[#d7b264]/14 border border-[#d7b264]/38 text-xs font-semibold text-[#fae7a5] hover:border-[#fff3c4] hover:shadow-[0_0_16px_rgba(242,210,137,0.3)] cursor-pointer active:scale-95 transition-all"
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
                title="گوهداری بکە"
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer active:scale-95 transition-all ${
                  dailyMode === 'zikr' && zikrPlaying
                    ? 'gold-cta border-[#fff3c4] font-bold shadow-[0_0_18px_rgba(250,227,156,0.45)]'
                    : 'bg-[#d7b264]/16 border-[#d7b264]/42 text-[#fae7a5] hover:border-[#fff3c4] hover:shadow-[0_0_16px_rgba(242,210,137,0.3)]'
                }`}
              >
                {dailyMode === 'zikr' && zikrPlaying ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Volume2 className={`w-3.5 h-3.5 ${ignitedAction === 'listen' ? 'royal-icon-ignited' : ''}`} />
                )}
                <span>ببهیسە</span>
              </button>
            </div>
          </div>
        </section>

        {/* 5. Three Curated Royal Sanctuary Sections with Living & Click-Glowing Medallions */}
        <div className="space-y-6 pt-1">
          {sectionGroups.map((group) => (
            <section key={group.id} className="space-y-3">
              <div className="flex items-center gap-2.5 px-1">
                <svg
                  aria-hidden="true"
                  className="w-4 h-4 text-[#f2d289] shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <rect x="5" y="5" width="14" height="14" />
                  <rect x="5" y="5" width="14" height="14" transform="rotate(45 12 12)" />
                  <circle cx="12" cy="12" r="2.2" fill="currentColor" />
                </svg>
                <h2 className="font-amiri text-lg sm:text-xl font-bold text-[#fae7a5] whitespace-nowrap">
                  {group.heading}
                </h2>
                <div
                  aria-hidden="true"
                  className="h-px flex-1 bg-gradient-to-l from-transparent via-[#e3b659]/55 to-[#e3b659]/20"
                />
                <span aria-hidden="true" className="w-1.5 h-1.5 rotate-45 bg-[#e3b659]/55 shrink-0" />
              </div>

              <div className={group.gridClass}>
                {group.cards.map((card) => {
                  const isIgnited = ignitedCard === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => igniteAndNavigate(card.id, card.id)}
                      data-ignited={isIgnited ? 'true' : undefined}
                      className={`royal-medallion-btn royal-card-interactive rounded-[16px] px-3 py-3 flex items-center gap-3 text-start transition-all duration-200 cursor-pointer min-h-[72px] active:scale-[0.97] ${
                        card.featuredWide ? 'col-span-full' : 'col-span-1'
                      } ${
                        card.featuredGlow
                          ? 'emerald-card-featured border-[#fae39c]/55 hover:border-[#fff3c4] shadow-[0_14px_30px_-14px_rgba(242,210,137,0.38)]'
                          : 'emerald-card hover:border-[#fae7a5]/80 hover:shadow-[0_14px_30px_-12px_rgba(215,178,100,0.34)]'
                      } ${
                        isIgnited
                          ? 'border-[#fff3c4]! shadow-[0_0_32px_rgba(255,243,196,0.58)]! bg-[#143d31]!'
                          : ''
                      }`}
                    >
                      <div className="royal-medallion-box relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-b from-[#1a4a3c] to-[#081a15] border border-[#d7b264]/45 shadow-[inset_0_1px_0_rgba(255,243,196,0.22)] flex items-center justify-center shrink-0">
                        {isIgnited && (
                          <span
                            aria-hidden="true"
                            className="royal-burst-ring pointer-events-none absolute -inset-2 rounded-xl border-2 border-[#fff3c4]"
                          />
                        )}
                        <SectionEmblem id={card.id} ignited={isIgnited} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-[13.5px] font-bold text-[#f5f1e8] leading-snug">
                          {card.title}
                        </p>
                        <p className="text-[11px] text-[#c2bab0] mt-0.5 leading-snug">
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

        <footer className="pt-6 pb-2 text-center text-xs text-[#9eb3a6] space-y-1">
          <p>قورئانا پیرۆز و تەفسیرا بادینی (م. تەحسین دوسکی)</p>
          <p className="text-[#d7b264] font-semibold" dir="ltr">
            copyright © hejarhelweyi
          </p>
          <ApkUpdateFooterAction />
        </footer>
      </div>
    </div>
  );
};
