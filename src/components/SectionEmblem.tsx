import React, { useId } from 'react';
import { AppTab } from '../types/quran';

interface SectionEmblemProps {
  id: AppTab;
  ignited?: boolean;
  sizeClassName?: string;
}

/**
 * Style 3 — Celestial Pearl, Soft Sea-Emerald & Warm Ivory-Gold Filigree.
 * Pure lightweight SVG gradients + pinpoint pearl highlights (zero GPU filters, 120fps ready).
 */
const SectionEmblemBase: React.FC<SectionEmblemProps> = ({
  id,
  ignited = false,
  sizeClassName = 'w-7 h-7 sm:w-8 sm:h-8',
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/:/g, '');
  const gPearl = `cp-${uid}-pearl`;
  const gGold = `cp-${uid}-gold`;
  const gWood = `cp-${uid}-wood`;
  const gTeal = `cp-${uid}-teal`;
  const gTealDeep = `cp-${uid}-tealDeep`;
  const gSkin = `cp-${uid}-skin`;
  const gGlow = `cp-${uid}-glow`;

  const cls = `${sizeClassName} ${ignited ? 'royal-icon-ignited' : ''}`;

  const renderDefs = () => (
    <defs>
      <linearGradient id={gPearl} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fffdf4" />
        <stop offset="52%" stopColor="#f8e8b8" />
        <stop offset="100%" stopColor="#dcb362" />
      </linearGradient>
      <linearGradient id={gGold} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fff6d4" />
        <stop offset="50%" stopColor="#efd077" />
        <stop offset="100%" stopColor="#bc8a31" />
      </linearGradient>
      <linearGradient id={gWood} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#d1a05b" />
        <stop offset="100%" stopColor="#7a5121" />
      </linearGradient>
      <linearGradient id={gTeal} x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stopColor="#6ce0be" />
        <stop offset="48%" stopColor="#2ca181" />
        <stop offset="100%" stopColor="#0f4739" />
      </linearGradient>
      <linearGradient id={gTealDeep} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#26876d" />
        <stop offset="100%" stopColor="#0a2e25" />
      </linearGradient>
      <linearGradient id={gSkin} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fff0d9" />
        <stop offset="100%" stopColor="#ddb48a" />
      </linearGradient>
      <radialGradient id={gGlow} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff7d6" stopOpacity="0.82" />
        <stop offset="52%" stopColor="#4ec9a7" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#0f4739" stopOpacity="0" />
      </radialGradient>
    </defs>
  );

  // Subtle pinpoint pearl star flecks matching Celestial Pearl iconography
  const Spark = ({ cx, cy, r = 1.15 }: { cx: number; cy: number; r?: number }) => (
    <path
      d={`M${cx} ${cy - r * 1.9}L${cx + r * 0.55} ${cy - r * 0.55}L${cx + r * 1.9} ${cy}L${cx + r * 0.55} ${cy + r * 0.55}L${cx} ${cy + r * 1.9}L${cx - r * 0.55} ${cy + r * 0.55}L${cx - r * 1.9} ${cy}L${cx - r * 0.55} ${cy - r * 0.55}Z`}
      fill="#fff9df"
    />
  );

  switch (id) {
    case 'home':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="17.5" r="13" fill={`url(#${gGlow})`} />
          {/* Twin Pearl Minarets */}
          <rect x="4.8" y="13.5" width="3" height="16.5" rx="1" fill={`url(#${gPearl})`} stroke={`url(#${gGold})`} strokeWidth="0.6" />
          <path d="M4.3 13.5L6.3 9L8.3 13.5Z" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="0.6" />
          <rect x="28.2" y="13.5" width="3" height="16.5" rx="1" fill={`url(#${gPearl})`} stroke={`url(#${gGold})`} strokeWidth="0.6" />
          <path d="M27.7 13.5L29.7 9L31.7 13.5Z" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="0.6" />
          {/* Central Luminous Sea-Emerald Dome */}
          <path
            d="M11 19C11 13.8 14.2 10.6 18 9C21.8 10.6 25 13.8 25 19H11Z"
            fill={`url(#${gTeal})`}
            stroke={`url(#${gPearl})`}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path d="M15.4 15.8C15.6 13.4 16.8 11.7 18 10.8" stroke="#c8ffee" strokeOpacity="0.65" strokeWidth="0.95" strokeLinecap="round" />
          <path d="M18 5.2V8.8" stroke={`url(#${gPearl})`} strokeWidth="1.1" strokeLinecap="round" />
          <path d="M18.6 4.4A1.5 1.5 0 1 0 19.8 6.8A1.2 1.2 0 1 1 18.6 4.4Z" fill="#fff8d9" />
          {/* Sanctuary Facade */}
          <rect x="8" y="19" width="20" height="11" rx="1.6" fill={`url(#${gPearl})`} stroke={`url(#${gGold})`} strokeWidth="0.9" />
          <path
            d="M14.2 30V24.2C14.2 22.1 16 20.8 18 20.2C20 20.8 21.8 22.1 21.8 24.2V30Z"
            fill={`url(#${gTealDeep})`}
            stroke={`url(#${gTeal})`}
            strokeWidth="0.9"
          />
          <path d="M10.4 30V25.5C10.4 24.3 11.3 23.6 12.1 23.3C12.9 23.6 13.2 24.3 13.2 25.5V30" fill={`url(#${gTealDeep})`} />
          <path d="M22.8 30V25.5C22.8 24.3 23.7 23.6 24.5 23.3C25.3 23.6 25.6 24.3 25.6 25.5V30" fill={`url(#${gTealDeep})`} />
          <path d="M3.8 30H32.2" stroke={`url(#${gPearl})`} strokeWidth="1.4" strokeLinecap="round" />
          <Spark cx={11} cy={8.5} r={0.9} />
          <circle cx={25.5} cy={9.5} r={0.85} fill="#fff8df" />
        </svg>
      );

    case 'quran':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="15.5" r="12.5" fill={`url(#${gGlow})`} />
          {/* Carved Wooden Rehal Stand */}
          <path d="M10 30L18 22.2L26 30" stroke={`url(#${gWood})`} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 30L18 22.2L26 30" stroke="#f5dfa8" strokeOpacity="0.45" strokeWidth="0.8" strokeLinecap="round" />
          {/* Teal Cover Edges */}
          <path
            d="M18 11.2C14.7 8.8 9.8 8.3 5.5 9.2V22.8C9.8 21.9 14.7 22.6 18 25.2C21.3 22.6 26.2 21.9 30.5 22.8V9.2C26.2 8.3 21.3 8.8 18 11.2Z"
            fill={`url(#${gTealDeep})`}
            stroke={`url(#${gTeal})`}
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          {/* Luminous Pearl Ivory Pages */}
          <path
            d="M18 11.8C15.1 9.8 11 9.4 7.4 10.2V21.5C11 20.8 15.1 21.4 18 23.6C20.9 21.4 25 20.8 28.6 21.5V10.2C25 9.4 20.9 9.8 18 11.8Z"
            fill={`url(#${gPearl})`}
          />
          <path d="M18 11.8V23.6" stroke="#227a61" strokeWidth="1" />
          <path
            d="M9.8 13.4H15.2M9.8 16H15.2M9.8 18.6H14.2M20.8 13.4H26.2M20.8 16H26.2M20.8 18.6H25.2"
            stroke="#228067"
            strokeOpacity="0.72"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
          {/* Celestial Light Rays Above Book */}
          <path d="M18 4.2V7.2M13.5 6.2L14.8 8.2M22.5 6.2L21.2 8.2" stroke="#fff7d6" strokeWidth="1.15" strokeLinecap="round" />
        </svg>
      );

    case 'prayer':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="17.5" r="13" fill={`url(#${gGlow})`} />
          {/* Mihrab Arch Frame */}
          <path
            d="M7.5 29.5V16.2C7.5 11.2 12.2 7.8 18 5.8C23.8 7.8 28.5 11.2 28.5 16.2V29.5H7.5Z"
            fill={`url(#${gTeal})`}
            stroke={`url(#${gPearl})`}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M10.4 29.5V16.8C10.4 12.9 13.8 10.2 18 8.8C22.2 10.2 25.6 12.9 25.6 16.8V29.5H10.4Z"
            fill={`url(#${gTealDeep})`}
            stroke={`url(#${gTeal})`}
            strokeWidth="0.9"
          />
          {/* Tiny Crescent */}
          <path d="M17.2 10.3A1.9 1.9 0 1 0 19.6 12.9A1.5 1.5 0 1 1 17.2 10.3Z" fill="#fff7d6" />
          {/* Clock Dial */}
          <circle cx="18" cy="20.4" r="6.1" fill={`url(#${gTealDeep})`} stroke={`url(#${gPearl})`} strokeWidth="1.25" />
          <path d="M18 15.8V16.6M18 24.2V25M13.4 20.4H14.2M21.8 20.4H22.6" stroke="#d4ffef" strokeWidth="0.9" strokeLinecap="round" />
          <path d="M18 20.4V17.4M18 20.4L20.8 21.8" stroke="#fff9df" strokeWidth="1.45" strokeLinecap="round" />
          <circle cx="18" cy="20.4" r="1" fill="#fff9df" />
          {/* Base Plinth */}
          <path d="M5.5 29.5H30.5" stroke={`url(#${gPearl})`} strokeWidth="1.8" strokeLinecap="round" />
          <Spark cx={5.5} cy={10} r={0.95} />
          <Spark cx={30.5} cy={10.5} r={0.85} />
        </svg>
      );

    case 'khatma':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="18" r="13" fill={`url(#${gGlow})`} />
          {/* Luminous Crescent with Subtle Teal Gem Inlay */}
          <path
            d="M21.8 6.5A12.2 12.2 0 1 0 28.4 25.4A9.8 9.8 0 1 1 21.8 6.5Z"
            fill={`url(#${gTeal})`}
            stroke={`url(#${gPearl})`}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path
            d="M11 10.6C8.3 13.5 7.4 18.2 9.4 22.4"
            stroke="#c7ffee"
            strokeOpacity="0.6"
            strokeWidth="1"
            strokeLinecap="round"
          />
          {/* Pearl & Gold 5-Point Star */}
          <path
            d="M24.2 10.4L25.8 14.3L30 14.7L26.8 17.5L27.7 21.6L24.2 19.4L20.7 21.6L21.6 17.5L18.4 14.7L22.6 14.3L24.2 10.4Z"
            fill={`url(#${gPearl})`}
            stroke={`url(#${gGold})`}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <circle cx="10.2" cy="18.2" r="1.1" fill="#fff8de" />
          <Spark cx={27.5} cy={7.5} r={0.9} />
        </svg>
      );

    case 'kids':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="17.5" r="12.5" fill={`url(#${gGlow})`} />
          {/* Floating Star & Crescent */}
          <Spark cx={9} cy={9.5} r={1.35} />
          <path d="M26.5 6.8A3 3 0 1 0 29.2 11.2A2.4 2.4 0 1 1 26.5 6.8Z" fill={`url(#${gPearl})`} />
          {/* Warm Kid Silhouette */}
          <circle cx="18" cy="14" r="4.9" fill={`url(#${gSkin})`} />
          <path d="M13 13.2C13 10.1 15.2 8.2 18 8.2C20.8 8.2 23 10.1 23 13.2H13Z" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="1" />
          {/* Open Child Quran */}
          <path
            d="M18 22C15.5 20.5 11.8 20.1 8 20.7V29.8C11.8 29.3 15.5 29.8 18 31.4C20.5 29.8 24.2 29.3 28 29.8V20.7C24.2 20.1 20.5 20.5 18 22Z"
            fill={`url(#${gPearl})`}
            stroke={`url(#${gTeal})`}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M18 22V31.4" stroke={`url(#${gTeal})`} strokeWidth="1.15" />
          <circle cx="29.5" cy="15.5" r="0.9" fill="#fff9e2" />
        </svg>
      );

    case 'wudu_prayer':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="18" r="12.5" fill={`url(#${gGlow})`} />
          {/* Pearl Faucet */}
          <path d="M7.5 8.8H17.2C19 8.8 20.2 10 20.2 11.8V13.6H16.8V12.1H7.5V8.8Z" fill={`url(#${gPearl})`} stroke={`url(#${gGold})`} strokeWidth="0.7" />
          {/* Celestial Water Droplet */}
          <path
            d="M18.5 14.8C18.5 14.8 15.8 18.2 15.8 20A2.7 2.7 0 0 0 21.2 20C21.2 18.2 18.5 14.8 18.5 14.8Z"
            fill={`url(#${gTeal})`}
            stroke="#d4fff0"
            strokeWidth="1"
          />
          <circle cx="17.6" cy="19.3" r="0.7" fill="#ffffff" />
          {/* Prayer Rug Base */}
          <rect x="7.8" y="24" width="20.4" height="7.5" rx="1.6" fill={`url(#${gTealDeep})`} stroke={`url(#${gPearl})`} strokeWidth="1.25" />
          <path d="M13.5 31.5V27.6C13.5 26.1 15.5 25.1 18 25.1C20.5 25.1 22.5 26.1 22.5 27.6V31.5" stroke={`url(#${gPearl})`} strokeWidth="1.15" />
          <Spark cx={26.5} cy={12} r={0.9} />
        </svg>
      );

    case 'fiqh_qa':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="18" r="12.5" fill={`url(#${gGlow})`} />
          <path
            d="M18 15.5C15.2 13.7 11 13.2 7 14V27.5C11 26.8 15.2 27.5 18 29.4C20.8 27.5 25 26.8 29 27.5V14C25 13.2 20.8 13.7 18 15.5Z"
            fill={`url(#${gTeal})`}
            stroke={`url(#${gPearl})`}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path d="M18 15.5V29.4" stroke={`url(#${gPearl})`} strokeWidth="1.15" />
          <path
            d="M15.4 9.1C15.4 7.3 16.7 6.2 18.2 6.2C19.8 6.2 20.9 7.2 20.9 8.7C20.9 9.9 19.7 10.6 18.6 11.3C18.2 11.6 18 12 18 12.6"
            stroke={`url(#${gPearl})`}
            strokeWidth="1.95"
            strokeLinecap="round"
          />
          <circle cx="18" cy="14.2" r="1.2" fill="#fff9e2" />
          <Spark cx={27.5} cy={9.5} r={0.85} />
        </svg>
      );

    case 'quiz':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="16.5" r="12.5" fill={`url(#${gGlow})`} />
          {/* Ribbons */}
          <path d="M14.2 22.8L11 31L15.4 28.9L17.2 31.2L17.9 23.6" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="1" strokeLinejoin="round" />
          <path d="M21.8 22.8L25 31L20.6 28.9L18.8 31.2L18.1 23.6" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="1" strokeLinejoin="round" />
          {/* Octagram Medallion */}
          <rect x="9.8" y="7.3" width="16.4" height="16.4" rx="1.6" fill={`url(#${gPearl})`} stroke={`url(#${gGold})`} strokeWidth="0.9" />
          <rect x="9.8" y="7.3" width="16.4" height="16.4" rx="1.6" transform="rotate(45 18 15.5)" fill={`url(#${gPearl})`} stroke={`url(#${gGold})`} strokeWidth="0.9" />
          <circle cx="18" cy="15.5" r="6.4" fill={`url(#${gTealDeep})`} stroke={`url(#${gTeal})`} strokeWidth="1.1" />
          <Spark cx={18} cy={15.5} r={2.4} />
        </svg>
      );

    case 'zakat':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="17.5" r="12" fill={`url(#${gGlow})`} />
          <path d="M12 29.8H24L22.2 26.8H13.8L12 29.8Z" fill={`url(#${gPearl})`} stroke={`url(#${gGold})`} strokeWidth="0.8" strokeLinejoin="round" />
          <path d="M18 7.5V26.8" stroke={`url(#${gPearl})`} strokeWidth="2" strokeLinecap="round" />
          <circle cx="18" cy="7.2" r="2.3" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="1.1" />
          <path d="M6.8 12.2Q18 9.2 29.2 12.2" stroke={`url(#${gPearl})`} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M7.6 12.4L5 19.6M7.6 12.4L10.4 19.6" stroke="#fff7d6" strokeWidth="1" strokeLinecap="round" />
          <path d="M3.6 19.6Q7.7 23.8 11.8 19.6Z" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="0.95" strokeLinejoin="round" />
          <path d="M28.4 12.4L25.6 19.6M28.4 12.4L31 19.6" stroke="#fff7d6" strokeWidth="1" strokeLinecap="round" />
          <circle cx="28.3" cy="18" r="1.9" fill="#fff9e2" stroke="#bc8a31" strokeWidth="0.6" />
          <path d="M24.2 19.6Q28.3 23.8 32.4 19.6Z" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="0.95" strokeLinejoin="round" />
          <Spark cx={18} cy={18} r={0.95} />
        </svg>
      );

    case 'duas':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="14" r="11.5" fill={`url(#${gGlow})`} />
          {/* Luminous Light Rays Rising */}
          <path d="M18 4.8V9.2M13.2 6.8L15.4 10M22.8 6.8L20.6 10" stroke="#fff8d9" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="10.2" cy="11.2" r="0.85" fill="#fff8df" />
          <circle cx="25.8" cy="11.2" r="0.85" fill="#fff8df" />
          {/* Soft Pearl Raised Hands */}
          <path
            d="M7.8 20C7.8 17.5 10.6 16.8 13.4 19.5L17.4 23.8V29.8C12 29.4 7.8 27.2 7.8 24.2V20Z"
            fill={`url(#${gSkin})`}
            stroke={`url(#${gPearl})`}
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <path
            d="M28.2 20C28.2 17.5 25.4 16.8 22.6 19.5L18.6 23.8V29.8C24 29.4 28.2 27.2 28.2 24.2V20Z"
            fill={`url(#${gSkin})`}
            stroke={`url(#${gPearl})`}
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          {/* Sea-Emerald Sleeves */}
          <path d="M10.2 29.8L17.4 29.8V31.8H10.2Z" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="0.7" />
          <path d="M18.6 29.8L25.8 29.8V31.8H18.6Z" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="0.7" />
        </svg>
      );

    case 'adhkar':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="17.5" r="12.5" fill={`url(#${gGlow})`} />
          {/* Alternating Sea-Emerald Pearl Beads & Ivory-Gold Beads */}
          <circle cx="18" cy="7.2" r="2.2" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="0.9" />
          <circle cx="24" cy="9.4" r="1.85" fill={`url(#${gPearl})`} />
          <circle cx="27" cy="14.6" r="2" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="0.9" />
          <circle cx="25.5" cy="20.4" r="1.85" fill={`url(#${gPearl})`} />
          <circle cx="21" cy="24.2" r="2" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="0.9" />
          <circle cx="15" cy="24.2" r="2" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="0.9" />
          <circle cx="10.5" cy="20.4" r="1.85" fill={`url(#${gPearl})`} />
          <circle cx="9" cy="14.6" r="2" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="0.9" />
          <circle cx="12" cy="9.4" r="1.85" fill={`url(#${gPearl})`} />
          {/* Pearl Specular Dots */}
          <circle cx="17.4" cy="6.6" r="0.65" fill="#ffffff" />
          <circle cx="26.4" cy="14" r="0.6" fill="#ffffff" />
          <circle cx="8.4" cy="14" r="0.6" fill="#ffffff" />
          {/* Tassel */}
          <path d="M18 25.8V28.4" stroke={`url(#${gPearl})`} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M18 28L15.8 32H20.2L18 28Z" fill={`url(#${gGold})`} stroke={`url(#${gPearl})`} strokeWidth="0.65" strokeLinejoin="round" />
          <Spark cx={18} cy={15.5} r={1.1} />
        </svg>
      );

    case 'seerah':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="18" r="12.5" fill={`url(#${gGlow})`} />
          <rect x="9.5" y="9.5" width="17" height="17" rx="1.6" fill={`url(#${gTealDeep})`} stroke={`url(#${gPearl})`} strokeWidth="1.35" />
          <rect x="9.5" y="9.5" width="17" height="17" rx="1.6" transform="rotate(45 18 18)" fill={`url(#${gTeal})`} fillOpacity="0.92" stroke={`url(#${gPearl})`} strokeWidth="1.3" />
          <circle cx="18" cy="18" r="7.2" fill="#07221b" stroke="#fff7d6" strokeWidth="1.1" />
          <text
            x="18"
            y="20.7"
            textAnchor="middle"
            fill="#fff6d4"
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
          <circle cx="18" cy="18" r="12.5" fill={`url(#${gGlow})`} />
          <path
            d="M18 10.5C15 8.5 11 8 7 8.8V25.5C11 24.8 15 25.5 18 27.5C21 25.5 25 24.8 29 25.5V8.8C25 8 21 8.5 18 10.5Z"
            fill={`url(#${gTealDeep})`}
            stroke={`url(#${gPearl})`}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M18 10.5V27.5" stroke={`url(#${gPearl})`} strokeWidth="1.2" />
          <path d="M10 13.5H15" stroke="#fda4af" strokeWidth="2" strokeLinecap="round" />
          <path d="M10 17.5H15" stroke="#6ee7b7" strokeWidth="2" strokeLinecap="round" />
          <path d="M21 13.5H26" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" />
          <path d="M21 17.5H26" stroke="#fff3c4" strokeWidth="2" strokeLinecap="round" />
          <Spark cx={18} cy={5.8} r={0.9} />
        </svg>
      );

    case 'calendar':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="18.5" r="12" fill={`url(#${gGlow})`} />
          <rect x="6.5" y="8.5" width="23" height="21" rx="3.4" fill={`url(#${gTealDeep})`} stroke={`url(#${gPearl})`} strokeWidth="1.35" />
          <path d="M6.5 11.9C6.5 10 8 8.5 9.9 8.5H26.1C28 8.5 29.5 10 29.5 11.9V14.4H6.5V11.9Z" fill={`url(#${gTeal})`} />
          <path d="M12.5 5.8V10.5M23.5 5.8V10.5" stroke={`url(#${gPearl})`} strokeWidth="2" strokeLinecap="round" />
          <path d="M18.4 17A4 4 0 1 0 21.6 23.1A3.1 3.1 0 1 1 18.4 17Z" fill={`url(#${gPearl})`} />
          <Spark cx={22.4} cy={18.2} r={1.05} />
          <circle cx="12.2" cy="26.1" r="1" fill="#fff6d4" opacity="0.82" />
          <circle cx="16.1" cy="26.1" r="1" fill="#fff6d4" opacity="0.82" />
          <circle cx="20" cy="26.1" r="1" fill="#fff6d4" opacity="0.82" />
          <circle cx="23.9" cy="26.1" r="1" fill="#7cebd0" opacity="0.72" />
        </svg>
      );

    case 'search':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="18" r="12.5" fill={`url(#${gGlow})`} />
          <path
            d="M18 12C15.2 10.3 11 9.8 7 10.6V25.5C11 24.9 15.2 25.5 18 27.3C20.8 25.5 25 24.9 29 25.5V10.6C25 9.8 20.8 10.3 18 12Z"
            fill={`url(#${gTeal})`}
            stroke={`url(#${gPearl})`}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <circle cx="21.5" cy="19" r="5.5" fill="#06211a" fillOpacity="0.92" stroke={`url(#${gPearl})`} strokeWidth="1.7" />
          <circle cx="19.6" cy="17.2" r="0.9" fill="#d4fff0" opacity="0.8" />
          <path d="M25.6 23.1L30 27.5" stroke={`url(#${gPearl})`} strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );

    case 'scholar':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="18" r="12.5" fill={`url(#${gGlow})`} />
          <circle cx="16.5" cy="18" r="10.4" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="1.35" />
          <circle cx="16.5" cy="14.5" r="3.6" fill={`url(#${gSkin})`} />
          <path d="M10.5 24.8C10.5 21.7 13.2 19.7 16.5 19.7C19.8 19.7 22.5 21.7 22.5 24.8" fill="#0a2921" stroke={`url(#${gPearl})`} strokeWidth="1" />
          <rect x="25.5" y="13" width="4.2" height="7.2" rx="2.1" fill={`url(#${gPearl})`} stroke={`url(#${gGold})`} strokeWidth="0.6" />
          <path d="M24 18C24 20 25.5 21.5 27.6 21.5C29.7 21.5 31.2 20 31.2 18M27.6 21.5V25" stroke={`url(#${gPearl})`} strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'hadith':
    default:
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="18" r="12.5" fill={`url(#${gGlow})`} />
          {/* Pearl Scroll Cylinders Top & Bottom */}
          <rect x="8.8" y="6.8" width="18.4" height="3.2" rx="1.6" fill={`url(#${gPearl})`} stroke={`url(#${gGold})`} strokeWidth="0.65" />
          <rect x="8.8" y="26" width="18.4" height="3.2" rx="1.6" fill={`url(#${gPearl})`} stroke={`url(#${gGold})`} strokeWidth="0.65" />
          {/* Sea-Emerald Manuscript Body */}
          <rect x="10.2" y="10" width="15.6" height="16" fill={`url(#${gTeal})`} stroke={`url(#${gPearl})`} strokeWidth="1" />
          <path d="M13 14.2H23M13 18H23M13 21.8H19.8" stroke="#fff8de" strokeWidth="1.25" strokeLinecap="round" />
          {/* Gold Quill Nib Accent */}
          <path d="M22.2 22.8L29 15.2L30.8 16.9L24 24.4L21.4 25.2L22.2 22.8Z" fill={`url(#${gPearl})`} stroke={`url(#${gGold})`} strokeWidth="0.6" />
          <Spark cx={7.2} cy={14.5} r={0.85} />
          <circle cx={29} cy={11.5} r={0.85} fill="#fff9e2" />
        </svg>
      );
  }
};

export const SectionEmblem = React.memo(SectionEmblemBase);
SectionEmblem.displayName = 'SectionEmblem';
