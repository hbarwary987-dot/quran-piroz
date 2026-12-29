import React from 'react';
import { AppTab } from '../types/quran';
import iconHome from '../assets/icons/home.webp';
import iconQuran from '../assets/icons/quran.webp';
import iconKids from '../assets/icons/kids.webp';
import iconPrayer from '../assets/icons/prayer.webp';
import iconKhatma from '../assets/icons/khatma.webp';
import iconAdhkar from '../assets/icons/adhkar.webp';
import iconDuas from '../assets/icons/duas.webp';
import iconScholar from '../assets/icons/scholar.webp';
import iconTajweed from '../assets/icons/tajweed.webp';
import iconHadith from '../assets/icons/hadith.webp';
import iconWuduPrayer from '../assets/icons/wudu_prayer.webp';
import iconFiqhQa from '../assets/icons/fiqh_qa.webp';
import iconQuiz from '../assets/icons/quiz.webp';
import iconSeerah from '../assets/icons/seerah.webp';
import iconZakat from '../assets/icons/zakat.webp';
import iconCalendar from '../assets/icons/calendar.webp';
import iconSearch from '../assets/icons/search.webp';

interface SectionEmblemProps {
  id: AppTab;
  ignited?: boolean;
  sizeClassName?: string;
  shape?: 'squircle' | 'circle';
  ornate?: boolean;
}

const ICON_ASSET_MAP: Record<AppTab, string> = {
  home: iconHome,
  quran: iconQuran,
  kids: iconKids,
  prayer: iconPrayer,
  khatma: iconKhatma,
  adhkar: iconAdhkar,
  duas: iconDuas,
  scholar: iconScholar,
  tajweed: iconTajweed,
  hadith: iconHadith,
  wudu_prayer: iconWuduPrayer,
  fiqh_qa: iconFiqhQa,
  quiz: iconQuiz,
  seerah: iconSeerah,
  zakat: iconZakat,
  calendar: iconCalendar,
  search: iconSearch,
};

const decodedEmblemCache: HTMLImageElement[] = [];
let emblemsPreloaded = false;

/**
 * Eagerly fetches and decodes all 17 tiny section WebP icons once so every tab
 * transition, header scroll, and card mount paints icons in 0ms without pop-in.
 */
export function preloadSectionEmblems(): void {
  if (emblemsPreloaded || typeof Image === 'undefined') return;
  emblemsPreloaded = true;
  for (const src of Object.values(ICON_ASSET_MAP)) {
    const img = new Image();
    img.decoding = 'sync';
    img.src = src;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => null);
    }
    decodedEmblemCache.push(img);
  }
}

/**
 * Pure CNC-Milled Brushed 24K Champagne-Gold Watch Bezel (All 17 Original Icons).
 * Zero engraving, zero dots, zero filigree — pure precious metal, recessed deep
 * obsidian seat, and crystal-clear sapphire lens sheen over uncropped original icons.
 */
const SectionEmblemBase: React.FC<SectionEmblemProps> = ({
  id,
  ignited = false,
  sizeClassName = 'w-7 h-7 sm:w-8 sm:h-8',
  shape = 'squircle',
  ornate = true,
}) => {
  const src = ICON_ASSET_MAP[id] || iconHome;
  const isCircle = shape === 'circle';
  const outerRadius = isCircle ? 'rounded-full' : 'rounded-[26%]';
  const channelRadius = isCircle ? 'rounded-full' : 'rounded-[21%]';
  const innerRadius = isCircle ? 'rounded-full' : 'rounded-[17%]';

  if (!ornate) {
    const radiusClass = isCircle ? 'rounded-full' : 'rounded-[24%]';
    return (
      <span
        aria-hidden="true"
        className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden ${radiusClass} bg-[#051228] ring-1 transition-transform duration-150 select-none ${sizeClassName} ${
          ignited
            ? 'royal-icon-ignited ring-[#fff2c2]/92 shadow-[0_0_12px_rgba(246,214,126,0.48)]'
            : 'ring-[#f0ce7e]/48 shadow-[0_2px_8px_rgba(0,4,16,0.58)]'
        }`}
      >
        <img
          src={src}
          alt=""
          width={48}
          height={48}
          loading="eager"
          decoding="sync"
          draggable={false}
          className="w-full h-full object-cover scale-[1.045] pointer-events-none select-none"
        />
      </span>
    );
  }

  const outerBezelClass = ignited
    ? 'royal-icon-ignited bg-[conic-gradient(from_210deg,#fffffa_0%,#fce396_18%,#a8721e_36%,#fff5cc_54%,#7a4f10_72%,#f7d67c_88%,#fffffa_100%)] shadow-[0_0_26px_rgba(250,220,136,0.7),0_10px_24px_rgba(0,4,16,0.88),inset_0_1px_0_rgba(255,255,252,0.86)] scale-[1.045]'
    : 'bg-[conic-gradient(from_210deg,#fffef6_0%,#f2cf7c_16%,#7a5014_34%,#fff0be_52%,#54360a_70%,#eac264_86%,#fffef6_100%)] shadow-[0_10px_24px_-4px_rgba(0,4,16,0.92),0_0_0_0.6px_rgba(255,252,236,0.6),inset_0_1px_0_rgba(255,255,252,0.84)] group-hover:scale-[1.045] group-hover:shadow-[0_12px_28px_-4px_rgba(0,4,16,0.96),0_0_22px_-4px_rgba(250,220,136,0.58)]';

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center shrink-0 ${outerRadius} p-[2.5px] transition-[transform,box-shadow] duration-200 select-none ${sizeClassName} ${outerBezelClass}`}
    >
      {/* Recessed Mirror-Smooth Midnight-Sapphire Seat with Crisp Warm-Gold Inner Lip */}
      <span
        className={`relative w-full h-full ${channelRadius} bg-[#030b1a] p-[1.5px] shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.96),0_0_0_0.5px_rgba(255,242,196,0.3)]`}
      >
        <span className={`relative block w-full h-full ${innerRadius} overflow-hidden bg-[#06152e]`}>
          <img
            src={src}
            alt=""
            width={48}
            height={48}
            loading="eager"
            decoding="sync"
            draggable={false}
            className={`w-full h-full object-cover pointer-events-none select-none ${
              isCircle ? 'scale-[1.06]' : 'scale-[1.04]'
            }`}
          />
          {/* Domed Sapphire Crystal Specular Lens & Warm Gold Bottom Bounce */}
          <span
            className={`pointer-events-none absolute inset-0 ${innerRadius}`}
            style={{
              background:
                'linear-gradient(142deg, rgba(255,255,250,0.34) 0%, rgba(255,254,248,0.08) 26%, transparent 48%, rgba(255,234,174,0.14) 100%)',
              boxShadow:
                'inset 0 1px 0.5px rgba(255,255,250,0.58), inset 0 -1px 2.5px rgba(0,0,0,0.46)',
            }}
          />
        </span>
      </span>
    </span>
  );
};

export const SectionEmblem = React.memo(SectionEmblemBase);
SectionEmblem.displayName = 'SectionEmblem';
