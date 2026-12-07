import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Pause,
  PenTool,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import {
  AyahData,
  BookmarkItem,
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
  fetchMushafPage,
  fetchMushafPageWords,
  toArabicIndicNumber,
} from '../services/quranApi';
import {
  isSurahAudioDownloaded,
  resolvePlayableAudioUrl,
} from '../services/offlineStorage';
import {
  getBadiniTafsirForAyah,
  loadBadiniTafsirLines,
} from '../services/badiniTafsir';
import { AyahCardModal } from './AyahCardModal';
import { OfflineManagerModal } from './OfflineManagerModal';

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
  t: Translations;
  onOpenIndex?: () => void;
  onChangeMode: (mode: ReaderMode) => void;
  onSelectSurah: (surahNumber: number, ayahNumber?: number) => void;
  onSelectPage: (pageNumber: number) => void;
  onChangeReciter: (reciterId: string) => void;
  onSelectRepeatCount?: (count: number) => void;
  onPlayQueue: (ayahs: AyahData[], startIndex: number) => void;
  onTogglePlayPause: () => void;
  onPauseAyahAudio: () => void;
  onToggleBookmark: (ayah: AyahData, note?: string) => void;
  onUpdateBookmarkNote: (globalAyahNumber: number, note: string) => void;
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

function renderTajweedMarkup(markup: string, isNightPaper: boolean): React.ReactNode {
  if (!markup.includes('<rule')) return markup;

  const nodes: React.ReactNode[] = [];
  const stack: string[] = [];
  let i = 0;
  let keyIdx = 0;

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
      if (color) {
        nodes.push(
          <span key={`tj-${keyIdx++}`} style={{ color }}>
            {textSlice}
          </span>
        );
      } else {
        nodes.push(<React.Fragment key={`tj-${keyIdx++}`}>{textSlice}</React.Fragment>);
      }
    }
    i = end;
    if (i === markup.length) break;
    if (markup[i] === '<' && !markup.startsWith('<rule', i) && !markup.startsWith('</rule>', i)) {
      const gt = markup.indexOf('>', i);
      i = gt === -1 ? i + 1 : gt + 1;
    }
  }

  return nodes;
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
  t,
  onChangeMode,
  onSelectSurah,
  onSelectPage,
  onChangeReciter,
  onSelectRepeatCount,
  onPlayQueue,
  onTogglePlayPause,
  onPauseAyahAudio,
  onToggleBookmark,
  onUpdateLastRead,
}) => {
  const [pageData, setPageData] = useState<MushafPageData | null>(null);
  const [pageWordsMap, setPageWordsMap] = useState<Record<string, WordToken[]>>({});
  const [wordsReadyPage, setWordsReadyPage] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [paper, setPaper] = useState<MushafPaper>('parchment');
  const [penMode, setPenMode] = useState<PenMode>('ayah');
  const [continuousWordPen, setContinuousWordPen] = useState<boolean>(false);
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

  const [showTajweed, setShowTajweed] = useState(true);
  const [showBadini, setShowBadini] = useState(true);
  const [showEn, setShowEn] = useState(false);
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

  const surahMeta = SURAHS.find((s) => s.number === surahNumber) ?? SURAHS[0];

  useEffect(() => {
    continuousWordPenRef.current = continuousWordPen;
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
    if (wordAudioRef.current) {
      wordAudioRef.current.pause();
      wordAudioRef.current.onended = null;
    }
    setIsWordPenPlaying(false);
  };

  const loadContent = async () => {
    setLoading(true);
    setError(false);
    try {
      const [rawPageData, wordsMap] = await Promise.all([
        fetchMushafPage(mushafPage),
        mode === 'mushaf'
          ? fetchMushafPageWords(mushafPage).catch(() => ({} as Record<string, WordToken[]>))
          : Promise.resolve({} as Record<string, WordToken[]>),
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

      setPageData(data);
      setPageWordsMap(wordsMap);
      setWordsReadyPage(
        mode === 'mushaf' && Object.keys(wordsMap).length > 0 ? mushafPage : null
      );
      setPageJump(String(mushafPage));

      if (data.ayahs.length > 0) {
        const matchedTarget = targetAyah
          ? data.ayahs.find(
              (a) => a.surahNumber === surahNumber && a.numberInSurah === targetAyah
            )
          : undefined;
        const active = matchedTarget ?? data.ayahs[0];
        setSelectedMushafAyah(active);
        onUpdateLastRead(active.surahNumber, active.numberInSurah, mushafPage, mode);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surahNumber, mode, mushafPage]);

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
      if (mode === 'mushaf') {
        fetchMushafPageWords(mushafPage + 1).catch(() => null);
      }
    }
  }, [mode, mushafPage]);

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

  // Sync selected Tafsir panel & smooth scroll as Ayah Reading Pen advances
  useEffect(() => {
    if (playingGlobalAyah && mode === 'mushaf' && pageData) {
      const found = pageData.ayahs.find((a) => a.number === playingGlobalAyah);
      if (found) {
        setSelectedMushafAyah(found);
        const key = `${found.surahNumber}:${found.numberInSurah}`;
        const el = document.querySelector(`[data-verse-key="${key}"]`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    }
  }, [playingGlobalAyah, mode, pageData]);

  // Stop word audio if user switches pen mode or leaves mushaf view
  useEffect(() => {
    if (mode !== 'mushaf' || penMode !== 'word') {
      stopWordPenAudio();
    }
  }, [mode, penMode]);

  useEffect(() => {
    return () => {
      if (wordAudioRef.current) {
        wordAudioRef.current.pause();
        wordAudioRef.current.onended = null;
      }
    };
  }, []);

  // Scroll to targeted Surah/Ayah when opening a Surah directly
  useEffect(() => {
    if (!loading && pageData && targetAyah) {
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
    }
    const audio = wordAudioRef.current;
    const playSeq = ++wordPlaySeqRef.current;
    let triedFallback = false;

    const advanceToNextWord = () => {
      if (wordPlaySeqRef.current !== playSeq) return;
      if (!continuousWordPenRef.current) {
        setIsWordPenPlaying(false);
        return;
      }
      const list = orderedPageWordsRef.current;
      const curIdx = list.findIndex((w) => w.id === word.id);
      if (curIdx >= 0 && curIdx + 1 < list.length) {
        playWordAt(list[curIdx + 1]);
      } else if (mushafPage < 604) {
        pendingAutoWordPageRef.current = mushafPage + 1;
        onSelectPage(mushafPage + 1);
      } else {
        setIsWordPenPlaying(false);
      }
    };

    const tryFallbackOrAdvance = () => {
      if (wordPlaySeqRef.current !== playSeq) return;
      if (!triedFallback && word.fallbackAudioUrl) {
        triedFallback = true;
        audio.src = word.fallbackAudioUrl;
        audio.load();
        audio.play().catch(() => advanceToNextWord());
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
        audio.load();
        audio.play().catch(() => tryFallbackOrAdvance());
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
      playWordAt(orderedPageWords[0]);
    }
  };

  const handleTapMushafAyah = (ayah: AyahData, idx: number) => {
    stopWordPenAudio();
    setSelectedMushafAyah(ayah);
    if (penMode === 'ayah' && pageData) {
      if (continuousWordPenRef.current) {
        onPlayQueue(pageData.ayahs, idx);
      } else {
        onPlayQueue([ayah], 0);
      }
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
    if (mode === 'mushaf' && orderedPageWords.length > 0) {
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
    if (mode === 'mushaf' && orderedPageWords.length > 0) {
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
        // Clicking Ayah end rosette reads the Ayah with Ayah Pen
        stopWordPenAudio();
        setSelectedMushafAyah(matched.ayah);
        if (pageData) {
          if (continuousWordPenRef.current) {
            onPlayQueue(pageData.ayahs, matched.index);
          } else {
            onPlayQueue([matched.ayah], 0);
          }
        }
      }
    } else if (penMode === 'ayah') {
      handleTapMushafAyah(matched.ayah, matched.index);
    } else {
      // Normal mode: select Ayah for Badini Tafsir without auto-playing audio
      setSelectedMushafAyah(matched.ayah);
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

    // Fill word lines first
    for (let ln = 1; ln <= totalLines; ln++) {
      const tokens = lineMap.get(ln);
      if (tokens && tokens.length > 0) {
        const wordCount = tokens.filter((tk) => tk.charType === 'word').length;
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

  const activeMushafSurahNum = pageData?.ayahs[0]?.surahNumber ?? surahNumber;
  const activeMushafJuz = pageData?.ayahs[0]?.juz ?? surahMeta.startJuz;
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
    <div className="max-w-[1460px] mx-auto px-1.5 sm:px-4 lg:px-6 py-3 sm:py-6 pb-28 space-y-4">
      {/* Organized Mushaf & Reading Pen Control Bar */}
      <div className="emerald-card rounded-2xl p-3 sm:p-4 space-y-2.5">
        {/* Row 1: Reciter + Surah Selectors & Reader Mode Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <div className="grid grid-cols-2 gap-2 flex-1">
            <select
              value={reciterId}
              onChange={(e) => onChangeReciter(e.target.value)}
              aria-label={t.reciterLabel}
              dir="rtl"
              className="w-full h-9 px-3 rounded-xl border border-[#c8a951]/35 bg-[#0b1b12] text-xs font-medium text-[#f4f1e8] truncate cursor-pointer"
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {`${r.nameAr} (${r.styleAr})`}
                </option>
              ))}
            </select>

            <select
              value={selectedMushafAyah?.surahNumber ?? activeMushafSurahNum}
              onChange={(e) => {
                const sNum = Number(e.target.value);
                onSelectSurah(sNum, 1);
              }}
              aria-label={t.surahTab}
              dir="rtl"
              className="w-full h-9 px-3 rounded-xl border border-[#c8a951]/35 bg-[#0b1b12] text-xs font-medium text-[#f4f1e8] truncate cursor-pointer"
            >
              {SURAHS.map((s) => (
                <option key={s.number} value={s.number}>
                  {toArabicIndicNumber(s.number)}. سورة {s.nameAr}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 lg:inline-flex items-center gap-1 p-1 rounded-xl bg-[#09160e] border border-[#c8a951]/25 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (mode !== 'mushaf') {
                  onChangeMode('mushaf');
                }
              }}
              className={`px-4 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap text-center cursor-pointer transition-colors ${
                mode === 'mushaf' ? 'gold-cta font-bold' : 'text-[#c8d4cc] hover:text-white'
              }`}
            >
              موسحەف
            </button>
            <button
              type="button"
              onClick={() => {
                if (mode !== 'verse') {
                  onChangeMode('verse');
                }
              }}
              className={`px-4 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap text-center cursor-pointer transition-colors ${
                mode === 'verse' ? 'gold-cta font-bold' : 'text-[#c8d4cc] hover:text-white'
              }`}
            >
              ئایەت ب ئایەت
            </button>
          </div>
        </div>

        {/* Row 2: Reading Pen Mode (Mushaf) + Theme, Tajweed, Font Size & Play Page */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 pt-2 border-t border-[#c8a951]/15">
          {mode === 'mushaf' && (
            <div className="flex items-center justify-between sm:justify-start gap-1.5 p-1 rounded-xl bg-[#09160e] border border-[#e4ba5a]/40 overflow-x-auto">
              <span className="inline-flex items-center gap-1 px-2 text-[11px] font-bold text-[#efd077] whitespace-nowrap shrink-0">
                <PenTool className="w-3.5 h-3.5" />
                <span>قەلەمێ خواندنێ:</span>
              </span>
              <div className="flex items-center gap-1 flex-1 sm:flex-initial justify-end">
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
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      penMode === pm.id ? 'gold-cta' : 'text-[#cbd6cf] hover:text-white'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <select
                value={paper}
                onChange={(e) => setPaper(e.target.value as MushafPaper)}
                aria-label="ڕەنگێ پەڕێ"
                className="h-9 px-3 rounded-xl border border-[#c8a951]/35 bg-[#0b1b12] text-xs font-medium text-[#f4f1e8] cursor-pointer"
              >
                <option value="parchment">پەڕا موسحەفێ</option>
                <option value="night">پەڕا شەڤێ</option>
                <option value="white">پەڕا سپی</option>
              </select>

              {mode === 'mushaf' && (
                <button
                  type="button"
                  onClick={() => setShowTajweed((v) => !v)}
                  className={`h-9 px-3 rounded-xl text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                    showTajweed
                      ? 'gold-cta border-transparent'
                      : 'bg-[#0b1b12] border-[#c8a951]/35 text-[#c8d4cc]'
                  }`}
                >
                  تەجوید
                </button>
              )}

              <button
                type="button"
                onClick={() => setHifzMode((v) => !v)}
                aria-pressed={hifzMode}
                title="شێوازێ ژبەرکرنا قورئانێ (حفظ القرآن)"
                className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  hifzMode
                    ? 'gold-cta border-transparent'
                    : 'bg-[#0b1b12] border-[#c8a951]/35 text-[#efd077] hover:border-[#efd077]'
                }`}
              >
                {hifzMode ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                <span>ژبەرکرن</span>
              </button>

              <div className="inline-flex items-center h-9 border border-[#c8a951]/35 rounded-xl overflow-hidden bg-[#0b1b12]">
                <button
                  type="button"
                  onClick={() => setFontScale((s) => Math.max(16, s - 2))}
                  aria-label="بچووککرنا خەتی"
                  className="h-full px-2.5 text-xs font-bold text-[#f4f1e8] hover:bg-white/10 cursor-pointer"
                >
                  A-
                </button>
                <span className="px-2 text-[11px] text-[#efd077] tabular-nums font-mono-num">
                  {fontScale}
                </span>
                <button
                  type="button"
                  onClick={() => setFontScale((s) => Math.min(50, s + 2))}
                  aria-label="مەزنکرنا خەتی"
                  className="h-full px-2.5 text-xs font-bold text-[#f4f1e8] hover:bg-white/10 border-s border-[#c8a951]/25 cursor-pointer"
                >
                  A+
                </button>
              </div>

              {mode === 'mushaf' && (
                <button
                  type="button"
                  onClick={() => setWideMushaf((v) => !v)}
                  aria-pressed={wideMushaf}
                  title="مەزنکرنا لاپەڕێ موسحەفێ"
                  className={`hidden lg:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                    wideMushaf
                      ? 'gold-cta border-transparent'
                      : 'bg-[#0b1b12] border-[#c8a951]/35 text-[#efd077] hover:border-[#efd077]'
                  }`}
                >
                  {wideMushaf ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                  <span>پەڕێ مەزن</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {mode === 'mushaf' && (
                <button
                  type="button"
                  onClick={() => {
                    document
                      .getElementById('mushaf-tafsir-panel')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  title="چوونا سەر تەفسیرا بادینی یا ڤێ ئایەتێ"
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#0b1b12] border border-[#c8a951]/45 text-xs font-semibold text-[#efd077] hover:border-[#efd077] whitespace-nowrap cursor-pointer transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>تەفسیر</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setOfflineModalOpen(true)}
                title="دابەزاندنا موسحەف و دەنگان بۆ بێ ئینتەرنێت"
                className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  isCurrentSurahOffline
                    ? 'bg-emerald-900/50 border-emerald-400/50 text-emerald-200 hover:bg-emerald-900/70'
                    : 'bg-[#0b1b12] border-[#c8a951]/35 text-[#efd077] hover:border-[#efd077]'
                }`}
              >
                {isCurrentSurahOffline ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <CloudDownload className="w-3.5 h-3.5" />
                )}
                <span>بێ ئینتەرنێت</span>
              </button>

              {pageData && pageData.ayahs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    stopWordPenAudio();
                    const list = pageData.ayahs;
                    const isThisPlaying =
                      isAudioPlaying && list.some((a) => a.number === playingGlobalAyah);
                    if (isThisPlaying) onTogglePlayPause();
                    else onPlayQueue(list, 0);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl gold-cta text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  {isAudioPlaying &&
                  pageData.ayahs.some((a) => a.number === playingGlobalAyah) ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>ڕاوەستاندن</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>خواندنا لاپەڕێ</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Active Reading Pen Status & Optional Auto-Continue Toggle */}
      {mode === 'mushaf' && penMode !== 'off' && (
        <div className="rounded-2xl bg-[#11281b] border border-[#e4ba5a]/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#f4f1e8]">
            <PenTool className="w-4 h-4 text-[#efd077] shrink-0" />
            <span>
              {penMode === 'word'
                ? continuousWordPen
                  ? 'قەلەمێ پەیڤ ب پەیڤ ب بەردەوامی چالاکە: ل سەر هەر پەیڤەکێ بدە دێ ب دووڤدا خوینیت'
                  : 'قەلەمێ پەیڤ ب پەیڤ: ل سەر هەر پەیڤەکێ بدە دێ ب تنێ وێ پەیڤێ خوینیت'
                : continuousWordPen
                ? 'قەلەمێ ئایەتان ب بەردەوامی چالاکە: دێ ژ وێ ئایەتێ ب بەردەوامی خوینیت'
                : 'قەلەمێ ئایەتان: ل سەر هەر ئایەتەکێ بدە دێ ب تنێ وێ ئایەتێ خوینیت'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setContinuousWordPen((v) => !v)}
              aria-pressed={continuousWordPen}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                continuousWordPen
                  ? 'gold-cta border-transparent'
                  : 'bg-[#09160e] border-[#c8a951]/25 text-[#9eb2a5] hover:border-[#efd077]/60'
              }`}
            >
              <Repeat className="w-3 h-3" />
              <span>بەردەوامبوونا قەلەمی: {continuousWordPen ? 'چالاک' : 'نەچالاک'}</span>
            </button>

            {penMode === 'word' && (
              <button
                type="button"
                onClick={handleToggleWordPenPlay}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full gold-cta text-[11px] font-bold cursor-pointer"
              >
                {isWordPenPlaying ? (
                  <>
                    <Pause className="w-3 h-3" />
                    <span>ڕاوەستاندنا قەلەمی</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" />
                    <span>دەستپێکرن</span>
                  </>
                )}
              </button>
            )}

            {penMode === 'word' && activeWord && (
              <div className="flex items-center gap-2.5 px-3 py-1 rounded-full bg-[#09160e] border border-[#e4ba5a]/45">
                <Volume2 className="w-3.5 h-3.5 text-[#efd077]" />
                <span className="font-quran text-lg text-[#efd077]">
                  {activeWord.word.textUthmani}
                </span>
                {activeWord.word.transliteration && (
                  <span className="text-xs text-[#c8d4cc]" dir="ltr">
                    ({activeWord.word.transliteration})
                  </span>
                )}
              </div>
            )}
          </div>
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
            className={`${
              wideMushaf ? 'lg:col-span-12 max-w-5xl mx-auto w-full' : 'lg:col-span-8 xl:col-span-9'
            } ${paperClass} rounded-2xl p-1.5 sm:p-4 border-2 ${
              isNightPaper ? 'border-[#b99345]/70' : 'border-[#b38939]/80'
            }`}
          >
            {/* Outer Running Header (above inner border, like printed Qurans) */}
            <div
              className={`flex items-center justify-between px-2 sm:px-4 pb-2 font-amiri text-xs sm:text-sm tabular-nums ${
                isNightPaper ? 'text-[#f3d77f]' : 'text-[#6c4f1d]'
              }`}
            >
              <span className="font-bold">
                {t.juzLabel} {toArabicIndicNumber(activeMushafJuz)}
              </span>

              <span className="inline-flex items-center gap-1.5 text-[11px] opacity-80">
                <span>۞</span>
                <span className="font-bold text-sm sm:text-base">
                  سُورَةُ {pageData.ayahs[0]?.surahNameAr?.replace(/^سُورَةُ\s*/u, '')}
                </span>
                <span>۞</span>
              </span>

              <span className="font-bold">
                {t.pageLabel} {toArabicIndicNumber(pageData.pageNumber)}
              </span>
            </div>

            {/* Double Illuminated Inner Mushaf Frame */}
            <div
              className={`relative rounded-xl border-2 p-1 sm:p-2.5 ${
                isNightPaper ? 'border-[#b99345]/75' : 'border-[#9e742a]/85'
              }`}
            >
              {/* Inner hairline border without corner ornaments */}
              <div
                className={`relative rounded-lg border px-2 py-3.5 sm:px-7 sm:py-6 ${
                  isNightPaper
                    ? 'border-[#b99345]/45 bg-[#0a1710]/35'
                    : 'border-[#b38939]/55 bg-[#fffcf2]/45'
                }`}
              >

                {/* 15-LINE PRINTED MUSHAF BODY */}
                {mushafLines ? (
                  <div
                    dir="rtl"
                    style={{
                      fontSize: `clamp(${Math.max(
                        14.5,
                        Math.round(fontScale * 0.62)
                      )}px, ${((fontScale / 24) * 4.55).toFixed(2)}vw, ${fontScale}px)`,
                    }}
                    className={`font-quran ${
                      pageData.pageNumber <= 2
                        ? 'my-2 sm:my-4 mx-auto max-w-3xl rounded-2xl border-2 border-[#b38939]/65 px-3 py-5 sm:px-10 sm:py-8 space-y-2.5'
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
                      const firstLineVerseKey = slot.tokens[0]?.verseKey;
                      const matchedFirst = firstLineVerseKey
                        ? ayahByKey.get(firstLineVerseKey)?.ayah
                        : undefined;
                      const isSajdaLine = Boolean(
                        matchedFirst?.sajda &&
                          slot.tokens[0]?.ayahNumberInSurah === matchedFirst.numberInSurah &&
                          slot.tokens[0]?.position === 1
                      );

                      return (
                        <div
                          key={`line-words-${lineIdx}`}
                          className="relative group/line"
                        >
                          {isSajdaLine && (
                            <span
                              title="سجدة التلاوة"
                              className={`hidden sm:flex absolute -end-6 top-1/2 -translate-y-1/2 text-sm select-none ${
                                isNightPaper ? 'text-[#f3d77f]' : 'text-[#9E742A]'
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
                              const isWordActive =
                                activeWord?.word.id === token.id &&
                                activeWord.verseKey === token.verseKey;
                              const isHovered = hoveredVerseKey === token.verseKey;

                              if (token.charType === 'end') {
                                return (
                                  <React.Fragment key={`${token.id}-${tIdx}`}>
                                    <span
                                      role="button"
                                      tabIndex={0}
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
                                      className={`font-amiri text-[0.76em] cursor-pointer select-none px-0.5 rounded transition-colors inline ${
                                        isAyahPlaying
                                          ? isNightPaper
                                            ? 'text-[#f3d77f] bg-emerald-500/30'
                                            : 'text-[#114B36] bg-[#e4ba5a]/45 font-bold'
                                          : isNightPaper
                                          ? 'text-amber-300'
                                          : 'text-[#8c631d]'
                                      }`}
                                    >
                                      ﴿{token.textUthmani}﴾
                                    </span>
                                    {tIdx < slot.tokens.length - 1 ? ' ' : ''}
                                  </React.Fragment>
                                );
                              }

                              const isHiddenWord = isMushafTokenHidden(token);

                              return (
                                <React.Fragment key={`${token.id}-${tIdx}`}>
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
                                        : isAyahSelected
                                        ? isNightPaper
                                          ? 'bg-[#e4ba5a]/15'
                                          : 'bg-[#e4ba5a]/22'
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
                    className={`font-quran leading-[2.4] ${
                      pageData.pageNumber <= 2 ? 'text-center py-4' : 'text-justify'
                    }`}
                  >
                    {pageData.ayahs.map((ayah, idx) => {
                      const isNewSurahStart = ayah.numberInSurah === 1;
                      const sMeta = SURAHS.find((s) => s.number === ayah.surahNumber);
                      const isSelected = selectedMushafAyah?.number === ayah.number;
                      const isPlaying = playingGlobalAyah === ayah.number;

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

                          <span
                            role="button"
                            tabIndex={0}
                            data-verse-key={`${ayah.surahNumber}:${ayah.numberInSurah}`}
                            onClick={() => {
                              if (hifzMode) {
                                handleToggleRevealAyah(`${ayah.surahNumber}:${ayah.numberInSurah}`);
                                setSelectedMushafAyah(ayah);
                              } else {
                                handleTapMushafAyah(ayah, idx);
                              }
                            }}
                            className={`cursor-pointer rounded-md px-1 transition-colors inline ${
                              isPlaying
                                ? 'bg-emerald-600/20'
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
                                isNightPaper ? 'text-amber-400' : 'text-[#9E742A]'
                              }`}
                            >
                              ﴿{toArabicIndicNumber(ayah.numberInSurah)}﴾
                            </span>{' '}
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

          {/* Adjacent Badini Tafsir & Reading Pen Side Panel */}
          <aside
            id="mushaf-tafsir-panel"
            className={`${
              wideMushaf ? 'lg:col-span-12 max-w-5xl mx-auto w-full' : 'lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20'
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
                      {t.juzLabel} {selectedMushafAyah.juz} · {t.pageLabel}{' '}
                      {selectedMushafAyah.page}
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
                          onPlayQueue(pageData.ayahs, Math.max(0, idx));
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

                <div className="space-y-1.5 pt-3 border-t border-[#c8a951]/20">
                  <p className="text-xs font-bold text-[#efd077]">{t.tafsirBadiniLabel}</p>
                  <p dir="rtl" className="text-sm text-[#e4ece7] leading-relaxed">
                    {selectedMushafAyah.textKu || 'تەفسیرا بادینی بۆ ڤێ ئایەتێ بەردەستە.'}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-sm text-[#b9c8be]">{t.selectAyahHint}</p>
            )}
          </aside>
        </div>
      )}

      {/* VERSE STUDY MODE (PAGE-BY-PAGE WITH BADINI TAFSIR UNDERNEATH) */}
      {!loading && !error && mode === 'verse' && pageData && (
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBadini((v) => !v)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  showBadini ? 'gold-cta' : 'emerald-card text-[#c8d4cc]'
                }`}
              >
                {t.tafsirBadiniLabel}
              </button>
              <button
                type="button"
                onClick={() => setShowEn((v) => !v)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  showEn ? 'gold-cta' : 'emerald-card text-[#c8d4cc]'
                }`}
              >
                {t.showEnglish}
              </button>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full emerald-card text-xs font-bold text-[#efd077] tabular-nums">
              <span>
                {t.juzLabel} {toArabicIndicNumber(activeMushafJuz)}
              </span>
              <span>·</span>
              <span>
                {t.pageLabel} {toArabicIndicNumber(pageData.pageNumber)} /{' '}
                {toArabicIndicNumber(604)}
              </span>
            </div>
          </div>

          <div
            className={`${paperClass} rounded-2xl border-2 ${
              isNightPaper ? 'border-[#b99345]/70' : 'border-[#b38939]/80'
            } p-4 sm:p-8 space-y-6`}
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
                {t.juzLabel} {toArabicIndicNumber(activeMushafJuz)}
              </span>
              <span className="font-bold text-sm sm:text-base">
                سُورَةُ {pageData.ayahs[0]?.surahNameAr?.replace(/^سُورَةُ\s*/u, '')}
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
                const bookmarkEntry = bookmarks.find(
                  (b) => b.globalAyahNumber === ayah.number
                );

                return (
                  <React.Fragment key={ayah.number}>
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
                      className={`py-5 sm:py-6 space-y-3.5 ${
                        isPlayingThis ? 'bg-[#e4ba5a]/15 -mx-3 sm:-mx-4 px-3 sm:px-4 rounded-xl' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold opacity-75 tabular-nums">
                          {sMeta?.nameAr} · {toArabicIndicNumber(ayah.surahNumber)}:
                          {toArabicIndicNumber(ayah.numberInSurah)}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              isPlayingThis ? onTogglePlayPause() : onPlayQueue(pageData.ayahs, idx)
                            }
                            className="p-2 rounded-full bg-[#114B36] text-white cursor-pointer"
                            title={t.listenVerse}
                          >
                            {isPlayingThis && isAudioPlaying ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                          </button>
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
                          <button
                            type="button"
                            onClick={() => handleCopy(ayah)}
                            className="p-2 rounded-full border border-[#c8ac71]/50 cursor-pointer"
                            title={t.copyAyah}
                          >
                            {copiedId === ayah.number ? (
                              <Check className="w-3.5 h-3.5 text-emerald-700" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCardModalAyah(ayah)}
                            className="p-2 rounded-full border border-[#c8ac71]/50 cursor-pointer"
                            title={t.shareCard}
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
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
                        className="font-quran text-right leading-[2.3]"
                      >
                        {hifzMode
                          ? ayah.textAr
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
                                        }
                                      }}
                                      className={
                                        hidden
                                          ? isNightPaper
                                            ? 'inline rounded px-1 cursor-pointer bg-[#173a26]/80 border-b-2 border-dashed border-[#e4ba5a]/55 select-none'
                                            : 'inline rounded px-1 cursor-pointer bg-[#e7d4a5]/65 border-b-2 border-dashed border-[#9e742a]/65 select-none'
                                          : undefined
                                      }
                                    >
                                      <span className={hidden ? 'opacity-0' : undefined}>{word}</span>
                                    </span>{' '}
                                  </React.Fragment>
                                );
                              })
                          : `${ayah.textAr} `}
                        <span
                          role={hifzMode ? 'button' : undefined}
                          onClick={() => {
                            if (hifzMode) {
                              handleToggleRevealAyah(
                                `${ayah.surahNumber}:${ayah.numberInSurah}`
                              );
                            }
                          }}
                          title={hifzMode ? 'ئاشکراکرن / ڤەشارتنا ئایەتێ' : undefined}
                          className={`font-amiri text-[0.8em] text-[#9E742A] ${
                            hifzMode ? 'cursor-pointer hover:underline' : ''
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

                      {showEn && ayah.textEn && (
                        <p dir="ltr" className="text-left text-sm opacity-80 leading-relaxed">
                          {ayah.textEn}
                        </p>
                      )}
                    </article>
                  </React.Fragment>
                );
              })}
            </div>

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
