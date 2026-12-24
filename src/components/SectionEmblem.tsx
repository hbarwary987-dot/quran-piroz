import React, { useId } from 'react';
import { AppTab } from '../types/quran';

interface SectionEmblemProps {
  id: AppTab;
  ignited?: boolean;
  sizeClassName?: string;
}

export const SectionEmblem: React.FC<SectionEmblemProps> = ({
  id,
  ignited = false,
  sizeClassName = 'w-7 h-7 sm:w-8 sm:h-8',
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/:/g, '');
  const gGold = `g-${uid}-gold`;
  const gGoldSoft = `g-${uid}-goldSoft`;
  const gEmerald = `g-${uid}-emerald`;
  const gEmeraldDeep = `g-${uid}-emeraldDeep`;
  const gSapphire = `g-${uid}-sapphire`;
  const gGlow = `g-${uid}-glow`;

  const cls = `${sizeClassName} drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] ${ignited ? 'royal-icon-ignited' : ''}`;

  const renderDefs = () => (
    <defs>
      <linearGradient id={gGold} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fffdf0" />
        <stop offset="46%" stopColor="#f5d277" />
        <stop offset="100%" stopColor="#b07b22" />
      </linearGradient>
      <linearGradient id={gGoldSoft} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fff6cc" />
        <stop offset="100%" stopColor="#c79130" />
      </linearGradient>
      <linearGradient id={gEmerald} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#35b085" />
        <stop offset="100%" stopColor="#0c3629" />
      </linearGradient>
      <linearGradient id={gEmeraldDeep} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#227a60" />
        <stop offset="100%" stopColor="#071f18" />
      </linearGradient>
      <linearGradient id={gSapphire} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e0f2fe" />
        <stop offset="50%" stopColor="#7dd3fc" />
        <stop offset="100%" stopColor="#0284c7" />
      </linearGradient>
      <radialGradient id={gGlow} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff6cf" stopOpacity="0.92" />
        <stop offset="55%" stopColor="#e8c268" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#d7b264" stopOpacity="0" />
      </radialGradient>
    </defs>
  );

  switch (id) {
    case 'home':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="17" r="12" fill={`url(#${gGlow})`} />
          <path
            d="M7.5 30V17.5C7.5 12.6 12.2 9.4 18 7.5C23.8 9.4 28.5 12.6 28.5 17.5V30H7.5Z"
            fill={`url(#${gEmerald})`}
            stroke={`url(#${gGold})`}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M12.5 30V20.2C12.5 17.2 15 15.2 18 14.2C21 15.2 23.5 17.2 23.5 20.2V30"
            fill={`url(#${gEmeraldDeep})`}
            stroke="#fae7a5"
            strokeWidth="1.2"
          />
          <path d="M18 3.6V6.8" stroke={`url(#${gGold})`} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="18" cy="19.5" r="2.1" fill={`url(#${gGold})`} />
          <path d="M5.5 30H30.5" stroke={`url(#${gGold})`} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'quran':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="16" r="12" fill={`url(#${gGlow})`} />
          <path
            d="M18 10.6C15.1 8.5 10.8 8 6.5 8.8V24.6C10.8 23.8 15.1 24.4 18 26.8C20.9 24.4 25.2 23.8 29.5 24.6V8.8C25.2 8 20.9 8.5 18 10.6Z"
            fill={`url(#${gEmerald})`}
            stroke={`url(#${gGold})`}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M18 10.6V26.8" stroke={`url(#${gGold})`} strokeWidth="1.4" />
          <path
            d="M9.8 13.4H14.6M9.8 16.8H14.6M9.8 20.2H14.6M21.4 13.4H26.2M21.4 16.8H26.2M21.4 20.2H26.2"
            stroke="#faecc1"
            strokeOpacity="0.82"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path d="M12.5 29.8L18 27L23.5 29.8" stroke={`url(#${gGold})`} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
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
          <circle cx="18" cy="18" r="12" fill={`url(#${gGlow})`} />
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
          <circle cx="18" cy="18" r="12" fill={`url(#${gGlow})`} />
          <path d="M8 9H17C18.8 9 20 10.2 20 12V13.8H16.8V12.2H8V9Z" fill={`url(#${gGold})`} />
          <path d="M18.4 15C18.4 15 16.2 18 16.2 19.6A2.2 2.2 0 0 0 20.6 19.6C20.6 18 18.4 15 18.4 15Z" fill={`url(#${gSapphire})`} />
          <rect x="8.5" y="23.5" width="19" height="8.5" rx="1.6" fill={`url(#${gEmerald})`} stroke={`url(#${gGold})`} strokeWidth="1.4" />
          <path d="M13.5 32V27.6C13.5 26 15.5 25 18 25C20.5 25 22.5 26 22.5 27.6V32" stroke={`url(#${gGold})`} strokeWidth="1.3" />
        </svg>
      );
    case 'fiqh_qa':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="18" r="12" fill={`url(#${gGlow})`} />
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
          <circle cx="18" cy="15.5" r="11.5" fill={`url(#${gGlow})`} />
          {/* Ribbons */}
          <path d="M14.2 22.8L11.2 31L15.4 28.9L17.2 31.2L17.9 23.6" fill={`url(#${gEmerald})`} stroke={`url(#${gGold})`} strokeWidth="1" strokeLinejoin="round" />
          <path d="M21.8 22.8L24.8 31L20.6 28.9L18.8 31.2L18.1 23.6" fill={`url(#${gEmerald})`} stroke={`url(#${gGold})`} strokeWidth="1" strokeLinejoin="round" />
          {/* Islamic 8-Point Star Medallion (Rub el Hizb) */}
          <rect x="9.8" y="7.3" width="16.4" height="16.4" rx="1.6" fill={`url(#${gGold})`} stroke="#fff7d6" strokeWidth="1" />
          <rect x="9.8" y="7.3" width="16.4" height="16.4" rx="1.6" transform="rotate(45 18 15.5)" fill={`url(#${gGold})`} stroke="#fff7d6" strokeWidth="1" />
          {/* Inner Emerald Medallion Jewel */}
          <circle cx="18" cy="15.5" r="6.6" fill={`url(#${gEmeraldDeep})`} stroke="#fff5cc" strokeWidth="1" />
          <path d="M18 11L19.4 14L22.6 14.3L20.1 16.4L20.9 19.6L18 17.9L15.1 19.6L15.9 16.4L13.4 14.3L16.6 14L18 11Z" fill={`url(#${gGold})`} />
        </svg>
      );
    case 'zakat':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="17" r="11" fill={`url(#${gGlow})`} />
          {/* Balance Scale (Mizan) Stand */}
          <path d="M12 29.8H24L22.2 26.8H13.8L12 29.8Z" fill={`url(#${gGold})`} stroke="#fff4c7" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M18 7.5V26.8" stroke={`url(#${gGold})`} strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="18" cy="7.2" r="2.2" fill={`url(#${gEmerald})`} stroke="#fff5cc" strokeWidth="1.2" />
          {/* Curved Crossbeam */}
          <path d="M6.8 12.2Q18 9.2 29.2 12.2" stroke={`url(#${gGold})`} strokeWidth="2" strokeLinecap="round" />
          {/* Left Scale Pan */}
          <path d="M7.6 12.4L5 19.8M7.6 12.4L10.4 19.8" stroke="#fae7a5" strokeWidth="1" strokeLinecap="round" />
          <path d="M3.6 19.8Q7.7 23.8 11.8 19.8Z" fill={`url(#${gGold})`} stroke="#fff7d6" strokeWidth="0.9" strokeLinejoin="round" />
          {/* Right Scale Pan with Gold Coin */}
          <path d="M28.4 12.4L25.6 19.8M28.4 12.4L31 19.8" stroke="#fae7a5" strokeWidth="1" strokeLinecap="round" />
          <circle cx="28.3" cy="18.2" r="2" fill="#fff3c4" stroke="#9c6c1d" strokeWidth="0.7" />
          <path d="M24.2 19.8Q28.3 23.8 32.4 19.8Z" fill={`url(#${gGold})`} stroke="#fff7d6" strokeWidth="0.9" strokeLinejoin="round" />
          {/* Emerald Accent Coin Base */}
          <circle cx="18" cy="18.2" r="2.4" fill={`url(#${gEmerald})`} stroke={`url(#${gGold})`} strokeWidth="1.1" />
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
          <circle cx="18" cy="17.5" r="12" fill={`url(#${gGlow})`} />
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
          <circle cx="18" cy="18" r="12" fill={`url(#${gGlow})`} />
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
          <circle cx="18" cy="18.5" r="11.5" fill={`url(#${gGlow})`} />
          {/* Hijri Tablet Body */}
          <rect x="6.5" y="8.5" width="23" height="21" rx="3.4" fill={`url(#${gEmeraldDeep})`} stroke={`url(#${gGold})`} strokeWidth="1.5" />
          {/* Gold Top Header Band */}
          <path d="M6.5 11.9C6.5 10 8 8.5 9.9 8.5H26.1C28 8.5 29.5 10 29.5 11.9V14.4H6.5V11.9Z" fill={`url(#${gGold})`} />
          {/* Binding Rings */}
          <path d="M12.5 5.8V10.5M23.5 5.8V10.5" stroke="#fff6d1" strokeWidth="2.1" strokeLinecap="round" />
          {/* Luminous Crescent Moon + Star */}
          <path d="M18.6 17A4.2 4.2 0 1 0 21.8 23.3A3.3 3.3 0 1 1 18.6 17Z" fill={`url(#${gGold})`} />
          <path d="M22.2 16.5L22.8 18L24.3 18.6L22.8 19.2L22.2 20.7L21.6 19.2L20.1 18.6L21.6 18L22.2 16.5Z" fill="#fff7d6" />
          {/* Subtle Day Grid Dots */}
          <circle cx="12.2" cy="26.1" r="1" fill="#fae7a5" opacity="0.72" />
          <circle cx="16.1" cy="26.1" r="1" fill="#fae7a5" opacity="0.72" />
          <circle cx="20" cy="26.1" r="1" fill="#fae7a5" opacity="0.72" />
          <circle cx="23.9" cy="26.1" r="1" fill="#fae7a5" opacity="0.45" />
        </svg>
      );
    case 'search':
      return (
        <svg viewBox="0 0 36 36" className={cls} fill="none">
          {renderDefs()}
          <circle cx="18" cy="18" r="12" fill={`url(#${gGlow})`} />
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
          <circle cx="18" cy="18" r="12" fill={`url(#${gGlow})`} />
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
          <circle cx="18" cy="18.5" r="12" fill={`url(#${gGlow})`} />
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
