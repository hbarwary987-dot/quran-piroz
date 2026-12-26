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
    glowClass: 'from-emerald-500/10 via-[#e4ba5a]/6 to-transparent',
    accentHex: '#d7b264',
    secondaryHex: '#2c8a70',
    entranceVariant: 'scale',
  },
  quran: {
    glowClass: 'from-[#e4ba5a]/10 via-emerald-900/10 to-transparent',
    accentHex: '#e0c078',
    secondaryHex: '#bfa05a',
    entranceVariant: 'book',
  },
  kids: {
    glowClass: 'from-sky-400/10 via-amber-300/6 to-transparent',
    accentHex: '#7dd3fc',
    secondaryHex: '#e4c76b',
    entranceVariant: 'spark',
  },
  prayer: {
    glowClass: 'from-amber-400/10 via-indigo-400/8 to-transparent',
    accentHex: '#e2bd6a',
    secondaryHex: '#6366f1',
    entranceVariant: 'sky',
  },
  khatma: {
    glowClass: 'from-[#e4ba5a]/10 via-emerald-500/8 to-transparent',
    accentHex: '#dfbf74',
    secondaryHex: '#2ea880',
    entranceVariant: 'scale',
  },
  zakat: {
    glowClass: 'from-emerald-400/10 via-[#d7b264]/8 to-transparent',
    accentHex: '#34d399',
    secondaryHex: '#d7b264',
    entranceVariant: 'scale',
  },
  duas: {
    glowClass: 'from-teal-300/10 via-amber-300/6 to-transparent',
    accentHex: '#5eead4',
    secondaryHex: '#e0c078',
    entranceVariant: 'sky',
  },
  adhkar: {
    glowClass: 'from-emerald-400/10 via-teal-400/6 to-transparent',
    accentHex: '#6ee7b7',
    secondaryHex: '#2dd4bf',
    entranceVariant: 'ripple',
  },
  seerah: {
    glowClass: 'from-amber-400/10 via-orange-400/6 to-transparent',
    accentHex: '#d9a84e',
    secondaryHex: '#e5cc84',
    entranceVariant: 'sky',
  },
  tajweed: {
    glowClass: 'from-cyan-300/10 via-[#d7b264]/6 to-transparent',
    accentHex: '#67e8f9',
    secondaryHex: '#d7b264',
    entranceVariant: 'ripple',
  },
  calendar: {
    glowClass: 'from-amber-300/10 via-sky-400/6 to-transparent',
    accentHex: '#e0c57c',
    secondaryHex: '#7dd3fc',
    entranceVariant: 'sky',
  },
  search: {
    glowClass: 'from-[#e0c078]/10 via-emerald-400/6 to-transparent',
    accentHex: '#e0c078',
    secondaryHex: '#6ee7b7',
    entranceVariant: 'scale',
  },
  scholar: {
    glowClass: 'from-[#e0c078]/10 via-amber-500/6 to-transparent',
    accentHex: '#e0c078',
    secondaryHex: '#d9a84e',
    entranceVariant: 'book',
  },
  hadith: {
    glowClass: 'from-emerald-300/10 via-[#e0c078]/6 to-transparent',
    accentHex: '#86efac',
    secondaryHex: '#e0c078',
    entranceVariant: 'book',
  },
  wudu_prayer: {
    glowClass: 'from-sky-300/10 via-emerald-400/6 to-transparent',
    accentHex: '#7dd3fc',
    secondaryHex: '#34d399',
    entranceVariant: 'ripple',
  },
  fiqh_qa: {
    glowClass: 'from-[#e0c078]/10 via-teal-400/6 to-transparent',
    accentHex: '#e0c078',
    secondaryHex: '#5eead4',
    entranceVariant: 'book',
  },
  quiz: {
    glowClass: 'from-amber-300/10 via-emerald-400/6 to-transparent',
    accentHex: '#e4c76b',
    secondaryHex: '#34d399',
    entranceVariant: 'spark',
  },
};

const TopicEffectBackdrop: React.FC<{
  tab: AppTab;
  theme: SectionThemeConfig;
}> = ({ tab, theme }) => {
  const { accentHex, secondaryHex } = theme;
  const glowFilter = 'none';

  switch (tab) {
    case 'quran':
      return (
        <>
          <motion.div
            initial={{ opacity: 0.16, scaleX: 0.6 }}
            animate={{ opacity: 0.08, scaleX: 1.05 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `radial-gradient(ellipse 70% 80% at 50% 0%, ${accentHex}33, ${secondaryHex}14 50%, transparent 78%)`,
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-56 origin-center"
          />
          <motion.svg
            viewBox="0 0 120 72"
            initial={{ opacity: 0.18, scale: 0.94 }}
            animate={{ opacity: 0.1, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: glowFilter }}
            className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-44 h-24"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.2"
          >
            <path d="M60 18C48 10 30 9 14 13V55C30 51 48 53 60 61C72 53 90 51 106 55V13C90 9 72 10 60 18Z" />
            <path d="M60 18V61" />
            <path d="M24 23H44M24 33H44M76 23H96M76 33H96" strokeOpacity="0.6" />
          </motion.svg>
        </>
      );

    case 'prayer':
      return (
        <motion.div
          initial={{ opacity: 0.16, y: 8, scale: 0.94 }}
          animate={{ opacity: 0.1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: glowFilter }}
          className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2"
        >
          <svg viewBox="0 0 100 100" className="w-32 h-32" fill="none">
            <circle cx="50" cy="50" r="42" stroke={accentHex} strokeWidth="1.1" strokeDasharray="3 4" />
            <circle cx="50" cy="50" r="28" stroke={secondaryHex} strokeWidth="1" />
          </svg>
        </motion.div>
      );

    case 'kids':
      return (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-44 overflow-hidden">
          {[
            { x: '18%', y: '18%', delay: 0, size: 14, color: secondaryHex },
            { x: '50%', y: '14%', delay: 0.04, size: 16, color: accentHex },
            { x: '80%', y: '20%', delay: 0.08, size: 14, color: secondaryHex },
          ].map((star, idx) => (
            <motion.svg
              key={idx}
              viewBox="0 0 24 24"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 0.18, scale: 1 }}
              transition={{ duration: 0.6, delay: star.delay, ease: [0.22, 1, 0.36, 1] }}
              style={{
                left: star.x,
                top: star.y,
                width: star.size,
                height: star.size,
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
      return (
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-64 h-44 flex items-center justify-center overflow-hidden">
          <motion.svg
            viewBox="0 0 64 64"
            initial={{ opacity: 0.18, scale: 0.92 }}
            animate={{ opacity: 0.1, scale: 1 }}
            transition={{ duration: 0.65 }}
            className="w-24 h-24"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.2"
          >
            {tab === 'wudu_prayer' ? (
              <path d="M32 10C32 10 18 27 18 37A14 14 0 0 0 46 37C46 27 32 10 32 10Z" fill={`${accentHex}10`} />
            ) : tab === 'tajweed' ? (
              <>
                <path d="M10 32Q18 18 26 32T42 32T54 32" />
                <path d="M14 32Q20 22 26 32T38 32T50 32" stroke={secondaryHex} strokeOpacity="0.6" />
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
    case 'calendar':
      return (
        <motion.svg
          viewBox="0 0 100 100"
          initial={{ opacity: 0.18, rotate: -14, scale: 0.94 }}
          animate={{ opacity: 0.1, rotate: 0, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-32 h-32"
          fill="none"
        >
          <circle
            cx="50"
            cy="50"
            r="40"
            stroke={accentHex}
            strokeWidth="1.2"
            strokeDasharray="6 4"
          />
          <circle cx="50" cy="50" r="30" stroke={secondaryHex} strokeWidth="1" />
        </motion.svg>
      );

    case 'zakat':
      return (
        <motion.svg
          viewBox="0 0 80 80"
          initial={{ opacity: 0.18, scale: 0.94 }}
          animate={{ opacity: 0.1, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-28 h-28"
          fill="none"
          stroke={accentHex}
          strokeWidth="1.2"
        >
          <path d="M40 16V60M26 60H54M18 26H62" strokeLinecap="round" />
          <path d="M18 26L11 43H25L18 26ZM62 26L55 43H69L62 26Z" fill={`${secondaryHex}14`} />
        </motion.svg>
      );

    case 'scholar':
    case 'hadith':
    case 'fiqh_qa':
    case 'seerah':
      return (
        <motion.svg
          viewBox="0 0 96 96"
          initial={{ opacity: 0.18, y: 6, scale: 0.94 }}
          animate={{ opacity: 0.1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 w-32 h-32"
          fill="none"
          stroke={accentHex}
          strokeWidth="1.2"
        >
          <path d="M22 82V42C22 28 35 18 48 12C61 18 74 28 74 42V82H22Z" fill={`${accentHex}0a`} />
          <path d="M30 82V44C30 34 39 27 48 22C57 27 66 34 66 44V82" stroke={secondaryHex} strokeOpacity="0.6" />
        </motion.svg>
      );

    case 'duas':
    case 'search':
    case 'quiz':
    default:
      return (
        <motion.svg
          viewBox="0 0 64 64"
          initial={{ opacity: 0.16, scale: 0.92 }}
          animate={{ opacity: 0.09, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-28 h-28"
          fill="none"
          stroke={accentHex}
          strokeWidth="1.1"
        >
          <polygon points="32,4 39,25 60,32 39,39 32,60 25,39 4,32 25,25" fill={`${accentHex}0c`} />
          <rect x="16" y="16" width="32" height="32" transform="rotate(45 32 32)" />
        </motion.svg>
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

            {/* Subtle Calm Top Hairline (Zero white glare) */}
            <motion.div
              key={`beam-${sectionKey}`}
              aria-hidden="true"
              initial={{ opacity: 0.26, scaleX: 0.45 }}
              animate={{ opacity: 0.14, scaleX: 1 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${theme.accentHex} 50%, transparent 100%)`,
              }}
              className="pointer-events-none absolute top-0 inset-x-0 h-px origin-center z-20"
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
