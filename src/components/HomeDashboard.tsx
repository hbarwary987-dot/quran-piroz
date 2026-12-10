import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  MapPin,
  Pause,
  Play,
  SkipForward,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import royalHeroImg from '../assets/images/royal_mihrab_mushaf_hero_1796818937040.jpg';
import prayerHorizonImg from '../assets/images/prayer_twilight_horizon_1796818937193.jpg';
import mushafBannerImg from '../assets/images/mushaf_banner_scene_1796815682395.jpg';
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
import { TopHeader } from './TopHeader';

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

const SharedEmblemDefs: React.FC = () => (
  <svg
    aria-hidden="true"
    className="absolute w-0 h-0 overflow-hidden pointer-events-none"
    width="0"
    height="0"
  >
    <defs>
      <linearGradient id="mgGold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fff3c4" />
        <stop offset="48%" stopColor="#e3b659" />
        <stop offset="100%" stopColor="#9c6c1d" />
      </linearGradient>
      <linearGradient id="mgGoldSoft" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fae7a5" />
        <stop offset="100%" stopColor="#b88428" />
      </linearGradient>
      <linearGradient id="mgEmerald" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#268766" />
        <stop offset="100%" stopColor="#0c3428" />
      </linearGradient>
      <linearGradient id="mgEmeraldDeep" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#195946" />
        <stop offset="100%" stopColor="#071e18" />
      </linearGradient>
      <linearGradient id="mgSapphire" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e0f2fe" />
        <stop offset="50%" stopColor="#7dd3fc" />
        <stop offset="100%" stopColor="#0284c7" />
      </linearGradient>
      <radialGradient id="mgGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff4c7" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#d7b264" stopOpacity="0" />
      </radialGradient>
    </defs>
  </svg>
);

const SectionEmblem: React.FC<{ id: AppTab }> = ({ id }) => {
  const cls = 'w-7 h-7 sm:w-8 sm:h-8 drop-shadow-[0_3px_8px_rgba(0,0,0,0.6)]';

  switch (id) {
    case 'prayer':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <circle cx="15" cy="14" r="11" fill="url(#mgGlow)" />
          <path d="M7 31V18.5C7 14.2 10.6 11.4 15 10.4C19.4 11.4 23 14.2 23 18.5V31H7Z" fill="url(#mgEmerald)" stroke="url(#mgGold)" strokeWidth="1.4" />
          <path d="M16.2 4.8A2.2 2.2 0 1 0 18 7.9A1.8 1.8 0 1 1 16.2 4.8Z" fill="url(#mgGold)" />
          <circle cx="24.5" cy="24.5" r="7.5" fill="url(#mgEmeraldDeep)" stroke="url(#mgGold)" strokeWidth="1.6" />
          <circle cx="24.5" cy="24.5" r="5.3" stroke="#fff3c4" strokeOpacity="0.28" strokeWidth="0.8" />
          <path d="M24.5 20.5V24.7L27.4 26.2" stroke="url(#mgGold)" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'khatma':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <path
            d="M18 11.2C15.2 9.1 11 8.6 6.5 9.3V24.6C11 23.9 15.2 24.6 18 26.8C20.8 24.6 25 23.9 29.5 24.6V9.3C25 8.6 20.8 9.1 18 11.2Z"
            fill="url(#mgEmerald)"
            stroke="url(#mgGold)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M18 11.2V26.8" stroke="url(#mgGold)" strokeWidth="1.3" />
          <path d="M9.5 13.5H14.5M9.5 17H14.5M21.5 13.5H26.5M21.5 17H26.5" stroke="#faecc1" strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="26.5" cy="24.5" r="5.8" fill="url(#mgGold)" stroke="#fff7da" strokeWidth="1.1" />
          <path d="M24 24.6L25.7 26.3L29.1 22.7" stroke="#0c261f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'kids':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <circle cx="18" cy="14" r="10" fill="url(#mgGlow)" />
          <path d="M8.5 7.5L9.1 9L10.6 9.2L9.4 10.2L9.7 11.7L8.5 10.9L7.3 11.7L7.6 10.2L6.4 9.2L7.9 9L8.5 7.5Z" fill="#fff3c4" />
          <path d="M28 6.8A3.2 3.2 0 1 0 30.8 11.3A2.5 2.5 0 1 1 28 6.8Z" fill="url(#mgGold)" />
          <circle cx="18" cy="14" r="5" fill="#edd0aa" />
          <path d="M13 13C13 9.8 15.2 8 18 8C20.8 8 23 9.8 23 13H13Z" fill="#faf7ee" stroke="url(#mgGold)" strokeWidth="1.1" />
          <path
            d="M18 22.5C15.6 21 12.2 20.5 8.5 21.1V30.5C12.2 30 15.6 30.5 18 32C20.4 30.5 23.8 30 27.5 30.5V21.1C23.8 20.5 20.4 21 18 22.5Z"
            fill="url(#mgEmerald)"
            stroke="url(#mgGold)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M18 22.5V32" stroke="url(#mgGold)" strokeWidth="1.2" />
        </svg>
      );
    case 'wudu_prayer':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <path d="M8 9H17C18.8 9 20 10.2 20 12V13.8H16.8V12.2H8V9Z" fill="url(#mgGold)" />
          <path d="M18.4 15C18.4 15 16.2 18 16.2 19.6A2.2 2.2 0 0 0 20.6 19.6C20.6 18 18.4 15 18.4 15Z" fill="url(#mgSapphire)" />
          <rect x="8.5" y="23.5" width="19" height="8.5" rx="1.6" fill="url(#mgEmerald)" stroke="url(#mgGold)" strokeWidth="1.4" />
          <path d="M13.5 32V27.6C13.5 26 15.5 25 18 25C20.5 25 22.5 26 22.5 27.6V32" stroke="url(#mgGold)" strokeWidth="1.3" />
        </svg>
      );
    case 'tracker':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <rect x="7" y="7" width="22" height="23" rx="3.2" fill="url(#mgEmeraldDeep)" stroke="url(#mgGold)" strokeWidth="1.5" />
          <rect x="13" y="4.8" width="10" height="3.8" rx="1.2" fill="url(#mgGold)" />
          <path d="M11.5 14.5L13.3 16.3L16.7 12.8" stroke="#6ee7b7" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 15H24.5" stroke="url(#mgGold)" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M11.5 20.5L13.3 22.3L16.7 18.8" stroke="#6ee7b7" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 21H24.5" stroke="url(#mgGold)" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M11.5 26H24.5" stroke="#b7afa2" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'notifications':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <circle cx="18" cy="17" r="11" fill="url(#mgGlow)" />
          <path d="M8.5 13C7 15 7 18 8.5 20M27.5 13C29 15 29 18 27.5 20" stroke="#fae7a5" strokeWidth="1.4" strokeLinecap="round" />
          <path
            d="M18 7.5C13.5 7.5 10.8 10.6 10.8 15.2V21L8.5 24.5H27.5L25.2 21V15.2C25.2 10.6 22.5 7.5 18 7.5Z"
            fill="url(#mgGold)"
            stroke="#fff4c7"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M15.3 25A2.8 2.8 0 0 0 20.7 25" fill="url(#mgGold)" />
        </svg>
      );
    case 'fiqh_qa':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <path
            d="M18 15C15.2 13.2 11 12.6 7 13.4V27.5C11 26.8 15.2 27.5 18 29.4C20.8 27.5 25 26.8 29 27.5V13.4C25 12.6 20.8 13.2 18 15Z"
            fill="url(#mgEmerald)"
            stroke="url(#mgGold)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M18 15V29.4" stroke="url(#mgGold)" strokeWidth="1.2" />
          <path d="M15.5 9.2C15.5 7.5 16.8 6.4 18.2 6.4C19.8 6.4 20.8 7.4 20.8 8.8C20.8 10 19.6 10.6 18.5 11.3C18.1 11.6 18 12 18 12.6" stroke="url(#mgGold)" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="18" cy="14.5" r="1.2" fill="#fff3c4" />
        </svg>
      );
    case 'quiz':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <circle cx="18" cy="16" r="11" fill="url(#mgGlow)" />
          <path d="M11 10.5H8C7.2 10.5 6.5 11.2 6.5 12V14.2C6.5 16.4 8.3 18 11 18.2" stroke="url(#mgGold)" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M25 10.5H28C28.8 10.5 29.5 11.2 29.5 12V14.2C29.5 16.4 27.7 18 25 18.2" stroke="url(#mgGold)" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M11 8H25V16.2C25 20.4 22 23.5 18 23.5C14 23.5 11 20.4 11 16.2V8Z" fill="url(#mgGold)" stroke="#fff4c7" strokeWidth="1.2" />
          <path d="M18 23.5V28M13 29.8H23" stroke="url(#mgGold)" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M18 11.5L19 13.8L21.5 14L19.6 15.6L20.1 18L18 16.7L15.9 18L16.4 15.6L14.5 14L17 13.8L18 11.5Z" fill="#0d261f" />
        </svg>
      );
    case 'zakat':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <rect x="7" y="7" width="16" height="22" rx="2.5" fill="url(#mgEmeraldDeep)" stroke="url(#mgGold)" strokeWidth="1.4" />
          <rect x="10" y="10" width="10" height="4.5" rx="1" fill="url(#mgGold)" />
          <circle cx="11.5" cy="18.5" r="1.1" fill="#fae7a5" />
          <circle cx="15" cy="18.5" r="1.1" fill="#fae7a5" />
          <circle cx="18.5" cy="18.5" r="1.1" fill="#fae7a5" />
          <circle cx="11.5" cy="22.5" r="1.1" fill="#fae7a5" />
          <circle cx="15" cy="22.5" r="1.1" fill="#fae7a5" />
          <circle cx="18.5" cy="22.5" r="1.1" fill="#fae7a5" />
          <ellipse cx="25.5" cy="26.5" rx="4.6" ry="2.1" fill="url(#mgGold)" stroke="#fff3c4" strokeWidth="0.9" />
          <ellipse cx="25.5" cy="23.2" rx="4.6" ry="2.1" fill="url(#mgGoldSoft)" stroke="#7a5614" strokeWidth="0.9" />
        </svg>
      );
    case 'duas':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <circle cx="18" cy="12" r="9.5" fill="url(#mgGlow)" />
          <path d="M18 7.5V12.5M14.5 9.5L16.5 12M21.5 9.5L19.5 12" stroke="#fff3c4" strokeWidth="1.4" strokeLinecap="round" />
          <path
            d="M7.5 20.5C7.5 18 10.5 17.6 13.2 20L17.5 24.4V30.5C12 30.2 7.5 28 7.5 24.8V20.5Z"
            fill="url(#mgGold)"
            stroke="#fff4c7"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M28.5 20.5C28.5 18 25.5 17.6 22.8 20L18.5 24.4V30.5C24 30.2 28.5 28 28.5 24.8V20.5Z"
            fill="url(#mgGold)"
            stroke="#fff4c7"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'adhkar':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <circle cx="18" cy="7" r="2.2" fill="url(#mgGold)" />
          <circle cx="24" cy="9.2" r="1.9" fill="url(#mgGoldSoft)" />
          <circle cx="27" cy="14.5" r="1.9" fill="url(#mgEmerald)" stroke="url(#mgGold)" strokeWidth="1.1" />
          <circle cx="25.5" cy="20.5" r="1.9" fill="url(#mgGoldSoft)" />
          <circle cx="21" cy="24.5" r="1.9" fill="url(#mgEmerald)" stroke="url(#mgGold)" strokeWidth="1.1" />
          <circle cx="15" cy="24.5" r="1.9" fill="url(#mgEmerald)" stroke="url(#mgGold)" strokeWidth="1.1" />
          <circle cx="10.5" cy="20.5" r="1.9" fill="url(#mgGoldSoft)" />
          <circle cx="9" cy="14.5" r="1.9" fill="url(#mgEmerald)" stroke="url(#mgGold)" strokeWidth="1.1" />
          <circle cx="12" cy="9.2" r="1.9" fill="url(#mgGoldSoft)" />
          <path d="M18 26.2V31.8M16 30.5L18 32L20 30.5" stroke="url(#mgGold)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'seerah':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <circle cx="18" cy="18" r="12" fill="url(#mgGlow)" />
          <rect x="9.5" y="9.5" width="17" height="17" rx="1.6" fill="url(#mgEmeraldDeep)" stroke="url(#mgGold)" strokeWidth="1.4" />
          <rect x="9.5" y="9.5" width="17" height="17" rx="1.6" transform="rotate(45 18 18)" fill="url(#mgEmerald)" fillOpacity="0.9" stroke="url(#mgGold)" strokeWidth="1.4" />
          <circle cx="18" cy="18" r="7" fill="#071914" stroke="#fff3c4" strokeWidth="1.2" />
          <text
            x="18"
            y="20.7"
            textAnchor="middle"
            fill="#fae7a5"
            fontSize="8.8"
            fontWeight="700"
            fontFamily="Amiri, serif"
          >
            الله
          </text>
        </svg>
      );
    case 'tajweed':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <path
            d="M18 10.5C15 8.5 11 8 7 8.8V25.5C11 24.8 15 25.5 18 27.5C21 25.5 25 24.8 29 25.5V8.8C25 8 21 8.5 18 10.5Z"
            fill="url(#mgEmeraldDeep)"
            stroke="url(#mgGold)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M18 10.5V27.5" stroke="url(#mgGold)" strokeWidth="1.3" />
          <path d="M10 13.5H15" stroke="#fb7185" strokeWidth="2" strokeLinecap="round" />
          <path d="M10 17.5H15" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
          <path d="M21 13.5H26" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" />
          <path d="M21 17.5H26" stroke="#fae7a5" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'calendar':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <rect x="7.5" y="9" width="21" height="20" rx="3" fill="url(#mgEmeraldDeep)" stroke="url(#mgGold)" strokeWidth="1.4" />
          <path d="M7.5 15H28.5" stroke="url(#mgGold)" strokeWidth="1.3" />
          <path d="M13 6.5V11M23 6.5V11" stroke="#fff3c4" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M20.2 18.8A3.8 3.8 0 1 0 23 24.5A3 3 0 1 1 20.2 18.8Z" fill="url(#mgGold)" />
        </svg>
      );
    case 'search':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <path
            d="M18 12C15.2 10.3 11 9.8 7 10.6V26C11 25.4 15.2 26 18 27.8C20.8 26 25 25.4 29 26V10.6C25 9.8 20.8 10.3 18 12Z"
            fill="url(#mgEmerald)"
            stroke="url(#mgGold)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="21.5" cy="19" r="5.5" fill="#081a15" fillOpacity="0.92" stroke="url(#mgGold)" strokeWidth="1.8" />
          <path d="M25.6 23.1L30 27.5" stroke="url(#mgGold)" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'scholar':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <circle cx="16.5" cy="18" r="10.5" fill="url(#mgEmerald)" stroke="url(#mgGold)" strokeWidth="1.4" />
          <circle cx="16.5" cy="14.5" r="3.6" fill="#edd0aa" />
          <path d="M10.5 25C10.5 21.8 13.2 19.8 16.5 19.8C19.8 19.8 22.5 21.8 22.5 25" fill="#091d18" stroke="url(#mgGold)" strokeWidth="1.1" />
          <rect x="25.5" y="13" width="4.2" height="7.2" rx="2.1" fill="url(#mgGold)" />
          <path d="M24 18C24 20 25.5 21.5 27.6 21.5C29.7 21.5 31.2 20 31.2 18M27.6 21.5V25" stroke="url(#mgGold)" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'hadith':
    default:
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          <path
            d="M9.5 8.5H24.5C26 8.5 27 9.6 27 11V26.5C27 28 26 29 24.5 29H9.5C8 29 7 28 7 26.5V11C7 9.6 8 8.5 9.5 8.5Z"
            fill="url(#mgEmeraldDeep)"
            stroke="url(#mgGold)"
            strokeWidth="1.4"
          />
          <path d="M11 14H23M11 18.5H23M11 23H19" stroke="#fae7a5" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M22 24.5L29.5 16L31.2 17.8L23.8 26.2L21 27L22 24.5Z" fill="url(#mgGold)" />
        </svg>
      );
  }
};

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
  }> = [
    { id: 'prayer', title: 'دەمێن بانگان', subtitle: 'بانگ · قیبلە' },
    { id: 'khatma', title: 'خەتما قورئانێ', subtitle: `${khatmaPercent}٪ تەمام` },
    { id: 'kids', title: 'قورئان بۆ زارۆکان', subtitle: 'ئەکادیمیا · جزء عمّ' },
    { id: 'wudu_prayer', title: 'دەستنڤێژ و نڤێژ', subtitle: 'ڕێبەر · دەنگ' },
    { id: 'tracker', title: 'عیبادەتێن ڕۆژانە', subtitle: 'پێڤەرێ ڕۆژانە' },
    { id: 'notifications', title: 'ئاگادارکەرێن بانگان', subtitle: 'بانگ · زیکر · ئەینی' },
    { id: 'fiqh_qa', title: 'پرسیارێن فقهی', subtitle: '٢٠ بەرسڤ · دەلیل' },
    { id: 'quiz', title: 'پێشبرکیا ئایینی', subtitle: '٣٠ پرسیار بۆ گەنجان' },
    { id: 'zakat', title: 'حاسبا زەکاتێ', subtitle: '٢.٥٪ · نیساب' },
    { id: 'duas', title: 'دوعا و ڕوقیە', subtitle: 'قورئانی' },
    { id: 'adhkar', title: 'زکر و تەسبیح', subtitle: `${lifetimeTasbih} تەسبیح` },
    { id: 'seerah', title: 'سیرەت و ٩٩ ناڤ', subtitle: 'کتێبا سیرەتێ · ٩٩ ناڤ' },
    { id: 'tajweed', title: 'فێربوونا تەجویدی', subtitle: 'ب ڕەنگێن تەجویدی' },
    { id: 'calendar', title: 'ڕۆژژمێرا کۆچی', subtitle: 'بۆنە · گوهۆڕین' },
    { id: 'search', title: 'لێگەڕیانا قورئانی', subtitle: 'عەرەبی و بادینی' },
    { id: 'scholar', title: 'تەحسین دوسکی', subtitle: 'تەفسیر · دەنگ · کتێب' },
    { id: 'hadith', title: 'فەرموودە', subtitle: '٢٥ سەحیح' },
  ];

  const mushafProgressPct = Math.max(2, Math.min(100, Math.round(((lastRead.page || 1) / 604) * 100)));

  return (
    <div className="relative pb-28">
      <SharedEmblemDefs />

      {/* Royal Architectural Sanctuary Hero (Single Seamless Unified Artwork + Unobstructed Lanterns & Glowing Rihal) */}
      <section className="relative w-full overflow-hidden">
        <div className="relative max-w-5xl mx-auto">
          <img
            src={royalHeroImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center mask-hero-arch pointer-events-none select-none"
          />
          {/* Keep upper 58% clear for the glowing Mushaf & lanterns, fade lower edge cleanly into #04110e */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#04110e]/10 via-[#04110e]/35 to-[#04110e] pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#04110e] via-[#04110e]/85 to-transparent pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-y-0 start-0 w-24 bg-gradient-to-l from-transparent to-[#04110e] pointer-events-none hidden lg:block"
          />
          <div
            aria-hidden="true"
            className="absolute inset-y-0 end-0 w-24 bg-gradient-to-r from-transparent to-[#04110e] pointer-events-none hidden lg:block"
          />

          {/* Reserve upper stage height for the illuminated Mihrab, Rihal, and Lanterns */}
          <div className="relative z-10 px-4 pt-36 sm:pt-48 pb-4 flex flex-col items-center text-center">
            <h1 className="font-amiri text-[34px] sm:text-[44px] font-bold leading-tight bg-gradient-to-b from-[#fff3c4] via-[#e3b659] to-[#a3721f] bg-clip-text text-transparent drop-shadow-[0_4px_18px_rgba(0,0,0,0.92)] text-balance">
              قورئانا پیرۆز
            </h1>

            <div className="relative mt-1.5">
              <button
                type="button"
                onClick={() => setCityPickerOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 min-h-[32px] px-4 py-0.5 rounded-full bg-[#091b16]/80 backdrop-blur-md border border-[#d7b264]/35 text-xs sm:text-sm font-medium text-[#eae5da] hover:border-[#f2d289]/70 hover:text-[#fae7a5] transition-colors cursor-pointer shadow-lg"
              >
                <MapPin className="w-3.5 h-3.5 text-[#f2d289] shrink-0" />
                <span>{selectedCity.nameKu}</span>
                <span className="text-[#d7b264]/65">•</span>
                <span className="text-[#cbc5b9]">
                  {prayerData?.hijriDate ?? '٢٤ جمادى الآخرة ١٤٤٨ هـ'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#f2d289] transition-transform ${
                    cityPickerOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {cityPickerOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 mt-1.5 w-48 rounded-2xl emerald-card shadow-2xl p-1.5 z-40 text-start">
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
        </div>
      </section>

      {/* Sanctuary Content Column */}
      <div className="max-w-4xl mx-auto px-3 sm:px-5 space-y-3.5 sm:space-y-4">
        <TopHeader activeTab="home" onSelectTab={onNavigate} variant="hero-floating" />

        {/* Illuminated Manuscript Daily Ayah & Zikr Card */}
        <section className="relative pt-4">
          {/* Centered Overlapping Gold Crest Switcher */}
          <div className="absolute top-0 inset-x-0 flex justify-center z-20">
            <div className="inline-flex items-center p-0.5 rounded-full bg-[#071814] border border-[#d7b264]/60 shadow-[0_6px_18px_rgba(0,0,0,0.72)] gap-1">
              <button
                type="button"
                onClick={() => {
                  stopZikrAudio();
                  setDailyMode('ayah');
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                  dailyMode === 'ayah' ? 'gold-cta' : 'text-[#cfd9d2] hover:text-white'
                }`}
              >
                <BookOpen className="w-3 h-3" />
                <span>ئایەتا ڕۆژانە ({DAILY_AYAH_QUOTES.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setDailyMode('zikr')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                  dailyMode === 'zikr' ? 'gold-cta' : 'text-[#cfd9d2] hover:text-white'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>زکرێ ڕۆژانە ({DAILY_ZIKR_QUOTES.length})</span>
              </button>
            </div>
          </div>

          <div className="emerald-card rounded-[20px] pt-8 pb-4.5 px-5 sm:px-11 relative overflow-hidden space-y-3">
            {/* Illuminated Double-Hairline Inner Border + Andalusian Corner Rosettes */}
            <div
              aria-hidden="true"
              className="absolute inset-1.5 rounded-[15px] border border-[#d7b264]/20 pointer-events-none"
            />
            <svg
              aria-hidden="true"
              className="hidden sm:block absolute start-2 inset-y-3 h-[calc(100%-1.5rem)] w-5 text-[#d7b264]/30 pointer-events-none"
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
              className="hidden sm:block absolute end-2 inset-y-3 h-[calc(100%-1.5rem)] w-5 text-[#d7b264]/30 pointer-events-none"
              viewBox="0 0 24 120"
              preserveAspectRatio="none"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            >
              <path d="M3 0V120M12 0L3 15L12 30L3 45L12 60L3 75L12 90L3 105L12 120M12 0L21 15L12 30L21 45L12 60L21 75L12 90L21 105L12 120" />
            </svg>

            {dailyMode === 'ayah' ? (
              <div className="space-y-1.5 relative z-10 text-center">
                <p
                  dir="rtl"
                  className="font-quran text-2xl sm:text-[31px] text-[#faecc1] leading-[1.95] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
                >
                  {quote.arabic}
                </p>
                <p className="text-xs sm:text-sm text-[#ebe6da] leading-relaxed max-w-2xl mx-auto">
                  {quote.badini}
                </p>
                <div className="flex items-center justify-center gap-2.5 text-[11px] text-[#d7b264]">
                  <span>
                    ئایەت {quoteIdx + 1} ژ {DAILY_AYAH_QUOTES.length}
                  </span>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenSurah ? onOpenSurah(quote.surah, quote.ayah) : onOpenMushafPage(1)
                    }
                    className="underline hover:text-[#fae7a5] cursor-pointer"
                  >
                    ڤەکرنا د موسحەفێ دا ({quote.refKu})
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 relative z-10 text-center">
                <div className="flex items-center justify-center gap-2 text-[11px] text-[#d7b264]">
                  <span>{dailyZikr.titleKu}</span>
                  <span>•</span>
                  <span>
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
                <p className="text-[11px] text-[#d7b264]/90 leading-relaxed">
                  ✦ {dailyZikr.virtueKu} · <span className="text-[#b7afa2]">ب دەنگێ {dailyZikr.reciterKu}</span>
                </p>
              </div>
            )}

            {/* Slim Manuscript Action Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 relative z-10">
              <button
                type="button"
                onClick={() => setAutoRotate((prev) => !prev)}
                title={
                  autoRotate
                    ? 'گوهۆڕینا ئۆتۆ چالاکە — لێبدە بۆ ڕاگرتنێ'
                    : 'گوهۆڕینا ئۆتۆ ڕاگرتیە — لێبدە بۆ دەستپێکرنێ'
                }
                className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-[9px] border text-[11px] font-semibold transition-colors cursor-pointer ${
                  autoRotate
                    ? 'bg-[#d7b264]/20 border-[#f2d289]/65 text-[#fae7a5]'
                    : 'bg-[#d7b264]/10 border-[#d7b264]/30 text-[#b7afa2] hover:text-white'
                }`}
              >
                {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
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
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-[9px] bg-[#d7b264]/14 border border-[#d7b264]/34 text-[11px] font-semibold text-[#fae7a5] hover:border-[#f2d289] cursor-pointer"
              >
                <span>بهێت</span>
                <SkipForward className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleCopyQuote}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-[9px] bg-[#d7b264]/14 border border-[#d7b264]/34 text-[11px] font-semibold text-[#fae7a5] hover:border-[#f2d289] cursor-pointer"
              >
                <span>{copiedQuote ? 'کۆپی بوو' : 'کۆپی'}</span>
                {copiedQuote ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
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
                className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-[9px] border text-[11px] font-semibold cursor-pointer transition-colors ${
                  dailyMode === 'zikr' && zikrPlaying
                    ? 'gold-cta border-[#f2d289] font-bold'
                    : 'bg-[#d7b264]/14 border-[#d7b264]/34 text-[#fae7a5] hover:border-[#f2d289]'
                }`}
              >
                {dailyMode === 'zikr' && zikrPlaying ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>ببهیسە</span>
              </button>
            </div>
          </div>
        </section>

        {/* Twilight Mosque Skyline Prayer Times Card (Using Dedicated Twilight Artwork) */}
        <section className="emerald-card rounded-[20px] overflow-hidden">
          <div className="relative px-4 pt-5 pb-3.5 flex items-center justify-center overflow-hidden">
            <img
              src={prayerHorizonImg}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-[50%_38%] opacity-85 pointer-events-none select-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#04110e]/20 via-[#04110e]/35 to-[#061813]/96 pointer-events-none"
            />

            <button
              type="button"
              onClick={() => onNavigate('prayer')}
              className="relative z-10 inline-flex items-center gap-2 px-5 py-1.5 rounded-full gold-cta text-xs sm:text-sm font-bold cursor-pointer"
            >
              <span>{nextPrayerInfo.label}</span>
              <span className="font-mono-num tabular-nums" dir="ltr">
                ({nextPrayerInfo.countdown})
              </span>
            </button>
          </div>

          <div className="px-2.5 sm:px-4 pb-3.5 pt-1 bg-[#061813]/92">
            <div className="grid grid-cols-5 gap-1.5">
              {prayerItems.map((p) => {
                const isNext = nextPrayerInfo.key === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => onNavigate('prayer')}
                    className={`py-2 px-1 rounded-[12px] text-center transition-all cursor-pointer ${
                      isNext
                        ? 'bg-gradient-to-b from-[#d7b264]/30 to-[#7a5b21]/18 border border-[#f2d289] text-[#fae7a5] shadow-[0_0_18px_rgba(215,178,100,0.22)]'
                        : 'bg-[#081714]/88 border border-[#d7b264]/20 text-[#f5f1e8] hover:border-[#d7b264]/50'
                    }`}
                  >
                    <p className="text-[11px] sm:text-xs font-bold">{p.label}</p>
                    <p
                      className={`font-mono-num text-[10px] sm:text-[11px] mt-0.5 tabular-nums ${
                        isNext ? 'text-[#fae7a5]' : 'text-[#b7afa2]'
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

        {/* Sleek Surah Al-Kahf Jewel Ribbon */}
        <section className="rounded-[15px] bg-gradient-to-l from-[#0c2720] to-[#13382e] border border-[#d7b264]/30 px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#f5f1e8]">
            <div className="w-7 h-7 rounded-lg bg-[#071814] border border-[#d7b264]/40 flex items-center justify-center shrink-0">
              <MinaretIcon className="w-4 h-4 text-[#fae7a5]" />
            </div>
            <span>ئەڤرۆ ئەینی یە، سورەتا الکهف ژبیر نەکە</span>
          </div>
          <button
            type="button"
            onClick={() => (onOpenSurah ? onOpenSurah(18, 1) : onOpenMushafPage(293))}
            className="inline-flex items-center gap-1.5 min-h-[32px] px-3.5 py-1 rounded-[9px] gold-cta text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>بخوینە</span>
          </button>
        </section>

        {/* Masterwork Featured Quran Mushaf Showcase */}
        <section
          onClick={() => {
            if (hifzBookmark && onOpenSurah) {
              onOpenSurah(hifzBookmark.surahNumber, hifzBookmark.ayahNumberInSurah);
            } else {
              onOpenMushafPage(lastRead.page || 1);
            }
          }}
          className="emerald-card-featured royal-card-interactive rounded-[20px] overflow-hidden relative cursor-pointer hover:border-[#fae7a5]/75 active:scale-[0.99] transition-all group"
        >
          <img
            src={mushafBannerImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-y-0 start-0 w-full sm:w-[58%] h-full object-cover object-center opacity-55 sm:opacity-90 group-hover:scale-[1.03] transition-transform duration-500 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-l from-[#071915] via-[#071915]/92 to-[#071915]/20 pointer-events-none"
          />

          {/* 4 Ornate Golden Corner Flourishes */}
          <svg aria-hidden="true" className="absolute top-2.5 start-2.5 w-5 h-5 text-[#d7b264]/60 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 12V2H12M5 9V5H9" />
          </svg>
          <svg aria-hidden="true" className="absolute top-2.5 end-2.5 w-5 h-5 text-[#d7b264]/60 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 2H22V12M15 5H19V9" />
          </svg>
          <svg aria-hidden="true" className="absolute bottom-2.5 start-2.5 w-5 h-5 text-[#d7b264]/60 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 12V22H12M5 15V19H9" />
          </svg>
          <svg aria-hidden="true" className="absolute bottom-2.5 end-2.5 w-5 h-5 text-[#d7b264]/60 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M22 12V22H12M19 15V19H15" />
          </svg>

          <div className="relative z-10 p-5 sm:p-6 flex flex-col items-start text-start sm:max-w-[66%] space-y-2.5">
            <h2 className="font-amiri text-[26px] sm:text-3xl font-bold bg-gradient-to-b from-[#fff3c4] to-[#d9a742] bg-clip-text text-transparent">
              قورئانا پیرۆز
            </h2>
            <p className="text-xs sm:text-sm text-[#e6e0d4] leading-relaxed">
              موسحەفا ڕاستەقینە (٦٠٤ پەڕە)، تەجوید، قەلەمێ خواندنێ، تەفسیرا بادینی، ٣٠ قارئێن ناڤدار، جزء ١-٣٠
            </p>

            <div className="w-full max-w-xs space-y-1.5">
              <p className="text-[11px] sm:text-xs text-[#fae7a5] font-medium">
                {hifzBookmark
                  ? `نیشانا حفظێ · ${hifzBookmark.surahNameAr} (${hifzBookmark.ayahNumberInSurah}) · لاپەڕە ${hifzBookmark.page}`
                  : lastRead.page > 1
                  ? `دووماهی پەڕێ خواندێ · پەڕا ${lastRead.page} ژ ٦٠٤`
                  : '٦٠٤ پەڕێن موسحەفێ · قەلەمێ خواندنێ + ٣٠ قارئ'}
              </p>
              {lastRead.page > 1 && !hifzBookmark && (
                <progress
                  value={mushafProgressPct}
                  max={100}
                  aria-label="پێشکەفتنا خواندنا قورئانێ"
                  className="block h-1.5 w-full overflow-hidden rounded-full bg-[#091c17] border border-[#d7b264]/20 [&::-webkit-progress-bar]:bg-[#091c17] [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fae7a5] [&::-webkit-progress-value]:to-[#c89434] [&::-moz-progress-bar]:bg-[#e3b659]"
                />
              )}
            </div>

            <div className="pt-0.5">
              <span className="inline-flex items-center gap-2 min-h-[38px] px-4.5 py-1.5 rounded-[10px] gold-cta text-xs sm:text-sm font-bold">
                <span>بەردەوامیا خواندنێ</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </section>

        {/* 17 Jeweled Medallion Grid Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 sm:gap-3">
          {sectionCards.map((card, idx) => {
            const isBottomWideOnDesktop = idx >= sectionCards.length - 2;
            const isLastOnMobile = idx === sectionCards.length - 1;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onNavigate(card.id)}
                className={`emerald-card royal-card-interactive rounded-[15px] px-2.5 py-2.5 sm:px-3.5 sm:py-3 flex items-center gap-2.5 text-start hover:border-[#fae7a5]/75 hover:shadow-[0_12px_28px_-10px_rgba(215,178,100,0.28)] active:scale-[0.975] transition-all cursor-pointer min-h-[64px] ${
                  isLastOnMobile ? 'col-span-2 sm:col-span-3' : 'col-span-1'
                } ${isBottomWideOnDesktop ? 'sm:col-span-3' : 'sm:col-span-2'}`}
              >
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-b from-[#173f34] to-[#081a15] border border-[#d7b264]/35 shadow-[inset_0_1px_0_rgba(255,243,196,0.18)] flex items-center justify-center shrink-0">
                  <SectionEmblem id={card.id} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] sm:text-[13px] font-bold text-[#f5f1e8] leading-snug">
                    {card.title}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-[#b7afa2] mt-0.5 leading-snug">
                    {card.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </section>

        <footer className="pt-5 pb-2 text-center text-[11px] text-[#9eb3a6] space-y-1">
          <p>قورئانا پیرۆز و تەفسیرا ئاسان (بادینی)</p>
          <p className="text-[#d7b264] font-semibold" dir="ltr">
            copyright © hejarhelweyi
          </p>
        </footer>
      </div>
    </div>
  );
};
