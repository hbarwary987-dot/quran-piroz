import React, { useId, useState } from 'react';
import { AppTab } from '../types/quran';
import { SectionEmblem } from './SectionEmblem';
import mushafBannerImg from '../assets/images/mushaf_banner_scene_1796815682395.jpg';
import prayerHorizonImg from '../assets/images/prayer_twilight_horizon_1796818937193.jpg';
import mihrabHallImg from '../assets/images/mihrab_hero_backdrop_1796815682170.jpg';
import tajweedScriptImg from '../assets/images/quran_manuscript_hero_1796425006565.jpg';
import masjidCourtyardImg from '../assets/images/masjid_arch_banner_1796425006399.jpg';
import quranRaysImg from '../assets/images/quran_base_zakhrafa_rays_1796815335080.jpg';
import cardAdhkarImg from '../assets/images/card_adhkar_tasbih_1797418564686.jpg';
import cardScholarImg from '../assets/images/card_scholar_tafsir_1797418565096.jpg';
import cardHadithImg from '../assets/images/card_hadith_scroll_1797418565385.jpg';
import cardKidsImg from '../assets/images/card_kids_academy_1797418565988.jpg';
import cardSeerahImg from '../assets/images/card_seerah_nabawi_1797418566357.jpg';
import cardFiqhImg from '../assets/images/card_fiqh_jurisprudence_1797418566859.jpg';
import cardQuizImg from '../assets/images/card_quiz_knowledge_1797857330365.jpg';
import cardZakatImg from '../assets/images/card_zakat_charity_1797857331821.jpg';
import cardCalendarImg from '../assets/images/card_hijri_calendar_1797857331957.jpg';

export const CARD_IMAGE_MAP: Partial<Record<AppTab, string>> = {
  khatma: mushafBannerImg,
  prayer: prayerHorizonImg,
  adhkar: cardAdhkarImg,
  duas: mihrabHallImg,
  scholar: cardScholarImg,
  hadith: cardHadithImg,
  tajweed: tajweedScriptImg,
  wudu_prayer: masjidCourtyardImg,
  fiqh_qa: cardFiqhImg,
  kids: cardKidsImg,
  seerah: cardSeerahImg,
  search: quranRaysImg,
  quiz: cardQuizImg,
  zakat: cardZakatImg,
  calendar: cardCalendarImg,
};

interface SectionCardArtProps {
  id: AppTab;
  title: string;
  ignited?: boolean;
  className?: string;
}

const ScenicVectorArt: React.FC<{ id: AppTab }> = ({ id }) => {
  const uid = useId().replace(/:/g, '');
  const gBg = `bg-${uid}`;
  const gGlow = `glow-${uid}`;
  const gGold = `gold-${uid}`;
  const gGoldSoft = `goldSoft-${uid}`;

  if (id === 'quiz') {
    return (
      <svg viewBox="0 0 320 180" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={gBg} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#051a14" />
            <stop offset="55%" stopColor="#092920" />
            <stop offset="100%" stopColor="#03100c" />
          </linearGradient>
          <radialGradient id={gGlow} cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.45" />
            <stop offset="45%" stopColor="#d97706" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#04120e" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={gGold} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff9db" />
            <stop offset="48%" stopColor="#ebb854" />
            <stop offset="100%" stopColor="#946114" />
          </linearGradient>
          <linearGradient id={gGoldSoft} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fae39c" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#a6711c" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill={`url(#${gBg})`} />
        <ellipse cx="160" cy="84" rx="115" ry="72" fill={`url(#${gGlow})`} />
        {/* Architectural Arch Frame */}
        <path
          d="M52 180 V78 Q54 24 160 16 Q266 24 268 78 V180"
          fill="none"
          stroke={`url(#${gGoldSoft})`}
          strokeWidth="1.6"
        />
        <path
          d="M66 180 V82 Q68 34 160 28 Q252 34 254 82 V180"
          fill="none"
          stroke={`url(#${gGoldSoft})`}
          strokeWidth="0.9"
          strokeOpacity="0.6"
        />
        {/* Starlight Accents */}
        <circle cx="96" cy="58" r="1.8" fill="#fff7d6" opacity="0.85" />
        <circle cx="224" cy="54" r="1.6" fill="#fff7d6" opacity="0.75" />
        <circle cx="114" cy="96" r="1.2" fill="#fde68a" opacity="0.7" />
        <circle cx="208" cy="94" r="1.4" fill="#fde68a" opacity="0.75" />
        <path d="M160 26 L162 31 L167 32 L163 35.5 L164 40.5 L160 38 L156 40.5 L157 35.5 L153 32 L158 31 Z" fill="#fff3c4" opacity="0.9" />
        {/* Pedestal */}
        <rect x="122" y="138" width="76" height="10" rx="3" fill="#0d2e24" stroke={`url(#${gGold})`} strokeWidth="1.2" />
        <rect x="110" y="148" width="100" height="14" rx="3" fill="#081d17" stroke={`url(#${gGold})`} strokeWidth="1.1" />
        {/* Golden Chalice Trophy */}
        <path d="M132 62 H120 Q114 62 114 69 V78 Q114 92 132 95" fill="none" stroke={`url(#${gGold})`} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M188 62 H200 Q206 62 206 69 V78 Q206 92 188 95" fill="none" stroke={`url(#${gGold})`} strokeWidth="3.2" strokeLinecap="round" />
        <path
          d="M130 50 H190 V80 C190 100 176 112 160 112 C144 112 130 100 130 80 Z"
          fill={`url(#${gGold})`}
          stroke="#fff7d6"
          strokeWidth="1.2"
        />
        <rect x="155" y="112" width="10" height="20" fill={`url(#${gGold})`} />
        <path d="M142 132 H178 L183 138 H137 Z" fill={`url(#${gGold})`} />
        {/* Central Emblem */}
        <circle cx="160" cy="77" r="11" fill="#082019" stroke="#fff3c4" strokeWidth="1.1" />
        <path d="M160 69 L162.2 74.5 L168 75 L163.5 78.8 L165 84.5 L160 81.2 L155 84.5 L156.5 78.8 L152 75 L157.8 74.5 Z" fill="#fae7a5" />
      </svg>
    );
  }

  if (id === 'zakat') {
    return (
      <svg viewBox="0 0 320 180" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={gBg} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#041913" />
            <stop offset="60%" stopColor="#0a2d22" />
            <stop offset="100%" stopColor="#030f0b" />
          </linearGradient>
          <radialGradient id={gGlow} cx="50%" cy="52%" r="54%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.4" />
            <stop offset="55%" stopColor="#b45309" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#030f0b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={gGold} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff9db" />
            <stop offset="48%" stopColor="#e8b551" />
            <stop offset="100%" stopColor="#8d5c12" />
          </linearGradient>
          <linearGradient id={gGoldSoft} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#d9a742" />
            <stop offset="50%" stopColor="#fff5cc" />
            <stop offset="100%" stopColor="#b88428" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill={`url(#${gBg})`} />
        <ellipse cx="160" cy="94" rx="125" ry="70" fill={`url(#${gGlow})`} />
        {/* Velvet Surface Horizon */}
        <path d="M0 138 Q160 128 320 138 V180 H0 Z" fill="#041510" />
        {/* Ornate Balance Scales (Mizan) */}
        <path d="M126 142 H194 L186 132 H134 Z" fill={`url(#${gGold})`} />
        <rect x="157" y="42" width="6" height="90" rx="3" fill={`url(#${gGold})`} />
        <circle cx="160" cy="36" r="7" fill="none" stroke={`url(#${gGold})`} strokeWidth="2.4" />
        <path d="M92 54 Q160 44 228 54" fill="none" stroke={`url(#${gGoldSoft})`} strokeWidth="4" strokeLinecap="round" />
        {/* Left Pan */}
        <path d="M94 54 L76 98 M94 54 L112 98" stroke="#fae39c" strokeWidth="1.2" opacity="0.85" />
        <path d="M70 98 Q94 114 118 98 Z" fill={`url(#${gGold})`} stroke="#fff7d6" strokeWidth="0.9" />
        {/* Right Pan */}
        <path d="M226 54 L208 98 M226 54 L244 98" stroke="#fae39c" strokeWidth="1.2" opacity="0.85" />
        <path d="M202 98 Q226 114 250 98 Z" fill={`url(#${gGold})`} stroke="#fff7d6" strokeWidth="0.9" />
        {/* Gold Dinar Coin Stacks */}
        {[0, 1, 2, 3].map((row) => (
          <g key={`c1-${row}`} transform={`translate(105, ${142 - row * 6})`}>
            <ellipse cx="0" cy="0" rx="16" ry="5" fill={`url(#${gGold})`} stroke="#fff3c4" strokeWidth="0.8" />
          </g>
        ))}
        {[0, 1, 2, 3, 4].map((row) => (
          <g key={`c2-${row}`} transform={`translate(212, ${144 - row * 6})`}>
            <ellipse cx="0" cy="0" rx="16" ry="5" fill={`url(#${gGold})`} stroke="#fff3c4" strokeWidth="0.8" />
          </g>
        ))}
        <circle cx="88" cy="40" r="1.4" fill="#fff7d6" opacity="0.7" />
        <circle cx="236" cy="38" r="1.6" fill="#fff7d6" opacity="0.75" />
      </svg>
    );
  }

  // 'calendar' — Hijri Crescent & Starry Mosque Sky
  return (
    <svg viewBox="0 0 320 180" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={gBg} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#04121b" />
          <stop offset="55%" stopColor="#0a2824" />
          <stop offset="100%" stopColor="#04130e" />
        </linearGradient>
        <radialGradient id={gGlow} cx="62%" cy="38%" r="48%">
          <stop offset="0%" stopColor="#fff3b0" stopOpacity="0.48" />
          <stop offset="45%" stopColor="#eab308" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#04130e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={gGold} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff9db" />
          <stop offset="55%" stopColor="#ebc063" />
          <stop offset="100%" stopColor="#a6711c" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${gBg})`} />
      <ellipse cx="195" cy="68" rx="108" ry="70" fill={`url(#${gGlow})`} />
      {/* Starry Twilight Sky */}
      {[
        [48, 34, 1.5],
        [88, 52, 1.2],
        [124, 28, 1.8],
        [148, 64, 1.1],
        [244, 32, 1.5],
        [278, 56, 1.3],
        [258, 88, 1.2],
        [68, 86, 1.4],
      ].map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="#fff8dc" opacity="0.85" />
      ))}
      {/* Luminous Crescent Moon */}
      <path
        d="M204 34 A29 29 0 1 0 226 83 A23 23 0 1 1 204 34 Z"
        fill={`url(#${gGold})`}
      />
      {/* Astrolabe Octagram Ring Left */}
      <g opacity="0.72" transform="translate(88 76)">
        <rect x="-24" y="-24" width="48" height="48" rx="4" fill="none" stroke="#fae39c" strokeWidth="1.2" />
        <rect x="-24" y="-24" width="48" height="48" rx="4" transform="rotate(45)" fill="none" stroke="#fae39c" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="14" fill="#061d17" stroke="#f2d289" strokeWidth="1.1" />
        <circle cx="0" cy="0" r="4" fill="#fff3c4" />
      </g>
      {/* Mosque Domes & Minaret Silhouette Along Horizon */}
      <path
        d="M0 150 H36 V118 L43 102 L50 118 V150 H96 V136 C96 118 118 106 142 106 C166 106 188 118 188 136 V150 H218 V126 C218 114 232 106 246 106 C260 106 274 114 274 126 V150 H320 V180 H0 Z"
        fill="#03100c"
        stroke="#d7b264"
        strokeOpacity="0.32"
        strokeWidth="0.9"
      />
      {/* Distant Lit Mosque Windows */}
      <rect x="128" y="132" width="6" height="11" rx="3" fill="#fde68a" opacity="0.75" />
      <rect x="139" y="132" width="6" height="11" rx="3" fill="#fde68a" opacity="0.75" />
      <rect x="150" y="132" width="6" height="11" rx="3" fill="#fde68a" opacity="0.75" />
      <rect x="243" y="132" width="6" height="10" rx="3" fill="#fde68a" opacity="0.65" />
    </svg>
  );
};

export const SectionCardArt: React.FC<SectionCardArtProps> = React.memo(({
  id,
  title,
  ignited = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const imgSrc = CARD_IMAGE_MAP[id];
  const showImage = Boolean(imgSrc && !imgFailed);

  return (
    <div className={`relative overflow-hidden bg-[#04130f] ${className}`}>
      {/* Render emblem fallback only when no image is available or image failed */}
      {!showImage && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#133e32] via-[#071c16] to-[#030e0b] flex items-center justify-center"
        >
          <SectionEmblem id={id} ignited={ignited} sizeClassName="w-11 h-11 opacity-80" />
        </div>
      )}

      {showImage ? (
        <img
          src={imgSrc}
          alt={title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="relative z-10 w-full h-full object-cover opacity-100 select-none transition-transform duration-300 ease-out group-hover:scale-[1.035]"
        />
      ) : (
        <div className="relative z-10 w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.035]">
          <ScenicVectorArt id={id} />
        </div>
      )}

      {/* Subtle Warm Vignette & Measured Bottom Edge Melt */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#061813] via-[#061813]/20 to-black/20"
      />

      {/* Micro-Filigree Islamic Gold Border Overlay (Leaves artwork untouched) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
        {/* Crisp inner hairline rim */}
        <div
          className={`absolute inset-[4px] rounded-[14px] border transition-colors duration-200 ${
            ignited
              ? 'border-[#fff3c4]/85'
              : 'border-[#fae39c]/42 group-hover:border-[#fff3c4]/72'
          }`}
        />
        {/* 4 crisp miniature Islamic gold corner filigree ornaments (inset clear of card radius, zero GPU filter) */}
        {[
          'top-[6px] left-[6px]',
          'top-[6px] right-[6px] -scale-x-100',
          'bottom-[6px] left-[6px] -scale-y-100',
          'bottom-[6px] right-[6px] -scale-x-100 -scale-y-100',
        ].map((pos, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            fill="none"
            className={`absolute ${pos} w-4 h-4 sm:w-[18px] sm:h-[18px] transition-colors duration-200 ${
              ignited
                ? 'text-[#fff6d1]'
                : 'text-[#fae099]/92 group-hover:text-[#fff6d1]'
            }`}
          >
            <path
              d="M1.5 16V6.5C1.5 3.74 3.74 1.5 6.5 1.5H16"
              stroke="currentColor"
              strokeWidth="1.45"
              strokeLinecap="round"
            />
            <path
              d="M4.2 12V7.2C4.2 5.54 5.54 4.2 7.2 4.2H12"
              stroke="currentColor"
              strokeWidth="0.85"
              strokeOpacity="0.82"
              strokeLinecap="round"
            />
            <polygon
              points="7.2,5.6 8.8,7.2 7.2,8.8 5.6,7.2"
              fill="currentColor"
              fillOpacity="0.92"
            />
            <circle cx="16" cy="1.5" r="1.05" fill="currentColor" fillOpacity="0.95" />
            <circle cx="1.5" cy="16" r="1.05" fill="currentColor" fillOpacity="0.95" />
          </svg>
        ))}
      </div>
    </div>
  );
});

SectionCardArt.displayName = 'SectionCardArt';
