import React from 'react';
import { MotionConfig, motion } from 'motion/react';
import { AppTab } from '../types/quran';

interface SectionThemeConfig {
  glowClass: string;
  accentHex: string;
  secondaryHex: string;
  entranceVariant: 'book' | 'sky' | 'ripple' | 'scale' | 'spark';
}

const SECTION_THEMES: Record<AppTab, SectionThemeConfig> = {
  home: {
    glowClass: 'from-emerald-500/12 via-[#e4ba5a]/10 to-transparent',
    accentHex: '#e4ba5a',
    secondaryHex: '#34d399',
    entranceVariant: 'scale',
  },
  quran: {
    glowClass: 'from-[#f2d289]/22 via-emerald-600/10 to-transparent',
    accentHex: '#f2d289',
    secondaryHex: '#d7b264',
    entranceVariant: 'book',
  },
  kids: {
    glowClass: 'from-sky-400/24 via-amber-300/14 to-transparent',
    accentHex: '#7dd3fc',
    secondaryHex: '#fde047',
    entranceVariant: 'spark',
  },
  prayer: {
    glowClass: 'from-amber-400/22 via-indigo-500/14 to-transparent',
    accentHex: '#fbbf24',
    secondaryHex: '#818cf8',
    entranceVariant: 'sky',
  },
  khatma: {
    glowClass: 'from-[#efd077]/22 via-emerald-500/12 to-transparent',
    accentHex: '#efd077',
    secondaryHex: '#34d399',
    entranceVariant: 'scale',
  },
  zakat: {
    glowClass: 'from-emerald-400/22 via-[#f2d289]/14 to-transparent',
    accentHex: '#34d399',
    secondaryHex: '#f2d289',
    entranceVariant: 'scale',
  },
  duas: {
    glowClass: 'from-teal-400/20 via-amber-300/12 to-transparent',
    accentHex: '#5eead4',
    secondaryHex: '#fde68a',
    entranceVariant: 'sky',
  },
  adhkar: {
    glowClass: 'from-emerald-400/20 via-teal-500/12 to-transparent',
    accentHex: '#6ee7b7',
    secondaryHex: '#2dd4bf',
    entranceVariant: 'ripple',
  },
  seerah: {
    glowClass: 'from-amber-500/22 via-orange-500/10 to-transparent',
    accentHex: '#f59e0b',
    secondaryHex: '#fde68a',
    entranceVariant: 'sky',
  },
  tajweed: {
    glowClass: 'from-cyan-400/20 via-[#e4ba5a]/12 to-transparent',
    accentHex: '#67e8f9',
    secondaryHex: '#e4ba5a',
    entranceVariant: 'ripple',
  },
  calendar: {
    glowClass: 'from-amber-300/20 via-sky-500/12 to-transparent',
    accentHex: '#fde68a',
    secondaryHex: '#7dd3fc',
    entranceVariant: 'sky',
  },
  search: {
    glowClass: 'from-[#efd077]/20 via-emerald-500/10 to-transparent',
    accentHex: '#efd077',
    secondaryHex: '#6ee7b7',
    entranceVariant: 'scale',
  },
  scholar: {
    glowClass: 'from-[#f4d787]/24 via-amber-700/14 to-transparent',
    accentHex: '#f4d787',
    secondaryHex: '#fbbf24',
    entranceVariant: 'book',
  },
  hadith: {
    glowClass: 'from-emerald-400/20 via-[#efd077]/14 to-transparent',
    accentHex: '#a7f3d0',
    secondaryHex: '#efd077',
    entranceVariant: 'book',
  },
  wudu_prayer: {
    glowClass: 'from-sky-400/22 via-emerald-500/12 to-transparent',
    accentHex: '#7dd3fc',
    secondaryHex: '#34d399',
    entranceVariant: 'ripple',
  },
  tracker: {
    glowClass: 'from-emerald-400/24 via-lime-400/10 to-transparent',
    accentHex: '#6ee7b7',
    secondaryHex: '#bef264',
    entranceVariant: 'scale',
  },
  notifications: {
    glowClass: 'from-amber-400/24 via-yellow-500/12 to-transparent',
    accentHex: '#fbbf24',
    secondaryHex: '#fef08a',
    entranceVariant: 'ripple',
  },
  fiqh_qa: {
    glowClass: 'from-[#e4ba5a]/22 via-teal-600/12 to-transparent',
    accentHex: '#e4ba5a',
    secondaryHex: '#5eead4',
    entranceVariant: 'book',
  },
  quiz: {
    glowClass: 'from-amber-300/24 via-emerald-500/14 to-transparent',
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

  switch (tab) {
    case 'quran':
      // Dual Golden Book-Opening Light Curtains + Illuminated Mushaf Crest
      return (
        <>
          <motion.div
            initial={{ opacity: 0.55, scaleX: 0.15 }}
            animate={{ opacity: 0, scaleX: 1.15 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `radial-gradient(ellipse 65% 80% at 50% 0%, ${accentHex}44, transparent 70%)`,
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-52 origin-center"
          />
          <motion.svg
            viewBox="0 0 120 72"
            initial={{ opacity: 0.42, scale: 0.86 }}
            animate={{ opacity: 0.08, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-40 h-24"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.1"
          >
            <path d="M60 18C48 10 30 9 14 13V55C30 51 48 53 60 61C72 53 90 51 106 55V13C90 9 72 10 60 18Z" />
            <path d="M60 18V61" />
            <path d="M24 23H44M24 33H44M76 23H96M76 33H96" strokeOpacity="0.65" />
          </motion.svg>
        </>
      );

    case 'prayer':
      // Twilight Horizon Crescent & Astrolabe Compass Arcs
      return (
        <>
          <motion.div
            initial={{ opacity: 0.48, y: 24, scale: 0.84 }}
            animate={{ opacity: 0.09, y: 0, scale: 1 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2"
          >
            <svg viewBox="0 0 100 100" className="w-32 h-32" fill="none">
              <circle cx="50" cy="50" r="42" stroke={accentHex} strokeWidth="0.9" strokeDasharray="3 4" />
              <circle cx="50" cy="50" r="28" stroke={secondaryHex} strokeWidth="0.8" />
              <path
                d="M54 22A22 22 0 1 0 74 56A17 17 0 1 1 54 22Z"
                fill={accentHex}
                fillOpacity="0.45"
              />
            </svg>
          </motion.div>
        </>
      );

    case 'kids':
      // Twinkling Playful Stars & Spring Crescent
      return (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-44 overflow-hidden">
          {[
            { x: '18%', y: '18%', delay: 0, size: 18, color: secondaryHex },
            { x: '34%', y: '10%', delay: 0.08, size: 12, color: accentHex },
            { x: '50%', y: '16%', delay: 0.04, size: 22, color: secondaryHex },
            { x: '68%', y: '12%', delay: 0.12, size: 14, color: accentHex },
            { x: '82%', y: '22%', delay: 0.16, size: 16, color: secondaryHex },
          ].map((star, idx) => (
            <motion.svg
              key={idx}
              viewBox="0 0 24 24"
              initial={{ opacity: 0, scale: 0.2, y: 18, rotate: -25 }}
              animate={{ opacity: [0, 0.72, 0.18], scale: [0.2, 1.15, 0.95], y: 0, rotate: 0 }}
              transition={{ duration: 0.85, delay: star.delay, ease: [0.22, 1, 0.36, 1] }}
              style={{ left: star.x, top: star.y, width: star.size, height: star.size }}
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
    case 'notifications':
      // Concentric Peaceful Breathing / Water / Soundwave / Chime Ripples
      return (
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-56 h-40 flex items-center justify-center overflow-hidden">
          {[0, 0.12, 0.24].map((delay, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0.55, scale: 0.25 }}
              animate={{ opacity: 0, scale: 1.55 }}
              transition={{ duration: 0.95, delay, ease: [0.22, 1, 0.36, 1] }}
              style={{ borderColor: idx % 2 === 0 ? accentHex : secondaryHex }}
              className="absolute w-28 h-28 rounded-full border-2"
            />
          ))}
          <motion.svg
            viewBox="0 0 64 64"
            initial={{ opacity: 0.38, scale: 0.8 }}
            animate={{ opacity: 0.08, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="w-24 h-24"
            fill="none"
            stroke={accentHex}
            strokeWidth="1"
          >
            {tab === 'wudu_prayer' ? (
              <path d="M32 10C32 10 18 27 18 37A14 14 0 0 0 46 37C46 27 32 10 32 10Z" />
            ) : tab === 'tajweed' ? (
              <>
                <path d="M10 32Q18 18 26 32T42 32T54 32" />
                <path d="M14 32Q20 22 26 32T38 32T50 32" strokeOpacity="0.6" />
              </>
            ) : tab === 'notifications' ? (
              <>
                <path d="M22 38V28A10 10 0 0 1 42 28V38L46 44H18L22 38Z" />
                <circle cx="32" cy="48" r="3" />
              </>
            ) : (
              <>
                <circle cx="32" cy="32" r="20" strokeDasharray="4 4" />
                <circle cx="32" cy="12" r="2.5" fill={accentHex} />
              </>
            )}
          </motion.svg>
        </div>
      );

    case 'khatma':
    case 'tracker':
    case 'calendar':
      // 30-Segment Orbital / Lunar Ring Sweep
      return (
        <motion.svg
          viewBox="0 0 100 100"
          initial={{ opacity: 0.45, rotate: -45, scale: 0.82 }}
          animate={{ opacity: 0.09, rotate: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-32 h-32"
          fill="none"
        >
          <circle
            cx="50"
            cy="50"
            r="40"
            stroke={accentHex}
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />
          <circle cx="50" cy="50" r="30" stroke={secondaryHex} strokeWidth="0.9" />
          {tab === 'calendar' ? (
            <path d="M53 31A15 15 0 1 0 67 55A12 12 0 1 1 53 31Z" fill={accentHex} fillOpacity="0.5" />
          ) : (
            <path
              d="M38 51L46 59L63 41"
              stroke={accentHex}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </motion.svg>
      );

    case 'zakat':
      // Gilded Balance Scale Emblem
      return (
        <motion.svg
          viewBox="0 0 80 80"
          initial={{ opacity: 0.42, rotate: -6, scale: 0.86 }}
          animate={{ opacity: 0.09, rotate: 0, scale: 1 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-28 h-28"
          fill="none"
          stroke={accentHex}
          strokeWidth="1.2"
        >
          <path d="M40 16V60M26 60H54M18 26H62" strokeLinecap="round" />
          <path d="M18 26L11 43H25L18 26ZM62 26L55 43H69L62 26Z" />
        </motion.svg>
      );

    case 'scholar':
    case 'hadith':
    case 'fiqh_qa':
    case 'seerah':
      // Illuminated Mihrab Arch + Manuscript Filigree
      return (
        <motion.svg
          viewBox="0 0 96 96"
          initial={{ opacity: 0.42, y: 10, scale: 0.88 }}
          animate={{ opacity: 0.09, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 w-32 h-32"
          fill="none"
          stroke={accentHex}
          strokeWidth="1.1"
        >
          <path d="M22 82V42C22 28 35 18 48 12C61 18 74 28 74 42V82H22Z" />
          <path d="M30 82V44C30 34 39 27 48 22C57 27 66 34 66 44V82" stroke={secondaryHex} strokeOpacity="0.6" />
          <circle cx="48" cy="48" r="8" />
        </motion.svg>
      );

    case 'duas':
    case 'search':
    case 'quiz':
    default:
      // Ascending Radiance / Trophy Starburst / Lantern Focus
      return (
        <>
          <motion.div
            initial={{ opacity: 0.5, scale: 0.4 }}
            animate={{ opacity: 0, scale: 1.45 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `radial-gradient(circle, ${accentHex}45 0%, transparent 65%)`,
            }}
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-60 h-44"
          />
          <motion.svg
            viewBox="0 0 64 64"
            initial={{ opacity: 0.38, scale: 0.82, rotate: -14 }}
            animate={{ opacity: 0.08, scale: 1, rotate: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-28 h-28"
            fill="none"
            stroke={accentHex}
            strokeWidth="1"
          >
            <polygon points="32,4 39,25 60,32 39,39 32,60 25,39 4,32 25,25" />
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
            {/* Per-Topic Atmospheric Sanctuary Veil */}
            <motion.div
              key={`aura-${sectionKey}`}
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b ${theme.glowClass}`}
            />

            {/* Top Dual-Color Horizon Light Sweep */}
            <motion.div
              key={`beam-${sectionKey}`}
              aria-hidden="true"
              initial={{ opacity: 0.95, scaleX: 0.1 }}
              animate={{ opacity: 0, scaleX: 1 }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${theme.secondaryHex} 32%, ${theme.accentHex} 50%, ${theme.secondaryHex} 68%, transparent 100%)`,
              }}
              className="pointer-events-none absolute top-0 inset-x-0 h-[2px] origin-center z-20"
            />

            {/* Topic-Specific Signature Visual Effect */}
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
