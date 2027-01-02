import React from 'react';
import { AppTab } from '../types/quran';
const medallionFrameImg = '/app-assets/images/emerald_medallion_frame.webp';
const pavilionFrameImg = '/app-assets/images/emerald_pavilion_frame.webp';

export type EmblemId = AppTab | 'ramadan' | 'shaban';

interface SectionEmblemProps {
  id: EmblemId;
  ignited?: boolean;
  sizeClassName?: string;
  shape?: 'squircle' | 'circle';
  ornate?: boolean;
  variant?: 'star' | 'pavilion';
}

const ICON_ASSET_MAP: Record<EmblemId, string> = {
  home: '/app-assets/icons/home.webp',
  quran: '/app-assets/icons/quran.webp',
  kids: '/app-assets/icons/kids.webp',
  prayer: '/app-assets/icons/prayer.webp',
  khatma: '/app-assets/icons/khatma.webp',
  adhkar: '/app-assets/icons/adhkar.webp',
  duas: '/app-assets/icons/duas.webp',
  scholar: '/app-assets/icons/scholar.webp',
  tajweed: '/app-assets/icons/tajweed.webp',
  hadith: '/app-assets/icons/hadith.webp',
  wudu_prayer: '/app-assets/icons/wudu_prayer.webp',
  fiqh_qa: '/app-assets/icons/fiqh_qa.webp',
  quiz: '/app-assets/icons/quiz.webp',
  seerah: '/app-assets/icons/seerah.webp',
  zakat: '/app-assets/icons/zakat.webp',
  calendar: '/app-assets/icons/calendar.webp',
  search: '/app-assets/icons/search.webp',
  ramadan: '/app-assets/icons/ramadan.webp',
  shaban: '/app-assets/icons/shaban.webp',
};

const PAVILION_CLIP =
  'polygon(50% 0%, 86% 14%, 100% 50%, 86% 86%, 50% 100%, 14% 86%, 0% 50%, 14% 14%)';

const decodedEmblemCache: HTMLImageElement[] = [];
let emblemsPreloaded = false;

/**
 * Eagerly fetches and decodes both shared emerald-diamond frames plus all 17
 * tiny section WebP icons once so every transition paints in 0ms.
 */
export function preloadSectionEmblems(): void {
  if (emblemsPreloaded || typeof Image === 'undefined') return;
  emblemsPreloaded = true;
  for (const src of [medallionFrameImg, pavilionFrameImg, ...Object.values(ICON_ASSET_MAP)]) {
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
 * Dual Luxury Photorealistic Emerald Crystal, 24K Gold & Diamond Icon Frames:
 * - 'star' (default): 12-pointed emerald-diamond star medallion (top nav & headers)
 * - 'pavilion': architectural octagonal pavilion with emerald-cut cardinal gems
 *   and baguette diamonds (bottom section cards)
 */
const SectionEmblemBase: React.FC<SectionEmblemProps> = ({
  id,
  ignited = false,
  sizeClassName = 'w-10 h-10 sm:w-11 sm:h-11',
  shape = 'circle',
  ornate = true,
  variant = 'star',
}) => {
  const src = ICON_ASSET_MAP[id] || ICON_ASSET_MAP.home;

  // Ultra-small inline toggle chips keep a crisp circular gold hairline for legibility
  if (!ornate) {
    const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-[24%]';
    return (
      <span
        aria-hidden="true"
        className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden ${radiusClass} bg-[#041d15] ring-1 transition-transform duration-150 select-none ${sizeClassName} ${
          ignited
            ? 'royal-icon-ignited ring-[#fff2c2]/92 shadow-[0_0_12px_rgba(246,214,126,0.48)]'
            : 'ring-[#f0ce7e]/52 shadow-[0_2px_8px_rgba(0,4,16,0.58)]'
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
          className="w-full h-full object-cover scale-[1.08] pointer-events-none select-none"
        />
      </span>
    );
  }

  const isPavilion = variant === 'pavilion';
  const frameSrc = isPavilion ? pavilionFrameImg : medallionFrameImg;
  const seatStyle: React.CSSProperties = isPavilion
    ? { width: '56%', height: '56%', clipPath: PAVILION_CLIP }
    : { width: '52%', height: '50%' };

  const filterClass = ignited
    ? 'royal-icon-ignited scale-[1.06] [filter:drop-shadow(0_0_12px_rgba(250,224,136,0.68))_drop-shadow(0_4px_10px_rgba(0,4,16,0.85))]'
    : '[filter:drop-shadow(0_6px_12px_rgba(0,4,16,0.78))_drop-shadow(0_1px_4px_rgba(16,185,129,0.22))] group-hover:scale-[1.05] group-hover:[filter:drop-shadow(0_0_12px_rgba(250,224,136,0.46))_drop-shadow(0_7px_14px_rgba(0,4,16,0.85))]';

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center shrink-0 aspect-square transition-[transform,filter] duration-200 select-none ${sizeClassName} ${filterClass}`}
    >
      {/* Recessed inner seat housing the original icon seamlessly beneath the 24K gold bezel */}
      <span
        className={`absolute overflow-hidden bg-[#06241b] ${isPavilion ? '' : 'rounded-full'}`}
        style={seatStyle}
      >
        <img
          src={src}
          alt=""
          width={64}
          height={64}
          loading="eager"
          decoding="sync"
          draggable={false}
          className={`w-full h-full object-cover pointer-events-none select-none brightness-[1.16] contrast-[1.1] saturate-[1.14] ${
            isPavilion ? 'scale-[1.08]' : 'scale-[1.06]'
          }`}
        />
        {/* Subtle domed crystal specular gleam over the central icon */}
        <span
          className={`pointer-events-none absolute inset-0 ${isPavilion ? '' : 'rounded-full'}`}
          style={{
            background:
              'linear-gradient(142deg, rgba(255,255,250,0.24) 0%, rgba(255,255,250,0.03) 28%, transparent 54%, rgba(16,185,129,0.08) 100%)',
            boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.26), inset 0 -1px 2.5px rgba(0,0,0,0.34)',
          }}
        />
      </span>

      {/* Photorealistic emerald crystal, 24K gold & diamond frame */}
      <img
        src={frameSrc}
        alt=""
        width={120}
        height={120}
        loading="eager"
        decoding="sync"
        draggable={false}
        className="relative z-10 w-full h-full object-contain pointer-events-none select-none"
      />
    </span>
  );
};

export const SectionEmblem = React.memo(SectionEmblemBase);
SectionEmblem.displayName = 'SectionEmblem';
