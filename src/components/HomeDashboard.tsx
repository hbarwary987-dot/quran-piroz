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
import { SectionCardArt } from './SectionCardArt';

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
        { id: 'fiqh_qa', title: 'شڕۆڤەکرنا فقهی', subtitle: '١٩٢ لاپەڕە · الدرر البهية' },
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
                  <div className="relative w-full h-full">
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

        {/* 3. Illuminated Twilight Mosque & Twinkling Starlight Prayer Times Card */}
        <section className="relative rounded-[24px] overflow-hidden border border-[#fae39c]/42 ring-1 ring-[#fff8dc]/10 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,248,214,0.22)] bg-[#04120e]">
          {/* Crystal-Clear Unobstructed Twilight Mosque, Crescent Moon, Twinkling Stars & Lit Mosque Walls */}
          <div className="relative aspect-[1376/768] sm:aspect-auto sm:h-[245px] lg:h-[310px] w-full overflow-hidden">
            <div className="relative w-full h-full sm:absolute sm:left-0 sm:top-1/2 sm:-translate-y-1/2 sm:aspect-[1376/768] sm:h-auto">
              <div className="relative w-full h-full">
                <img
                  src={prayerHorizonImg}
                  alt="ئاسۆیا مزگەفتێ د ئێڤارێ دا"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-100 select-none contrast-[1.05] saturate-[1.08]"
                />

                {/* Soft Radiant Crescent Moon Aura */}
                <div
                  aria-hidden="true"
                  style={{
                    left: '80.4%',
                    top: '28%',
                    background:
                      'radial-gradient(circle, rgba(255,244,196,0.42) 0%, rgba(250,204,21,0.16) 45%, transparent 74%)',
                  }}
                  className="royal-emblem-pulse mix-blend-screen pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 sm:w-36 sm:h-36 rounded-full blur-xl"
                />

                {/* Realistic Astronomical Pinpoint Sky Stars with Soft Airy Coronae */}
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
                    {/* Soft Atmospheric Optical Corona */}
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
                    {/* Fine Hairline Optical Glint on Brightest Stars */}
                    {star.bright && (
                      <>
                        <span className="absolute h-px w-3 sm:w-4 bg-gradient-to-r from-transparent via-[#fffbe8]/75 to-transparent" />
                        <span className="absolute w-px h-3 sm:h-4 bg-gradient-to-b from-transparent via-[#fffbe8]/75 to-transparent" />
                      </>
                    )}
                    {/* True Pinpoint Starlight Core */}
                    <span
                      className={`absolute rounded-full bg-[#fffef8] ${
                        star.bright
                          ? 'w-[2.5px] h-[2.5px] sm:w-[3px] sm:h-[3px] shadow-[0_0_6px_rgba(255,248,214,0.95)]'
                          : 'w-[1.5px] h-[1.5px] sm:w-[2px] sm:h-[2px] shadow-[0_0_4px_rgba(255,244,196,0.8)]'
                      }`}
                    />
                  </div>
                ))}

                {/* Shimmering Golden Twilight Stardust Particles Above Horizon */}
                {[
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

                {/* Distant Grand Mosque Central Portal Sanctuary Light */}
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

                {/* Distant Illuminated Wall Lanterns Along Mosque Facade & Colonnade Arches */}
                {[
                  // Left colonnade arches & wall sconces
                  { left: '6.2%', top: '70.2%', delay: '0s', size: 'sm' },
                  { left: '10.4%', top: '70.2%', delay: '-0.8s', size: 'sm' },
                  { left: '13.8%', top: '70.0%', delay: '-1.5s', size: 'sm' },
                  { left: '19.6%', top: '70.2%', delay: '-0.4s', size: 'md' },
                  { left: '23.0%', top: '70.0%', delay: '-1.9s', size: 'md' },
                  { left: '25.8%', top: '69.8%', delay: '-1.1s', size: 'md' },
                  // Flanking grand central portal pillars
                  { left: '27.9%', top: '67.2%', delay: '-0.2s', size: 'lg' },
                  { left: '31.7%', top: '67.2%', delay: '-1.4s', size: 'lg' },
                  // Right colonnade arches & side courtyard pavilion
                  { left: '34.4%', top: '70.2%', delay: '-0.9s', size: 'md' },
                  { left: '36.8%', top: '70.4%', delay: '-2.2s', size: 'sm' },
                  { left: '38.9%', top: '70.6%', delay: '-0.5s', size: 'sm' },
                  { left: '44.3%', top: '72.2%', delay: '-1.6s', size: 'sm' },
                  { left: '46.5%', top: '72.2%', delay: '-0.3s', size: 'sm' },
                  { left: '48.8%', top: '72.2%', delay: '-1.3s', size: 'sm' },
                  { left: '51.6%', top: '72.2%', delay: '-2.0s', size: 'sm' },
                  { left: '53.6%', top: '72.0%', delay: '-0.7s', size: 'sm' },
                  // Minaret balcony crown lights (afar)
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
                    {/* Warm Amber Bloom on Stone Wall */}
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
                    {/* Pinpoint Glowing Lantern Filament */}
                    <span
                      className={`absolute rounded-full bg-[#fff9dc] shadow-[0_0_6px_#fde047] ${
                        lamp.size === 'lg'
                          ? 'w-1 h-1.5 sm:w-1.5 sm:h-2'
                          : 'w-[3px] h-[3px] sm:w-1 sm:h-1'
                      }`}
                    />
                  </div>
                ))}

                {/* Soft Warm Mosque Light Reflection Shimmer on River Surface */}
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
            </div>

            {/* Whisper-Soft Bottom Horizon Seam Melting Into Emerald Prayer Deck */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#04120e] via-[#04120e]/70 to-transparent"
            />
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

            {/* Header Row: Title + City Selector + Next Prayer Countdown CTA */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#071914] border border-[#f2d289]/45 shadow-[inset_0_1px_0_rgba(255,248,214,0.16)] flex items-center justify-center shrink-0">
                  <SectionEmblem id="prayer" />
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
                  <p className="text-[11px] text-[#c9c3b6] mt-0.5">بۆ قیبله‌نما و زەنگێ بانگان لێبدە</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => igniteAndNavigate('prayer-cta', 'prayer')}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-1.5 rounded-xl gold-cta border-b-[3px] border-[#8b5e16] text-xs sm:text-sm font-bold shadow-[inset_0_1px_0_rgba(255,252,235,0.68),0_8px_22px_rgba(227,182,90,0.3)] cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-all shrink-0"
              >
                <span>{nextPrayerInfo.label}</span>
                <span className="font-mono-num tabular-nums" dir="ltr">
                  {nextPrayerInfo.countdown}
                </span>
              </button>
            </div>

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
              title="گوهداری بکە"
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
              <span>ببهیسە</span>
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
                        className={`group royal-medallion-btn royal-card-interactive col-span-full relative overflow-hidden rounded-[22px] flex flex-col sm:flex-row items-stretch text-start transition-all duration-200 cursor-pointer border border-b-[3px] shadow-[inset_0_1px_0_rgba(255,248,214,0.24),0_18px_38px_-16px_rgba(0,0,0,0.88)] active:translate-y-[1px] active:scale-[0.99] ${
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
                            <div className="royal-medallion-box relative w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-b from-[#205747] via-[#0e2f26] to-[#071914] border border-[#fae39c]/55 shadow-[inset_0_1px_0_rgba(255,248,214,0.34),0_8px_18px_rgba(0,0,0,0.65)] flex items-center justify-center shrink-0">
                              {isIgnited && (
                                <span
                                  aria-hidden="true"
                                  className="royal-burst-ring pointer-events-none absolute -inset-2 rounded-2xl border-2 border-[#fff3c4]"
                                />
                              )}
                              <SectionEmblem id={card.id} ignited={isIgnited} />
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
                      className={`group royal-medallion-btn royal-card-interactive col-span-1 relative overflow-hidden rounded-[20px] flex flex-col text-start transition-all duration-200 cursor-pointer border border-b-[3px] shadow-[inset_0_1px_0_rgba(255,248,214,0.16),0_12px_28px_-14px_rgba(0,0,0,0.85)] active:translate-y-[1px] active:scale-[0.97] ${
                        isIgnited
                          ? 'bg-[#143d31] border-[#fff3c4] border-b-[#9e6c1a] shadow-[0_0_30px_rgba(255,243,196,0.55)]'
                          : card.featuredGlow
                          ? 'bg-[#071b15] border-[#fae39c]/55 border-b-[#695220] hover:border-[#fff3c4] hover:shadow-[0_14px_30px_-12px_rgba(242,210,137,0.34)]'
                          : 'bg-[#061813] border-[#d7b264]/35 border-b-[#030c09] hover:border-[#fae7a5]/75 hover:shadow-[0_14px_28px_-12px_rgba(215,178,100,0.28)]'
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

                        {card.featuredGlow && (
                          <svg aria-hidden="true" className="pointer-events-none absolute top-2 start-2 z-30 w-3.5 h-3.5 text-[#fff3c4]/75 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
                            <path d="M2 9V2H9" />
                          </svg>
                        )}

                        {/* Compact Tucked Jewel Crest */}
                        <div className="royal-medallion-box absolute bottom-1.5 end-2 z-30 w-8 h-8 rounded-xl bg-[#051611]/90 border border-[#f2d289]/55 shadow-[0_4px_12px_rgba(0,0,0,0.8)] flex items-center justify-center">
                          {isIgnited && (
                            <span
                              aria-hidden="true"
                              className="royal-burst-ring pointer-events-none absolute -inset-1.5 rounded-xl border-2 border-[#fff3c4]"
                            />
                          )}
                          <SectionEmblem id={card.id} ignited={isIgnited} sizeClassName="w-5 h-5" />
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
          <ApkUpdateFooterAction />
        </footer>
      </div>
    </div>
  );
};
