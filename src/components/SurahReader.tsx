import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CloudDownload,
  Copy,
  Eye,
  EyeOff,
  Flag,
  Focus,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Pause,
  PenTool,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AyahData,
  BookmarkItem,
  HifzBookmark,
  KhatmaState,
  MushafPageData,
  MushafPaper,
  PenMode,
  ReaderMode,
  UILanguage,
  WordToken,
} from '../types/quran';
import { Translations } from '../data/i18n';
import { RECITERS, SURAHS } from '../data/surahs';
import {
  enrichPageWithArabicTafsir,
  fetchMushafPage,
  fetchMushafPageWords,
  toArabicIndicNumber,
} from '../services/quranApi';
import {
  cacheSingleAudioInBackground,
  isSurahAudioDownloaded,
  resolvePlayableAudioUrl,
} from '../services/offlineStorage';
import {
  getBadiniTafsirForAyah,
  loadBadiniTafsirLines,
} from '../services/badiniTafsir';
import { AyahCardModal } from './AyahCardModal';
import { OfflineManagerModal } from './OfflineManagerModal';

function getHizbQuarterInfo(hizbQuarter: number): {
  hizbNumber: number;
  quarterInHizb: 0 | 1 | 2 | 3;
  labelAr: string;
  shortLabelAr: string;
} {
  const q = Math.max(1, hizbQuarter || 1);
  const hizbNumber = Math.ceil(q / 4);
  const quarterInHizb = ((q - 1) % 4) as 0 | 1 | 2 | 3;
  const hizbAr = toArabicIndicNumber(hizbNumber);
  if (quarterInHizb === 0) {
    return {
      hizbNumber,
      quarterInHizb,
      labelAr: `حِزْبُ ${hizbAr}`,
      shortLabelAr: `حِزْب ${hizbAr}`,
    };
  }
  if (quarterInHizb === 1) {
    return {
      hizbNumber,
      quarterInHizb,
      labelAr: `رُبْعُ الْحِزْبِ ${hizbAr}`,
      shortLabelAr: `رُبْع الحزب ${hizbAr}`,
    };
  }
  if (quarterInHizb === 2) {
    return {
      hizbNumber,
      quarterInHizb,
      labelAr: `نِصْفُ الْحِزْبِ ${hizbAr}`,
      shortLabelAr: `نِصْف الحزب ${hizbAr}`,
    };
  }
  return {
    hizbNumber,
    quarterInHizb,
    labelAr: `ثَلَاثَةُ أَرْبَاعِ الْحِزْبِ ${hizbAr}`,
    shortLabelAr: `٣/٤ الحزب ${hizbAr}`,
  };
}

interface SurahReaderProps {
  surahNumber: number;
  targetAyah?: number;
  mode: ReaderMode;
  mushafPage: number;
  lang: UILanguage;
  reciterId: string;
  playingGlobalAyah: number | null;
  isAudioPlaying: boolean;
  repeatCount?: number;
  bookmarks: BookmarkItem[];
  khatma?: KhatmaState;
  hifzBookmark?: HifzBookmark | null;
  t: Translations;
  onOpenIndex?: () => void;
  onChangeMode: (mode: ReaderMode) => void;
  onSelectSurah: (surahNumber: number, ayahNumber?: number) => void;
  onSelectPage: (pageNumber: number) => void;
  onChangeReciter: (reciterId: string) => void;
  onSelectRepeatCount?: (count: number) => void;
  onPlayQueue: (ayahs: AyahData[], startIndex: number, autoAdvancePage?: boolean) => void;
  onTogglePlayPause: () => void;
  onPauseAyahAudio: () => void;
  onToggleBookmark: (ayah: AyahData, note?: string) => void;
  onToggleHifzBookmark?: (ayah: AyahData) => void;
  onJumpToHifzBookmark?: () => void;
  onUpdateBookmarkNote: (globalAyahNumber: number, note: string) => void;
  onToggleReadPage?: (pageNumber: number, pageJuz: number) => void;
  onToggleJuzComplete?: (juzNumber: number) => void;
  onUpdateLastRead: (
    surahNumber: number,
    ayahNumber: number,
    page: number,
    mode: ReaderMode
  ) => void;
}

const SurahOrnamentBanner: React.FC<{
  surahNameAr: string;
  revelationLabel: string;
  ayahCount: number;
  ayahsLabel: string;
  isNightPaper: boolean;
  compact?: boolean;
}> = ({ surahNameAr, revelationLabel, ayahCount, ayahsLabel, isNightPaper, compact }) => (
  <div
    className={`relative rounded-lg border-y-2 border-x px-3 overflow-hidden select-none ${
      compact ? 'py-1 my-0.5' : 'py-2 my-1.5'
    } ${
      isNightPaper
        ? 'border-[#b99345]/75 bg-gradient-to-r from-[#11271a] via-[#1c3d29] to-[#11271a]'
        : 'border-[#9e742a]/80 bg-gradient-to-r from-[#efe0ba] via-[#fbf3dc] to-[#efe0ba]'
    }`}
  >
    {/* Left & Right Illuminated Wings */}
    <svg
      aria-hidden="true"
      className={`absolute inset-y-0 start-0 h-full w-14 sm:w-20 pointer-events-none ${
        isNightPaper ? 'text-[#d8b45c]/45' : 'text-[#9e742a]/45'
      }`}
      viewBox="0 0 80 48"
      preserveAspectRatio="none"
      fill="none"
    >
      <path d="M0 0L24 24L0 48" stroke="currentColor" strokeWidth="1.2" />
      <path d="M12 0L36 24L12 48" stroke="currentColor" strokeWidth="0.9" />
      <circle cx="48" cy="24" r="9" stroke="currentColor" strokeWidth="1" />
      <circle cx="48" cy="24" r="3.5" fill="currentColor" fillOpacity="0.35" />
    </svg>
    <svg
      aria-hidden="true"
      className={`absolute inset-y-0 end-0 h-full w-14 sm:w-20 pointer-events-none scale-x-[-1] ${
        isNightPaper ? 'text-[#d8b45c]/45' : 'text-[#9e742a]/45'
      }`}
      viewBox="0 0 80 48"
      preserveAspectRatio="none"
      fill="none"
    >
      <path d="M0 0L24 24L0 48" stroke="currentColor" strokeWidth="1.2" />
      <path d="M12 0L36 24L12 48" stroke="currentColor" strokeWidth="0.9" />
      <circle cx="48" cy="24" r="9" stroke="currentColor" strokeWidth="1" />
      <circle cx="48" cy="24" r="3.5" fill="currentColor" fillOpacity="0.35" />
    </svg>

    <div className="relative z-10 flex items-center justify-between gap-2 px-4 sm:px-10">
      <span
        className={`hidden sm:inline-block text-[10px] font-amiri px-2 py-0.5 rounded border ${
          isNightPaper
            ? 'border-[#b99345]/40 text-amber-200/80'
            : 'border-[#9e742a]/35 text-[#6b4d1b]'
        }`}
      >
        {revelationLabel}
      </span>

      <p
        className={`font-amiri font-bold mx-auto leading-tight ${
          compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
        } ${isNightPaper ? 'text-[#f3d77f]' : 'text-[#114B36]'}`}
      >
        سُورَةُ {surahNameAr}
      </p>

      <span
        className={`hidden sm:inline-block text-[10px] font-amiri tabular-nums px-2 py-0.5 rounded border ${
          isNightPaper
            ? 'border-[#b99345]/40 text-amber-200/80'
            : 'border-[#9e742a]/35 text-[#6b4d1b]'
        }`}
      >
        {toArabicIndicNumber(ayahCount)} {ayahsLabel}
      </span>
    </div>
  </div>
);

const MushafCornerRosette: React.FC<{
  position: 'tl' | 'tr' | 'bl' | 'br';
  isNightPaper: boolean;
}> = ({ position, isNightPaper }) => {
  const posClass =
    position === 'tl'
      ? 'top-1 left-1'
      : position === 'tr'
      ? 'top-1 right-1 -scale-x-100'
      : position === 'bl'
      ? 'bottom-1 left-1 -scale-y-100'
      : 'bottom-1 right-1 -scale-x-100 -scale-y-100';
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 36"
      fill="none"
      className={`pointer-events-none absolute ${posClass} w-6 h-6 sm:w-8 sm:h-8 ${
        isNightPaper ? 'text-[#e3bd64]/75' : 'text-[#9e742a]/75'
      }`}
    >
      <path
        d="M2 24V7.5C2 4.46 4.46 2 7.5 2H24"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M6 19V9.2C6 7.43 7.43 6 9.2 6H19"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.65"
        strokeLinecap="round"
      />
      <path
        d="M6 6L13 13M10.5 2.5C11 6.5 6.5 11 2.5 10.5"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeOpacity="0.85"
      />
      <circle cx="13.5" cy="13.5" r="2.2" fill="currentColor" fillOpacity="0.55" />
      <circle cx="24" cy="2" r="1.4" fill="currentColor" fillOpacity="0.8" />
      <circle cx="2" cy="24" r="1.4" fill="currentColor" fillOpacity="0.8" />
    </svg>
  );
};

const HizbStarSeal: React.FC<{
  title: string;
  isNightPaper: boolean;
  size?: 'sm' | 'md';
}> = ({ title, isNightPaper, size = 'sm' }) => (
  <span
    title={title}
    aria-label={title}
    className={`inline-flex items-center justify-center align-middle select-none ${
      size === 'md' ? 'w-6 h-6' : 'w-[1.05em] h-[1.05em] mx-0.5'
    } ${isNightPaper ? 'text-[#f3d77f]' : 'text-[#9a6e22]'}`}
  >
    <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
      <rect
        x="4.5"
        y="4.5"
        width="15"
        height="15"
        rx="1.2"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="currentColor"
        fillOpacity="0.1"
      />
      <rect
        x="4.5"
        y="4.5"
        width="15"
        height="15"
        rx="1.2"
        transform="rotate(45 12 12)"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="currentColor"
        fillOpacity="0.08"
      />
      <circle cx="12" cy="12" r="2.4" fill="currentColor" />
    </svg>
  </span>
);

const SajdaSealBadge: React.FC<{ isNightPaper: boolean }> = ({ isNightPaper }) => (
  <span
    title="سجدة التلاوة"
    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 mx-1 rounded-md border font-amiri text-[0.54em] font-bold leading-none align-middle select-none ${
      isNightPaper
        ? 'border-[#e6c268]/65 bg-[#1b3a27]/90 text-[#fae7a5]'
        : 'border-[#9e742a]/60 bg-[#f6e6bc]/90 text-[#6e4b12]'
    }`}
  >
    <span aria-hidden="true">۩</span>
    <span>سَجْدَة</span>
  </span>
);

type MushafLineSlot =
  | { kind: 'surah-banner'; surahNumber: number; showBismillahInline?: boolean }
  | { kind: 'bismillah'; surahNumber: number }
  | { kind: 'words'; tokens: WordToken[]; isShortCentered: boolean }
  | { kind: 'empty' };

function getTajweedColor(ruleStack: string[], isNightPaper: boolean): string | undefined {
  for (let i = ruleStack.length - 1; i >= 0; i--) {
    const cls = ruleStack[i];
    if (cls.startsWith('custom')) continue;
    switch (cls) {
      case 'madda_necessary':
        return isNightPaper ? '#f87171' : '#991b1b';
      case 'madda_obligatory_mottasel':
        return isNightPaper ? '#fb7185' : '#dc2626';
      case 'madda_obligatory_monfasel':
        return isNightPaper ? '#fb923c' : '#ea580c';
      case 'madda_permissible':
        return isNightPaper ? '#fbbf24' : '#d97706';
      case 'madda_normal':
        return isNightPaper ? '#f59e0b' : '#b45309';
      case 'ghunnah':
      case 'idgham_ghunnah':
      case 'idgham_shafawi':
        return isNightPaper ? '#34d399' : '#15803d';
      case 'ikhafa':
      case 'ikhafa_shafawi':
        return isNightPaper ? '#2dd4bf' : '#0f766e';
      case 'iqlab':
        return isNightPaper ? '#38bdf8' : '#0369a1';
      case 'qalaqah':
        return isNightPaper ? '#60a5fa' : '#2563eb';
      case 'ham_wasl':
      case 'laam_shamsiyah':
      case 'slnt':
      case 'idgham_wo_ghunnah':
      case 'idgham_mutajanisayn':
      case 'idgham_mutaqaribayn':
        return isNightPaper ? '#9ca3af' : '#78716c';
      default:
        break;
    }
  }
  return undefined;
}

const MUQATTAAT_TOKENS = new Set([
  'الٓمٓ', 'الٓمٓصٓ', 'الٓمٓر', 'الٓر',
  'كٓهيعٓصٓ', 'طسٓمٓ', 'طسٓ', 'طٰسٓمٓ', 'طٰسٓ', 'طٰهٰ',
  'يسٓ', 'يٰسٓ', 'صٓ', 'قٓ', 'نٓ', 'حمٓ', 'حٰمٓ', 'عٓسٓقٓ',
  'الم', 'المص', 'المر', 'الر', 'كهيعص', 'طسم', 'طس', 'طه', 'يس', 'حم', 'عسق',
]);

const MUQATTAAT_STYLE: React.CSSProperties = {
  fontFamily: 'var(--font-serif-title)',
  fontFeatureSettings: '"liga" 0, "dlig" 0, "calt" 1, "mark" 1, "mkmk" 1',
  fontVariantLigatures: 'no-common-ligatures',
  letterSpacing: '0.02em',
};

function renderTajweedMarkup(markup: string, isNightPaper: boolean): React.ReactNode {
  if (!markup.includes('<rule')) return markup;

  const segments: Array<{ text: string; color: string | undefined }> = [];
  const stack: string[] = [];
  let i = 0;

  while (i < markup.length) {
    if (markup.startsWith('<rule', i)) {
      const closeBracket = markup.indexOf('>', i);
      if (closeBracket !== -1) {
        const tagContent = markup.slice(i, closeBracket + 1);
        const clsMatch = tagContent.match(/class=([a-zA-Z0-9_-]+)/);
        stack.push(clsMatch ? clsMatch[1] : 'custom');
        i = closeBracket + 1;
        continue;
      }
    }

    if (markup.startsWith('</rule>', i)) {
      stack.pop();
      i += 7;
      continue;
    }

    const nextTag = markup.indexOf('<', i);
    const end = nextTag === -1 ? markup.length : nextTag;
    const textSlice = markup.slice(i, end);
    if (textSlice) {
      const color = getTajweedColor(stack, isNightPaper);
      const prev = segments[segments.length - 1];
      if (prev && prev.color === color) {
        prev.text += textSlice;
      } else {
        segments.push({ text: textSlice, color });
      }
    }
    i = end;
    if (i === markup.length) break;
    if (markup[i] === '<' && !markup.startsWith('<rule', i) && !markup.startsWith('</rule>', i)) {
      const gt = markup.indexOf('>', i);
      i = gt === -1 ? i + 1 : gt + 1;
    }
  }

  return segments.map((seg, idx) =>
    seg.color ? (
      <span key={`tj-${idx}`} style={{ color: seg.color }}>
        {seg.text}
      </span>
    ) : (
      <React.Fragment key={`tj-${idx}`}>{seg.text}</React.Fragment>
    )
  );
}

export const SurahReader: React.FC<SurahReaderProps> = ({
  surahNumber,
  targetAyah,
  mode,
  mushafPage,
  lang,
  reciterId,
  playingGlobalAyah,
  isAudioPlaying,
  repeatCount = 1,
  bookmarks,
  khatma,
  hifzBookmark,
  t,
  onOpenIndex,
  onChangeMode,
  onSelectSurah,
  onSelectPage,
  onChangeReciter,
  onSelectRepeatCount,
  onPlayQueue,
  onTogglePlayPause,
  onPauseAyahAudio,
  onToggleBookmark,
  onToggleHifzBookmark,
  onJumpToHifzBookmark,
  onToggleReadPage,
  onToggleJuzComplete,
  onUpdateLastRead,
}) => {
  const [pageData, setPageData] = useState<MushafPageData | null>(null);
  const [prevLastHizbQuarter, setPrevLastHizbQuarter] = useState<number | null>(null);
  const [pageWordsMap, setPageWordsMap] = useState<Record<string, WordToken[]>>({});
  const [wordsReadyPage, setWordsReadyPage] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [paper, setPaper] = useState<MushafPaper>('parchment');
  const [penMode, setPenMode] = useState<PenMode>('ayah');
  const [continuousWordPen, setContinuousWordPen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('quran_pen_continuous') === 'true';
    } catch {
      return false;
    }
  });
  const [isWordPenPlaying, setIsWordPenPlaying] = useState<boolean>(false);
  const [activeWord, setActiveWord] = useState<{
    word: WordToken;
    verseKey: string;
  } | null>(null);
  const [hoveredVerseKey, setHoveredVerseKey] = useState<string | null>(null);

  const wordAudioRef = useRef<HTMLAudioElement | null>(null);
  const wordPlaySeqRef = useRef<number>(0);
  const continuousWordPenRef = useRef<boolean>(continuousWordPen);
  const pendingAutoWordPageRef = useRef<number | null>(null);
  const orderedPageWordsRef = useRef<WordToken[]>([]);
  const mushafPageRef = useRef<number>(mushafPage);
  const surahNumberRef = useRef<number>(surahNumber);
  const targetAyahRef = useRef<number | undefined>(targetAyah);

  mushafPageRef.current = mushafPage;
  surahNumberRef.current = surahNumber;
  targetAyahRef.current = targetAyah;

  const [showTajweed, setShowTajweed] = useState(true);
  const [showBadini, setShowBadini] = useState(true);
  const [showArTafsir, setShowArTafsir] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [cardModalAyah, setCardModalAyah] = useState<AyahData | null>(null);
  const [selectedMushafAyah, setSelectedMushafAyah] = useState<AyahData | null>(null);
  const [fontScale, setFontScale] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('quran_font_scale'));
      return saved >= 16 && saved <= 50 ? saved : 26;
    } catch {
      return 26;
    }
  });
  const [wideMushaf, setWideMushaf] = useState<boolean>(() => {
    try {
      return localStorage.getItem('quran_wide_mushaf') === 'true';
    } catch {
      return false;
    }
  });
  const [pageJump, setPageJump] = useState(String(mushafPage));
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [offlineVersion, setOfflineVersion] = useState(0);

  // Hifz (Memorization) Mode State
  const [hifzMode, setHifzMode] = useState(false);
  const [hifzHideStyle, setHifzHideStyle] = useState<'all' | 'first-word' | 'alternating'>('all');
  const [revealedTokenIds, setRevealedTokenIds] = useState<Set<number>>(() => new Set());
  const [revealedVerseKeys, setRevealedVerseKeys] = useState<Set<string>>(() => new Set());
  const [revealedVerseWordKeys, setRevealedVerseWordKeys] = useState<Set<string>>(() => new Set());

  // Full-Screen, Focus Reading Mode & Mobile Bottom-Sheet Tafsir Drawer
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [mobileTafsirOpen, setMobileTafsirOpen] = useState(false);
  const [quickControlsOpen, setQuickControlsOpen] = useState(false);
  const [pageTurnDir, setPageTurnDir] = useState<'next' | 'prev' | null>(null);
  const [pageTurnSound, setPageTurnSound] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('quran_page_turn_sound');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [touchDragX, setTouchDragX] = useState(0);
  const prevPageNumRef = useRef<number>(mushafPage);
  const pageTurnSoundRef = useRef<boolean>(pageTurnSound);
  const pageSoundCtxRef = useRef<AudioContext | null>(null);
  const mushafTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeAxisLockRef = useRef<'h' | 'v' | null>(null);
  const fullscreenContainerRef = useRef<HTMLDivElement | null>(null);

  const surahMeta = SURAHS.find((s) => s.number === surahNumber) ?? SURAHS[0];

  const playPaperFlipSound = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!pageSoundCtxRef.current || pageSoundCtxRef.current.state === 'closed') {
        pageSoundCtxRef.current = new AudioCtx();
      }
      const ctx = pageSoundCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => null);
      }

      const now = ctx.currentTime;
      const duration = 0.25;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      // Soft pink-weighted parchment rustle
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        const progress = i / bufferSize;
        // Two gentle paper-lift & settle swells
        const lift = Math.sin(Math.min(1, progress * 2.2) * Math.PI);
        const settle = Math.sin(Math.max(0, (progress - 0.35) / 0.65) * Math.PI);
        const env = (0.58 * lift + 0.72 * settle) * Math.pow(1 - progress, 0.75);
        data[i] = (b0 + b1 + b2 + white * 0.14) * 0.42 * env;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(980, now);
      bandpass.frequency.exponentialRampToValueAtTime(2150, now + 0.11);
      bandpass.frequency.exponentialRampToValueAtTime(1150, now + duration);
      bandpass.Q.value = 0.85;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 420;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      source.connect(highpass);
      highpass.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(ctx.destination);

      source.start(now);
      source.stop(now + duration);
    } catch {
      // Ignore Web Audio errors when blocked by autoplay policy
    }
  };

  useEffect(() => {
    pageTurnSoundRef.current = pageTurnSound;
    try {
      localStorage.setItem('quran_page_turn_sound', String(pageTurnSound));
    } catch {
      // ignore
    }
  }, [pageTurnSound]);

  useEffect(() => {
    return () => {
      pageSoundCtxRef.current?.close().catch(() => null);
    };
  }, []);

  useEffect(() => {
    if (mushafPage !== prevPageNumRef.current) {
      setPageTurnDir(mushafPage > prevPageNumRef.current ? 'next' : 'prev');
      if (pageTurnSoundRef.current) {
        playPaperFlipSound();
      }
      prevPageNumRef.current = mushafPage;
    }
  }, [mushafPage]);

  useEffect(() => {
    continuousWordPenRef.current = continuousWordPen;
    try {
      localStorage.setItem('quran_pen_continuous', String(continuousWordPen));
    } catch {
      // ignore
    }
  }, [continuousWordPen]);

  useEffect(() => {
    try {
      localStorage.setItem('quran_font_scale', String(fontScale));
    } catch {
      // ignore
    }
  }, [fontScale]);

  useEffect(() => {
    try {
      localStorage.setItem('quran_wide_mushaf', String(wideMushaf));
    } catch {
      // ignore
    }
  }, [wideMushaf]);

  const stopWordPenAudio = () => {
    wordPlaySeqRef.current += 1;
    if (wordAudioRef.current) {
      wordAudioRef.current.pause();
      wordAudioRef.current.onended = null;
      wordAudioRef.current.onerror = null;
    }
    setIsWordPenPlaying(false);
  };

  const loadContent = async () => {
    setLoading(true);
    setError(false);
    const reqPage = mushafPage;
    try {
      const [rawPageData, wordsMap, prevQuarter] = await Promise.all([
        fetchMushafPage(reqPage),
        fetchMushafPageWords(reqPage).catch(() => ({} as Record<string, WordToken[]>)),
        reqPage > 1
          ? fetchMushafPage(reqPage - 1)
              .then((pg) => pg.ayahs[pg.ayahs.length - 1]?.hizbQuarter ?? null)
              .catch(() => null)
          : Promise.resolve(null),
      ]);

      let data = rawPageData;
      if (data.ayahs.some((a) => !a.textKu || !a.textKu.trim())) {
        const lines = await loadBadiniTafsirLines().catch(() => [] as string[]);
        if (lines.length >= 6236) {
          data = {
            ...data,
            ayahs: data.ayahs.map((a) => ({
              ...a,
              textKu:
                a.textKu && a.textKu.trim()
                  ? a.textKu
                  : getBadiniTafsirForAyah(lines, a.surahNumber, a.numberInSurah, a.number),
            })),
          };
        }
      }

      if (mushafPageRef.current !== reqPage) return;

      setPageData(data);
      setPrevLastHizbQuarter(prevQuarter);
      setPageWordsMap(wordsMap);
      setWordsReadyPage(Object.keys(wordsMap).length > 0 ? reqPage : null);
      setPageJump(String(reqPage));

      if (data.ayahs.length > 0) {
        const tgtAyah = targetAyahRef.current;
        const sNum = surahNumberRef.current;
        const matchedTarget =
          (tgtAyah
            ? data.ayahs.find(
                (a) => a.surahNumber === sNum && a.numberInSurah === tgtAyah
              )
            : undefined) ?? data.ayahs.find((a) => a.surahNumber === sNum);
        const active = matchedTarget ?? data.ayahs[0];
        setSelectedMushafAyah(active);
        onUpdateLastRead(active.surahNumber, active.numberInSurah, reqPage, mode);
      }
    } catch {
      if (mushafPageRef.current === reqPage) {
        setError(true);
      }
    } finally {
      if (mushafPageRef.current === reqPage) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadContent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, mushafPage]);

  // Lazy-enrich cached Mushaf page with Arabic Tafsir (التفسير الميسر) when user selects Arabic Tafsir
  useEffect(() => {
    if (!showArTafsir || !pageData) return;
    if (!pageData.ayahs.some((a) => !a.tafsirAr || !a.tafsirAr.trim())) return;
    let cancelled = false;
    enrichPageWithArabicTafsir(pageData).then((enriched) => {
      if (!cancelled && mushafPageRef.current === enriched.pageNumber) {
        setPageData(enriched);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [showArTafsir, pageData]);

  // Reset per-page Hifz reveals when changing page or hide style
  useEffect(() => {
    setRevealedTokenIds(new Set());
    setRevealedVerseKeys(new Set());
    setRevealedVerseWordKeys(new Set());
  }, [mushafPage, hifzHideStyle]);

  // Pre-fetch next page words & text silently for zero-lag page turning
  useEffect(() => {
    if (mushafPage < 604) {
      fetchMushafPage(mushafPage + 1).catch(() => null);
      fetchMushafPageWords(mushafPage + 1).catch(() => null);
    }
  }, [mushafPage]);

  // Flat ordered list of speakable 'word' tokens across the current Mushaf page
  const orderedPageWords = useMemo(() => {
    if (!pageData || wordsReadyPage !== mushafPage) return [] as WordToken[];
    const list: WordToken[] = [];
    for (const ayah of pageData.ayahs) {
      const key = `${ayah.surahNumber}:${ayah.numberInSurah}`;
      const tokens = pageWordsMap[key] ?? [];
      for (const tok of tokens) {
        if (tok.charType === 'word') list.push(tok);
      }
    }
    return list;
  }, [pageData, pageWordsMap, wordsReadyPage, mushafPage]);

  useEffect(() => {
    orderedPageWordsRef.current = orderedPageWords;
  }, [orderedPageWords]);

  const ayahByKey = useMemo(() => {
    const map = new Map<string, { ayah: AyahData; index: number }>();
    if (pageData) {
      pageData.ayahs.forEach((a, idx) => {
        map.set(`${a.surahNumber}:${a.numberInSurah}`, { ayah: a, index: idx });
      });
    }
    return map;
  }, [pageData]);

  const hizbStartVerseMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!pageData || pageData.ayahs.length === 0) return map;
    pageData.ayahs.forEach((ayah, idx) => {
      if (mushafPage === 1 && idx === 0) return;
      const prevQ =
        idx === 0
          ? prevLastHizbQuarter
          : pageData.ayahs[idx - 1].hizbQuarter;
      if (ayah.hizbQuarter && prevQ !== null && ayah.hizbQuarter !== prevQ) {
        map.set(`${ayah.surahNumber}:${ayah.numberInSurah}`, ayah.hizbQuarter);
      }
    });
    return map;
  }, [pageData, prevLastHizbQuarter, mushafPage]);

  // Sync selected Tafsir panel & smooth scroll as Ayah Reading Pen advances
  useEffect(() => {
    if (playingGlobalAyah && pageData) {
      const found = pageData.ayahs.find((a) => a.number === playingGlobalAyah);
      if (found) {
        setSelectedMushafAyah(found);
        const key = `${found.surahNumber}:${found.numberInSurah}`;
        const selector =
          mode === 'mushaf'
            ? `[data-verse-key="${key}"]`
            : `#ayah-${found.surahNumber}-${found.numberInSurah}`;
        const el = document.querySelector(selector);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    }
  }, [playingGlobalAyah, mode, pageData]);

  // Stop word audio if user switches pen mode away from word-by-word
  useEffect(() => {
    if (penMode !== 'word') {
      stopWordPenAudio();
    }
  }, [penMode]);

  // Clear stale word pen highlight whenever page or selected Surah changes
  useEffect(() => {
    stopWordPenAudio();
    setActiveWord(null);
  }, [mushafPage, surahNumber]);

  useEffect(() => {
    return () => {
      wordPlaySeqRef.current += 1;
      if (wordAudioRef.current) {
        wordAudioRef.current.pause();
        wordAudioRef.current.onended = null;
        wordAudioRef.current.onerror = null;
      }
    };
  }, []);

  // Fullscreen body scroll lock & Escape key support
  useEffect(() => {
    if (!isFullscreen) {
      setQuickControlsOpen(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (quickControlsOpen) {
          setQuickControlsOpen(false);
        } else {
          setIsFullscreen(false);
        }
      } else if (e.key === 'ArrowLeft' && mushafPageRef.current < 604) {
        onSelectPage(mushafPageRef.current + 1);
      } else if (e.key === 'ArrowRight' && mushafPageRef.current > 1) {
        onSelectPage(mushafPageRef.current - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen, quickControlsOpen, onSelectPage]);

  const handleMushafTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    swipeAxisLockRef.current = null;
    setTouchDragX(0);
    mushafTouchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleMushafTouchMove = (e: React.TouchEvent) => {
    if (!mushafTouchStartRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - mushafTouchStartRef.current.x;
    const dy = e.touches[0].clientY - mushafTouchStartRef.current.y;

    if (!swipeAxisLockRef.current && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      swipeAxisLockRef.current = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'h' : 'v';
    }

    if (swipeAxisLockRef.current === 'h') {
      const canTurnRight = dx > 0 && mushafPageRef.current < 604;
      const canTurnLeft = dx < 0 && mushafPageRef.current > 1;
      if (canTurnRight || canTurnLeft) {
        const clamped = Math.max(-64, Math.min(64, dx * 0.45));
        setTouchDragX(clamped);
      }
    }
  };

  const handleMushafTouchEnd = (e: React.TouchEvent) => {
    setTouchDragX(0);
    swipeAxisLockRef.current = null;
    if (!mushafTouchStartRef.current || e.changedTouches.length !== 1) {
      mushafTouchStartRef.current = null;
      return;
    }
    const dx = e.changedTouches[0].clientX - mushafTouchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - mushafTouchStartRef.current.y;
    mushafTouchStartRef.current = null;

    // Require clear horizontal swipe (> 46px and dominant horizontally)
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx > 0 && mushafPageRef.current < 604) {
        onSelectPage(mushafPageRef.current + 1);
        if (isFullscreen) {
          fullscreenContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else if (dx < 0 && mushafPageRef.current > 1) {
        onSelectPage(mushafPageRef.current - 1);
        if (isFullscreen) {
          fullscreenContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    }
  };

  // Scroll to targeted Surah/Ayah and sync Selected Ayah (including Hifz Bookmark jump)
  useEffect(() => {
    if (!loading && pageData && targetAyah) {
      const matched = pageData.ayahs.find(
        (a) => a.surahNumber === surahNumber && a.numberInSurah === targetAyah
      );
      if (matched) {
        setSelectedMushafAyah(matched);
      }
      const selector =
        mode === 'mushaf'
          ? `[data-verse-key="${surahNumber}:${targetAyah}"]`
          : `#ayah-${surahNumber}-${targetAyah}`;
      const el = document.querySelector(selector);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 60);
      }
    }
  }, [loading, mode, pageData, surahNumber, targetAyah]);

  const playWordAt = (word: WordToken) => {
    onPauseAyahAudio();
    const matched = ayahByKey.get(word.verseKey);
    if (matched) {
      setSelectedMushafAyah(matched.ayah);
    }
    setActiveWord({ word, verseKey: word.verseKey });
    setIsWordPenPlaying(true);

    // Smoothly keep the spoken word visible
    const wordEl = document.querySelector(`[data-word-id="${word.id}"]`);
    if (wordEl) {
      wordEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    if (!wordAudioRef.current) {
      wordAudioRef.current = new Audio();
      wordAudioRef.current.preload = 'auto';
    }
    const audio = wordAudioRef.current;
    const playSeq = ++wordPlaySeqRef.current;
    let triedFallback = false;

    const currentList = orderedPageWordsRef.current;
    const curPos = currentList.findIndex((w) => w.id === word.id);
    if (continuousWordPenRef.current && curPos >= 0 && curPos + 1 < currentList.length) {
      const upcoming = currentList[curPos + 1];
      if (upcoming.audioUrl) {
        cacheSingleAudioInBackground(upcoming.audioUrl).catch(() => null);
      }
    }

    const advanceToNextWord = () => {
      if (wordPlaySeqRef.current !== playSeq) return;
      if (!continuousWordPenRef.current) {
        setIsWordPenPlaying(false);
        return;
      }
      const list = orderedPageWordsRef.current;
      const curIdx = list.findIndex((w) => w.id === word.id);
      const curPage = mushafPageRef.current;
      if (curIdx >= 0 && curIdx + 1 < list.length) {
        playWordAt(list[curIdx + 1]);
      } else if (curPage < 604) {
        pendingAutoWordPageRef.current = curPage + 1;
        onSelectPage(curPage + 1);
      } else {
        setIsWordPenPlaying(false);
      }
    };

    const tryFallbackOrAdvance = () => {
      if (wordPlaySeqRef.current !== playSeq) return;
      if (!triedFallback && word.fallbackAudioUrl) {
        triedFallback = true;
        resolvePlayableAudioUrl(word.fallbackAudioUrl).then((fbUrl) => {
          if (wordPlaySeqRef.current !== playSeq) return;
          audio.src = fbUrl;
          audio.currentTime = 0;
          audio.load();
          audio.play().catch((err) => {
            if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
              return;
            }
            advanceToNextWord();
          });
        });
      } else {
        advanceToNextWord();
      }
    };

    if (word.audioUrl) {
      audio.onended = advanceToNextWord;
      audio.onerror = tryFallbackOrAdvance;
      const rawUrl = word.audioUrl;
      resolvePlayableAudioUrl(rawUrl).then((playableUrl) => {
        if (wordPlaySeqRef.current !== playSeq) return;
        audio.src = playableUrl;
        audio.currentTime = 0;
        audio.load();
        audio.play().catch((err) => {
          if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
            return;
          }
          tryFallbackOrAdvance();
        });
      });
    } else {
      advanceToNextWord();
    }
  };

  // Resume Word Pen automatically on the new Mushaf page after auto-turning the page
  useEffect(() => {
    if (
      pendingAutoWordPageRef.current === mushafPage &&
      !loading &&
      penMode === 'word' &&
      orderedPageWords.length > 0
    ) {
      pendingAutoWordPageRef.current = null;
      playWordAt(orderedPageWords[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mushafPage, loading, penMode, orderedPageWords]);

  const handleToggleWordPenPlay = () => {
    if (isWordPenPlaying) {
      stopWordPenAudio();
    } else if (activeWord) {
      const idx = orderedPageWords.findIndex((w) => w.id === activeWord.word.id);
      playWordAt(orderedPageWords[idx >= 0 ? idx : 0]);
    } else if (orderedPageWords.length > 0) {
      const targetKey = selectedMushafAyah
        ? `${selectedMushafAyah.surahNumber}:${selectedMushafAyah.numberInSurah}`
        : null;
      const startWord =
        (targetKey && orderedPageWords.find((w) => w.verseKey === targetKey)) ||
        orderedPageWords.find((w) => w.verseKey.startsWith(`${surahNumber}:`)) ||
        orderedPageWords[0];
      playWordAt(startWord);
    }
  };

  const getPagePlayStartIndex = (list: AyahData[]): number => {
    if (selectedMushafAyah) {
      const selectedIdx = list.findIndex((a) => a.number === selectedMushafAyah.number);
      if (selectedIdx >= 0) return selectedIdx;
    }
    const surahStartIdx = list.findIndex((a) => a.surahNumber === surahNumber);
    return surahStartIdx >= 0 ? surahStartIdx : 0;
  };

  const handleTapMushafAyah = (
    ayah: AyahData,
    idx: number,
    openMobileDrawer = false
  ) => {
    stopWordPenAudio();
    setSelectedMushafAyah(ayah);
    if (penMode === 'ayah' && pageData) {
      if (continuousWordPenRef.current) {
        onPlayQueue(pageData.ayahs, idx, true);
      } else {
        onPlayQueue([ayah], 0, false);
      }
    }
    if (
      (openMobileDrawer || penMode === 'off') &&
      typeof window !== 'undefined' &&
      window.innerWidth < 1024
    ) {
      setMobileTafsirOpen(true);
    }
  };

  const isMushafTokenHidden = (token: WordToken): boolean => {
    if (!hifzMode || token.charType !== 'word') return false;
    if (revealedVerseKeys.has(token.verseKey) || revealedTokenIds.has(token.id)) {
      return false;
    }
    if (hifzHideStyle === 'first-word' && token.position === 1) return false;
    if (hifzHideStyle === 'alternating' && token.position % 2 === 1) return false;
    return true;
  };

  const isVerseWordHidden = (
    ayah: AyahData,
    wordIdx: number
  ): boolean => {
    if (!hifzMode) return false;
    const verseKey = `${ayah.surahNumber}:${ayah.numberInSurah}`;
    if (revealedVerseKeys.has(verseKey)) return false;
    if (revealedVerseWordKeys.has(`${ayah.number}:${wordIdx}`)) return false;
    if (hifzHideStyle === 'first-word' && wordIdx === 0) return false;
    if (hifzHideStyle === 'alternating' && wordIdx % 2 === 0) return false;
    return true;
  };

  const handleToggleRevealAyah = (verseKey: string) => {
    setRevealedVerseKeys((prev) => {
      const next = new Set(prev);
      if (next.has(verseKey)) next.delete(verseKey);
      else next.add(verseKey);
      return next;
    });
  };

  const handleRevealNextPageWord = () => {
    if (orderedPageWords.length > 0) {
      const nextHidden = orderedPageWords.find((tok) => isMushafTokenHidden(tok));
      if (nextHidden) {
        setRevealedTokenIds((prev) => new Set(prev).add(nextHidden.id));
        const el = document.querySelector(`[data-word-id="${nextHidden.id}"]`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }
    if (pageData) {
      for (const ayah of pageData.ayahs) {
        const words = ayah.textAr.trim().split(/\s+/);
        for (let wIdx = 0; wIdx < words.length; wIdx++) {
          if (isVerseWordHidden(ayah, wIdx)) {
            setRevealedVerseWordKeys((prev) =>
              new Set(prev).add(`${ayah.number}:${wIdx}`)
            );
            return;
          }
        }
      }
    }
  };

  const handleResetOrRevealAllPage = () => {
    if (!pageData) return;
    if (orderedPageWords.length > 0) {
      const anyHidden = orderedPageWords.some((tok) => isMushafTokenHidden(tok));
      if (anyHidden) {
        setRevealedTokenIds(new Set(orderedPageWords.map((t) => t.id)));
      } else {
        setRevealedTokenIds(new Set());
        setRevealedVerseKeys(new Set());
      }
      return;
    }
    let anyHidden = false;
    const allWordKeys: string[] = [];
    for (const ayah of pageData.ayahs) {
      const words = ayah.textAr.trim().split(/\s+/);
      words.forEach((_, idx) => {
        allWordKeys.push(`${ayah.number}:${idx}`);
        if (isVerseWordHidden(ayah, idx)) anyHidden = true;
      });
    }
    if (anyHidden) {
      setRevealedVerseWordKeys(new Set(allWordKeys));
    } else {
      setRevealedVerseWordKeys(new Set());
      setRevealedVerseKeys(new Set());
    }
  };

  const handleTapToken = (token: WordToken) => {
    const matched = ayahByKey.get(token.verseKey);
    if (!matched) return;

    if (hifzMode) {
      setSelectedMushafAyah(matched.ayah);
      if (token.charType === 'end') {
        handleToggleRevealAyah(token.verseKey);
        return;
      }
      if (isMushafTokenHidden(token)) {
        setRevealedTokenIds((prev) => new Set(prev).add(token.id));
        return;
      }
    }

    if (penMode === 'word') {
      if (token.charType === 'word') {
        playWordAt(token);
      } else {
        // Clicking Ayah end rosette selects Ayah, plays with Ayah Pen, and opens mobile Tafsir sheet
        stopWordPenAudio();
        setSelectedMushafAyah(matched.ayah);
        if (pageData) {
          if (continuousWordPenRef.current) {
            onPlayQueue(pageData.ayahs, matched.index, true);
          } else {
            onPlayQueue([matched.ayah], 0, false);
          }
        }
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
          setMobileTafsirOpen(true);
        }
      }
    } else if (penMode === 'ayah') {
      handleTapMushafAyah(matched.ayah, matched.index, token.charType === 'end');
    } else {
      // Normal mode: select Ayah for Badini Tafsir and slide up mobile sheet without auto-playing audio
      setSelectedMushafAyah(matched.ayah);
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setMobileTafsirOpen(true);
      }
    }
  };

  // Construct authentic 15-line Madinah Mushaf slots from word line_numbers
  const mushafLines = useMemo(() => {
    if (!pageData || wordsReadyPage !== mushafPage) return null;

    const lineMap = new Map<number, WordToken[]>();
    const surahStartLine = new Map<number, number>();

    for (const ayah of pageData.ayahs) {
      const key = `${ayah.surahNumber}:${ayah.numberInSurah}`;
      const tokens = pageWordsMap[key] ?? [];
      for (const tok of tokens) {
        const ln = Math.min(15, Math.max(1, tok.lineNumber));
        if (!lineMap.has(ln)) lineMap.set(ln, []);
        lineMap.get(ln)!.push(tok);

        if (ayah.numberInSurah === 1 && !surahStartLine.has(ayah.surahNumber)) {
          surahStartLine.set(ayah.surahNumber, ln);
        }
      }
    }

    const totalLines = mushafPage <= 2 ? 8 : 15;
    const slots: MushafLineSlot[] = Array.from({ length: totalLines }, () => ({
      kind: 'empty',
    }));

    // Fill word lines first (merge orphan ayah-end lines onto previous word line)
    for (let ln = 1; ln <= totalLines; ln++) {
      const tokens = lineMap.get(ln);
      if (tokens && tokens.length > 0) {
        const wordCount = tokens.filter((tk) => tk.charType === 'word').length;
        if (wordCount === 0) {
          for (let prevIdx = ln - 2; prevIdx >= 0; prevIdx--) {
            const prevSlot = slots[prevIdx];
            if (prevSlot && prevSlot.kind === 'words') {
              prevSlot.tokens = [...prevSlot.tokens, ...tokens];
              break;
            }
          }
          continue;
        }
        const endsSurah = tokens.some((tk) => {
          if (tk.charType !== 'end') return false;
          const s = SURAHS.find((item) => item.number === tk.surahNumber);
          return s ? tk.ayahNumberInSurah === s.ayahCount : false;
        });
        const isShortCentered = mushafPage <= 2 || (endsSurah && wordCount <= 5);
        slots[ln - 1] = { kind: 'words', tokens, isShortCentered };
      }
    }

    // Place Surah Banners & Bismillah into exact Madinah gap lines
    surahStartLine.forEach((startLine, sNum) => {
      if (sNum === 1) {
        if (startLine >= 2 && slots[0].kind === 'empty') {
          slots[0] = { kind: 'surah-banner', surahNumber: 1 };
        }
        return;
      }

      if (sNum === 9) {
        if (startLine >= 2 && slots[startLine - 2].kind === 'empty') {
          slots[startLine - 2] = { kind: 'surah-banner', surahNumber: 9 };
        }
        return;
      }

      // Standard Surah with Bismillah
      if (
        startLine >= 3 &&
        slots[startLine - 3].kind === 'empty' &&
        slots[startLine - 2].kind === 'empty'
      ) {
        slots[startLine - 3] = { kind: 'surah-banner', surahNumber: sNum };
        slots[startLine - 2] = { kind: 'bismillah', surahNumber: sNum };
      } else if (startLine === 2 && slots[0].kind === 'empty') {
        slots[0] = { kind: 'surah-banner', surahNumber: sNum, showBismillahInline: true };
      }
    });

    return slots;
  }, [pageData, pageWordsMap, wordsReadyPage, mushafPage]);

  const handleCopy = (ayah: AyahData) => {
    const s = SURAHS.find((item) => item.number === ayah.surahNumber);
    const trans = lang === 'en' ? ayah.textEn : ayah.textKu;
    const text = `${ayah.textAr}\n${trans ? `${trans}\n` : ''}— ${s?.nameAr ?? ''} (${ayah.surahNumber}:${ayah.numberInSurah})`;
    navigator.clipboard.writeText(text);
    setCopiedId(ayah.number);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handlePageJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.min(604, Math.max(1, Number(pageJump) || 1));
    onSelectPage(num);
  };

  const activeMushafSurahNum =
    selectedMushafAyah?.surahNumber ?? pageData?.ayahs[0]?.surahNumber ?? surahNumber;
  const pageSurahsDisplay = useMemo(() => {
    if (!pageData || pageData.ayahs.length === 0) return surahMeta.nameAr;
    const names = Array.from(
      new Set(
        pageData.ayahs
          .map((a) => a.surahNameAr?.replace(/^سُورَةُ\s*/u, '').trim())
          .filter(Boolean)
      )
    );
    return names.length > 0 ? names.join(' · ') : surahMeta.nameAr;
  }, [pageData, surahMeta.nameAr]);
  const activeMushafJuz = pageData?.ayahs[0]?.juz ?? surahMeta.startJuz;
  const activeMushafHizbInfo = useMemo(
    () => getHizbQuarterInfo(pageData?.ayahs[0]?.hizbQuarter ?? 1),
    [pageData]
  );
  const isCurrentPageRead = Boolean(khatma?.readPages?.includes(mushafPage));
  const isCurrentJuzCompleted = Boolean(khatma?.completedJuz.includes(activeMushafJuz));
  const readPagesCount = khatma?.readPages?.length ?? 0;
  const completedJuzCount = khatma?.completedJuz.length ?? 0;

  const isCurrentSurahOffline = useMemo(() => {
    void offlineVersion;
    return isSurahAudioDownloaded(activeMushafSurahNum, reciterId);
  }, [activeMushafSurahNum, reciterId, offlineVersion]);
  const isNightPaper = paper === 'night';
  const paperClass =
    paper === 'parchment'
      ? 'mushaf-paper-parchment'
      : paper === 'white'
      ? 'mushaf-paper-white'
      : 'mushaf-paper-night';

  return (
    <div
      ref={fullscreenContainerRef}
      className={
        isFullscreen
          ? `fixed inset-0 z-50 overflow-y-auto overscroll-contain ${
              isNightPaper ? 'bg-[#06110b]' : 'bg-[#17120a]'
            } px-1.5 sm:px-6 pt-2 pb-28 space-y-3`
          : 'max-w-[1460px] mx-auto px-1.5 sm:px-4 lg:px-6 py-3 sm:py-6 pb-28 space-y-4'
      }
    >
      {/* Fullscreen Minimal Floating Header */}
      {isFullscreen && (
        <div className="sticky top-0 z-[52] max-w-4xl mx-auto">
          <div className="rounded-2xl bg-[#0b1b12]/92 backdrop-blur-md border border-[#c8a951]/45 px-2.5 sm:px-4 py-1.5 shadow-xl flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setQuickControlsOpen(false);
                setIsFullscreen(false);
              }}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-bold text-[#f4f1e8] whitespace-nowrap cursor-pointer"
            >
              <X className="w-4 h-4 text-[#efd077]" />
              <span>دەرکەفتن</span>
            </button>

            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                disabled={mushafPage <= 1}
                onClick={() => onSelectPage(mushafPage - 1)}
                aria-label={t.prevPage}
                className="w-9 h-9 rounded-xl border border-[#c8a951]/35 bg-[#102519] text-[#efd077] flex items-center justify-center disabled:opacity-35 cursor-pointer shrink-0"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
              </button>

              <div className="text-center min-w-0 px-1">
                <p className="text-xs sm:text-sm font-bold text-[#efd077] truncate">
                  {pageData?.ayahs[0]?.surahNameAr ?? surahMeta.nameAr}
                </p>
                <p className="text-[11px] text-[#c8d4cc] tabular-nums">
                  {t.pageLabel} {toArabicIndicNumber(mushafPage)} · {t.juzLabel}{' '}
                  {toArabicIndicNumber(activeMushafJuz)}
                </p>
              </div>

              <button
                type="button"
                disabled={mushafPage >= 604}
                onClick={() => onSelectPage(mushafPage + 1)}
                aria-label={t.nextPage}
                className="w-9 h-9 rounded-xl border border-[#c8a951]/35 bg-[#102519] text-[#efd077] flex items-center justify-center disabled:opacity-35 cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setQuickControlsOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl gold-cta text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>کۆنترۆل</span>
            </button>
          </div>
        </div>
      )}

      {/* Compact Single-Row Sanctuary Toolbar + Focus Mode (Puts the Quran Page Above the Fold) */}
      {!isFullscreen && focusMode && (
        <div className="sticky top-16 z-30 max-w-xl mx-auto">
          <div className="emerald-card rounded-2xl px-3 py-2 flex items-center justify-between gap-2 shadow-xl border-[#d7b264]/50">
            <div className="flex items-center gap-2 min-w-0">
              {pageData && pageData.ayahs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    stopWordPenAudio();
                    const list = pageData.ayahs;
                    const isThisPlaying =
                      isAudioPlaying && list.some((a) => a.number === playingGlobalAyah);
                    if (isThisPlaying) onTogglePlayPause();
                    else onPlayQueue(list, getPagePlayStartIndex(list), true);
                  }}
                  aria-label="خواندنا لاپەڕێ"
                  className="w-9 h-9 rounded-xl gold-cta flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {isAudioPlaying &&
                  pageData.ayahs.some((a) => a.number === playingGlobalAyah) ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                </button>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#fae7a5] truncate font-amiri">
                  سُورَةُ {pageSurahsDisplay}
                </p>
                <p className="text-[11px] text-[#c8d4cc] tabular-nums">
                  {t.pageLabel} {toArabicIndicNumber(mushafPage)} · {t.juzLabel}{' '}
                  {toArabicIndicNumber(activeMushafJuz)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {mode === 'mushaf' && selectedMushafAyah && (
                <button
                  type="button"
                  onClick={() => setMobileTafsirOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1 h-9 px-2.5 rounded-xl bg-[#071813] border border-[#d7b264]/35 text-[11px] font-semibold text-[#fae7a5] cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>تەفسیر</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setFocusMode(false)}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#071813] border border-[#d7b264]/45 text-[11px] font-bold text-[#fae7a5] hover:border-[#f2d289] cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>دەرکەفتن ژ تەرکیزێ</span>
              </button>
              <button
                type="button"
                onClick={() => setQuickControlsOpen(true)}
                aria-label="کۆنترۆل"
                className="w-9 h-9 rounded-xl bg-[#133229] border border-[#d7b264]/50 text-[#fae7a5] flex items-center justify-center cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {!isFullscreen && !focusMode && (
        <div className="emerald-card rounded-[18px] p-2.5 sm:p-3 space-y-2">
          {/* Responsive Sanctuary Bar: 2 Clean Lines on Mobile (Zero Overlap), 1 Crisp Row on Desktop */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto sm:flex-1">
              <select
                value={selectedMushafAyah?.surahNumber ?? activeMushafSurahNum}
                onChange={(e) => {
                  const sNum = Number(e.target.value);
                  onSelectSurah(sNum, 1);
                }}
                aria-label={t.surahTab}
                dir="rtl"
                className="min-w-0 flex-1 sm:max-w-[230px] h-10 px-2.5 rounded-xl border border-[#d7b264]/35 bg-[#071813] text-xs font-semibold text-[#faecc1] truncate cursor-pointer focus:border-[#f2d289] focus:outline-none"
              >
                {SURAHS.map((s) => (
                  <option key={s.number} value={s.number}>
                    {toArabicIndicNumber(s.number)}. سورة {s.nameAr}
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-[#071813] border border-[#d7b264]/28 shrink-0 h-10">
                <button
                  type="button"
                  onClick={() => {
                    if (mode !== 'mushaf') onChangeMode('mushaf');
                  }}
                  className={`h-full px-3 text-xs font-semibold rounded-[9px] whitespace-nowrap text-center cursor-pointer transition-colors ${
                    mode === 'mushaf' ? 'gold-cta font-bold' : 'text-[#c8d4cc] hover:text-white'
                  }`}
                >
                  موسحەف
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (mode !== 'verse') onChangeMode('verse');
                  }}
                  className={`h-full px-3 text-xs font-semibold rounded-[9px] whitespace-nowrap text-center cursor-pointer transition-colors ${
                    mode === 'verse' ? 'gold-cta font-bold' : 'text-[#c8d4cc] hover:text-white'
                  }`}
                >
                  ئایەت
                </button>
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-1.5 shrink-0">
              {onOpenIndex && (
                <button
                  type="button"
                  onClick={onOpenIndex}
                  title={t.surahIndexBtn}
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl bg-[#071813] border border-[#d7b264]/35 text-xs font-semibold text-[#fae7a5] hover:border-[#f2d289] whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>فهرەس</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setFocusMode(true)}
                title="شێوازێ تەرکیزێ"
                className="inline-flex items-center justify-center gap-1 h-10 px-3 rounded-xl bg-[#071813] border border-[#d7b264]/32 text-xs font-semibold text-[#fae7a5] hover:border-[#f2d289] whitespace-nowrap cursor-pointer"
              >
                <Focus className="w-3.5 h-3.5 shrink-0" />
                <span>تەرکیز</span>
              </button>

              <button
                type="button"
                onClick={() => setQuickControlsOpen(true)}
                title="کۆنترۆلێن خواندنێ"
                className="inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl bg-[#133229] border border-[#d7b264]/50 text-xs font-bold text-[#fae7a5] hover:border-[#f2d289] whitespace-nowrap cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>کۆنترۆل</span>
              </button>
            </div>
          </div>

          {/* Reading Pen Bar + Font Zoom (-A/+A) + Play + Mobile Quick Actions (Zero Overlap) */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 pt-2 border-t border-[#d7b264]/18">
            <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 w-full lg:w-auto">
              {/* Direct Reading Pen Switcher (Word / Ayah / Off) */}
              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-[#071813] border border-[#d7b264]/35 h-9 flex-1 sm:flex-initial min-w-[215px]">
                <span
                  className="inline-flex items-center gap-1 px-2 text-[11px] font-bold text-[#f2d289] shrink-0"
                  title="قەلەمێ خواندنێ"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>قەلەم</span>
                </span>
                {(
                  [
                    { id: 'word', label: 'پەیڤ' },
                    { id: 'ayah', label: 'ئایەت' },
                    { id: 'off', label: 'ئاسایی' },
                  ] as const
                ).map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPenMode(pm.id)}
                    className={`flex-1 sm:flex-initial h-full px-2.5 rounded-[8px] text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      penMode === pm.id ? 'gold-cta font-bold' : 'text-[#cbd6cf] hover:text-white'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>

              {/* Direct Font Size Zoom (-A / +A) */}
              <div
                className="inline-flex items-center h-9 rounded-xl bg-[#071813] border border-[#d7b264]/35 overflow-hidden shrink-0"
                role="group"
                aria-label="قەبارەی خەتی"
              >
                <button
                  type="button"
                  onClick={() => setFontScale((s) => Math.max(16, s - 2))}
                  disabled={fontScale <= 16}
                  title="بچویککرنا خەتی"
                  aria-label="بچویککرنا خەتی"
                  className="h-full px-2.5 text-xs font-bold text-[#fae7a5] hover:bg-white/10 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  -A
                </button>
                <span className="px-2 text-[11px] font-bold text-[#f2d289] tabular-nums border-x border-[#d7b264]/20">
                  {toArabicIndicNumber(fontScale)}
                </span>
                <button
                  type="button"
                  onClick={() => setFontScale((s) => Math.min(50, s + 2))}
                  disabled={fontScale >= 50}
                  title="مەزنکرنا خەتی"
                  aria-label="مەزنکرنا خەتی"
                  className="h-full px-2.5 text-xs font-bold text-[#fae7a5] hover:bg-white/10 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  +A
                </button>
              </div>

              {pageData && pageData.ayahs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    stopWordPenAudio();
                    const list = pageData.ayahs;
                    const isThisPlaying =
                      isAudioPlaying && list.some((a) => a.number === playingGlobalAyah);
                    if (isThisPlaying) onTogglePlayPause();
                    else onPlayQueue(list, getPagePlayStartIndex(list), true);
                  }}
                  title="خواندنا لاپەڕێ"
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl gold-cta text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
                >
                  {isAudioPlaying &&
                  pageData.ayahs.some((a) => a.number === playingGlobalAyah) ? (
                    <>
                      <Pause className="w-3.5 h-3.5 shrink-0" />
                      <span>ڕاوەستان</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 shrink-0" />
                      <span>خواندن</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 sm:flex lg:hidden items-center gap-1.5 w-full lg:w-auto shrink-0">
              {onOpenIndex && (
                <button
                  type="button"
                  onClick={onOpenIndex}
                  title={t.surahIndexBtn}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-xl bg-[#071813] border border-[#d7b264]/35 text-xs font-semibold text-[#fae7a5] hover:border-[#f2d289] whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>فهرەس</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setFocusMode(true)}
                title="شێوازێ تەرکیزێ"
                className="inline-flex items-center justify-center gap-1 h-9 px-2.5 rounded-xl bg-[#071813] border border-[#d7b264]/32 text-xs font-semibold text-[#fae7a5] hover:border-[#f2d289] whitespace-nowrap cursor-pointer"
              >
                <Focus className="w-3.5 h-3.5 shrink-0" />
                <span>تەرکیز</span>
              </button>

              <button
                type="button"
                onClick={() => setQuickControlsOpen(true)}
                title="کۆنترۆلێن خواندنێ"
                className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-xl bg-[#133229] border border-[#d7b264]/50 text-xs font-bold text-[#fae7a5] hover:border-[#f2d289] whitespace-nowrap cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>کۆنترۆل</span>
              </button>
            </div>
          </div>

          {/* Slim Contextual Strip (Only shown when Hifz bookmark or Word-Pen audio is active) */}
          {(hifzBookmark || (penMode === 'word' && activeWord)) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#d7b264]/15 text-[11px]">
              {hifzBookmark ? (
                <div className="flex items-center gap-2 text-[#e4ece7] min-w-0">
                  <Flag className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">
                    حفظ:{' '}
                    <strong className="text-[#fae7a5]">
                      {hifzBookmark.surahNameAr} ({toArabicIndicNumber(hifzBookmark.ayahNumberInSurah)})
                    </strong>
                  </span>
                  {onJumpToHifzBookmark && (
                    <button
                      type="button"
                      onClick={onJumpToHifzBookmark}
                      className="px-2 py-0.5 rounded-md gold-cta font-bold cursor-pointer shrink-0"
                    >
                      بچە سەر
                    </button>
                  )}
                </div>
              ) : (
                <span />
              )}

              {penMode === 'word' && activeWord && (
                <div className="flex items-center gap-2 px-2.5 py-0.5 rounded-lg bg-[#071813] border border-[#d7b264]/35">
                  <Volume2 className="w-3 h-3 text-[#f2d289]" />
                  <span className="font-quran text-base text-[#fae7a5]">
                    {activeWord.word.textUthmani}
                  </span>
                  {activeWord.word.transliteration && (
                    <span className="text-[#b7afa2]" dir="ltr">
                      ({activeWord.word.transliteration})
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Hifz (Memorization) Control Bar */}
      {hifzMode && (
        <div className="rounded-2xl bg-[#102519] border border-[#e4ba5a]/50 px-4 py-3 space-y-2.5 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#efd077]">
              <EyeOff className="w-4 h-4 shrink-0" />
              <span>بەشێ ژبەرکرنا قورئانێ (حفظ) · ل سەر پەیڤ یان ئایەتا ڤەشارتی بدە بۆ ئاشکراکرنێ</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleRevealNextPageWord}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl gold-cta text-[11px] font-bold cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>پەیڤا دویڤدا ئاشکرا بکە</span>
              </button>

              <button
                type="button"
                onClick={handleResetOrRevealAllPage}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#09160e] border border-[#c8a951]/40 text-[11px] font-semibold text-[#f4f1e8] hover:border-[#efd077] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#efd077]" />
                <span>ئاشکراکرن / ڤەشارتنا لاپەڕێ</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#c8a951]/20">
            {/* Masking style presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#b9c5bd] font-medium">شێوازێ ڤەشارتنێ:</span>
              {(
                [
                  { id: 'all', label: 'ڤەشارتنا تەمام' },
                  { id: 'first-word', label: 'پەیڤا ئێکێ دیار بیت' },
                  { id: 'alternating', label: 'پەیڤەکا بەرزە' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setHifzHideStyle(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                    hifzHideStyle === opt.id
                      ? 'gold-cta'
                      : 'bg-[#09160e] border border-[#c8a951]/25 text-[#cbd6cf] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Direct Ayah Audio Repeat selector */}
            {onSelectRepeatCount && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] text-[#b9c5bd] font-medium">
                  <Repeat className="w-3 h-3 text-[#efd077]" />
                  <span>دووبارەکرنا ئایەتێ:</span>
                </span>
                {[
                  { value: 1, label: '١×' },
                  { value: 3, label: '٣×' },
                  { value: 5, label: '٥×' },
                  { value: 10, label: '١٠×' },
                  { value: 999, label: '∞' },
                ].map((rOpt) => (
                  <button
                    key={rOpt.value}
                    type="button"
                    onClick={() => onSelectRepeatCount(rOpt.value)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums cursor-pointer transition-colors ${
                      repeatCount === rOpt.value
                        ? 'gold-cta'
                        : 'bg-[#09160e] border border-[#c8a951]/25 text-[#cbd6cf] hover:text-white'
                    }`}
                  >
                    {rOpt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Loading / Error */}
      {loading && (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#efd077] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#c8d4cc]">{t.loadingSurah}</p>
        </div>
      )}

      {error && !loading && (
        <div className="emerald-card p-8 rounded-2xl text-center space-y-4">
          <p className="text-sm text-[#e8e4d8]">{t.errorLoading}</p>
          <button
            type="button"
            onClick={loadContent}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full gold-cta text-sm font-bold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t.retry}</span>
          </button>
        </div>
      )}

      {/* AUTHENTIC PRINTED MADINAH MUSHAF PAGE (15-LINE LAYOUT + ILLUMINATED FRAME) */}
      {!loading && !error && mode === 'mushaf' && pageData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
          {/* Printed Mushaf Book Leaf */}
          <div
            onTouchStart={handleMushafTouchStart}
            onTouchMove={handleMushafTouchMove}
            onTouchEnd={handleMushafTouchEnd}
            onTouchCancel={handleMushafTouchEnd}
            className={`touch-pan-y ${
              isFullscreen || wideMushaf
                ? 'lg:col-span-12 max-w-5xl mx-auto w-full'
                : 'lg:col-span-8 xl:col-span-9'
            } ${paperClass} rounded-2xl p-1.5 sm:p-4 border-2 ${
              isNightPaper ? 'border-[#b99345]/70' : 'border-[#b38939]/80'
            }`}
          >
            {/* Outer Running Header (above inner border, like printed Qurans) */}
            <div
              className={`flex items-center justify-between gap-2 px-2 sm:px-4 pb-2 font-amiri text-xs sm:text-sm tabular-nums ${
                isNightPaper ? 'text-[#f3d77f]' : 'text-[#6c4f1d]'
              }`}
            >
              <span className="font-bold truncate">
                {t.juzLabel} {toArabicIndicNumber(activeMushafJuz)} · {activeMushafHizbInfo.shortLabelAr}
              </span>

              <span className="inline-flex items-center gap-1.5 text-[11px] opacity-90 shrink-0">
                <HizbStarSeal title={activeMushafHizbInfo.labelAr} isNightPaper={isNightPaper} />
                <span className="font-bold text-sm sm:text-base">
                  سُورَةُ {pageSurahsDisplay}
                </span>
                <HizbStarSeal title={activeMushafHizbInfo.labelAr} isNightPaper={isNightPaper} />
              </span>

              <span className="font-bold shrink-0">
                {t.pageLabel} {toArabicIndicNumber(pageData.pageNumber)}
              </span>
            </div>

            {/* Double Illuminated Inner Mushaf Frame with Smooth 3D Page-Turn + Drag-Tilt Physics */}
            <div
              key={pageData.pageNumber}
              style={
                touchDragX !== 0
                  ? {
                      transform: `perspective(1400px) translateX(${(touchDragX * 0.36).toFixed(
                        1
                      )}px) rotateY(${(-touchDragX * 0.16).toFixed(2)}deg)`,
                      transformOrigin: touchDragX > 0 ? 'right center' : 'left center',
                      transition: 'none',
                    }
                  : undefined
              }
              className={`relative rounded-xl border-2 p-1 sm:p-2.5 ${
                isNightPaper ? 'border-[#b99345]/70' : 'border-[#9e742a]/80'
              } ${
                touchDragX === 0 && pageTurnDir === 'next'
                  ? 'mushaf-page-enter-next'
                  : touchDragX === 0 && pageTurnDir === 'prev'
                  ? 'mushaf-page-enter-prev'
                  : ''
              }`}
            >
              {/* Inner hairline border with subtle corner filigree */}
              <div
                className={`relative rounded-lg border px-2.5 py-4 sm:px-7 sm:py-6 overflow-hidden ${
                  isNightPaper
                    ? 'border-[#b99345]/40 bg-[#0a1710]/30'
                    : 'border-[#b38939]/45 bg-[#fffdf6]/55'
                }`}
              >
                <div className="opacity-65">
                  <MushafCornerRosette position="tl" isNightPaper={isNightPaper} />
                  <MushafCornerRosette position="tr" isNightPaper={isNightPaper} />
                  <MushafCornerRosette position="bl" isNightPaper={isNightPaper} />
                  <MushafCornerRosette position="br" isNightPaper={isNightPaper} />
                </div>

                {/* 15-LINE PRINTED MUSHAF BODY */}
                {mushafLines ? (
                  <div
                    dir="rtl"
                    style={{
                      fontSize: `clamp(${Math.max(
                        12,
                        Math.round(fontScale * 0.56)
                      )}px, ${((fontScale / 24) * 4.75).toFixed(2)}vw, ${fontScale}px)`,
                    }}
                    className={`relative z-[1] font-quran ${
                      pageData.pageNumber <= 2
                        ? 'my-1 sm:my-2 mx-auto max-w-2xl px-1 sm:px-6 py-2 sm:py-4 space-y-2'
                        : 'space-y-1 sm:space-y-1.5'
                    }`}
                  >
                    {mushafLines.map((slot, lineIdx) => {
                      if (slot.kind === 'surah-banner') {
                        const sMeta = SURAHS.find((s) => s.number === slot.surahNumber);
                        const firstOfSurah = ayahByKey.get(`${slot.surahNumber}:1`);
                        return (
                          <div
                            key={`line-banner-${lineIdx}`}
                            className="py-0.5 cursor-pointer"
                            onClick={() => {
                              if (firstOfSurah) {
                                handleTapMushafAyah(firstOfSurah.ayah, firstOfSurah.index);
                              } else {
                                onSelectSurah(slot.surahNumber, 1);
                              }
                            }}
                          >
                            <SurahOrnamentBanner
                              compact
                              surahNameAr={sMeta?.nameAr ?? ''}
                              revelationLabel={
                                sMeta?.revelationType === 'Meccan' ? t.meccan : t.medinan
                              }
                              ayahCount={sMeta?.ayahCount ?? 0}
                              ayahsLabel={t.ayahsLabel}
                              isNightPaper={isNightPaper}
                            />
                            {slot.showBismillahInline && (
                              <p
                                className={`font-quran text-[0.92em] text-center leading-tight select-none py-0.5 ${
                                  isNightPaper ? 'text-emerald-300' : 'text-[#114B36]'
                                }`}
                              >
                                {t.bismillah}
                              </p>
                            )}
                          </div>
                        );
                      }

                      if (slot.kind === 'bismillah') {
                        return (
                          <div
                            key={`line-bismillah-${lineIdx}`}
                            className="flex items-center justify-center min-h-[2.1em]"
                          >
                            <p
                              className={`font-quran text-[0.92em] text-center leading-tight select-none ${
                                isNightPaper ? 'text-emerald-300' : 'text-[#114B36]'
                              }`}
                            >
                              {t.bismillah}
                            </p>
                          </div>
                        );
                      }

                      if (slot.kind === 'empty') {
                        return (
                          <div key={`line-empty-${lineIdx}`} className="h-[0.75em]" />
                        );
                      }

                      // Word Line (authentic justified Madinah Mushaf line)
                      const isSajdaLine = slot.tokens.some(
                        (tk) =>
                          tk.charType === 'end' &&
                          Boolean(ayahByKey.get(tk.verseKey)?.ayah.sajda)
                      );
                      const lineHizbToken = slot.tokens.find(
                        (tk) =>
                          tk.charType === 'word' &&
                          tk.position === 1 &&
                          hizbStartVerseMap.has(tk.verseKey)
                      );
                      const lineHizbInfo = lineHizbToken
                        ? getHizbQuarterInfo(hizbStartVerseMap.get(lineHizbToken.verseKey)!)
                        : null;

                      return (
                        <div
                          key={`line-words-${lineIdx}`}
                          className="relative group/line"
                        >
                          {lineHizbInfo && (
                            <span
                              className="hidden sm:flex items-center justify-center absolute -start-6 top-1/2 -translate-y-1/2"
                            >
                              <HizbStarSeal
                                title={lineHizbInfo.labelAr}
                                isNightPaper={isNightPaper}
                                size="md"
                              />
                            </span>
                          )}

                          {isSajdaLine && (
                            <span
                              title="سجدة التلاوة"
                              className={`hidden sm:flex items-center justify-center absolute -end-6 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border text-xs select-none ${
                                isNightPaper
                                  ? 'border-[#e6c268]/65 bg-[#193826] text-[#f3d77f]'
                                  : 'border-[#9e742a]/60 bg-[#f6e6bc] text-[#7c5615]'
                              }`}
                            >
                              ۩
                            </span>
                          )}

                          <p
                            className={`leading-[2.12] sm:leading-[2.25] ${
                              slot.isShortCentered
                                ? 'text-center'
                                : 'mushaf-line-justify'
                            }`}
                          >
                            {slot.tokens.map((token, tIdx) => {
                              const verseMatch = ayahByKey.get(token.verseKey);
                              const ayahObj = verseMatch?.ayah;
                              const isAyahPlaying =
                                ayahObj && playingGlobalAyah === ayahObj.number;
                              const isAyahSelected =
                                ayahObj && selectedMushafAyah?.number === ayahObj.number;
                              const isAyahHifzMarked = Boolean(
                                hifzBookmark && ayahObj && hifzBookmark.globalAyahNumber === ayahObj.number
                              );
                              const isWordActive =
                                activeWord?.word.id === token.id &&
                                activeWord.verseKey === token.verseKey;
                              const isHovered = hoveredVerseKey === token.verseKey;
                              const hizbStartQuarter =
                                token.charType === 'word' && token.position === 1
                                  ? hizbStartVerseMap.get(token.verseKey)
                                  : undefined;
                              const inlineHizbInfo = hizbStartQuarter
                                ? getHizbQuarterInfo(hizbStartQuarter)
                                : null;

                              if (token.charType === 'end') {
                                return (
                                  <React.Fragment key={`${token.id}-${tIdx}`}>
                                    <span
                                      role="button"
                                      tabIndex={0}
                                      data-verse-key={token.verseKey}
                                      title={isAyahHifzMarked ? 'نیشانا حفظێ' : undefined}
                                      onClick={() => handleTapToken(token)}
                                      onMouseEnter={() => setHoveredVerseKey(token.verseKey)}
                                      onMouseLeave={() => setHoveredVerseKey(null)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          handleTapToken(token);
                                        }
                                      }}
                                      className={`font-amiri text-[0.76em] cursor-pointer select-none px-1 rounded-md transition-colors inline ${
                                        isAyahHifzMarked
                                          ? isNightPaper
                                            ? 'bg-emerald-500/35 text-emerald-200 ring-1 ring-emerald-400/70 font-bold'
                                            : 'bg-emerald-600/20 text-[#0f5132] ring-1 ring-emerald-600/60 font-bold'
                                          : isAyahPlaying
                                          ? isNightPaper
                                            ? 'text-[#f3d77f] bg-emerald-500/30'
                                            : 'text-[#114B36] bg-[#e4ba5a]/45 font-bold'
                                          : isAyahSelected
                                          ? isNightPaper
                                            ? 'text-[#fae7a5] bg-[#e4ba5a]/20 ring-1 ring-[#e4ba5a]/45'
                                            : 'text-[#6e4b12] bg-[#e4ba5a]/25 ring-1 ring-[#9e742a]/45 font-bold'
                                          : isNightPaper
                                          ? 'text-amber-300'
                                          : 'text-[#8c631d]'
                                      }`}
                                    >
                                      {isAyahHifzMarked ? '⚑ ' : ''}﴿{token.textUthmani}﴾
                                    </span>
                                    {Boolean(ayahObj?.sajda) && (
                                      <SajdaSealBadge isNightPaper={isNightPaper} />
                                    )}
                                    {tIdx < slot.tokens.length - 1 ? ' ' : ''}
                                  </React.Fragment>
                                );
                              }

                              const isHiddenWord = isMushafTokenHidden(token);

                              return (
                                <React.Fragment key={`${token.id}-${tIdx}`}>
                                  {inlineHizbInfo && (
                                    <HizbStarSeal
                                      title={inlineHizbInfo.labelAr}
                                      isNightPaper={isNightPaper}
                                    />
                                  )}
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    data-word-id={token.id}
                                    data-verse-key={token.verseKey}
                                    onClick={() => handleTapToken(token)}
                                    onMouseEnter={() => setHoveredVerseKey(token.verseKey)}
                                    onMouseLeave={() => setHoveredVerseKey(null)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        handleTapToken(token);
                                      }
                                    }}
                                    style={
                                      MUQATTAAT_TOKENS.has(token.textUthmani)
                                        ? MUQATTAAT_STYLE
                                        : undefined
                                    }
                                    className={`cursor-pointer rounded transition-colors inline ${
                                      isHiddenWord
                                        ? isNightPaper
                                          ? 'bg-[#173a26]/80 border-b-2 border-dashed border-[#e4ba5a]/55 px-0.5 select-none'
                                          : 'bg-[#e7d4a5]/65 border-b-2 border-dashed border-[#9e742a]/65 px-0.5 select-none'
                                        : isWordActive
                                        ? 'bg-[#e4ba5a] text-[#1a1306] shadow-sm px-0.5'
                                        : isAyahPlaying
                                        ? isNightPaper
                                          ? 'bg-emerald-500/25 text-white underline decoration-[#e4ba5a] decoration-2 underline-offset-8'
                                          : 'bg-[#e4ba5a]/35 text-[#12261b] underline decoration-[#9E742A] decoration-2 underline-offset-8'
                                        : isAyahHifzMarked
                                        ? isNightPaper
                                          ? 'bg-emerald-500/20 border-b border-emerald-400/50'
                                          : 'bg-emerald-600/12 border-b border-emerald-700/40'
                                        : isHovered
                                        ? isNightPaper
                                          ? 'bg-white/10'
                                          : 'bg-[#e4ba5a]/15'
                                        : ''
                                    }`}
                                  >
                                    <span className={isHiddenWord ? 'opacity-0' : undefined}>
                                      {showTajweed && token.textTajweed
                                        ? renderTajweedMarkup(token.textTajweed, isNightPaper)
                                        : token.textUthmani}
                                    </span>
                                  </span>
                                  {tIdx < slot.tokens.length - 1 ? ' ' : ''}
                                </React.Fragment>
                              );
                            })}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Fallback flowing layout only if word-line data unavailable */
                  <div
                    dir="rtl"
                    style={{ fontSize: `${fontScale}px` }}
                    className={`relative z-[1] font-quran leading-[2.4] ${
                      pageData.pageNumber <= 2 ? 'text-center py-4' : 'text-justify'
                    }`}
                  >
                    {pageData.ayahs.map((ayah, idx) => {
                      const isNewSurahStart = ayah.numberInSurah === 1;
                      const sMeta = SURAHS.find((s) => s.number === ayah.surahNumber);
                      const isSelected = selectedMushafAyah?.number === ayah.number;
                      const isPlaying = playingGlobalAyah === ayah.number;
                      const isHifzMarked = Boolean(
                        hifzBookmark && hifzBookmark.globalAyahNumber === ayah.number
                      );
                      const ayahHizbStart = hizbStartVerseMap.get(`${ayah.surahNumber}:${ayah.numberInSurah}`);
                      const ayahHizbInfo = ayahHizbStart ? getHizbQuarterInfo(ayahHizbStart) : null;

                      return (
                        <React.Fragment key={ayah.number}>
                          {isNewSurahStart && (
                            <div className="block w-full text-center">
                              <SurahOrnamentBanner
                                surahNameAr={sMeta?.nameAr ?? ayah.surahNameAr ?? ''}
                                revelationLabel={
                                  sMeta?.revelationType === 'Meccan' ? t.meccan : t.medinan
                                }
                                ayahCount={sMeta?.ayahCount ?? 0}
                                ayahsLabel={t.ayahsLabel}
                                isNightPaper={isNightPaper}
                              />
                              {ayah.surahNumber !== 1 && ayah.surahNumber !== 9 && (
                                <p
                                  className={`font-quran text-[0.92em] text-center my-2 select-none ${
                                    isNightPaper ? 'text-emerald-300' : 'text-[#114B36]'
                                  }`}
                                >
                                  {t.bismillah}
                                </p>
                              )}
                            </div>
                          )}

                          {ayahHizbInfo && (
                            <HizbStarSeal
                              title={ayahHizbInfo.labelAr}
                              isNightPaper={isNightPaper}
                            />
                          )}

                          <span
                            role="button"
                            tabIndex={0}
                            data-verse-key={`${ayah.surahNumber}:${ayah.numberInSurah}`}
                            onClick={() => {
                              if (hifzMode) {
                                handleToggleRevealAyah(`${ayah.surahNumber}:${ayah.numberInSurah}`);
                                setSelectedMushafAyah(ayah);
                              } else {
                                handleTapMushafAyah(ayah, idx, true);
                              }
                            }}
                            className={`cursor-pointer rounded-md px-1 transition-colors inline ${
                              isPlaying
                                ? 'bg-emerald-600/20'
                                : isHifzMarked
                                ? 'bg-emerald-600/15 ring-1 ring-emerald-500/40'
                                : isSelected
                                ? 'bg-[#e4ba5a]/25'
                                : 'hover:bg-[#e4ba5a]/15'
                            }`}
                          >
                            {hifzMode ? (
                              ayah.textAr.trim().split(/\s+/).map((w, wIdx) => {
                                const hidden = isVerseWordHidden(ayah, wIdx);
                                return (
                                  <React.Fragment key={wIdx}>
                                    <span
                                      onClick={(e) => {
                                        if (hidden) {
                                          e.stopPropagation();
                                          setRevealedVerseWordKeys((prev) =>
                                            new Set(prev).add(`${ayah.number}:${wIdx}`)
                                          );
                                        }
                                      }}
                                      className={
                                        hidden
                                          ? isNightPaper
                                            ? 'inline rounded px-0.5 bg-[#173a26]/80 border-b-2 border-dashed border-[#e4ba5a]/55 select-none'
                                            : 'inline rounded px-0.5 bg-[#e7d4a5]/65 border-b-2 border-dashed border-[#9e742a]/65 select-none'
                                          : undefined
                                      }
                                    >
                                      <span className={hidden ? 'opacity-0' : undefined}>{w}</span>
                                    </span>{' '}
                                  </React.Fragment>
                                );
                              })
                            ) : (
                              `${ayah.textAr} `
                            )}
                            <span
                              className={`font-amiri text-[0.82em] select-none ${
                                isHifzMarked
                                  ? isNightPaper
                                    ? 'text-emerald-300 font-bold'
                                    : 'text-emerald-800 font-bold'
                                  : isNightPaper
                                  ? 'text-amber-400'
                                  : 'text-[#9E742A]'
                              }`}
                            >
                              {isHifzMarked ? '⚑ ' : ''}﴿{toArabicIndicNumber(ayah.numberInSurah)}﴾
                            </span>
                            {Boolean(ayah.sajda) && (
                              <SajdaSealBadge isNightPaper={isNightPaper} />
                            )}{' '}
                          </span>
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}

                {/* Bottom Centered Ornate Page Plaque overlapping bottom frame */}
                <div className="flex justify-center mt-5 -mb-7 sm:-mb-9 relative z-10">
                  <div
                    className={`px-6 py-1 rounded-full border-2 font-amiri text-sm sm:text-base font-bold tabular-nums shadow-sm ${
                      isNightPaper
                        ? 'bg-[#10251a] border-[#b99345] text-[#f3d77f]'
                        : 'bg-[#fbf2dc] border-[#9e742a] text-[#5e4213]'
                    }`}
                  >
                    {toArabicIndicNumber(pageData.pageNumber)}
                  </div>
                </div>
              </div>
            </div>

            {/* Compact Tajweed Color Legend inside Mushaf Sheet */}
            {showTajweed && (
              <div
                className={`mt-5 px-3 py-2 rounded-xl border text-[11px] flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 ${
                  isNightPaper
                    ? 'border-[#b99345]/30 bg-[#08130d]/70 text-[#d8dfd9]'
                    : 'border-[#c8ac71]/55 bg-[#fbf4e1]/75 text-[#3d2e14]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isNightPaper ? '#f87171' : '#dc2626' }}
                  />
                  <span>مەددێ لازم و واجب</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isNightPaper ? '#fbbf24' : '#d97706' }}
                  />
                  <span>مەددێ عارض و طبیعی</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isNightPaper ? '#34d399' : '#15803d' }}
                  />
                  <span>غوننە و ئیدغام</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isNightPaper ? '#2dd4bf' : '#0f766e' }}
                  />
                  <span>ئخفا و ئقلاب</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isNightPaper ? '#60a5fa' : '#2563eb' }}
                  />
                  <span>قەلقەلە</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isNightPaper ? '#9ca3af' : '#78716c' }}
                  />
                  <span>بێدەنگ / نەخوێندراو</span>
                </span>
              </div>
            )}

            {/* Direct Mushaf Khatma Tracking Strip (Page + Juz Check-off) */}
            {onToggleReadPage && (
              <div
                className={`mt-5 px-3 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2.5 ${
                  isNightPaper
                    ? 'border-[#b99345]/35 bg-[#09170f]/80 text-[#e4ece7]'
                    : 'border-[#c8ac71]/60 bg-[#fbf4e1]/80 text-[#3d2e14]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleReadPage(mushafPage, activeMushafJuz)}
                    className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      isCurrentPageRead
                        ? 'bg-emerald-700 text-white border border-emerald-500/60'
                        : isNightPaper
                        ? 'bg-[#153122] border border-[#c8a951]/45 text-[#efd077] hover:bg-[#1d422e]'
                        : 'bg-[#fffaf0] border border-[#9e742a]/60 text-[#4e3710] hover:bg-[#f5e7c2]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {isCurrentPageRead ? 'لاپەڕە هاتە تۆمارکرن' : 'ئەڤ لاپەڕە هاتە خواندن'}
                    </span>
                  </button>

                  {onToggleJuzComplete && (
                    <button
                      type="button"
                      onClick={() => onToggleJuzComplete(activeMushafJuz)}
                      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        isCurrentJuzCompleted
                          ? 'gold-cta'
                          : isNightPaper
                          ? 'bg-[#0b1b12] border border-[#c8a951]/30 text-[#cbd6cf] hover:text-white'
                          : 'bg-[#fffdf7] border border-[#b38939]/45 text-[#5e4213] hover:bg-[#f5e7c2]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isCurrentJuzCompleted
                          ? `جوزئێ ${toArabicIndicNumber(activeMushafJuz)} تەمام بوو`
                          : `تەمامکرنا جوزئێ ${toArabicIndicNumber(activeMushafJuz)}`}
                      </span>
                    </button>
                  )}
                </div>

                <div
                  className={`text-xs font-medium tabular-nums ${
                    isNightPaper ? 'text-[#c8d4cc]' : 'text-[#6c4f1d]'
                  }`}
                >
                  <span>{toArabicIndicNumber(readPagesCount)} / ٦٠٤ لاپەڕە</span>
                  <span aria-hidden="true"> · </span>
                  <span>{toArabicIndicNumber(completedJuzCount)} / ٣٠ جوزئـ</span>
                </div>
              </div>
            )}

            {/* Compact Decorated Mushaf Page Navigation Dock */}
            <div className="pt-4 pb-1 flex justify-center">
              <div
                className={`inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-2.5 py-2 rounded-2xl border-2 shadow-lg transition-all ${
                  isNightPaper
                    ? 'bg-gradient-to-b from-[#132b1d] to-[#0a1910] border-[#c8a951]/65 shadow-[0_6px_22px_rgba(0,0,0,0.45)]'
                    : 'bg-gradient-to-b from-[#fdf6e2] to-[#f1e1ba] border-[#a87e30]/75 shadow-[0_6px_20px_rgba(110,82,28,0.18)]'
                }`}
              >
                <button
                  type="button"
                  disabled={mushafPage <= 1}
                  onClick={() => onSelectPage(mushafPage - 1)}
                  className={`group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed ${
                    isNightPaper
                      ? 'bg-[#173624] border-[#c8a951]/55 text-[#f7e2a0] hover:bg-[#1f4730] hover:border-[#efd077] hover:shadow-[0_0_12px_rgba(239,208,119,0.22)]'
                      : 'bg-gradient-to-b from-[#fffdf6] to-[#efe0ba] border-[#9e742a]/65 text-[#4e3710] hover:border-[#7c591c] hover:shadow-sm'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-lg flex items-center justify-center transition-transform group-hover:scale-105 ${
                      isNightPaper
                        ? 'bg-[#244f36] text-[#efd077]'
                        : 'bg-[#e3cc96]/70 text-[#5e4213]'
                    }`}
                  >
                    <ChevronRight className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180" />
                  </span>
                  <span>{t.prevPage}</span>
                </button>

                <form
                  onSubmit={handlePageJumpSubmit}
                  className={`inline-flex items-center gap-1 px-1.5 py-1 rounded-xl border ${
                    isNightPaper
                      ? 'bg-[#09160e]/90 border-[#c8a951]/35'
                      : 'bg-[#fffaf0]/90 border-[#b38939]/55'
                  }`}
                >
                  <span className="text-[10px] text-[#b38939] select-none px-0.5">۞</span>
                  <input
                    type="number"
                    min={1}
                    max={604}
                    value={pageJump}
                    onChange={(e) => setPageJump(e.target.value)}
                    aria-label={t.pageLabel}
                    className={`w-12 py-0.5 text-xs font-bold text-center rounded-lg bg-transparent tabular-nums focus:outline-none ${
                      isNightPaper ? 'text-[#f3d77f]' : 'text-[#4e3710]'
                    }`}
                  />
                  <span
                    className={`text-[11px] tabular-nums ${
                      isNightPaper ? 'text-[#9eb2a5]' : 'text-[#7a5c22]'
                    }`}
                  >
                    / {toArabicIndicNumber(604)}
                  </span>
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-lg gold-cta text-[11px] font-bold shadow-sm cursor-pointer hover:brightness-105"
                  >
                    {t.goToPage}
                  </button>
                </form>

                <button
                  type="button"
                  disabled={mushafPage >= 604}
                  onClick={() => onSelectPage(mushafPage + 1)}
                  className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl gold-cta text-xs font-bold shadow-sm transition-all disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed hover:brightness-105"
                >
                  <span>{t.nextPage}</span>
                  <span className="w-5 h-5 rounded-lg bg-[#1c1405]/15 flex items-center justify-center transition-transform group-hover:scale-105">
                    <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180" />
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Quick Tafsir Trigger Strip (Zero-Scroll Bottom Drawer Access) */}
          {selectedMushafAyah && (
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setMobileTafsirOpen(true)}
                className="w-full emerald-card rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2.5 border border-[#d7b264]/45 shadow-lg cursor-pointer text-start"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#efd077] shrink-0" />
                    <span className="text-xs font-bold text-[#efd077] truncate">
                      {selectedMushafAyah.surahNameAr} · ئایەتا{' '}
                      {toArabicIndicNumber(selectedMushafAyah.numberInSurah)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#c8d4cc] truncate mt-0.5">
                    {selectedMushafAyah.textKu || 'تەفسیرا بادینی بۆ ڤێ ئایەتێ ببینە'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl gold-cta text-[11px] font-bold shrink-0">
                  <span>تەفسیر</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          )}

          {/* Adjacent Badini Tafsir & Reading Pen Side Panel (Desktop / Wide View) */}
          <aside
            id="mushaf-tafsir-panel"
            className={`hidden lg:block ${
              isFullscreen || wideMushaf
                ? 'lg:col-span-12 max-w-5xl mx-auto w-full'
                : 'lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20'
            } emerald-card rounded-2xl p-5 space-y-4 scroll-mt-20`}
          >
            {selectedMushafAyah ? (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-[#c8a951]/20 pb-3">
                  <div>
                    <p className="text-sm font-bold text-[#efd077]">
                      {selectedMushafAyah.surahNameAr} · {selectedMushafAyah.surahNumber}:
                      {selectedMushafAyah.numberInSurah}
                    </p>
                    <p className="text-xs text-[#9eb2a5] tabular-nums mt-0.5">
                      {t.juzLabel} {selectedMushafAyah.juz} ·{' '}
                      {getHizbQuarterInfo(selectedMushafAyah.hizbQuarter).shortLabelAr} ·{' '}
                      {t.pageLabel} {selectedMushafAyah.page}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        stopWordPenAudio();
                        if (playingGlobalAyah === selectedMushafAyah.number) {
                          onTogglePlayPause();
                        } else {
                          const idx = pageData.ayahs.findIndex(
                            (a) => a.number === selectedMushafAyah.number
                          );
                          onPlayQueue(pageData.ayahs, Math.max(0, idx), true);
                        }
                      }}
                      title={t.playFromHere}
                      className="p-2 rounded-full gold-cta cursor-pointer"
                    >
                      {playingGlobalAyah === selectedMushafAyah.number && isAudioPlaying ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {onToggleHifzBookmark && (
                      <button
                        type="button"
                        onClick={() => onToggleHifzBookmark(selectedMushafAyah)}
                        title={
                          hifzBookmark?.globalAyahNumber === selectedMushafAyah.number
                            ? 'لابردنا نیشانا حفظێ'
                            : 'دانانا نیشانا حفظێ ل ڤێ ئایەتێ'
                        }
                        className={`p-2 rounded-full border cursor-pointer ${
                          hifzBookmark?.globalAyahNumber === selectedMushafAyah.number
                            ? 'bg-emerald-600 border-emerald-400 text-white'
                            : 'border-[#c8a951]/30 text-emerald-300 hover:border-emerald-400'
                        }`}
                      >
                        <Flag
                          className="w-3.5 h-3.5"
                          fill={
                            hifzBookmark?.globalAyahNumber === selectedMushafAyah.number
                              ? 'currentColor'
                              : 'none'
                          }
                        />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(selectedMushafAyah)}
                      className={`p-2 rounded-full border border-[#c8a951]/30 cursor-pointer ${
                        bookmarks.some(
                          (b) => b.globalAyahNumber === selectedMushafAyah.number
                        )
                          ? 'text-amber-300 bg-amber-500/15'
                          : 'text-[#d5dfd8]'
                      }`}
                    >
                      <Bookmark
                        className="w-3.5 h-3.5"
                        fill={
                          bookmarks.some(
                            (b) => b.globalAyahNumber === selectedMushafAyah.number
                          )
                            ? 'currentColor'
                            : 'none'
                        }
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(selectedMushafAyah)}
                      className="p-2 rounded-full border border-[#c8a951]/30 text-[#d5dfd8] cursor-pointer"
                    >
                      {copiedId === selectedMushafAyah.number ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setCardModalAyah(selectedMushafAyah)}
                      className="p-2 rounded-full border border-[#c8a951]/30 text-[#d5dfd8] cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p dir="rtl" className="font-quran text-xl text-white leading-loose">
                  {selectedMushafAyah.textAr}{' '}
                  <span className="font-amiri text-[#efd077]">
                    ﴿{toArabicIndicNumber(selectedMushafAyah.numberInSurah)}﴾
                  </span>
                </p>

                <div className="space-y-3 pt-3 border-t border-[#c8a951]/20">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowBadini((v) => !v || !showArTafsir)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        showBadini
                          ? 'gold-cta'
                          : 'bg-[#071813] border border-[#c8a951]/30 text-[#c8d4cc]'
                      }`}
                    >
                      تەفسیرا م. تەحسین دوسکی
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowArTafsir((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        showArTafsir
                          ? 'gold-cta'
                          : 'bg-[#071813] border border-[#c8a951]/30 text-[#c8d4cc]'
                      }`}
                    >
                      التفسير الميسر (عەرەبی)
                    </button>
                  </div>

                  {(showBadini || !showArTafsir) && (
                    <div className="space-y-1.5 rounded-xl bg-[#071813] border border-[#c8a951]/25 p-3">
                      <p className="text-xs font-bold text-[#efd077]">
                        تەفسیرا ساناهی · مامۆستا تەحسین ئیبراهیم دوسکی
                      </p>
                      <p dir="rtl" className="text-sm text-[#e4ece7] leading-relaxed">
                        {selectedMushafAyah.textKu || 'تەفسیرا بادینی بۆ ڤێ ئایەتێ بەردەستە.'}
                      </p>
                    </div>
                  )}

                  {showArTafsir && (
                    <div className="space-y-1.5 rounded-xl bg-[#071813] border border-[#c8a951]/25 p-3">
                      <p className="text-xs font-bold text-[#efd077]">
                        التفسير الميسر (عەرەبی)
                      </p>
                      <p dir="rtl" className="font-amiri text-[15px] text-[#e4ece7] leading-relaxed">
                        {selectedMushafAyah.tafsirAr || 'جاري تحميل التفسير الميسر...'}
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-[#b9c8be]">{t.selectAyahHint}</p>
            )}
          </aside>

          {/* Mobile Slide-Up Bottom Sheet Tafsir Drawer (Portaled to document.body) */}
          {mobileTafsirOpen &&
            selectedMushafAyah &&
            createPortal(
              <div
                className="lg:hidden fixed inset-0 z-[80] bg-black/65 backdrop-blur-[2px] flex items-end justify-center"
                onClick={() => setMobileTafsirOpen(false)}
              >
              <div
                dir="rtl"
                onClick={(e) => e.stopPropagation()}
                className="mushaf-sheet-enter w-full max-h-[78vh] overflow-y-auto rounded-t-3xl bg-[#0b1b12] border-t-2 border-x border-[#d7b264]/60 px-4 pt-2.5 pb-6 space-y-3.5 shadow-2xl"
              >
                <div className="w-10 h-1 rounded-full bg-[#d7b264]/45 mx-auto mb-1" />

                <div className="flex items-start justify-between gap-2 border-b border-[#c8a951]/20 pb-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#efd077] truncate">
                      {selectedMushafAyah.surahNameAr} · ئایەتا{' '}
                      {toArabicIndicNumber(selectedMushafAyah.numberInSurah)}
                    </p>
                    <p className="text-[11px] text-[#9eb2a5] tabular-nums mt-0.5">
                      {t.juzLabel} {toArabicIndicNumber(selectedMushafAyah.juz)} ·{' '}
                      {getHizbQuarterInfo(selectedMushafAyah.hizbQuarter).shortLabelAr} ·{' '}
                      {t.pageLabel} {toArabicIndicNumber(selectedMushafAyah.page)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        stopWordPenAudio();
                        if (playingGlobalAyah === selectedMushafAyah.number) {
                          onTogglePlayPause();
                        } else {
                          const idx = pageData.ayahs.findIndex(
                            (a) => a.number === selectedMushafAyah.number
                          );
                          onPlayQueue(pageData.ayahs, Math.max(0, idx), true);
                        }
                      }}
                      title={t.playFromHere}
                      className="w-9 h-9 rounded-full gold-cta flex items-center justify-center cursor-pointer"
                    >
                      {playingGlobalAyah === selectedMushafAyah.number && isAudioPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </button>

                    {onToggleHifzBookmark && (
                      <button
                        type="button"
                        onClick={() => onToggleHifzBookmark(selectedMushafAyah)}
                        className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${
                          hifzBookmark?.globalAyahNumber === selectedMushafAyah.number
                            ? 'bg-emerald-600 border-emerald-400 text-white'
                            : 'border-[#c8a951]/30 text-emerald-300'
                        }`}
                      >
                        <Flag
                          className="w-4 h-4"
                          fill={
                            hifzBookmark?.globalAyahNumber === selectedMushafAyah.number
                              ? 'currentColor'
                              : 'none'
                          }
                        />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(selectedMushafAyah)}
                      className={`w-9 h-9 rounded-full border border-[#c8a951]/30 flex items-center justify-center cursor-pointer ${
                        bookmarks.some(
                          (b) => b.globalAyahNumber === selectedMushafAyah.number
                        )
                          ? 'text-amber-300 bg-amber-500/15'
                          : 'text-[#d5dfd8]'
                      }`}
                    >
                      <Bookmark
                        className="w-4 h-4"
                        fill={
                          bookmarks.some(
                            (b) => b.globalAyahNumber === selectedMushafAyah.number
                          )
                            ? 'currentColor'
                            : 'none'
                        }
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(selectedMushafAyah)}
                      className="w-9 h-9 rounded-full border border-[#c8a951]/30 text-[#d5dfd8] flex items-center justify-center cursor-pointer"
                    >
                      {copiedId === selectedMushafAyah.number ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMobileTafsirOpen(false);
                        setCardModalAyah(selectedMushafAyah);
                      }}
                      className="w-9 h-9 rounded-full border border-[#c8a951]/30 text-[#d5dfd8] flex items-center justify-center cursor-pointer"
                    >
                      <ImageIcon className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setMobileTafsirOpen(false)}
                      aria-label="گرتن"
                      className="w-9 h-9 rounded-full bg-white/8 border border-white/15 text-[#f4f1e8] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p dir="rtl" className="font-quran text-xl text-white leading-loose">
                  {selectedMushafAyah.textAr}{' '}
                  <span className="font-amiri text-[#efd077]">
                    ﴿{toArabicIndicNumber(selectedMushafAyah.numberInSurah)}﴾
                  </span>
                </p>

                <div className="space-y-3 pt-2 border-t border-[#c8a951]/20">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowBadini((v) => !v || !showArTafsir)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        showBadini
                          ? 'gold-cta'
                          : 'bg-[#071813] border border-[#c8a951]/30 text-[#c8d4cc]'
                      }`}
                    >
                      تەفسیرا م. تەحسین دوسکی
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowArTafsir((v) => !v)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        showArTafsir
                          ? 'gold-cta'
                          : 'bg-[#071813] border border-[#c8a951]/30 text-[#c8d4cc]'
                      }`}
                    >
                      التفسير الميسر (عەرەبی)
                    </button>
                  </div>

                  {(showBadini || !showArTafsir) && (
                    <div className="space-y-1.5 rounded-xl bg-[#071813] border border-[#c8a951]/25 p-3.5">
                      <p className="text-xs font-bold text-[#efd077]">
                        تەفسیرا ساناهی · مامۆستا تەحسین ئیبراهیم دوسکی
                      </p>
                      <p dir="rtl" className="text-[15px] text-[#e4ece7] leading-relaxed">
                        {selectedMushafAyah.textKu || 'تەفسیرا بادینی بۆ ڤێ ئایەتێ بەردەستە.'}
                      </p>
                    </div>
                  )}

                  {showArTafsir && (
                    <div className="space-y-1.5 rounded-xl bg-[#071813] border border-[#c8a951]/25 p-3.5">
                      <p className="text-xs font-bold text-[#efd077]">
                        التفسير الميسر (عەرەبی)
                      </p>
                      <p dir="rtl" className="font-amiri text-base text-[#e4ece7] leading-relaxed">
                        {selectedMushafAyah.tafsirAr || 'جاري تحميل التفسير الميسر...'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>,
            document.body
          )}
        </div>
      )}

      {/* VERSE STUDY MODE (PAGE-BY-PAGE WITH BADINI TAFSIR UNDERNEATH) */}
      {!loading && !error && mode === 'verse' && pageData && (
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setShowBadini(true);
                  setShowArTafsir(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  showBadini && !showArTafsir ? 'gold-cta font-bold' : 'emerald-card text-[#c8d4cc]'
                }`}
              >
                {t.tafsirBadiniLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowBadini(false);
                  setShowArTafsir(true);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  !showBadini && showArTafsir ? 'gold-cta font-bold' : 'emerald-card text-[#c8d4cc]'
                }`}
              >
                تەفسیرا عەرەبی
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowBadini(true);
                  setShowArTafsir(true);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  showBadini && showArTafsir ? 'gold-cta font-bold' : 'emerald-card text-[#c8d4cc]'
                }`}
              >
                هەردوو پێکڤە
              </button>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full emerald-card text-xs font-bold text-[#efd077] tabular-nums">
              <span>
                {t.juzLabel} {toArabicIndicNumber(activeMushafJuz)}
              </span>
              <span>·</span>
              <span>{activeMushafHizbInfo.shortLabelAr}</span>
              <span>·</span>
              <span>
                {t.pageLabel} {toArabicIndicNumber(pageData.pageNumber)} /{' '}
                {toArabicIndicNumber(604)}
              </span>
            </div>
          </div>

          <div
            key={`verse-page-${pageData.pageNumber}`}
            onTouchStart={handleMushafTouchStart}
            onTouchMove={handleMushafTouchMove}
            onTouchEnd={handleMushafTouchEnd}
            onTouchCancel={handleMushafTouchEnd}
            style={
              touchDragX !== 0
                ? {
                    transform: `perspective(1400px) translateX(${(touchDragX * 0.36).toFixed(
                      1
                    )}px) rotateY(${(-touchDragX * 0.16).toFixed(2)}deg)`,
                    transformOrigin: touchDragX > 0 ? 'right center' : 'left center',
                    transition: 'none',
                  }
                : undefined
            }
            className={`touch-pan-y ${paperClass} rounded-2xl border-2 ${
              isNightPaper ? 'border-[#b99345]/70' : 'border-[#b38939]/80'
            } p-4 sm:p-8 space-y-6 ${
              touchDragX === 0 && pageTurnDir === 'next'
                ? 'mushaf-page-enter-next'
                : touchDragX === 0 && pageTurnDir === 'prev'
                ? 'mushaf-page-enter-prev'
                : ''
            }`}
          >
            {/* Page Running Header */}
            <div
              className={`flex items-center justify-between pb-3 border-b ${
                isNightPaper
                  ? 'border-[#b99345]/25 text-[#f3d77f]'
                  : 'border-[#c8ac71]/45 text-[#6c4f1d]'
              } font-amiri text-xs sm:text-sm tabular-nums`}
            >
              <span className="font-bold">
                {t.juzLabel} {toArabicIndicNumber(activeMushafJuz)} · {activeMushafHizbInfo.shortLabelAr}
              </span>
              <span className="font-bold text-sm sm:text-base">
                سُورَةُ {pageSurahsDisplay}
              </span>
              <span className="font-bold">
                {t.pageLabel} {toArabicIndicNumber(pageData.pageNumber)}
              </span>
            </div>

            <div className="divide-y divide-[#c8ac71]/35">
              {pageData.ayahs.map((ayah, idx) => {
                const isNewSurahStart = ayah.numberInSurah === 1;
                const sMeta = SURAHS.find((s) => s.number === ayah.surahNumber);
                const isPlayingThis = playingGlobalAyah === ayah.number;
                const isHifzMarkedVerse = Boolean(
                  hifzBookmark && hifzBookmark.globalAyahNumber === ayah.number
                );
                const bookmarkEntry = bookmarks.find(
                  (b) => b.globalAyahNumber === ayah.number
                );
                const verseHizbStart = hizbStartVerseMap.get(
                  `${ayah.surahNumber}:${ayah.numberInSurah}`
                );
                const verseHizbInfo = verseHizbStart
                  ? getHizbQuarterInfo(verseHizbStart)
                  : null;

                const verseKey = `${ayah.surahNumber}:${ayah.numberInSurah}`;
                const verseTokens =
                  wordsReadyPage === mushafPage ? pageWordsMap[verseKey] ?? [] : [];
                const verseWordTokens = verseTokens.filter((tk) => tk.charType === 'word');
                const verseEndToken = verseTokens.find((tk) => tk.charType === 'end');

                return (
                  <React.Fragment key={ayah.number}>
                    {verseHizbInfo && (
                      <div
                        dir="rtl"
                        className={`py-2 flex items-center justify-center gap-2 font-amiri text-xs font-bold border-t-0 ${
                          isNightPaper ? 'text-[#f3d77f]' : 'text-[#8c631d]'
                        }`}
                      >
                        <HizbStarSeal title={verseHizbInfo.labelAr} isNightPaper={isNightPaper} />
                        <span>{verseHizbInfo.labelAr}</span>
                        <HizbStarSeal title={verseHizbInfo.labelAr} isNightPaper={isNightPaper} />
                      </div>
                    )}

                    {isNewSurahStart && (
                      <div className="py-3 space-y-2 border-t-0">
                        <SurahOrnamentBanner
                          surahNameAr={sMeta?.nameAr ?? ayah.surahNameAr ?? ''}
                          revelationLabel={
                            sMeta?.revelationType === 'Meccan' ? t.meccan : t.medinan
                          }
                          ayahCount={sMeta?.ayahCount ?? 0}
                          ayahsLabel={t.ayahsLabel}
                          isNightPaper={isNightPaper}
                        />
                        {ayah.surahNumber !== 1 && ayah.surahNumber !== 9 && (
                          <p
                            className={`font-quran text-2xl sm:text-3xl text-center pt-1 ${
                              isNightPaper ? 'text-emerald-300' : 'text-[#114B36]'
                            }`}
                            dir="rtl"
                          >
                            {t.bismillah}
                          </p>
                        )}
                      </div>
                    )}

                    <article
                      id={`ayah-${ayah.surahNumber}-${ayah.numberInSurah}`}
                      data-verse-key={verseKey}
                      className={`py-5 sm:py-6 space-y-3.5 ${
                        isPlayingThis
                          ? 'bg-[#e4ba5a]/15 -mx-3 sm:-mx-4 px-3 sm:px-4 rounded-xl'
                          : isHifzMarkedVerse
                          ? 'bg-emerald-600/10 -mx-3 sm:-mx-4 px-3 sm:px-4 rounded-xl ring-1 ring-emerald-500/35'
                          : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold opacity-75 tabular-nums">
                            {sMeta?.nameAr} · {toArabicIndicNumber(ayah.surahNumber)}:
                            {toArabicIndicNumber(ayah.numberInSurah)}
                          </span>
                          {Boolean(ayah.sajda) && (
                            <span className="text-sm">
                              <SajdaSealBadge isNightPaper={isNightPaper} />
                            </span>
                          )}
                          {isHifzMarkedVerse && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                isNightPaper
                                  ? 'bg-emerald-600/30 text-emerald-200'
                                  : 'bg-emerald-700/15 text-emerald-900'
                              }`}
                            >
                              <Flag className="w-3 h-3" />
                              <span>نیشانا حفظێ</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              stopWordPenAudio();
                              if (isPlayingThis) onTogglePlayPause();
                              else onPlayQueue(pageData.ayahs, idx, true);
                            }}
                            className="p-2 rounded-full bg-[#114B36] text-white cursor-pointer"
                            title={t.listenVerse}
                          >
                            {isPlayingThis && isAudioPlaying ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {onToggleHifzBookmark && (
                            <button
                              type="button"
                              onClick={() => onToggleHifzBookmark(ayah)}
                              className={`p-2 rounded-full border cursor-pointer ${
                                isHifzMarkedVerse
                                  ? 'bg-emerald-600 border-emerald-500 text-white'
                                  : 'border-[#c8ac71]/50'
                              }`}
                              title={
                                isHifzMarkedVerse
                                  ? 'لابردنا نیشانا حفظێ'
                                  : 'دانانا نیشانا حفظێ ل ڤێ ئایەتێ'
                              }
                            >
                              <Flag
                                className="w-3.5 h-3.5"
                                fill={isHifzMarkedVerse ? 'currentColor' : 'none'}
                              />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onToggleBookmark(ayah)}
                            className="p-2 rounded-full border border-[#c8ac71]/50 cursor-pointer"
                            title={t.bookmarkAyah}
                          >
                            <Bookmark
                              className="w-3.5 h-3.5"
                              fill={bookmarkEntry ? 'currentColor' : 'none'}
                            />
                          </button>
                        </div>
                      </div>

                      <p
                        dir="rtl"
                        style={{
                          fontSize: `clamp(${Math.max(
                            16,
                            Math.round(fontScale * 0.72)
                          )}px, ${((fontScale / 22) * 5.2).toFixed(2)}vw, ${fontScale + 4}px)`,
                        }}
                        className="font-quran text-right leading-[2.75]"
                      >
                        {verseWordTokens.length > 0 ? (
                          <>
                            {verseWordTokens.map((token) => {
                              const isHidden = isMushafTokenHidden(token);
                              const isWordActive =
                                activeWord?.word.id === token.id &&
                                activeWord.verseKey === token.verseKey;
                              return (
                                <React.Fragment key={token.id}>
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    data-word-id={token.id}
                                    data-verse-key={token.verseKey}
                                    onClick={() => handleTapToken(token)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        handleTapToken(token);
                                      }
                                    }}
                                    style={
                                      MUQATTAAT_TOKENS.has(token.textUthmani)
                                        ? MUQATTAAT_STYLE
                                        : undefined
                                    }
                                    className={`cursor-pointer rounded transition-colors inline ${
                                      isHidden
                                        ? isNightPaper
                                          ? 'bg-[#173a26]/80 border-b-2 border-dashed border-[#e4ba5a]/55 px-1 select-none'
                                          : 'bg-[#e7d4a5]/65 border-b-2 border-dashed border-[#9e742a]/65 px-1 select-none'
                                        : isWordActive
                                        ? 'bg-[#e4ba5a] text-[#1a1306] shadow-sm px-0.5'
                                        : 'hover:bg-[#e4ba5a]/15'
                                    }`}
                                  >
                                    <span className={isHidden ? 'opacity-0' : undefined}>
                                      {showTajweed && token.textTajweed
                                        ? renderTajweedMarkup(token.textTajweed, isNightPaper)
                                        : token.textUthmani}
                                    </span>
                                  </span>{' '}
                                </React.Fragment>
                              );
                            })}
                          </>
                        ) : hifzMode ? (
                          ayah.textAr
                            .trim()
                            .split(/\s+/)
                            .map((word, wIdx) => {
                              const hidden = isVerseWordHidden(ayah, wIdx);
                              return (
                                <React.Fragment key={wIdx}>
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => {
                                      if (hidden) {
                                        setRevealedVerseWordKeys((prev) =>
                                          new Set(prev).add(`${ayah.number}:${wIdx}`)
                                        );
                                      } else if (penMode === 'ayah') {
                                        handleTapMushafAyah(ayah, idx);
                                      }
                                    }}
                                    className={
                                      hidden
                                        ? isNightPaper
                                          ? 'inline rounded px-1 cursor-pointer bg-[#173a26]/80 border-b-2 border-dashed border-[#e4ba5a]/55 select-none'
                                          : 'inline rounded px-1 cursor-pointer bg-[#e7d4a5]/65 border-b-2 border-dashed border-[#9e742a]/65 select-none'
                                        : penMode === 'ayah'
                                        ? 'cursor-pointer hover:bg-[#e4ba5a]/15 rounded'
                                        : undefined
                                    }
                                  >
                                    <span className={hidden ? 'opacity-0' : undefined}>{word}</span>
                                  </span>{' '}
                                </React.Fragment>
                              );
                            })
                        ) : (
                          <span
                            onClick={() => {
                              if (penMode === 'ayah') handleTapMushafAyah(ayah, idx);
                            }}
                            style={
                              MUQATTAAT_TOKENS.has(ayah.textAr.trim())
                                ? MUQATTAAT_STYLE
                                : undefined
                            }
                            className={penMode === 'ayah' ? 'cursor-pointer' : undefined}
                          >
                            {ayah.textAr}{' '}
                          </span>
                        )}
                        <span
                          role={hifzMode || penMode !== 'off' ? 'button' : undefined}
                          tabIndex={hifzMode || penMode !== 'off' ? 0 : undefined}
                          onClick={() => {
                            if (verseEndToken) {
                              handleTapToken(verseEndToken);
                            } else if (hifzMode) {
                              handleToggleRevealAyah(verseKey);
                            } else if (penMode === 'ayah') {
                              handleTapMushafAyah(ayah, idx);
                            }
                          }}
                          title={hifzMode ? 'ئاشکراکرن / ڤەشارتنا ئایەتێ' : undefined}
                          className={`font-amiri text-[0.8em] text-[#9E742A] ${
                            hifzMode || penMode !== 'off' ? 'cursor-pointer hover:underline' : ''
                          }`}
                        >
                          ﴿{toArabicIndicNumber(ayah.numberInSurah)}﴾
                        </span>
                      </p>

                      {showBadini && ayah.textKu && (
                        <div
                          dir="rtl"
                          className={`text-right rounded-xl px-3.5 py-2.5 border ${
                            isNightPaper
                              ? 'bg-[#08130d]/70 border-[#b99345]/25'
                              : 'bg-[#f8efd4]/70 border-[#c8ac71]/45'
                          } space-y-1`}
                        >
                          <p
                            className={`text-[11px] font-bold ${
                              isNightPaper ? 'text-[#efd077]' : 'text-[#114B36]'
                            }`}
                          >
                            {t.tafsirBadiniLabel}
                          </p>
                          <p className="text-[14px] sm:text-[15px] leading-relaxed opacity-95">
                            {ayah.textKu}
                          </p>
                        </div>
                      )}

                      {showArTafsir && (
                        <div
                          dir="rtl"
                          className={`text-right rounded-xl px-3.5 py-2.5 border ${
                            isNightPaper
                              ? 'bg-[#08130d]/70 border-[#b99345]/25'
                              : 'bg-[#f8efd4]/70 border-[#c8ac71]/45'
                          } space-y-1`}
                        >
                          <p
                            className={`text-[11px] font-bold ${
                              isNightPaper ? 'text-[#efd077]' : 'text-[#114B36]'
                            }`}
                          >
                            تەفسیرا عەرەبی (التفسير الميسر)
                          </p>
                          <p className="font-amiri text-[15px] sm:text-[16px] leading-relaxed opacity-95">
                            {ayah.tafsirAr || 'جاري تحميل التفسير الميسر...'}
                          </p>
                        </div>
                      )}
                    </article>
                  </React.Fragment>
                );
              })}
            </div>

            {/* Compact Tajweed Color Legend inside Ayah-by-Ayah Sheet */}
            {showTajweed && (
              <div
                className={`px-3 py-2 rounded-xl border text-[11px] flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 ${
                  isNightPaper
                    ? 'border-[#b99345]/30 bg-[#08130d]/70 text-[#d8dfd9]'
                    : 'border-[#c8ac71]/55 bg-[#fbf4e1]/75 text-[#3d2e14]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isNightPaper ? '#f87171' : '#dc2626' }}
                  />
                  <span>مەددێ لازم و واجب</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isNightPaper ? '#fbbf24' : '#d97706' }}
                  />
                  <span>مەددێ عارض و طبیعی</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isNightPaper ? '#34d399' : '#15803d' }}
                  />
                  <span>غوننە و ئیدغام</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isNightPaper ? '#2dd4bf' : '#0f766e' }}
                  />
                  <span>ئخفا و ئقلاب</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isNightPaper ? '#60a5fa' : '#2563eb' }}
                  />
                  <span>قەلقەلە</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isNightPaper ? '#9ca3af' : '#78716c' }}
                  />
                  <span>بێدەنگ / نەخوێندراو</span>
                </span>
              </div>
            )}

            {/* Direct Khatma Page Check-off inside Verse Study Mode */}
            {onToggleReadPage && (
              <div
                className={`pt-4 border-t border-[#c8ac71]/35 flex flex-wrap items-center justify-between gap-2.5 ${
                  isNightPaper ? 'text-[#e4ece7]' : 'text-[#3d2e14]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleReadPage(mushafPage, activeMushafJuz)}
                    className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      isCurrentPageRead
                        ? 'bg-emerald-700 text-white border border-emerald-500/60'
                        : isNightPaper
                        ? 'bg-[#153122] border border-[#c8a951]/45 text-[#efd077] hover:bg-[#1d422e]'
                        : 'bg-[#fffaf0] border border-[#9e742a]/60 text-[#4e3710] hover:bg-[#f5e7c2]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {isCurrentPageRead ? 'لاپەڕە هاتە تۆمارکرن' : 'ئەڤ لاپەڕە هاتە خواندن'}
                    </span>
                  </button>

                  {onToggleJuzComplete && (
                    <button
                      type="button"
                      onClick={() => onToggleJuzComplete(activeMushafJuz)}
                      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        isCurrentJuzCompleted
                          ? 'gold-cta'
                          : isNightPaper
                          ? 'bg-[#0b1b12] border border-[#c8a951]/30 text-[#cbd6cf] hover:text-white'
                          : 'bg-[#fffdf7] border border-[#b38939]/45 text-[#5e4213] hover:bg-[#f5e7c2]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isCurrentJuzCompleted
                          ? `جوزئێ ${toArabicIndicNumber(activeMushafJuz)} تەمام بوو`
                          : `تەمامکرنا جوزئێ ${toArabicIndicNumber(activeMushafJuz)}`}
                      </span>
                    </button>
                  )}
                </div>

                <div
                  className={`text-xs font-medium tabular-nums ${
                    isNightPaper ? 'text-[#c8d4cc]' : 'text-[#6c4f1d]'
                  }`}
                >
                  <span>{toArabicIndicNumber(readPagesCount)} / ٦٠٤ لاپەڕە</span>
                  <span aria-hidden="true"> · </span>
                  <span>{toArabicIndicNumber(completedJuzCount)} / ٣٠ جوزئـ</span>
                </div>
              </div>
            )}

            {/* Compact Decorated Bottom Page Turning Dock for Ayah-by-Ayah Mode */}
            <div className="pt-4 border-t border-[#c8ac71]/35 flex justify-center">
              <div
                className={`inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-2.5 py-2 rounded-2xl border-2 shadow-md ${
                  isNightPaper
                    ? 'bg-gradient-to-b from-[#132b1d] to-[#0a1910] border-[#c8a951]/65'
                    : 'bg-gradient-to-b from-[#fdf6e2] to-[#f1e1ba] border-[#a87e30]/75'
                }`}
              >
                <button
                  type="button"
                  disabled={mushafPage <= 1}
                  onClick={() => onSelectPage(mushafPage - 1)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed ${
                    isNightPaper
                      ? 'bg-[#173624] border-[#c8a951]/55 text-[#f7e2a0] hover:bg-[#1f4730]'
                      : 'bg-gradient-to-b from-[#fffdf6] to-[#efe0ba] border-[#9e742a]/65 text-[#4e3710]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-lg flex items-center justify-center ${
                      isNightPaper
                        ? 'bg-[#244f36] text-[#efd077]'
                        : 'bg-[#e3cc96]/70 text-[#5e4213]'
                    }`}
                  >
                    <ChevronRight className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180" />
                  </span>
                  <span>{t.prevPage}</span>
                </button>

                <form
                  onSubmit={handlePageJumpSubmit}
                  className={`inline-flex items-center gap-1 px-1.5 py-1 rounded-xl border ${
                    isNightPaper
                      ? 'bg-[#09160e]/90 border-[#c8a951]/35'
                      : 'bg-[#fffaf0]/90 border-[#b38939]/55'
                  }`}
                >
                  <span className="text-[10px] text-[#b38939] select-none px-0.5">۞</span>
                  <input
                    type="number"
                    min={1}
                    max={604}
                    value={pageJump}
                    onChange={(e) => setPageJump(e.target.value)}
                    aria-label={t.pageLabel}
                    className={`w-12 py-0.5 text-xs font-bold text-center rounded-lg bg-transparent tabular-nums focus:outline-none ${
                      isNightPaper ? 'text-[#f3d77f]' : 'text-[#4e3710]'
                    }`}
                  />
                  <span
                    className={`text-[11px] tabular-nums ${
                      isNightPaper ? 'text-[#9eb2a5]' : 'text-[#7a5c22]'
                    }`}
                  >
                    / {toArabicIndicNumber(604)}
                  </span>
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-lg gold-cta text-[11px] font-bold cursor-pointer"
                  >
                    {t.goToPage}
                  </button>
                </form>

                <button
                  type="button"
                  disabled={mushafPage >= 604}
                  onClick={() => onSelectPage(mushafPage + 1)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl gold-cta text-xs font-bold shadow-sm transition-all disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>{t.nextPage}</span>
                  <span className="w-5 h-5 rounded-lg bg-[#1c1405]/15 flex items-center justify-center">
                    <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180" />
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Controls Sheet / Drawer (Portaled to document.body so it always opens in viewport) */}
      {quickControlsOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[82] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setQuickControlsOpen(false)}
          >
            <div
              dir="rtl"
              onClick={(e) => e.stopPropagation()}
              className="mushaf-sheet-enter w-full sm:max-w-lg max-h-[86vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#0b1b12] border border-[#c8a951]/55 p-4 sm:p-5 space-y-4 shadow-2xl"
            >
            <div className="flex items-center justify-between border-b border-[#c8a951]/20 pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#efd077]" />
                <h3 className="text-sm font-bold text-[#efd077]">کۆنترۆلێن خواندنێ</h3>
              </div>
              <button
                type="button"
                onClick={() => setQuickControlsOpen(false)}
                className="w-9 h-9 rounded-full bg-white/8 border border-white/15 text-[#f4f1e8] flex items-center justify-center cursor-pointer"
                aria-label="گرتن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Reciter & Surah */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#c8d4cc] block">قاری</label>
                <select
                  value={reciterId}
                  onChange={(e) => onChangeReciter(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#c8a951]/35 bg-[#07120c] text-xs font-medium text-[#f4f1e8] cursor-pointer"
                >
                  {RECITERS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {`${r.nameAr} (${r.styleAr})`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#c8d4cc] block">سۆرەت</label>
                <select
                  value={selectedMushafAyah?.surahNumber ?? activeMushafSurahNum}
                  onChange={(e) => {
                    onSelectSurah(Number(e.target.value), 1);
                    setQuickControlsOpen(false);
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-[#c8a951]/35 bg-[#07120c] text-xs font-medium text-[#f4f1e8] cursor-pointer"
                >
                  {SURAHS.map((s) => (
                    <option key={s.number} value={s.number}>
                      {toArabicIndicNumber(s.number)}. سورة {s.nameAr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Reader Mode */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#07120c] border border-[#c8a951]/25">
              <button
                type="button"
                onClick={() => onChangeMode('mushaf')}
                className={`min-h-[38px] text-xs font-bold rounded-lg cursor-pointer ${
                  mode === 'mushaf' ? 'gold-cta' : 'text-[#c8d4cc]'
                }`}
              >
                موسحەف
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('verse')}
                className={`min-h-[38px] text-xs font-bold rounded-lg cursor-pointer ${
                  mode === 'verse' ? 'gold-cta' : 'text-[#c8d4cc]'
                }`}
              >
                ئایەت ب ئایەت
              </button>
            </div>

            {/* Reading Pen Controls */}
            <div className="rounded-2xl bg-[#08150e] border border-[#c8a951]/30 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#efd077]">
                  <PenTool className="w-3.5 h-3.5" />
                  <span>قەلەمێ خواندنێ</span>
                </span>
                <button
                  type="button"
                  onClick={() => setContinuousWordPen((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    continuousWordPen
                      ? 'gold-cta border-transparent'
                      : 'bg-[#0b1b12] border-[#c8a951]/30 text-[#9eb2a5]'
                  }`}
                >
                  بەردەوامی: {continuousWordPen ? 'چالاک' : 'نەچالاک'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'word', label: 'پەیڤ ب پەیڤ' },
                    { id: 'ayah', label: 'ئایەت' },
                    { id: 'off', label: 'ئاسایی' },
                  ] as const
                ).map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPenMode(pm.id)}
                    className={`min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer ${
                      penMode === pm.id
                        ? 'gold-cta'
                        : 'bg-[#0b1b12] border border-[#c8a951]/25 text-[#cbd6cf]'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {pageData && pageData.ayahs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      stopWordPenAudio();
                      const list = pageData.ayahs;
                      const isThisPlaying =
                        isAudioPlaying && list.some((a) => a.number === playingGlobalAyah);
                      if (isThisPlaying) onTogglePlayPause();
                      else onPlayQueue(list, getPagePlayStartIndex(list), true);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-xl gold-cta text-xs font-bold cursor-pointer"
                  >
                    {isAudioPlaying &&
                    pageData.ayahs.some((a) => a.number === playingGlobalAyah) ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>ڕاوەستاندنا لاپەڕێ</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>خواندنا لاپەڕێ</span>
                      </>
                    )}
                  </button>
                )}

                {penMode === 'word' && (
                  <button
                    type="button"
                    onClick={handleToggleWordPenPlay}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-[#11281b] border border-[#e4ba5a]/45 text-xs font-bold text-[#efd077] cursor-pointer"
                  >
                    {isWordPenPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isWordPenPlaying ? 'ڕاوەستاندنا پەیڤان' : 'قەلەمێ پەیڤان'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Paper, Tajweed, Hifz Mode & Font Size */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select
                value={paper}
                onChange={(e) => setPaper(e.target.value as MushafPaper)}
                className="col-span-2 h-10 px-3 rounded-xl border border-[#c8a951]/35 bg-[#07120c] text-xs font-medium text-[#f4f1e8] cursor-pointer"
              >
                <option value="parchment">پەڕا موسحەفێ</option>
                <option value="night">پەڕا شەڤێ</option>
                <option value="white">پەڕا سپی</option>
              </select>

              <button
                type="button"
                onClick={() => setShowTajweed((v) => !v)}
                className={`h-10 rounded-xl text-xs font-semibold border cursor-pointer ${
                  showTajweed
                    ? 'gold-cta border-transparent'
                    : 'bg-[#07120c] border-[#c8a951]/35 text-[#c8d4cc]'
                }`}
              >
                تەجوید
              </button>

              <button
                type="button"
                onClick={() => setHifzMode((v) => !v)}
                className={`h-10 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                  hifzMode
                    ? 'gold-cta border-transparent'
                    : 'bg-[#07120c] border-[#c8a951]/35 text-[#efd077]'
                }`}
              >
                {hifzMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>ژبەرکرن</span>
              </button>

              <div className="col-span-2 sm:col-span-4 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#07120c] border border-[#c8a951]/25">
                <span className="text-xs text-[#c8d4cc] font-medium">قەبارەی خەتی</span>
                <div className="inline-flex items-center border border-[#c8a951]/35 rounded-xl overflow-hidden bg-[#0b1b12]">
                  <button
                    type="button"
                    onClick={() => setFontScale((s) => Math.max(16, s - 2))}
                    className="h-9 px-3 text-xs font-bold text-[#f4f1e8] hover:bg-white/10 cursor-pointer"
                  >
                    A-
                  </button>
                  <span className="px-3 text-xs text-[#efd077] tabular-nums">{fontScale}</span>
                  <button
                    type="button"
                    onClick={() => setFontScale((s) => Math.min(50, s + 2))}
                    className="h-9 px-3 text-xs font-bold text-[#f4f1e8] hover:bg-white/10 border-s border-[#c8a951]/25 cursor-pointer"
                  >
                    A+
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPageTurnSound((prev) => {
                    const next = !prev;
                    if (next) playPaperFlipSound();
                    return next;
                  });
                }}
                className={`col-span-2 sm:col-span-4 flex items-center justify-between gap-2 px-3 min-h-[42px] rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                  pageTurnSound
                    ? 'bg-[#0d261a] border-[#c8a951]/45 text-[#fae7a5]'
                    : 'bg-[#07120c] border-[#c8a951]/25 text-[#9eb2a5]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {pageTurnSound ? (
                    <Volume2 className="w-4 h-4 text-[#efd077]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#8aa092]" />
                  )}
                  <span>دەنگێ وەرگێڕانا لاپەڕی</span>
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                    pageTurnSound ? 'gold-cta' : 'bg-[#0b1b12] text-[#9eb2a5]'
                  }`}
                >
                  {pageTurnSound ? 'چالاک' : 'بێدەنگ'}
                </span>
              </button>
            </div>

            {/* Hifz Bookmark + Khatma + Tafsir Jump */}
            <div className="space-y-2">
              {selectedMushafAyah && onToggleHifzBookmark && (
                <button
                  type="button"
                  onClick={() => onToggleHifzBookmark(selectedMushafAyah)}
                  className={`w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl text-xs font-bold border cursor-pointer ${
                    hifzBookmark?.globalAyahNumber === selectedMushafAyah.number
                      ? 'bg-emerald-600 text-white border-emerald-400'
                      : 'bg-[#08150e] border-emerald-500/45 text-emerald-300'
                  }`}
                >
                  <Flag className="w-4 h-4" />
                  <span>
                    {hifzBookmark?.globalAyahNumber === selectedMushafAyah.number
                      ? `نیشانا حفظێ ل سەر ${selectedMushafAyah.surahNameAr} (${toArabicIndicNumber(selectedMushafAyah.numberInSurah)}) دانایە`
                      : `دانانا نیشانا حفظێ ل سەر ئایەتا ${toArabicIndicNumber(selectedMushafAyah.numberInSurah)}`}
                  </span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                {hifzBookmark && onJumpToHifzBookmark && (
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToHifzBookmark();
                      setQuickControlsOpen(false);
                    }}
                    className="min-h-[40px] px-3 rounded-xl gold-cta text-xs font-bold cursor-pointer"
                  >
                    بچە سەر حفظێ
                  </button>
                )}

                {onToggleReadPage && (
                  <button
                    type="button"
                    onClick={() => onToggleReadPage(mushafPage, activeMushafJuz)}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                      isCurrentPageRead
                        ? 'bg-emerald-700 text-white border-emerald-500'
                        : 'bg-[#08150e] border-[#c8a951]/40 text-[#efd077]'
                    }`}
                  >
                    {isCurrentPageRead ? 'لاپەڕە تۆماربوو ✓' : 'تۆمارکرنا ڤێ لاپەڕێ'}
                  </button>
                )}

                {mode === 'mushaf' && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuickControlsOpen(false);
                      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                        setMobileTafsirOpen(true);
                      } else {
                        setTimeout(() => {
                          document
                            .getElementById('mushaf-tafsir-panel')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }, 60);
                      }
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-[#08150e] border border-[#c8a951]/40 text-xs font-bold text-[#efd077] cursor-pointer"
                  >
                    تەفسیرا م. تەحسین دوسکی
                  </button>
                )}
              </div>
            </div>

            {/* Fullscreen, Focus Mode, Wide Page & Offline Manager */}
            <div className="grid grid-cols-2 gap-2">
              {!isFullscreen && (
                <button
                  type="button"
                  onClick={() => {
                    setQuickControlsOpen(false);
                    setIsFullscreen(true);
                  }}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl bg-[#08150e] border border-[#c8a951]/40 text-xs font-bold text-[#efd077] cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>فول سکرین</span>
                </button>
              )}

              {!isFullscreen && (
                <button
                  type="button"
                  onClick={() => {
                    setFocusMode((v) => !v);
                    setQuickControlsOpen(false);
                  }}
                  className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                    focusMode
                      ? 'gold-cta border-transparent'
                      : 'bg-[#08150e] border-[#c8a951]/40 text-[#efd077]'
                  }`}
                >
                  <Focus className="w-3.5 h-3.5" />
                  <span>شێوازێ تەرکیزێ</span>
                </button>
              )}

              {mode === 'mushaf' && (
                <button
                  type="button"
                  onClick={() => setWideMushaf((v) => !v)}
                  className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                    wideMushaf
                      ? 'gold-cta border-transparent'
                      : 'bg-[#08150e] border-[#c8a951]/40 text-[#efd077]'
                  }`}
                >
                  {wideMushaf ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span>پەڕێ مەزن</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setQuickControlsOpen(false);
                  setOfflineModalOpen(true);
                }}
                className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                  isCurrentSurahOffline
                    ? 'bg-emerald-900/50 border-emerald-400/50 text-emerald-200'
                    : 'bg-[#08150e] border-[#c8a951]/40 text-[#efd077]'
                }`}
              >
                {isCurrentSurahOffline ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <CloudDownload className="w-3.5 h-3.5" />
                )}
                <span>بێ ئینتەرنێت</span>
              </button>
            </div>

            <form
              onSubmit={(e) => {
                handlePageJumpSubmit(e);
                setQuickControlsOpen(false);
              }}
              className="flex items-center gap-2 pt-2 border-t border-[#c8a951]/20"
            >
              <span className="text-xs text-[#c8d4cc] shrink-0">لاپەڕە:</span>
              <input
                type="number"
                min={1}
                max={604}
                value={pageJump}
                onChange={(e) => setPageJump(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl bg-[#07120c] border border-[#c8a951]/35 text-sm font-bold text-center text-[#efd077] tabular-nums"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl gold-cta text-xs font-bold cursor-pointer"
              >
                {t.goToPage}
              </button>
            </form>
          </div>
        </div>,
        document.body
      )}

      <AyahCardModal
        ayah={cardModalAyah}
        lang={lang}
        t={t}
        onClose={() => setCardModalAyah(null)}
      />

      <OfflineManagerModal
        isOpen={offlineModalOpen}
        onClose={() => setOfflineModalOpen(false)}
        reciterId={reciterId}
        onChangeReciter={onChangeReciter}
        activeSurahNumber={activeMushafSurahNum}
        onOfflineStateChanged={() => {
          setOfflineVersion((v) => v + 1);
          if (error) loadContent();
        }}
      />
    </div>
  );
};
