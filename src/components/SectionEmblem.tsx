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
 * Illuminated Brushed-Gold Squircle Picture Emblems (All 17 Sections).
 * Each section renders its dedicated miniature topic artwork inside a uniform beveled 24K gold bezel.
 */
const SectionEmblemBase: React.FC<SectionEmblemProps> = ({
  id,
  ignited = false,
  sizeClassName = 'w-7 h-7 sm:w-8 sm:h-8',
}) => {
  const src = ICON_ASSET_MAP[id] || iconHome;

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden rounded-[24%] bg-[#071f18] shadow-[0_3px_10px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,248,214,0.38)] ring-1 transition-transform duration-150 select-none ${sizeClassName} ${
        ignited
          ? 'royal-icon-ignited ring-[#fff3c4]/95 shadow-[0_0_16px_rgba(250,224,140,0.52)]'
          : 'ring-[#f2d289]/55'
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
        className="w-full h-full object-cover scale-[1.055] pointer-events-none select-none"
      />
      <span className="pointer-events-none absolute inset-0 rounded-[24%] shadow-[inset_0_1px_0_rgba(255,252,235,0.4),inset_0_-1px_1px_rgba(0,0,0,0.35)]" />
    </span>
  );
};

export const SectionEmblem = React.memo(SectionEmblemBase);
SectionEmblem.displayName = 'SectionEmblem';
