import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Baby,
  BellRing,
  BookOpen,
  Calendar,
  Check,
  CheckSquare,
  Coins,
  Compass,
  Copy,
  Droplets,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  MapPin,
  Moon,
  Palette,
  Pause,
  Play,
  ScrollText,
  Search,
  SkipForward,
  Sparkles,
  Square,
  Target,
  Trophy,
  Volume2,
} from 'lucide-react';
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
  fetchPrayerTimesByCity,
  getPrayerOffsets,
} from '../services/prayerApi';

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
  onPlayGlobalAyah: (
    globalAyah: number,
    surahNumber: number,
    ayahNumber: number,
    textAr: string,
    textKu: string
  ) => void;
}

const OrnateQuranIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 36 36" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Open Mushaf Pages */}
    <path
      d="M18 9.2C15.4 7.1 11.4 6.2 6.8 6.8C5.6 7 4.7 8 4.7 9.2V23.4C4.7 24.6 5.7 25.5 6.9 25.3C11.4 24.8 15.3 25.7 18 27.8C20.7 25.7 24.6 24.8 29.1 25.3C30.3 25.5 31.3 24.6 31.3 23.4V9.2C31.3 8 30.4 7 29.2 6.8C24.6 6.2 20.6 7.1 18 9.2Z"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    {/* Spine & Center Illuminated Arch */}
    <path d="M18 9.2V27.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    {/* Decorative Verse Lines */}
    <path
      d="M8.2 11.6H14.2M8.2 15H14.2M8.2 18.4H13.4M21.8 11.6H27.8M21.8 15H27.8M22.6 18.4H27.8"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Top Illuminated Crest / Crescent */}
    <path d="M15.4 4.8L18 2.8L20.6 4.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    {/* Wooden Rihal Stand */}
    <path
      d="M9.5 31.5L18 27.6L26.5 31.5M12.5 29.8L18 32.2L23.5 29.8"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const MinaretIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {/* Crescent Finial */}
    <path d="M12 1.8V3.6" />
    <path d="M13.6 2.2A1.7 1.7 0 1 1 11.3 3.7" />
    {/* Spire & Dome */}
    <path d="M12 3.8L9.6 7.5H14.4L12 3.8Z" fill="currentColor" fillOpacity="0.2" />
    {/* Upper Balcony */}
    <path d="M8.3 10.5H15.7" />
    <path d="M9.6 7.5V10.5M14.4 7.5V10.5" />
    {/* Lower Shaft & Balcony */}
    <path d="M8.8 15.2H15.2" />
    <path d="M9.4 10.5V15.2M14.6 10.5V15.2" />
    {/* Minaret Base */}
    <path d="M9 15.2L8.4 21.5H15.6L15 15.2" fill="currentColor" fillOpacity="0.12" />
    <path d="M12 17.5V21.5" />
    <path d="M6.5 21.5H17.5" />
  </svg>
);

const TasbihBeadsIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7">
    <circle cx="12" cy="4.2" r="1.4" fill="currentColor" />
    <circle cx="16.5" cy="5.8" r="1.3" />
    <circle cx="19" cy="10" r="1.3" fill="currentColor" />
    <circle cx="17.8" cy="14.6" r="1.3" />
    <circle cx="14.5" cy="17.6" r="1.3" fill="currentColor" />
    <circle cx="9.5" cy="17.6" r="1.3" fill="currentColor" />
    <circle cx="6.2" cy="14.6" r="1.3" />
    <circle cx="5" cy="10" r="1.3" fill="currentColor" />
    <circle cx="7.5" cy="5.8" r="1.3" />
    <path d="M12 18.5V22.2M10.5 21.2L12 22.4L13.5 21.2" strokeLinecap="round" strokeLinejoin="round" />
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
  const [zikrPlaying, setZikrPlaying] = useState(false);
  const zikrAudioRef = useRef<HTMLAudioElement | null>(null);

  const quote = DAILY_AYAH_QUOTES[quoteIdx];
  const dailyZikr = DAILY_ZIKR_QUOTES[zikrIdx];
  const khatmaPercent = Math.round((khatma.completedJuz.length / 30) * 100);

  useEffect(() => {
    return () => {
      if (zikrAudioRef.current) {
        zikrAudioRef.current.pause();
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
    fetchPrayerTimesByCity(selectedCity)
      .then(setPrayerData)
      .catch(() => null);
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
    for (const p of prayerItems) {
      const [h, m] = p.time.split(':').map(Number);
      const target = h * 3600 + m * 60;
      if (target > nowSecs) {
        const diff = target - nowSecs;
        const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
        const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
        const secs = String(diff % 60).padStart(2, '0');
        return { key: p.key, label: p.label, countdown: `${hrs}:${mins}:${secs}` };
      }
    }
    const fajr = prayerItems[0];
    const [h, m] = fajr.time.split(':').map(Number);
    const diff = 24 * 3600 - nowSecs + h * 3600 + m * 60;
    const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
    const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    const secs = String(diff % 60).padStart(2, '0');
    return { key: fajr.key, label: fajr.label, countdown: `${hrs}:${mins}:${secs}` };
  }, [now, prayerItems]);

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

  const sectionCards: Array<{
    id: AppTab;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'prayer',
      title: 'دەمێن بانگان',
      subtitle: 'بانگ + قیبلە',
      icon: <Compass className="w-6 h-6 text-[#efd077]" />,
    },
    {
      id: 'khatma',
      title: 'خەتما قورئانێ',
      subtitle: `${khatmaPercent}٪ تەمام`,
      icon: <Target className="w-6 h-6 text-rose-400" />,
    },
    {
      id: 'kids',
      title: 'قورئان بۆ زارۆکان',
      subtitle: 'ئەکادیمیا + جزء عمّ',
      icon: <Baby className="w-6 h-6 text-amber-300" />,
    },
    {
      id: 'wudu_prayer',
      title: 'دەستنڤێژ و نڤێژ',
      subtitle: 'ڕێبەر + دەنگ',
      icon: <Droplets className="w-6 h-6 text-sky-300" />,
    },
    {
      id: 'tracker',
      title: 'عیبادەتێن ڕۆژانە',
      subtitle: 'پێڤەرێ ڕۆژانە',
      icon: <CheckSquare className="w-6 h-6 text-emerald-300" />,
    },
    {
      id: 'notifications',
      title: 'ئاگادارکەرێن بانگان',
      subtitle: 'بانگ + زیکر + ئەینی',
      icon: <BellRing className="w-6 h-6 text-[#efd077]" />,
    },
    {
      id: 'fiqh_qa',
      title: 'پرسیارێن فقهی',
      subtitle: '٢٠ بەرسڤ + دەلیل',
      icon: <HelpCircle className="w-6 h-6 text-teal-300" />,
    },
    {
      id: 'quiz',
      title: 'پێشبرکیا ئایینی',
      subtitle: '٣٠ پرسیار بۆ گەنجان',
      icon: <Trophy className="w-6 h-6 text-amber-300" />,
    },
    {
      id: 'zakat',
      title: 'حاسبا زەکاتێ',
      subtitle: '٢.٥٪ + نیساب',
      icon: <Coins className="w-6 h-6 text-amber-400" />,
    },
    {
      id: 'duas',
      title: 'دوعا و ڕوقیە',
      subtitle: 'قورئانی',
      icon: <HeartHandshake className="w-6 h-6 text-amber-300" />,
    },
    {
      id: 'adhkar',
      title: 'زکر و تەسبیح',
      subtitle: `${lifetimeTasbih} تەسبیح`,
      icon: <TasbihBeadsIcon className="w-6 h-6 text-[#efd077]" />,
    },
    {
      id: 'seerah',
      title: 'سیرەت و ٩٩ ناڤ',
      subtitle: 'کتێبا سیرەتێ + ٩٩ ناڤ',
      icon: <Moon className="w-6 h-6 text-[#f3d77f]" />,
    },
    {
      id: 'tajweed',
      title: 'فێربوونا تەجویدی',
      subtitle: 'ب ڕەنگێن تەجویدی',
      icon: <Palette className="w-6 h-6 text-amber-300" />,
    },
    {
      id: 'calendar',
      title: 'ڕۆژژمێرا کۆچی',
      subtitle: 'بۆنە + گوهۆڕین',
      icon: <Calendar className="w-6 h-6 text-sky-300" />,
    },
    {
      id: 'search',
      title: 'لێگەڕیانا قورئانی',
      subtitle: 'عەرەبی و بادینی',
      icon: <Search className="w-6 h-6 text-teal-300" />,
    },
    {
      id: 'scholar',
      title: 'تەحسین دوسکی',
      subtitle: 'بابەت · دەنگ · کتێب',
      icon: <GraduationCap className="w-6 h-6 text-[#efd077]" />,
    },
    {
      id: 'hadith',
      title: 'فەرموودە',
      subtitle: '٢٥ سەحیح',
      icon: <ScrollText className="w-6 h-6 text-amber-200" />,
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-5 pb-28 space-y-4">
      {/* Header Row: Ornate Quran Emblem + Brand + Hijri Date + City Selector */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-13 h-13 rounded-2xl gold-cta flex items-center justify-center shadow-[0_6px_22px_rgba(228,186,90,0.28)] shrink-0">
            <OrnateQuranIcon className="w-8 h-8 text-[#1c1405]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#f4f1e8]">قورئانا پیرۆز</h1>
            <p className="text-xs sm:text-sm text-[#b9c5bd]">
              {prayerData?.hijriDate ?? '٢٤ جمادى الآخرة ١٤٤٨ هـ'}
            </p>
          </div>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setCityPickerOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full emerald-card text-xs sm:text-sm font-medium text-[#f4f1e8] hover:border-[#e4ba5a]/60 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-[#efd077]" />
            <span>{selectedCity.nameKu}</span>
          </button>

          {cityPickerOpen && (
            <div className="absolute end-0 mt-2 w-44 rounded-2xl emerald-card shadow-2xl p-1.5 z-30">
              {CITY_PRESETS.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => {
                    onSelectCity(city);
                    setCityPickerOpen(false);
                  }}
                  className={`w-full text-start px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                    city.id === selectedCity.id
                      ? 'gold-cta font-bold'
                      : 'text-[#e8e4d8] hover:bg-white/10'
                  }`}
                >
                  {city.nameKu}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Daily Ayah & Daily Zikr Card (ئایەتا ڕۆژانە و زکرێ ڕۆژانە) */}
      <section className="emerald-card rounded-3xl p-4 sm:p-5 relative overflow-hidden space-y-4">
        {/* Subtle Mihrab Arch Silhouette */}
        <svg
          aria-hidden="true"
          className="absolute end-3 bottom-2 w-24 h-24 text-[#c8a951]/10 pointer-events-none"
          viewBox="0 0 100 100"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M22 90V45C22 25 50 14 50 14C50 14 78 25 78 45V90H22Z" />
          <path d="M32 90V49C32 35 50 26 50 26C50 26 68 35 68 49V90" />
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
          <div className="inline-flex items-center p-1 rounded-full bg-[#0d2217] border border-[#c8a951]/30 gap-1">
            <button
              type="button"
              onClick={() => {
                stopZikrAudio();
                setDailyMode('ayah');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                dailyMode === 'ayah' ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>ئایەتا ڕۆژانە ({DAILY_AYAH_QUOTES.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setDailyMode('zikr')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                dailyMode === 'zikr' ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>زکرێ ڕۆژانە ({DAILY_ZIKR_QUOTES.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setAutoRotate((prev) => !prev)}
              title={
                autoRotate
                  ? 'گوهۆڕینا ئۆتۆ چالاکە — لێبدە بۆ ڕاگرتنێ'
                  : 'گوهۆڕینا ئۆتۆ ڕاگرتیە — لێبدە بۆ دەستپێکرنێ'
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs transition-colors cursor-pointer ${
                autoRotate
                  ? 'bg-[#2a331d]/90 border-[#e4ba5a]/60 text-[#efd077]'
                  : 'bg-[#153122] border-[#c8a951]/25 text-[#9eb2a5] hover:text-white'
              }`}
            >
              {autoRotate ? (
                <Pause className="w-3 h-3" />
              ) : (
                <Play className="w-3 h-3" />
              )}
              <span>ئۆتۆ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (dailyMode === 'ayah') {
                  stopZikrAudio();
                  setQuoteIdx((i) => (i + 1) % DAILY_AYAH_QUOTES.length);
                } else {
                  stopZikrAudio();
                  setZikrIdx((i) => (i + 1) % DAILY_ZIKR_QUOTES.length);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#153122] border border-[#c8a951]/30 text-xs text-[#f4f1e8] hover:border-[#e4ba5a] cursor-pointer"
            >
              <span>بهێت</span>
              <SkipForward className="w-3.5 h-3.5 text-[#efd077]" />
            </button>

            <button
              type="button"
              onClick={handleCopyQuote}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#153122] border border-[#c8a951]/30 text-xs text-[#f4f1e8] hover:border-[#e4ba5a] cursor-pointer"
            >
              <span>{copiedQuote ? 'کۆپی بوو' : 'کۆپی'}</span>
              {copiedQuote ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#efd077]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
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
              }}
              title="گوهداری بکە"
              className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                dailyMode === 'zikr' && zikrPlaying
                  ? 'gold-cta border-[#efd077]'
                  : 'bg-[#153122] border-[#c8a951]/30 text-[#efd077] hover:border-[#e4ba5a]'
              }`}
            >
              {dailyMode === 'zikr' && zikrPlaying ? (
                <Square className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {dailyMode === 'ayah' ? (
          <div className="space-y-2 relative z-10 text-start">
            <div className="flex items-center justify-between text-[11px] text-[#efd077]">
              <span>
                ئایەت {quoteIdx + 1} ژ {DAILY_AYAH_QUOTES.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  onOpenSurah ? onOpenSurah(quote.surah, quote.ayah) : onOpenMushafPage(1)
                }
                className="underline hover:text-white cursor-pointer"
              >
                ڤەکرنا د موسحەفێ دا ({quote.refKu})
              </button>
            </div>
            <p dir="rtl" className="font-quran text-2xl sm:text-3xl text-white leading-loose">
              {quote.arabic}
            </p>
            <p className="text-xs sm:text-sm text-[#c8d4cc] leading-relaxed">
              {quote.badini}
            </p>
          </div>
        ) : (
          <div className="space-y-2 relative z-10 text-start">
            <div className="flex items-center justify-between text-[11px] text-[#efd077]">
              <span>{dailyZikr.titleKu}</span>
              <span>
                زکر {zikrIdx + 1} ژ {DAILY_ZIKR_QUOTES.length}
              </span>
            </div>
            <p dir="rtl" className="font-quran text-xl sm:text-2xl text-white leading-loose">
              {dailyZikr.arabic}
            </p>
            <p className="text-xs sm:text-sm text-[#c8d4cc] leading-relaxed">
              {dailyZikr.badini}
            </p>
            <p className="text-[11px] text-[#efd077]/90 leading-relaxed">
              ✦ {dailyZikr.virtueKu} · <span className="text-[#9eb2a5]">ب دەنگێ {dailyZikr.reciterKu}</span>
            </p>
          </div>
        )}
      </section>

      {/* Surah Al-Kahf Reminder Strip with Minaret Icon */}
      <section className="rounded-2xl bg-gradient-to-l from-[#123c26] to-[#1a4e32] border border-emerald-400/30 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#f4f1e8]">
          <div className="w-8 h-8 rounded-xl bg-[#0e2a1b] border border-[#efd077]/35 flex items-center justify-center shrink-0">
            <MinaretIcon className="w-5 h-5 text-[#efd077]" />
          </div>
          <span>ئەڤرۆ ئەینی یە، سورەتا الکهف ژبیر نەکە</span>
        </div>
        <button
          type="button"
          onClick={() => (onOpenSurah ? onOpenSurah(18, 1) : onOpenMushafPage(293))}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full gold-cta text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>بخوینە</span>
        </button>
      </section>

      {/* Prayer Times Summary Card (نڤێژا بهێت) */}
      <section className="emerald-card rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#9cb0a3]">نڤێژا بهێت</p>
            <p className="text-lg sm:text-xl font-bold text-white mt-0.5">
              {nextPrayerInfo.label}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('prayer')}
            className="px-4 py-1.5 rounded-full gold-cta font-mono-num text-base sm:text-lg font-bold tabular-nums cursor-pointer"
          >
            {nextPrayerInfo.countdown}
          </button>
        </div>

        <div className="grid grid-cols-5 gap-2 border-t border-[#c8a951]/15 pt-4">
          {prayerItems.map((p) => {
            const isNext = nextPrayerInfo.key === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => onNavigate('prayer')}
                className={`py-2.5 px-1 rounded-xl text-center transition-colors cursor-pointer ${
                  isNext
                    ? 'bg-[#2a331d] border border-[#e4ba5a]/70 text-[#f5d882]'
                    : 'bg-[#0b1b12]/70 border border-white/5 text-[#d7dfd9] hover:border-[#c8a951]/30'
                }`}
              >
                <p className="text-[11px] sm:text-xs font-medium">{p.label}</p>
                <p
                  className="font-mono-num text-[11px] sm:text-xs font-semibold mt-1 tabular-nums"
                  dir="ltr"
                >
                  {format12h(p.time)}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Quran Mushaf Card (قورئانا پیرۆز) */}
      <section
        onClick={() => {
          if (hifzBookmark && onOpenSurah) {
            onOpenSurah(hifzBookmark.surahNumber, hifzBookmark.ayahNumberInSurah);
          } else {
            onOpenMushafPage(lastRead.page || 1);
          }
        }}
        className="emerald-card-featured rounded-3xl p-5 sm:p-6 space-y-4 cursor-pointer hover:border-[#efd077]/60 transition-colors"
      >
        <div className="flex items-start gap-4">
          <div className="w-15 h-15 rounded-2xl gold-cta flex items-center justify-center shadow-[0_8px_24px_rgba(228,186,90,0.3)] shrink-0">
            <OrnateQuranIcon className="w-9 h-9 text-[#1c1405]" />
          </div>
          <div className="space-y-1.5 flex-1">
            <h2 className="text-xl sm:text-2xl font-bold text-white">قورئانا پیرۆز</h2>
            <p className="text-xs sm:text-sm text-[#cfd9d2] leading-relaxed">
              موسحەفا ڕاستەقینە (٦٠٤ پەڕە)، تەجوید، قەلەمێ خواندنێ، تەفسیرا بادینی، ٣٠ قارئێن ناڤدار، جزء ١-٣٠
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="px-4 py-2 rounded-full bg-[#242c19]/80 border border-[#c8a951]/45 text-xs text-[#efd077] truncate">
            {hifzBookmark
              ? `نیشانا حفظێ · ${hifzBookmark.surahNameAr} (${hifzBookmark.ayahNumberInSurah}) · لاپەڕە ${hifzBookmark.page}`
              : lastRead.page > 1
              ? `بەردەوامیا خواندنێ · پەڕا ${lastRead.page} ژ ٦٠٤`
              : '٦٠٤ پەڕێن موسحەفێ · قەلەمێ خواندنێ + ٣٠ قارئ'}
          </span>
          <span className="w-10 h-10 rounded-full gold-cta flex items-center justify-center shrink-0">
            <ArrowLeft className="w-4 h-4" />
          </span>
        </div>
      </section>

      {/* 3-Column All 12 Sections Grid */}
      <section className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        {sectionCards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onNavigate(card.id)}
            className="emerald-card rounded-2xl p-3.5 sm:p-5 flex flex-col items-center justify-between text-center gap-3 hover:border-[#e4ba5a]/55 transition-colors cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#183525] border border-[#c8a951]/25 flex items-center justify-center">
              {card.icon}
            </div>
            <p className="text-xs sm:text-sm font-bold text-[#f4f1e8] leading-snug">
              {card.title}
            </p>
            <span className="px-3 py-1 rounded-full bg-[#1a291a] border border-[#c8a951]/35 text-[10px] sm:text-xs text-[#efd077] whitespace-nowrap">
              {card.subtitle}
            </span>
          </button>
        ))}
      </section>

      <footer className="pt-6 pb-2 text-center text-xs text-[#8ba092] space-y-1">
        <p>قورئانا پیرۆز و تەفسیرا ئاسان (بادینی)</p>
        <p className="text-[#efd077]/90 font-semibold" dir="ltr">
          copyright © hejarhelweyi
        </p>
      </footer>
    </div>
  );
};
