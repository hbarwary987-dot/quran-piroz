import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  ListOrdered,
  Loader2,
  MapPin,
  Mic,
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
  detectUserLocationCity,
  fetchPrayerTimesByCity,
  getPrayerOffsets,
} from '../services/prayerApi';
import { PWAInstallButton } from './PWAInstallButton';
import { ApkUpdateFooterAction } from './ApkUpdateBanner';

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
  onOpenReciterList?: () => void;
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

const SectionEmblem: React.FC<{ id: AppTab; ignited?: boolean }> = ({ id, ignited }) => {
  const rawUid = useId();
  const uid = rawUid.replace(/:/g, '');
  const gGold = `g-${uid}-gold`;
  const gGoldSoft = `g-${uid}-goldSoft`;
  const gEmerald = `g-${uid}-emerald`;
  const gEmeraldDeep = `g-${uid}-emeraldDeep`;
  const gSapphire = `g-${uid}-sapphire`;
  const gGlow = `g-${uid}-glow`;

  const cls = `w-7 h-7 sm:w-8 sm:h-8 ${ignited ? 'royal-icon-ignited' : ''}`;

  const renderDefs = () => (
    <defs>
      <linearGradient id={gGold} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fff7d6" />
        <stop offset="48%" stopColor="#ebc063" />
        <stop offset="100%" stopColor="#9c6c1d" />
      </linearGradient>
      <linearGradient id={gGoldSoft} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fae7a5" />
        <stop offset="100%" stopColor="#b88428" />
      </linearGradient>
      <linearGradient id={gEmerald} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#268766" />
        <stop offset="100%" stopColor="#0c3428" />
      </linearGradient>
      <linearGradient id={gEmeraldDeep} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#195946" />
        <stop offset="100%" stopColor="#071e18" />
      </linearGradient>
      <linearGradient id={gSapphire} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e0f2fe" />
        <stop offset="50%" stopColor="#7dd3fc" />
        <stop offset="100%" stopColor="#0284c7" />
      </linearGradient>
      <radialGradient id={gGlow} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff4c7" stopOpacity="0.72" />
        <stop offset="100%" stopColor="#d7b264" stopOpacity="0" />
      </radialGradient>
    </defs>
  );

  switch (id) {
    case 'prayer':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="15" cy="14" r="11" fill={`url(#${gGlow})`} />
          <path d="M7 31V18.5C7 14.2 10.6 11.4 15 10.4C19.4 11.4 23 14.2 23 18.5V31H7Z" fill={`url(#${gEmerald})`} stroke={`url(#${gGold})`} strokeWidth="1.4" />
          <path d="M16.2 4.8A2.2 2.2 0 1 0 18 7.9A1.8 1.8 0 1 1 16.2 4.8Z" fill={`url(#${gGold})`} />
          <circle cx="24.5" cy="24.5" r="7.5" fill={`url(#${gEmeraldDeep})`} stroke={`url(#${gGold})`} strokeWidth="1.6" />
          <circle cx="24.5" cy="24.5" r="5.3" stroke="#fff3c4" strokeOpacity="0.34" strokeWidth="0.8" />
          <path d="M24.5 20.5V24.7L27.4 26.2" stroke={`url(#${gGold})`} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'khatma':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <path
            d="M18 11.2C15.2 9.1 11 8.6 6.5 9.3V24.6C11 23.9 15.2 24.6 18 26.8C20.8 24.6 25 23.9 29.5 24.6V9.3C25 8.6 20.8 9.1 18 11.2Z"
            fill={`url(#${gEmerald})`}
            stroke={`url(#${gGold})`}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M18 11.2V26.8" stroke={`url(#${gGold})`} strokeWidth="1.3" />
          <path d="M9.5 13.5H14.5M9.5 17H14.5M21.5 13.5H26.5M21.5 17H26.5" stroke="#faecc1" strokeOpacity="0.72" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="26.5" cy="24.5" r="5.8" fill={`url(#${gGold})`} stroke="#fff7da" strokeWidth="1.1" />
          <path d="M24 24.6L25.7 26.3L29.1 22.7" stroke="#0c261f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'kids':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="14" r="10.5" fill={`url(#${gGlow})`} />
          <path d="M8.5 7.5L9.1 9L10.6 9.2L9.4 10.2L9.7 11.7L8.5 10.9L7.3 11.7L7.6 10.2L6.4 9.2L7.9 9L8.5 7.5Z" fill="#fff3c4" />
          <path d="M28 6.8A3.2 3.2 0 1 0 30.8 11.3A2.5 2.5 0 1 1 28 6.8Z" fill={`url(#${gGold})`} />
          <circle cx="18" cy="14" r="5" fill="#edd0aa" />
          <path d="M13 13C13 9.8 15.2 8 18 8C20.8 8 23 9.8 23 13H13Z" fill="#faf7ee" stroke={`url(#${gGold})`} strokeWidth="1.1" />
          <path
            d="M18 22.5C15.6 21 12.2 20.5 8.5 21.1V30.5C12.2 30 15.6 30.5 18 32C20.4 30.5 23.8 30 27.5 30.5V21.1C23.8 20.5 20.4 21 18 22.5Z"
            fill={`url(#${gEmerald})`}
            stroke={`url(#${gGold})`}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M18 22.5V32" stroke={`url(#${gGold})`} strokeWidth="1.2" />
        </svg>
      );
    case 'wudu_prayer':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <path d="M8 9H17C18.8 9 20 10.2 20 12V13.8H16.8V12.2H8V9Z" fill={`url(#${gGold})`} />
          <path d="M18.4 15C18.4 15 16.2 18 16.2 19.6A2.2 2.2 0 0 0 20.6 19.6C20.6 18 18.4 15 18.4 15Z" fill={`url(#${gSapphire})`} />
          <rect x="8.5" y="23.5" width="19" height="8.5" rx="1.6" fill={`url(#${gEmerald})`} stroke={`url(#${gGold})`} strokeWidth="1.4" />
          <path d="M13.5 32V27.6C13.5 26 15.5 25 18 25C20.5 25 22.5 26 22.5 27.6V32" stroke={`url(#${gGold})`} strokeWidth="1.3" />
        </svg>
      );
    case 'tracker':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <rect x="7" y="7" width="22" height="23" rx="3.2" fill={`url(#${gEmeraldDeep})`} stroke={`url(#${gGold})`} strokeWidth="1.5" />
          <rect x="13" y="4.8" width="10" height="3.8" rx="1.2" fill={`url(#${gGold})`} />
          <path d="M11.5 14.5L13.3 16.3L16.7 12.8" stroke="#6ee7b7" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 15H24.5" stroke={`url(#${gGold})`} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M11.5 20.5L13.3 22.3L16.7 18.8" stroke="#6ee7b7" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 21H24.5" stroke={`url(#${gGold})`} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M11.5 26H24.5" stroke="#b7afa2" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'notifications':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="17" r="11" fill={`url(#${gGlow})`} />
          <path d="M8.5 13C7 15 7 18 8.5 20M27.5 13C29 15 29 18 27.5 20" stroke="#fae7a5" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M18 7.5C13.5 7.5 10.8 10.6 10.8 15.2V21L8.5 24.5H27.5L25.2 21V15.2C25.2 10.6 22.5 7.5 18 7.5Z"
            fill={`url(#${gGold})`}
            stroke="#fff4c7"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M15.3 25A2.8 2.8 0 0 0 20.7 25" fill={`url(#${gGold})`} />
        </svg>
      );
    case 'fiqh_qa':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <path
            d="M18 15C15.2 13.2 11 12.6 7 13.4V27.5C11 26.8 15.2 27.5 18 29.4C20.8 27.5 25 26.8 29 27.5V13.4C25 12.6 20.8 13.2 18 15Z"
            fill={`url(#${gEmerald})`}
            stroke={`url(#${gGold})`}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M18 15V29.4" stroke={`url(#${gGold})`} strokeWidth="1.2" />
          <path d="M15.5 9.2C15.5 7.5 16.8 6.4 18.2 6.4C19.8 6.4 20.8 7.4 20.8 8.8C20.8 10 19.6 10.6 18.5 11.3C18.1 11.6 18 12 18 12.6" stroke={`url(#${gGold})`} strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="18" cy="14.5" r="1.2" fill="#fff3c4" />
        </svg>
      );
    case 'quiz':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="16" r="11" fill={`url(#${gGlow})`} />
          <path d="M11 10.5H8C7.2 10.5 6.5 11.2 6.5 12V14.2C6.5 16.4 8.3 18 11 18.2" stroke={`url(#${gGold})`} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M25 10.5H28C28.8 10.5 29.5 11.2 29.5 12V14.2C29.5 16.4 27.7 18 25 18.2" stroke={`url(#${gGold})`} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M11 8H25V16.2C25 20.4 22 23.5 18 23.5C14 23.5 11 20.4 11 16.2V8Z" fill={`url(#${gGold})`} stroke="#fff4c7" strokeWidth="1.2" />
          <path d="M18 23.5V28M13 29.8H23" stroke={`url(#${gGold})`} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M18 11.5L19 13.8L21.5 14L19.6 15.6L20.1 18L18 16.7L15.9 18L16.4 15.6L14.5 14L17 13.8L18 11.5Z" fill="#0d261f" />
        </svg>
      );
    case 'zakat':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <rect x="7" y="7" width="16" height="22" rx="2.5" fill={`url(#${gEmeraldDeep})`} stroke={`url(#${gGold})`} strokeWidth="1.4" />
          <rect x="10" y="10" width="10" height="4.5" rx="1" fill={`url(#${gGold})`} />
          <circle cx="11.5" cy="18.5" r="1.1" fill="#fae7a5" />
          <circle cx="15" cy="18.5" r="1.1" fill="#fae7a5" />
          <circle cx="18.5" cy="18.5" r="1.1" fill="#fae7a5" />
          <circle cx="11.5" cy="22.5" r="1.1" fill="#fae7a5" />
          <circle cx="15" cy="22.5" r="1.1" fill="#fae7a5" />
          <circle cx="18.5" cy="22.5" r="1.1" fill="#fae7a5" />
          <ellipse cx="25.5" cy="26.5" rx="4.6" ry="2.1" fill={`url(#${gGold})`} stroke="#fff3c4" strokeWidth="0.9" />
          <ellipse cx="25.5" cy="23.2" rx="4.6" ry="2.1" fill={`url(#${gGoldSoft})`} stroke="#7a5614" strokeWidth="0.9" />
        </svg>
      );
    case 'duas':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="12" r="10" fill={`url(#${gGlow})`} />
          <path d="M18 7.5V12.5M14.5 9.5L16.5 12M21.5 9.5L19.5 12" stroke="#fff3c4" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M7.5 20.5C7.5 18 10.5 17.6 13.2 20L17.5 24.4V30.5C12 30.2 7.5 28 7.5 24.8V20.5Z"
            fill={`url(#${gGold})`}
            stroke="#fff4c7"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M28.5 20.5C28.5 18 25.5 17.6 22.8 20L18.5 24.4V30.5C24 30.2 28.5 28 28.5 24.8V20.5Z"
            fill={`url(#${gGold})`}
            stroke="#fff4c7"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'adhkar':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="7" r="2.2" fill={`url(#${gGold})`} />
          <circle cx="24" cy="9.2" r="1.9" fill={`url(#${gGoldSoft})`} />
          <circle cx="27" cy="14.5" r="1.9" fill={`url(#${gEmerald})`} stroke={`url(#${gGold})`} strokeWidth="1.1" />
          <circle cx="25.5" cy="20.5" r="1.9" fill={`url(#${gGoldSoft})`} />
          <circle cx="21" cy="24.5" r="1.9" fill={`url(#${gEmerald})`} stroke={`url(#${gGold})`} strokeWidth="1.1" />
          <circle cx="15" cy="24.5" r="1.9" fill={`url(#${gEmerald})`} stroke={`url(#${gGold})`} strokeWidth="1.1" />
          <circle cx="10.5" cy="20.5" r="1.9" fill={`url(#${gGoldSoft})`} />
          <circle cx="9" cy="14.5" r="1.9" fill={`url(#${gEmerald})`} stroke={`url(#${gGold})`} strokeWidth="1.1" />
          <circle cx="12" cy="9.2" r="1.9" fill={`url(#${gGoldSoft})`} />
          <path d="M18 26.2V31.8M16 30.5L18 32L20 30.5" stroke={`url(#${gGold})`} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'seerah':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="18" r="12" fill={`url(#${gGlow})`} />
          <rect x="9.5" y="9.5" width="17" height="17" rx="1.6" fill={`url(#${gEmeraldDeep})`} stroke={`url(#${gGold})`} strokeWidth="1.4" />
          <rect x="9.5" y="9.5" width="17" height="17" rx="1.6" transform="rotate(45 18 18)" fill={`url(#${gEmerald})`} fillOpacity="0.9" stroke={`url(#${gGold})`} strokeWidth="1.4" />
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
          {renderDefs()}
          <path
            d="M18 10.5C15 8.5 11 8 7 8.8V25.5C11 24.8 15 25.5 18 27.5C21 25.5 25 24.8 29 25.5V8.8C25 8 21 8.5 18 10.5Z"
            fill={`url(#${gEmeraldDeep})`}
            stroke={`url(#${gGold})`}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M18 10.5V27.5" stroke={`url(#${gGold})`} strokeWidth="1.3" />
          <path d="M10 13.5H15" stroke="#fb7185" strokeWidth="2" strokeLinecap="round" />
          <path d="M10 17.5H15" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
          <path d="M21 13.5H26" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" />
          <path d="M21 17.5H26" stroke="#fae7a5" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'calendar':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <rect x="7.5" y="9" width="21" height="20" rx="3" fill={`url(#${gEmeraldDeep})`} stroke={`url(#${gGold})`} strokeWidth="1.4" />
          <path d="M7.5 15H28.5" stroke={`url(#${gGold})`} strokeWidth="1.3" />
          <path d="M13 6.5V11M23 6.5V11" stroke="#fff3c4" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M20.2 18.8A3.8 3.8 0 1 0 23 24.5A3 3 0 1 1 20.2 18.8Z" fill={`url(#${gGold})`} />
        </svg>
      );
    case 'search':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <path
            d="M18 12C15.2 10.3 11 9.8 7 10.6V26C11 25.4 15.2 26 18 27.8C20.8 26 25 25.4 29 26V10.6C25 9.8 20.8 10.3 18 12Z"
            fill={`url(#${gEmerald})`}
            stroke={`url(#${gGold})`}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="21.5" cy="19" r="5.5" fill="#081a15" fillOpacity="0.92" stroke={`url(#${gGold})`} strokeWidth="1.8" />
          <path d="M25.6 23.1L30 27.5" stroke={`url(#${gGold})`} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'scholar':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="16.5" cy="18" r="10.5" fill={`url(#${gEmerald})`} stroke={`url(#${gGold})`} strokeWidth="1.4" />
          <circle cx="16.5" cy="14.5" r="3.6" fill="#edd0aa" />
          <path d="M10.5 25C10.5 21.8 13.2 19.8 16.5 19.8C19.8 19.8 22.5 21.8 22.5 25" fill="#091d18" stroke={`url(#${gGold})`} strokeWidth="1.1" />
          <rect x="25.5" y="13" width="4.2" height="7.2" rx="2.1" fill={`url(#${gGold})`} />
          <path d="M24 18C24 20 25.5 21.5 27.6 21.5C29.7 21.5 31.2 20 31.2 18M27.6 21.5V25" stroke={`url(#${gGold})`} strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'hadith':
    default:
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <path
            d="M9.5 8.5H24.5C26 8.5 27 9.6 27 11V26.5C27 28 26 29 24.5 29H9.5C8 29 7 28 7 26.5V11C7 9.6 8 8.5 9.5 8.5Z"
            fill={`url(#${gEmeraldDeep})`}
            stroke={`url(#${gGold})`}
            strokeWidth="1.4"
          />
          <path d="M11 14H23M11 18.5H23M11 23H19" stroke="#fae7a5" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M22 24.5L29.5 16L31.2 17.8L23.8 26.2L21 27L22 24.5Z" fill={`url(#${gGold})`} />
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
  onOpenReciterList,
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
      gridClass: 'grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3',
      cards: [
        { id: 'khatma', title: 'خەتما قورئانێ', subtitle: `${khatmaPercent}٪ تەمام` },
        { id: 'prayer', title: 'دەمێن بانگان', subtitle: 'بانگ · قیبلە' },
        { id: 'adhkar', title: 'زکر و تەسبیح', subtitle: `${lifetimeTasbih} تەسبیح` },
        { id: 'duas', title: 'دوعا و ڕوقیە', subtitle: 'قورئانی و سوننەت' },
        { id: 'tracker', title: 'عیبادەتێن ڕۆژانە', subtitle: 'پێڤەرێ ڕۆژانە' },
        { id: 'notifications', title: 'ئاگادارکەرێن بانگان', subtitle: 'بانگ · زیکر · ئەینی' },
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

      {/* Living Imperial Architectural Mihrab Hero */}
      <section className="relative w-full z-30">
        <div className="relative max-w-5xl mx-auto">
          {/* Clipped Visual Backdrop Layer (keeps dropdown unclipped outside) */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <img
              src={royalHeroImg}
              alt="میحرابا شاهانە و مصحەفا رۆناک"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center mask-hero-arch select-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#04110e]/10 via-[#04110e]/35 to-[#04110e]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#04110e] via-[#04110e]/85 to-transparent"
            />
            <div
              aria-hidden="true"
              className="absolute inset-y-0 start-0 w-24 bg-gradient-to-l from-transparent to-[#04110e] hidden lg:block"
            />
            <div
              aria-hidden="true"
              className="absolute inset-y-0 end-0 w-24 bg-gradient-to-r from-transparent to-[#04110e] hidden lg:block"
            />

            {/* Two Hanging Royal Brass Lanterns Mounted on Mihrab Walls with Continuous Moving Golden Light */}
            {[
              { side: 'start-2 sm:start-10', swingCls: 'royal-lantern-swing', glowDelay: '0s' },
              { side: 'end-2 sm:end-10', swingCls: 'royal-lantern-swing-delayed', glowDelay: '-1.9s' },
            ].map((lantern, idx) => (
              <div
                key={idx}
                aria-hidden="true"
                className={`absolute top-0 ${lantern.side} w-20 sm:w-28 flex flex-col items-center z-10`}
              >
                {/* Continuous Moving Warm Golden Light Halo Behind Lantern */}
                <div
                  style={{
                    animationDelay: lantern.glowDelay,
                    background:
                      'radial-gradient(circle, rgba(255,232,148,0.68) 0%, rgba(242,190,84,0.34) 42%, transparent 72%)',
                  }}
                  className="royal-lantern-light absolute top-8 sm:top-10 w-28 h-28 sm:w-36 sm:h-36 rounded-full blur-xl"
                />
                <svg
                  viewBox="0 0 64 132"
                  className={`${lantern.swingCls} relative w-14 sm:w-20 h-28 sm:h-36`}
                  fill="none"
                >
                  <defs>
                    <linearGradient id={`lanternGold-${idx}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fff7d6" />
                      <stop offset="48%" stopColor="#ebc063" />
                      <stop offset="100%" stopColor="#9c6c1d" />
                    </linearGradient>
                  </defs>
                  {/* Mounting Chain & Wall Bracket */}
                  <line x1="32" y1="0" x2="32" y2="28" stroke="#e3b659" strokeWidth="1.8" strokeDasharray="3 2" />
                  <circle cx="32" cy="30" r="3" stroke="#fff3c4" strokeWidth="1.4" fill="#09211b" />
                  {/* Dome Cap */}
                  <path
                    d="M21 44C21 37 26 33 32 33C38 33 43 37 43 44H21Z"
                    fill={`url(#lanternGold-${idx})`}
                    stroke="#fff4c7"
                    strokeWidth="1.1"
                  />
                  {/* Ornate Lantern Body */}
                  <path
                    d="M19 44H45L49 52L43 88H21L15 52L19 44Z"
                    fill="#1a1408"
                    fillOpacity="0.88"
                    stroke={`url(#lanternGold-${idx})`}
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  {/* Inner Glowing Warm Glass & Flickering Candle Core */}
                  <path
                    d="M23 50H41L43.5 55L39.5 83H24.5L20.5 55L23 50Z"
                    fill="#fbbf24"
                    fillOpacity="0.34"
                    stroke="#fae7a5"
                    strokeWidth="0.8"
                  />
                  <ellipse
                    cx="32"
                    cy="67"
                    rx="7.5"
                    ry="11"
                    fill="#fff4c7"
                    fillOpacity="0.85"
                    className="royal-candle-core"
                  />
                  <path
                    d="M32 56C35 61 36 67 32 72C28 67 29 61 32 56Z"
                    fill="#ffffff"
                    className="royal-candle-core"
                  />
                  {/* Filigree Vertical Ribs */}
                  <path d="M27 44V88M37 44V88" stroke="#e3b659" strokeWidth="1" strokeOpacity="0.7" />
                  {/* Lower Finial */}
                  <path d="M25 88H39L35 96H29L25 88Z" fill={`url(#lanternGold-${idx})`} />
                  <path d="M32 96V105" stroke="#fae7a5" strokeWidth="1.5" strokeLinecap="round" />
                  <circle cx="32" cy="107" r="2.2" fill="#fff3c4" />
                </svg>
              </div>
            ))}

            {/* Living Ascending Golden Light Motes & Breathing Mushaf Halo */}
            <div
              className="royal-emblem-pulse absolute left-1/2 top-16 sm:top-20 -translate-x-1/2 w-56 h-32 rounded-full blur-2xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(250,224,140,0.28) 0%, rgba(16,185,129,0.08) 55%, transparent 75%)',
              }}
            />
            {[
              { left: '42%', top: '44%', delay: '0s', size: 'w-1.5 h-1.5' },
              { left: '48%', top: '40%', delay: '1.1s', size: 'w-2 h-2' },
              { left: '53%', top: '46%', delay: '2.2s', size: 'w-1.5 h-1.5' },
              { left: '58%', top: '42%', delay: '0.7s', size: 'w-1.5 h-1.5' },
              { left: '36%', top: '38%', delay: '1.8s', size: 'w-1 h-1' },
              { left: '63%', top: '37%', delay: '2.9s', size: 'w-1 h-1' },
            ].map((mote, idx) => (
              <span
                key={idx}
                style={{ left: mote.left, top: mote.top, animationDelay: mote.delay }}
                className={`royal-mote absolute ${mote.size} rounded-full bg-[#fff3c4] shadow-[0_0_10px_#fae39c]`}
              />
            ))}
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

          {/* Hero Stage Content */}
          <div className="relative z-50 px-3 sm:px-6 pt-20 sm:pt-28 pb-5 sm:pb-7 flex flex-col items-center text-center">
            <h1 className="font-amiri text-[34px] sm:text-[46px] font-bold leading-tight bg-gradient-to-b from-[#fff9e2] via-[#edc366] to-[#a77521] bg-clip-text text-transparent drop-shadow-[0_4px_18px_rgba(0,0,0,0.92)] text-balance">
              قورئانا پیرۆز
            </h1>
            <p className="text-[11px] sm:text-xs text-[#e8d9b3] mt-1 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
              {prayerData?.hijriDate ?? 'دەمێ کۆچی'}
            </p>
            <div className="mt-2.5 flex items-center justify-center gap-2 opacity-80" aria-hidden="true">
              <span className="h-px w-12 sm:w-16 bg-gradient-to-l from-[#f2d289]/80 to-transparent" />
              <svg className="w-3 h-3 text-[#fae39c]" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 0L9.9 6.1L16 8L9.9 9.9L8 16L6.1 9.9L0 8L6.1 6.1Z" />
              </svg>
              <span className="h-px w-12 sm:w-16 bg-gradient-to-r from-[#f2d289]/80 to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* Main Imperial Content Column */}
      <div className="relative z-10 max-w-5xl mx-auto px-3 sm:px-6 space-y-5">
        {/* 1. Masterpiece Featured Mushaf Showcase (Above-the-Fold Focus with Ivory-Gold Arabesque Frame) */}
        <section className="emerald-card-featured royal-card-interactive rounded-[22px] overflow-hidden relative border border-[#fae39c]/55 shadow-[0_22px_50px_-16px_rgba(0,0,0,0.85)]">
          <img
            src={mushafBannerImg}
            alt="قورئانا پیرۆز و قەلەمێ خواندنێ"
            referrerPolicy="no-referrer"
            className="absolute inset-y-0 start-0 w-full sm:w-[58%] h-full object-cover object-center opacity-50 sm:opacity-90 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-l from-[#061814] via-[#061814]/92 to-[#061814]/25 pointer-events-none"
          />

          {/* 4 Illuminated Ivory-Gold Arabesque Corner Flourishes */}
          <svg aria-hidden="true" className="absolute top-2.5 start-2.5 w-7 h-7 text-[#fae39c]/75 pointer-events-none" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M2 15V2H15M5 11V5H11M2 8C6 8 8 6 8 2" />
          </svg>
          <svg aria-hidden="true" className="absolute top-2.5 end-2.5 w-7 h-7 text-[#fae39c]/75 pointer-events-none" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M13 2H26V15M17 5H23V11M20 2C20 6 22 8 26 8" />
          </svg>
          <svg aria-hidden="true" className="absolute bottom-2.5 start-2.5 w-7 h-7 text-[#fae39c]/75 pointer-events-none" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M2 13V26H15M5 17V23H11M2 20C6 20 8 22 8 26" />
          </svg>
          <svg aria-hidden="true" className="absolute bottom-2.5 end-2.5 w-7 h-7 text-[#fae39c]/75 pointer-events-none" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M26 13V26H13M23 17V23H17M26 20C22 20 20 22 20 26" />
          </svg>

          <div className="relative z-10 p-5 sm:p-7 flex flex-col items-start text-start sm:max-w-[66%] space-y-3">
            <div className="flex items-center gap-3">
              <div
                className={`relative w-12 h-12 rounded-2xl bg-gradient-to-b from-[#1e4d3f] to-[#081c16] border border-[#fae39c]/55 shadow-[0_0_22px_rgba(250,227,156,0.22)] flex items-center justify-center shrink-0 ${
                  ignitedCard === 'mushaf-continue' ? 'ring-2 ring-[#fff3c4]' : ''
                }`}
              >
                {ignitedCard === 'mushaf-continue' && (
                  <span
                    aria-hidden="true"
                    className="royal-burst-ring pointer-events-none absolute -inset-2 rounded-2xl border-2 border-[#fff3c4]"
                  />
                )}
                <SectionEmblem id="khatma" ignited={ignitedCard === 'mushaf-continue'} />
              </div>
              <div>
                <h2 className="font-amiri text-[26px] sm:text-3xl font-bold bg-gradient-to-b from-[#fff7d6] to-[#d9a742] bg-clip-text text-transparent">
                  قورئانا پیرۆز
                </h2>
                <p className="text-[11px] sm:text-xs text-[#d7cfbf]">
                  ٦٠٤ پەڕە · تەجوید · تەفسیرا بادینی · ٣٠ قورئان خوین
                </p>
              </div>
            </div>

            <div className="w-full max-w-sm space-y-1.5">
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-[#fae7a5] font-medium">
                <span>
                  {hifzBookmark
                    ? `نیشانا حفظێ · ${hifzBookmark.surahNameAr} (${hifzBookmark.ayahNumberInSurah})`
                    : lastRead.page > 1
                    ? `دووماهی پەڕێ خواندێ · پەڕا ${lastRead.page} ژ ٦٠٤`
                    : 'ئامادەیە بۆ خواندنێ · پەڕا ١ ژ ٦٠٤'}
                </span>
                <span className="font-mono-num tabular-nums text-[#f2d289]">{mushafProgressPct}٪</span>
              </div>
              <progress
                value={mushafProgressPct}
                max={100}
                aria-label="پێشکەفتنا خواندنا قورئانێ"
                className="block h-2 w-full overflow-hidden rounded-full bg-[#071814] border border-[#d7b264]/28 [&::-webkit-progress-bar]:bg-[#071814] [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fff3c4] [&::-webkit-progress-value]:via-[#e3b659] [&::-webkit-progress-value]:to-[#b37e24] [&::-moz-progress-bar]:bg-[#e3b659]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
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
                className="group inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl gold-cta text-xs sm:text-sm font-bold shadow-[0_6px_22px_rgba(227,182,90,0.34)] cursor-pointer active:scale-95 transition-all"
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

              <button
                type="button"
                onClick={() => igniteAndNavigate('mushaf-index', 'quran')}
                className="group inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0a231c]/90 border border-[#d7b264]/45 hover:border-[#fff3c4] text-xs sm:text-sm font-semibold text-[#fae7a5] cursor-pointer active:scale-95 transition-all"
              >
                <ListOrdered
                  className={`w-4 h-4 text-[#f2d289] transition-all ${
                    ignitedCard === 'mushaf-index'
                      ? 'royal-icon-ignited'
                      : 'group-hover:scale-110 group-hover:text-[#fff3c4]'
                  }`}
                />
                <span>لیستا سورەتان</span>
              </button>

              {onOpenReciterList && (
                <button
                  type="button"
                  onClick={() => pulseActionGlow('reciters', onOpenReciterList)}
                  className="group inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0a231c]/90 border border-[#d7b264]/45 hover:border-[#fff3c4] text-xs sm:text-sm font-semibold text-[#fae7a5] cursor-pointer active:scale-95 transition-all"
                >
                  <Mic
                    className={`w-4 h-4 text-[#f2d289] transition-all ${
                      ignitedAction === 'reciters'
                        ? 'royal-icon-ignited'
                        : 'group-hover:scale-110 group-hover:text-[#fff3c4]'
                    }`}
                  />
                  <span>لیستا قورئان خوینان</span>
                </button>
              )}

              <PWAInstallButton />
            </div>
          </div>
        </section>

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
