import React from 'react';
import { MotionConfig, motion } from 'motion/react';
import { AppTab } from '../types/quran';
import { CARD_IMAGE_MAP } from './SectionCardArt';

interface SectionThemeConfig {
  glowClass: string;
  accentHex: string;
  secondaryHex: string;
  entranceVariant: 'book' | 'sky' | 'ripple' | 'scale' | 'spark';
}

const SECTION_THEMES: Record<AppTab, SectionThemeConfig> = {
  home: {
    glowClass: 'from-emerald-500/20 via-[#e4ba5a]/14 to-transparent',
    accentHex: '#e4ba5a',
    secondaryHex: '#34d399',
    entranceVariant: 'scale',
  },
  quran: {
    glowClass: 'from-[#f8de9c]/36 via-amber-400/18 to-transparent',
    accentHex: '#fbe3a4',
    secondaryHex: '#f2c86b',
    entranceVariant: 'book',
  },
  kids: {
    glowClass: 'from-sky-400/38 via-amber-300/24 to-transparent',
    accentHex: '#7dd3fc',
    secondaryHex: '#fde047',
    entranceVariant: 'spark',
  },
  prayer: {
    glowClass: 'from-amber-400/36 via-indigo-400/22 to-transparent',
    accentHex: '#fcd34d',
    secondaryHex: '#818cf8',
    entranceVariant: 'sky',
  },
  khatma: {
    glowClass: 'from-[#f6db88]/36 via-emerald-400/20 to-transparent',
    accentHex: '#f6db88',
    secondaryHex: '#34d399',
    entranceVariant: 'scale',
  },
  zakat: {
    glowClass: 'from-emerald-400/36 via-[#f2d289]/22 to-transparent',
    accentHex: '#34d399',
    secondaryHex: '#fae099',
    entranceVariant: 'scale',
  },
  duas: {
    glowClass: 'from-teal-300/34 via-amber-300/22 to-transparent',
    accentHex: '#5eead4',
    secondaryHex: '#fde68a',
    entranceVariant: 'sky',
  },
  adhkar: {
    glowClass: 'from-emerald-400/34 via-teal-400/22 to-transparent',
    accentHex: '#6ee7b7',
    secondaryHex: '#2dd4bf',
    entranceVariant: 'ripple',
  },
  seerah: {
    glowClass: 'from-amber-400/36 via-orange-400/18 to-transparent',
    accentHex: '#fbbf24',
    secondaryHex: '#fef08a',
    entranceVariant: 'sky',
  },
  tajweed: {
    glowClass: 'from-cyan-300/34 via-[#f2d289]/22 to-transparent',
    accentHex: '#67e8f9',
    secondaryHex: '#f4d37e',
    entranceVariant: 'ripple',
  },
  calendar: {
    glowClass: 'from-amber-300/34 via-sky-400/22 to-transparent',
    accentHex: '#fde68a',
    secondaryHex: '#7dd3fc',
    entranceVariant: 'sky',
  },
  search: {
    glowClass: 'from-[#f8df8f]/34 via-emerald-400/20 to-transparent',
    accentHex: '#f8df8f',
    secondaryHex: '#6ee7b7',
    entranceVariant: 'scale',
  },
  scholar: {
    glowClass: 'from-[#fae39c]/38 via-amber-500/22 to-transparent',
    accentHex: '#fae39c',
    secondaryHex: '#fbbf24',
    entranceVariant: 'book',
  },
  hadith: {
    glowClass: 'from-emerald-300/34 via-[#f8df8f]/24 to-transparent',
    accentHex: '#a7f3d0',
    secondaryHex: '#f8df8f',
    entranceVariant: 'book',
  },
  wudu_prayer: {
    glowClass: 'from-sky-300/36 via-emerald-400/22 to-transparent',
    accentHex: '#7dd3fc',
    secondaryHex: '#34d399',
    entranceVariant: 'ripple',
  },
  fiqh_qa: {
    glowClass: 'from-[#f5d37f]/36 via-teal-400/22 to-transparent',
    accentHex: '#f5d37f',
    secondaryHex: '#5eead4',
    entranceVariant: 'book',
  },
  quiz: {
    glowClass: 'from-amber-300/38 via-emerald-400/24 to-transparent',
    accentHex: '#fde047',
    secondaryHex: '#34d399',
    entranceVariant: 'spark',
  },
};

const TopicEffectBackdrop: React.FC<{
  tab: AppTab;
  theme: SectionThemeConfig;
}> = ({ tab, theme }) => {
  const { accentHex, secondaryHex } = theme;
  const glowFilter = `drop-shadow(0 0 12px ${accentHex}aa)`;

  switch (tab) {
    case 'quran':
      // Luminous Golden Book-Opening Light Curtains + Radiant Illuminated Mushaf Crest
      return (
        <>
          <motion.div
            initial={{ opacity: 0.92, scaleX: 0.12 }}
            animate={{ opacity: 0.22, scaleX: 1.15 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `radial-gradient(ellipse 75% 85% at 50% 0%, ${accentHex}77, ${secondaryHex}26 48%, transparent 78%)`,
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-64 origin-center"
          />
          <motion.svg
            viewBox="0 0 120 72"
            initial={{ opacity: 0.85, scale: 0.82 }}
            animate={{ opacity: 0.24, scale: 1 }}
            transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: glowFilter }}
            className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-48 h-28"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.6"
          >
            <path d="M60 18C48 10 30 9 14 13V55C30 51 48 53 60 61C72 53 90 51 106 55V13C90 9 72 10 60 18Z" />
            <path d="M60 18V61" />
            <path d="M24 23H44M24 33H44M76 23H96M76 33H96" strokeOpacity="0.82" />
          </motion.svg>
        </>
      );

    case 'prayer':
      // Bright Twilight Horizon Crescent & Glowing Astrolabe Compass Arcs
      return (
        <>
          <motion.div
            initial={{ opacity: 0.85, scale: 0.5 }}
            animate={{ opacity: 0.2, scale: 1.25 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `radial-gradient(circle at 50% 15%, ${accentHex}66 0%, ${secondaryHex}2e 45%, transparent 72%)`,
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-60"
          />
          <motion.div
            initial={{ opacity: 0.9, y: 24, scale: 0.82 }}
            animate={{ opacity: 0.26, y: 0, scale: 1 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: glowFilter }}
            className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2"
          >
            <svg viewBox="0 0 100 100" className="w-36 h-36" fill="none">
              <circle cx="50" cy="50" r="42" stroke={accentHex} strokeWidth="1.4" strokeDasharray="3 4" />
              <circle cx="50" cy="50" r="28" stroke={secondaryHex} strokeWidth="1.2" />
              <path
                d="M54 22A22 22 0 1 0 74 56A17 17 0 1 1 54 22Z"
                fill={accentHex}
                fillOpacity="0.72"
              />
            </svg>
          </motion.div>
        </>
      );

    case 'kids':
      // Bright Twinkling Playful Stars & Festive Sky Burst
      return (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-52 overflow-hidden">
          <motion.div
            initial={{ opacity: 0.78, scale: 0.45 }}
            animate={{ opacity: 0.16, scale: 1.25 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `radial-gradient(ellipse 70% 80% at 50% 10%, ${accentHex}55, ${secondaryHex}30 50%, transparent 75%)`,
            }}
            className="absolute inset-0"
          />
          {[
            { x: '15%', y: '18%', delay: 0, size: 22, color: secondaryHex },
            { x: '32%', y: '9%', delay: 0.07, size: 16, color: accentHex },
            { x: '50%', y: '14%', delay: 0.03, size: 28, color: secondaryHex },
            { x: '68%', y: '11%', delay: 0.11, size: 18, color: accentHex },
            { x: '84%', y: '20%', delay: 0.15, size: 20, color: secondaryHex },
          ].map((star, idx) => (
            <motion.svg
              key={idx}
              viewBox="0 0 24 24"
              initial={{ opacity: 0, scale: 0.2, y: 20, rotate: -30 }}
              animate={{ opacity: [0, 0.95, 0.36], scale: [0.2, 1.25, 1], y: 0, rotate: 0 }}
              transition={{ duration: 0.95, delay: star.delay, ease: [0.22, 1, 0.36, 1] }}
              style={{
                left: star.x,
                top: star.y,
                width: star.size,
                height: star.size,
                filter: `drop-shadow(0 0 10px ${star.color}cc)`,
              }}
              className="absolute"
              fill={star.color}
            >
              <polygon points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6" />
            </motion.svg>
          ))}
        </div>
      );

    case 'adhkar':
    case 'wudu_prayer':
    case 'tajweed':
      // Luminous Concentric Breathing / Water / Soundwave Ripples
      return (
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-72 h-48 flex items-center justify-center overflow-hidden">
          <motion.div
            initial={{ opacity: 0.78, scale: 0.4 }}
            animate={{ opacity: 0.18, scale: 1.25 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `radial-gradient(circle, ${accentHex}55 0%, ${secondaryHex}22 45%, transparent 72%)`,
            }}
            className="absolute inset-0"
          />
          {[0, 0.12, 0.24].map((delay, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0.88, scale: 0.2 }}
              animate={{ opacity: 0, scale: 1.75 }}
              transition={{ duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}
              style={{
                borderColor: idx % 2 === 0 ? accentHex : secondaryHex,
                boxShadow: `0 0 14px ${idx % 2 === 0 ? accentHex : secondaryHex}66`,
              }}
              className="absolute w-32 h-32 rounded-full border-2"
            />
          ))}
          <motion.svg
            viewBox="0 0 64 64"
            initial={{ opacity: 0.82, scale: 0.78 }}
            animate={{ opacity: 0.26, scale: 1 }}
            transition={{ duration: 0.95 }}
            style={{ filter: glowFilter }}
            className="w-28 h-28"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.6"
          >
            {tab === 'wudu_prayer' ? (
              <path d="M32 10C32 10 18 27 18 37A14 14 0 0 0 46 37C46 27 32 10 32 10Z" fill={`${accentHex}22`} />
            ) : tab === 'tajweed' ? (
              <>
                <path d="M10 32Q18 18 26 32T42 32T54 32" />
                <path d="M14 32Q20 22 26 32T38 32T50 32" stroke={secondaryHex} strokeOpacity="0.85" />
              </>
            ) : (
              <>
                <circle cx="32" cy="32" r="20" strokeDasharray="4 4" />
                <circle cx="32" cy="12" r="3" fill={accentHex} />
              </>
            )}
          </motion.svg>
        </div>
      );

    case 'khatma':
    case 'calendar':
      // Luminous Orbital / Lunar Ring Sweep
      return (
        <>
          <motion.div
            initial={{ opacity: 0.8, scale: 0.5 }}
            animate={{ opacity: 0.18, scale: 1.2 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `radial-gradient(circle at 50% 18%, ${accentHex}60 0%, ${secondaryHex}24 45%, transparent 72%)`,
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-56"
          />
          <motion.svg
            viewBox="0 0 100 100"
            initial={{ opacity: 0.88, rotate: -50, scale: 0.8 }}
            animate={{ opacity: 0.25, rotate: 0, scale: 1 }}
            transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: glowFilter }}
            className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-36 h-36"
            fill="none"
          >
            <circle
              cx="50"
              cy="50"
              r="40"
              stroke={accentHex}
              strokeWidth="1.9"
              strokeDasharray="6 4"
            />
            <circle cx="50" cy="50" r="30" stroke={secondaryHex} strokeWidth="1.2" />
            {tab === 'calendar' ? (
              <path d="M53 31A15 15 0 1 0 67 55A12 12 0 1 1 53 31Z" fill={accentHex} fillOpacity="0.72" />
            ) : (
              <path
                d="M38 51L46 59L63 41"
                stroke={accentHex}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </motion.svg>
        </>
      );

    case 'zakat':
      // Radiant Gilded Balance Scale Emblem
      return (
        <>
          <motion.div
            initial={{ opacity: 0.8, scale: 0.5 }}
            animate={{ opacity: 0.18, scale: 1.2 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `radial-gradient(circle at 50% 18%, ${accentHex}60 0%, ${secondaryHex}28 45%, transparent 72%)`,
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-56"
          />
          <motion.svg
            viewBox="0 0 80 80"
            initial={{ opacity: 0.86, rotate: -7, scale: 0.82 }}
            animate={{ opacity: 0.25, rotate: 0, scale: 1 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: glowFilter }}
            className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-32 h-32"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.6"
          >
            <path d="M40 16V60M26 60H54M18 26H62" strokeLinecap="round" />
            <path d="M18 26L11 43H25L18 26ZM62 26L55 43H69L62 26Z" fill={`${secondaryHex}26`} />
          </motion.svg>
        </>
      );

    case 'scholar':
    case 'hadith':
    case 'fiqh_qa':
    case 'seerah':
      // Luminous Illuminated Mihrab Arch + Manuscript Filigree
      return (
        <>
          <motion.div
            initial={{ opacity: 0.82, scale: 0.5 }}
            animate={{ opacity: 0.2, scale: 1.2 }}
            transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `radial-gradient(circle at 50% 16%, ${accentHex}66 0%, ${secondaryHex}28 48%, transparent 74%)`,
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-60"
          />
          <motion.svg
            viewBox="0 0 96 96"
            initial={{ opacity: 0.86, y: 12, scale: 0.84 }}
            animate={{ opacity: 0.25, y: 0, scale: 1 }}
            transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: glowFilter }}
            className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 w-36 h-36"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.6"
          >
            <path d="M22 82V42C22 28 35 18 48 12C61 18 74 28 74 42V82H22Z" fill={`${accentHex}12`} />
            <path d="M30 82V44C30 34 39 27 48 22C57 27 66 34 66 44V82" stroke={secondaryHex} strokeOpacity="0.85" />
            <circle cx="48" cy="48" r="8" fill={`${accentHex}26`} />
          </motion.svg>
        </>
      );

    case 'duas':
    case 'search':
    case 'quiz':
    default:
      // Bright Ascending Radiance / Trophy Starburst / Lantern Focus
      return (
        <>
          <motion.div
            initial={{ opacity: 0.9, scale: 0.35 }}
            animate={{ opacity: 0.2, scale: 1.45 }}
            transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `radial-gradient(circle, ${accentHex}75 0%, ${secondaryHex}28 42%, transparent 68%)`,
            }}
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-72 h-52"
          />
          <motion.svg
            viewBox="0 0 64 64"
            initial={{ opacity: 0.85, scale: 0.78, rotate: -18 }}
            animate={{ opacity: 0.24, scale: 1, rotate: 0 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: glowFilter }}
            className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-32 h-32"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.5"
          >
            <polygon points="32,4 39,25 60,32 39,39 32,60 25,39 4,32 25,25" fill={`${accentHex}18`} />
            <rect x="16" y="16" width="32" height="32" transform="rotate(45 32 32)" />
            <circle cx="32" cy="32" r="9" />
          </motion.svg>
        </>
      );
  }
};

interface SectionTransitionShellProps {
  sectionKey: string;
  activeTab: AppTab;
  children: React.ReactNode;
}

export const SectionTransitionShell: React.FC<SectionTransitionShellProps> = ({
  sectionKey,
  activeTab,
  children,
}) => {
  const theme = SECTION_THEMES[activeTab] ?? SECTION_THEMES.home;
  const isHome = activeTab === 'home';
  const backdropImage = !isHome && activeTab !== 'quran' ? CARD_IMAGE_MAP[activeTab] : undefined;

  const motionInitial =
    theme.entranceVariant === 'book'
      ? { opacity: 0, y: 12, scale: 0.975 }
      : theme.entranceVariant === 'sky'
      ? { opacity: 0, y: 18, scale: 0.99 }
      : theme.entranceVariant === 'spark'
      ? { opacity: 0, y: 14, scale: 0.97 }
      : { opacity: 0, y: isHome ? 8 : 13, scale: isHome ? 0.996 : 0.988 };

  const motionTransition =
    theme.entranceVariant === 'spark'
      ? { type: 'spring' as const, stiffness: 320, damping: 26, mass: 0.8 }
      : { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative overflow-x-clip">
        {!isHome && (
          <>
            {/* Soft Atmospheric Section Artwork Backdrop (reuses existing card art; excluded on Quran reading) */}
            {backdropImage && (
              <motion.div
                key={`bg-art-${sectionKey}`}
                aria-hidden="true"
                initial={{ opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-x-0 top-0 h-[380px] sm:h-[460px] overflow-hidden z-0 [mask-image:linear-gradient(to_bottom,black_0%,rgba(0,0,0,0.58)_55%,transparent_100%)]"
              >
                <img
                  src={backdropImage}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="w-full h-full object-cover object-center opacity-[0.28] blur-[8px] scale-110 saturate-110"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#04110e]/30 via-[#04110e]/55 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#04110e]/45 via-transparent to-[#04110e]/45" />
              </motion.div>
            )}

            {/* Per-Topic Luminous Atmospheric Sanctuary Veil */}
            <motion.div
              key={`aura-${sectionKey}`}
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b ${theme.glowClass}`}
            />

            {/* Top Luminous Horizon Light Sweep + Soft Glowing Halo */}
            <motion.div
              key={`beam-${sectionKey}`}
              aria-hidden="true"
              initial={{ opacity: 1, scaleX: 0.12 }}
              animate={{ opacity: 0.48, scaleX: 1 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${theme.secondaryHex} 28%, #ffffff 50%, ${theme.accentHex} 72%, transparent 100%)`,
                boxShadow: `0 0 22px 2px ${theme.accentHex}cc`,
              }}
              className="pointer-events-none absolute top-0 inset-x-0 h-[2.5px] origin-center z-20"
            />

            <motion.div
              key={`halo-${sectionKey}`}
              aria-hidden="true"
              initial={{ opacity: 0.95, scaleX: 0.25 }}
              animate={{ opacity: 0, scaleX: 1.15 }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background: `radial-gradient(ellipse 65% 100% at 50% 0%, ${theme.accentHex}75, transparent 74%)`,
              }}
              className="pointer-events-none absolute top-0 inset-x-0 h-20 origin-center z-20"
            />

            {/* Topic-Specific Luminous Signature Visual Effect */}
            <div key={`motif-${sectionKey}`} aria-hidden="true">
              <TopicEffectBackdrop tab={activeTab} theme={theme} />
            </div>
          </>
        )}

        <motion.div
          key={sectionKey}
          initial={motionInitial}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={motionTransition}
          className={isHome ? 'relative z-10' : 'relative z-10 sanctuary-view-content'}
        >
          {children}
        </motion.div>
      </div>
    </MotionConfig>
  );
};
