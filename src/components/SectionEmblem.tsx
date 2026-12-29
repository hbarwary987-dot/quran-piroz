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
        className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden ${radiusClass} bg-[#051611] ring-1 transition-transform duration-150 select-none ${sizeClassName} ${
          ignited
            ? 'royal-icon-ignited ring-[#fff2c6]/90 shadow-[0_0_12px_rgba(246,218,142,0.44)]'
            : 'ring-[#ebd18c]/45 shadow-[0_2px_8px_rgba(0,0,0,0.5)]'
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
    ? 'royal-icon-ignited bg-[conic-gradient(from_210deg,#fffffa_0%,#fce6a2_18%,#a87624_36%,#fff6d2_54%,#7c5514_72%,#f7db8a_88%,#fffffa_100%)] shadow-[0_0_26px_rgba(250,226,150,0.68),0_10px_24px_rgba(0,0,0,0.86),inset_0_1px_0_rgba(255,255,252,0.85)] scale-[1.045]'
    : 'bg-[conic-gradient(from_210deg,#fffef6_0%,#f0d48e_16%,#7a561e_34%,#fff2c8_52%,#563b10_70%,#eac878_86%,#fffef6_100%)] shadow-[0_10px_24px_-4px_rgba(0,0,0,0.9),0_0_0_0.6px_rgba(255,253,240,0.58),inset_0_1px_0_rgba(255,255,252,0.82)] group-hover:scale-[1.045] group-hover:shadow-[0_12px_28px_-4px_rgba(0,0,0,0.94),0_0_22px_-4px_rgba(250,224,148,0.54)]';

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center shrink-0 ${outerRadius} p-[2.5px] transition-[transform,box-shadow] duration-200 select-none ${sizeClassName} ${outerBezelClass}`}
    >
      {/* Recessed Mirror-Smooth Deep Obsidian Seat with Crisp Champagne Inner Lip */}
      <span
        className={`relative w-full h-full ${channelRadius} bg-[#020c09] p-[1.5px] shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.96),0_0_0_0.5px_rgba(255,244,200,0.28)]`}
      >
        <span className={`relative block w-full h-full ${innerRadius} overflow-hidden bg-[#051812]`}>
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
          {/* Domed Sapphire Crystal Specular Lens & Soft Bottom Bounce */}
          <span
            className={`pointer-events-none absolute inset-0 ${innerRadius}`}
            style={{
              background:
                'linear-gradient(142deg, rgba(255,255,250,0.34) 0%, rgba(255,254,248,0.08) 26%, transparent 48%, rgba(255,238,186,0.12) 100%)',
              boxShadow:
                'inset 0 1px 0.5px rgba(255,255,250,0.58), inset 0 -1px 2.5px rgba(0,0,0,0.44)',
            }}
          />
        </span>
      </span>
    </span>
  );
};

export const SectionEmblem = React.memo(SectionEmblemBase);
SectionEmblem.displayName = 'SectionEmblem';
