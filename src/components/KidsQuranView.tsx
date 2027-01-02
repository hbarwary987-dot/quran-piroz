import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Eye,
  EyeOff,
  Gamepad2,
  Heart,
  Layers,
  Pause,
  PenTool,
  Play,
  Puzzle,
  Repeat,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Square,
  Star,
  Trophy,
  Volume2,
} from 'lucide-react';
import { SURAHS } from '../data/surahs';
import { AyahData, WordToken } from '../types/quran';
import {
  fetchMushafPageWords,
  fetchSurahWithTranslations,
  getAudioUrl,
  normalizeLegacyTanzilToQpcHafs,
  toArabicIndicNumber,
} from '../services/quranApi';
import { resolvePlayableAudioUrl } from '../services/offlineStorage';
import { KidsRamadanCorner } from './RamadanExtrasPanels';
import { RAMADAN_TEST_EVENT } from '../services/ramadanStore';
import { getRamadanStatus } from '../services/prayerApi';
import {
  ARABIC_LETTERS,
  ArabicLetterItem,
  HARAKAT_META,
  HarakatMode,
  KIDS_DUAS,
  KIDS_QUIZ,
  MAKHARIJ_REGIONS,
  MakhrajRegionId,
  QAIDA_LESSONS,
  QaidaWordLessonItem,
  QuizCategory,
  formatLetterWithHarakat,
  getExampleWordAudioUrl,
  getHarakatPhoneticKu,
  getLetterAudioUrl,
} from '../data/kidsAcademy';
import { MUSHAF_BISMILLAH } from '../data/i18n';
import { SectionEmblem } from './SectionEmblem';

function toMadinahSukun(text: string): string {
  return text.replace(/\u0652/g, '\u06E1');
}

function formatQuranDisplayText(text: string): string {
  if (!text) return text;
  // Already official QPC Hafs? Leave untouched so silent circle (كَانُواْ) & real iqlab stay 100% authentic.
  const hasLegacyTanween = /[\u064B\u064C\u064D][\u06ED\u06E2]|\u06DF/.test(text);
  const hasLegacyTatweel = /\u0640\u0670/.test(text);
  if (hasLegacyTanween || hasLegacyTatweel) {
    return normalizeLegacyTanzilToQpcHafs(text);
  }
  return text;
}

const MUSHAF_BISMI_ALLAH = 'بِسۡمِ اللَّهِ';
const MUSHAF_BISMI_WORD = 'بِسۡمِ';

function renderWithMushafBismillah(text: string, inheritColor = false): React.ReactNode {
  const normalized = toMadinahSukun(text);
  const tokenRegex = new RegExp(`(${MUSHAF_BISMILLAH}|${MUSHAF_BISMI_ALLAH}|${MUSHAF_BISMI_WORD})`, 'g');
  if (!tokenRegex.test(normalized)) return normalized;
  tokenRegex.lastIndex = 0;
  const parts = normalized.split(tokenRegex);
  return parts.map((part, idx) => {
    if (part === MUSHAF_BISMILLAH || part === MUSHAF_BISMI_ALLAH || part === MUSHAF_BISMI_WORD) {
      return (
        <span
          key={idx}
          dir="rtl"
          className={`font-quran font-normal text-[1.2em] leading-none select-none inline-block px-0.5 ${
            inheritColor ? 'text-current' : 'text-[#efd077]'
          }`}
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export interface KidsQuranViewProps {
  playingGlobalAyah: number | null;
  isAudioPlaying: boolean;
  onPlayQueue: (ayahs: AyahData[], startIndex: number) => void;
  onTogglePlayPause: () => void;
  onBack?: () => void;
}

type AcademyTab = 'surahs' | 'alphabet' | 'qaida' | 'kids_duas' | 'quiz';
type SurahFilter = 'all' | 'easy' | 'medium' | 'memorized';
type AlphabetSubTab = 'explore' | 'forms' | 'trace' | 'game';
type MakhrajFilter = 'all' | 'halq' | 'lisan' | 'shafatan' | 'heavy';
type GameModeType = 'letters' | 'harakat';

interface GameOption {
  letterItem: ArabicLetterItem;
  mode: HarakatMode;
}

function playSoftChime(freq = 660) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  } catch {
    // Ignore audio context errors
  }
}

export const KidsQuranView: React.FC<KidsQuranViewProps> = ({
  playingGlobalAyah,
  isAudioPlaying,
  onPlayQueue,
  onTogglePlayPause,
  onBack,
}) => {
  const juzAmmaSurahs = useMemo(
    () => SURAHS.filter((s) => s.number >= 78 || s.number === 1),
    []
  );

  const [academyTab, setAcademyTab] = useState<AcademyTab>('surahs');
  const [surahFilter, setSurahFilter] = useState<SurahFilter>('all');
  const [surahQuery, setSurahQuery] = useState('');

  const [selectedSurah, setSelectedSurah] = useState<number | null>(null);
  const [ayahs, setAyahs] = useState<AyahData[]>([]);
  const [wordsMap, setWordsMap] = useState<Record<string, WordToken[]>>({});
  const [activeWord, setActiveWord] = useState<WordToken | null>(null);
  const [loading, setLoading] = useState(false);

  // Kids Surah Hifz hide/reveal mode
  const [surahHifzHide, setSurahHifzHide] = useState(false);
  const [revealedKidsAyahs, setRevealedKidsAyahs] = useState<number[]>([]);
  const [kidsRamadanInfo, setKidsRamadanInfo] = useState(() => getRamadanStatus());
  const [showKidsRamadan, setShowKidsRamadan] = useState(
    () => getRamadanStatus().phase === 'active'
  );

  useEffect(() => {
    const sync = () => {
      const next = getRamadanStatus();
      setKidsRamadanInfo(next);
      if (next.phase === 'active') setShowKidsRamadan(true);
    };
    window.addEventListener(RAMADAN_TEST_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(RAMADAN_TEST_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Hifz repeat playback state inside selected surah
  const [repeatTarget, setRepeatTarget] = useState<1 | 3 | 5>(3);
  const [repeatingAyahNum, setRepeatingAyahNum] = useState<number | null>(null);
  const [repeatProgress, setRepeatProgress] = useState(0);
  const repeatCounterRef = useRef<{ ayah: number; current: number; max: number }>({
    ayah: 0,
    current: 0,
    max: 1,
  });
  const hifzAudioRef = useRef<HTMLAudioElement | null>(null);
  const wordAudioRef = useRef<HTMLAudioElement | null>(null);
  const duaAudioRef = useRef<HTMLAudioElement | null>(null);
  const letterAudioRef = useRef<HTMLAudioElement | null>(null);
  const sequenceTimerRef = useRef<number | null>(null);
  const [playingDuaId, setPlayingDuaId] = useState<string | null>(null);

  // Persistent kid academy progress
  const readIdArray = <T,>(key: string): T[] => {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  };
  const [memorized, setMemorized] = useState<number[]>(() =>
    readIdArray<number>('quran_kids_memorized')
  );
  const [practicedLetters, setPracticedLetters] = useState<string[]>(() =>
    readIdArray<string>('quran_kids_letters')
  );
  const [masteredWords, setMasteredWords] = useState<string[]>(() =>
    readIdArray<string>('quran_kids_words')
  );
  const [completedDuas, setCompletedDuas] = useState<string[]>(() =>
    readIdArray<string>('quran_kids_duas')
  );
  const [quizCorrectIds, setQuizCorrectIds] = useState<number[]>(() =>
    readIdArray<number>('quran_kids_quiz_ids')
  );

  // Alphabet & Makhraj Studio state
  const [alphabetSubTab, setAlphabetSubTab] = useState<AlphabetSubTab>('explore');
  const [harakatMode, setHarakatMode] = useState<HarakatMode>('fatha');
  const [makhrajFilter, setMakhrajFilter] = useState<MakhrajFilter>('all');
  const [selectedLetter, setSelectedLetter] = useState<ArabicLetterItem>(ARABIC_LETTERS[0]);
  const [playingSeqMode, setPlayingSeqMode] = useState<HarakatMode | null>(null);
  const [playingExample, setPlayingExample] = useState(false);

  // Qaida Word-Builder state
  const [qaidaLessonIdx, setQaidaLessonIdx] = useState(0);
  const [activeQaidaWordId, setActiveQaidaWordId] = useState<string | null>(null);
  const [activeQaidaSylIdx, setActiveQaidaSylIdx] = useState<number | null>(null);

  // Tracing Canvas state
  const traceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const traceDrawingRef = useRef(false);
  const traceLastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [traceColor, setTraceColor] = useState<string>('#f2d289');
  const [traceLineWidth, setTraceLineWidth] = useState<number>(10);
  const [showTraceGuide, setShowTraceGuide] = useState<boolean>(true);
  const [traceStrokeCount, setTraceStrokeCount] = useState<number>(0);
  const [traceSuccessNotice, setTraceSuccessNotice] = useState<boolean>(false);

  // Interactive Alphabet & Harakat Discovery Game state
  const [gameModeType, setGameModeType] = useState<GameModeType>('harakat');
  const [gameTarget, setGameTarget] = useState<GameOption>({
    letterItem: ARABIC_LETTERS[1],
    mode: 'fatha',
  });
  const [gameOptions, setGameOptions] = useState<GameOption[]>([
    { letterItem: ARABIC_LETTERS[1], mode: 'fatha' },
    { letterItem: ARABIC_LETTERS[1], mode: 'kasra' },
    { letterItem: ARABIC_LETTERS[1], mode: 'damma' },
    { letterItem: ARABIC_LETTERS[1], mode: 'madd' },
  ]);
  const [gamePickedIdx, setGamePickedIdx] = useState<number | null>(null);
  const [gameStreak, setGameStreak] = useState<number>(0);
  const [gameScore, setGameScore] = useState<number>(0);
  const [gameStarted, setGameStarted] = useState<boolean>(false);

  const [quizCategory, setQuizCategory] = useState<QuizCategory>('all');
  const [quizShuffleSeed, setQuizShuffleSeed] = useState(0);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem('quran_kids_memorized', JSON.stringify(memorized));
  }, [memorized]);

  useEffect(() => {
    localStorage.setItem('quran_kids_letters', JSON.stringify(practicedLetters));
  }, [practicedLetters]);

  useEffect(() => {
    localStorage.setItem('quran_kids_words', JSON.stringify(masteredWords));
  }, [masteredWords]);

  useEffect(() => {
    localStorage.setItem('quran_kids_duas', JSON.stringify(completedDuas));
  }, [completedDuas]);

  useEffect(() => {
    localStorage.setItem('quran_kids_quiz_ids', JSON.stringify(quizCorrectIds));
  }, [quizCorrectIds]);

  useEffect(() => {
    if (!selectedSurah) {
      stopHifzRepeat();
      setActiveWord(null);
      setSurahHifzHide(false);
      setRevealedKidsAyahs([]);
      return;
    }
    setLoading(true);
    setActiveWord(null);
    setSurahHifzHide(false);
    setRevealedKidsAyahs([]);
    fetchSurahWithTranslations(selectedSurah)
      .then(async (data) => {
        setAyahs(data);
        const pages = Array.from(new Set(data.map((a) => a.page)));
        const maps = await Promise.all(
          pages.map((pg) => fetchMushafPageWords(pg).catch(() => ({})))
        );
        const merged: Record<string, WordToken[]> = {};
        for (const m of maps) Object.assign(merged, m);
        setWordsMap(merged);
      })
      .finally(() => setLoading(false));
  }, [selectedSurah]);

  useEffect(() => {
    if (!selectedSurah || playingGlobalAyah === null) return;
    if (!ayahs.some((a) => a.number === playingGlobalAyah)) return;
    const el = document.querySelector(`[data-kids-ayah="${playingGlobalAyah}"]`);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [selectedSurah, playingGlobalAyah, ayahs]);

  const totalStars =
    memorized.length * 5 +
    completedDuas.length +
    Math.floor(practicedLetters.length / 3) +
    masteredWords.length * 2 +
    quizCorrectIds.length * 2;

  const levelInfo = useMemo(() => {
    if (totalStars >= 120)
      return { level: 5, title: 'حافزێ بچووک', nextTarget: 180, progress: 100 };
    if (totalStars >= 70)
      return {
        level: 4,
        title: 'پاڵەوانێ جزء عمّ',
        nextTarget: 120,
        progress: Math.round(((totalStars - 70) / 50) * 100),
      };
    if (totalStars >= 35)
      return {
        level: 3,
        title: 'خاندەڤانێ زیرەک',
        nextTarget: 70,
        progress: Math.round(((totalStars - 35) / 35) * 100),
      };
    if (totalStars >= 12)
      return {
        level: 2,
        title: 'دۆستێ قورئانێ',
        nextTarget: 35,
        progress: Math.round(((totalStars - 12) / 23) * 100),
      };
    return {
      level: 1,
      title: 'دەستپێکا گەش',
      nextTarget: 12,
      progress: Math.round((totalStars / 12) * 100),
    };
  }, [totalStars]);

  const badges = [
    {
      id: 'start',
      title: 'ئەستێرا دەستپێکێ',
      unlocked: memorized.length >= 1 || totalStars >= 5,
    },
    {
      id: 'letters',
      title: 'شارەزایێ پیتان',
      unlocked: practicedLetters.length >= 10,
    },
    {
      id: 'qaida',
      title: 'فێرخوازێ قاعیدێ',
      unlocked: masteredWords.length >= 6,
    },
    {
      id: 'duas',
      title: 'دوعاخوانێ بچووک',
      unlocked: completedDuas.length >= 5,
    },
    {
      id: 'quiz',
      title: 'پاڵەوانێ تاقیکرنێ',
      unlocked: quizCorrectIds.length >= 6,
    },
    {
      id: 'hafiz',
      title: 'حافزێ قورئانێ',
      unlocked: memorized.length >= 10,
    },
  ];

  const clearAudioSequence = useCallback(() => {
    if (sequenceTimerRef.current !== null) {
      window.clearTimeout(sequenceTimerRef.current);
      sequenceTimerRef.current = null;
    }
    setPlayingSeqMode(null);
    setPlayingExample(false);
    setActiveQaidaWordId(null);
    setActiveQaidaSylIdx(null);
  }, []);

  const stopDuaAndLetterAudio = useCallback(() => {
    clearAudioSequence();
    if (duaAudioRef.current) {
      duaAudioRef.current.pause();
      duaAudioRef.current.currentTime = 0;
    }
    if (letterAudioRef.current) {
      letterAudioRef.current.onended = null;
      letterAudioRef.current.pause();
      letterAudioRef.current.currentTime = 0;
    }
    setPlayingDuaId(null);
  }, [clearAudioSequence]);

  useEffect(() => {
    stopDuaAndLetterAudio();
  }, [academyTab, selectedSurah, stopDuaAndLetterAudio]);

  useEffect(() => {
    return () => {
      stopDuaAndLetterAudio();
    };
  }, [stopDuaAndLetterAudio]);

  const playAudioClip = useCallback(
    (url: string, onDone?: () => void) => {
      const el = letterAudioRef.current;
      if (!el || !url) {
        onDone?.();
        return;
      }
      if (duaAudioRef.current) {
        duaAudioRef.current.pause();
        duaAudioRef.current.currentTime = 0;
        setPlayingDuaId(null);
      }
      el.onended = null;
      el.onerror = null;
      el.pause();
      el.currentTime = 0;
      el.src = url;
      if (onDone) {
        el.onended = () => {
          el.onended = null;
          onDone();
        };
        el.onerror = () => {
          el.onerror = null;
          onDone();
        };
      }
      el.load();
      el.play().catch(() => {
        onDone?.();
      });
    },
    []
  );

  const playLetterAudio = useCallback(
    (item: ArabicLetterItem, mode: HarakatMode) => {
      clearAudioSequence();
      const url = getLetterAudioUrl(item.index, mode);
      playAudioClip(url);
    },
    [clearAudioSequence, playAudioClip]
  );

  const playExampleWordAudio = useCallback(
    (item: ArabicLetterItem) => {
      clearAudioSequence();
      setPlayingExample(true);
      playAudioClip(getExampleWordAudioUrl(item.index), () => {
        setPlayingExample(false);
      });
    },
    [clearAudioSequence, playAudioClip]
  );

  const playHarakatSequence = useCallback(
    (item: ArabicLetterItem) => {
      clearAudioSequence();
      const steps: HarakatMode[] = ['fatha', 'kasra', 'damma'];
      let stepIdx = 0;

      const runNext = () => {
        if (stepIdx >= steps.length) {
          setPlayingSeqMode(null);
          return;
        }
        const m = steps[stepIdx];
        setPlayingSeqMode(m);
        setHarakatMode(m);
        playAudioClip(getLetterAudioUrl(item.index, m), () => {
          stepIdx += 1;
          sequenceTimerRef.current = window.setTimeout(runNext, 260);
        });
      };

      runNext();
    },
    [clearAudioSequence, playAudioClip]
  );

  const stopHifzRepeat = () => {
    if (hifzAudioRef.current) {
      hifzAudioRef.current.pause();
      hifzAudioRef.current.currentTime = 0;
    }
    setRepeatingAyahNum(null);
    setRepeatProgress(0);
    repeatCounterRef.current = { ayah: 0, current: 0, max: 1 };
  };

  const startHifzRepeat = (ayah: AyahData) => {
    if (repeatingAyahNum === ayah.number) {
      stopHifzRepeat();
      return;
    }
    const url = getAudioUrl(
      'Alafasy_128kbps',
      ayah.number,
      ayah.surahNumber,
      ayah.numberInSurah
    );
    const el = hifzAudioRef.current;
    if (!el) return;

    repeatCounterRef.current = { ayah: ayah.number, current: 1, max: repeatTarget };
    setRepeatingAyahNum(ayah.number);
    setRepeatProgress(1);
    resolvePlayableAudioUrl(url)
      .then((playableUrl) => {
        if (repeatCounterRef.current.ayah !== ayah.number) return;
        el.src = playableUrl;
        el.load();
        return el.play();
      })
      .catch(() => stopHifzRepeat());
  };

  const handleHifzAudioEnded = () => {
    const state = repeatCounterRef.current;
    if (state.ayah && state.current < state.max) {
      state.current += 1;
      setRepeatProgress(state.current);
      if (hifzAudioRef.current) {
        hifzAudioRef.current.currentTime = 0;
        hifzAudioRef.current.play().catch(() => stopHifzRepeat());
      }
    } else {
      stopHifzRepeat();
    }
  };

  const toggleMemorized = (surahNum: number) => {
    setMemorized((prev) => {
      const adding = !prev.includes(surahNum);
      if (adding) playSoftChime(880);
      return adding ? [...prev, surahNum] : prev.filter((n) => n !== surahNum);
    });
  };

  const toggleMasteredWord = (wordId: string) => {
    setMasteredWords((prev) => {
      const adding = !prev.includes(wordId);
      if (adding) playSoftChime(880);
      return adding ? [...prev, wordId] : prev.filter((w) => w !== wordId);
    });
  };

  const playWord = (word: WordToken) => {
    setActiveWord(word);
    const el = wordAudioRef.current;
    if (!word.audioUrl || !el) return;

    const rawUrl = word.audioUrl;
    let triedFallback = false;
    el.onerror = () => {
      if (!triedFallback && word.fallbackAudioUrl) {
        triedFallback = true;
        resolvePlayableAudioUrl(word.fallbackAudioUrl)
          .then((fbPlayable) => {
            el.src = fbPlayable;
            el.load();
            return el.play();
          })
          .catch(() => null);
      }
    };
    resolvePlayableAudioUrl(rawUrl)
      .then((playableUrl) => {
        el.src = playableUrl;
        el.load();
        return el.play();
      })
      .catch(() => null);
  };

  const getLetterForms = (item: ArabicLetterItem) => {
    const isolated = item.letter;
    const initial = item.joinsNext ? `${item.letter}\u0640` : item.letter;
    const medial = item.joinsNext ? `\u0640${item.letter}\u0640` : `\u0640${item.letter}`;
    const final = `\u0640${item.letter}`;
    return [
      { key: 'isolated', label: 'جودا', glyph: isolated, word: item.exampleWord },
      { key: 'initial', label: 'دەستپێک', glyph: initial, word: item.initialSample },
      { key: 'medial', label: 'ناڤەڕاست', glyph: medial, word: item.medialSample },
      { key: 'final', label: 'دوماهی', glyph: final, word: item.finalSample },
    ] as const;
  };

  const togglePlayDua = (duaId: string) => {
    const el = duaAudioRef.current;
    if (!el) return;

    if (playingDuaId === duaId && !el.paused) {
      el.pause();
      el.currentTime = 0;
      setPlayingDuaId(null);
      return;
    }

    clearAudioSequence();
    if (letterAudioRef.current) {
      letterAudioRef.current.pause();
      letterAudioRef.current.currentTime = 0;
    }

    setPlayingDuaId(duaId);
    el.src = `/audio/duas/${duaId}.mp3`;
    el.load();
    el.play().catch(() => {
      setPlayingDuaId(null);
    });
  };

  const handleLetterClick = (item: ArabicLetterItem, modeOverride?: HarakatMode) => {
    const modeToPlay = modeOverride ?? harakatMode;
    setSelectedLetter(item);
    setTraceSuccessNotice(false);
    setPracticedLetters((prev) =>
      prev.includes(item.letter) ? prev : [...prev, item.letter]
    );
    playLetterAudio(item, modeToPlay);
  };

  const handleHarakatSelect = (mode: HarakatMode) => {
    setHarakatMode(mode);
    playLetterAudio(selectedLetter, mode);
  };

  const stepSelectedLetter = (delta: number) => {
    const currentIdx = ARABIC_LETTERS.findIndex((l) => l.letter === selectedLetter.letter);
    const nextIdx = (currentIdx + delta + ARABIC_LETTERS.length) % ARABIC_LETTERS.length;
    handleLetterClick(ARABIC_LETTERS[nextIdx]);
  };

  // Qaida syllable & auto-blend playback
  const playQaidaWordBlend = (word: QaidaWordLessonItem) => {
    clearAudioSequence();
    setActiveQaidaWordId(word.id);
    let idx = 0;

    const nextStep = () => {
      if (idx < word.syllables.length) {
        setActiveQaidaSylIdx(idx);
        const syl = word.syllables[idx];
        playAudioClip(syl.audioUrl, () => {
          idx += 1;
          sequenceTimerRef.current = window.setTimeout(nextStep, 220);
        });
      } else {
        setActiveQaidaSylIdx(null);
        playAudioClip(word.audioUrl, () => {
          setActiveQaidaWordId(null);
          setMasteredWords((prev) => (prev.includes(word.id) ? prev : [...prev, word.id]));
        });
      }
    };

    nextStep();
  };

  // Tracing Canvas initialization & clear/guide redraw
  const resetTraceCanvas = useCallback(() => {
    const canvas = traceCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    setTraceStrokeCount(0);
    setTraceSuccessNotice(false);
  }, []);

  useEffect(() => {
    if (academyTab === 'alphabet' && alphabetSubTab === 'trace') {
      const id = requestAnimationFrame(() => resetTraceCanvas());
      return () => cancelAnimationFrame(id);
    }
  }, [academyTab, alphabetSubTab, selectedLetter.letter, harakatMode, resetTraceCanvas]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handleTracePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    traceDrawingRef.current = true;
    traceLastPointRef.current = pt;
    const ctx = e.currentTarget.getContext('2d');
    if (ctx) {
      ctx.fillStyle = traceColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, traceLineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    setTraceStrokeCount((c) => c + 1);
  };

  const handleTracePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!traceDrawingRef.current || !traceLastPointRef.current) return;
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.strokeStyle = traceColor;
    ctx.lineWidth = traceLineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(traceLastPointRef.current.x, traceLastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    traceLastPointRef.current = pt;
  };

  const handleTracePointerUp = () => {
    traceDrawingRef.current = false;
    traceLastPointRef.current = null;
  };

  const completeTracingLetter = () => {
    playSoftChime(880);
    setPracticedLetters((prev) =>
      prev.includes(selectedLetter.letter) ? prev : [...prev, selectedLetter.letter]
    );
    setTraceSuccessNotice(true);
  };

  // Interactive Alphabet & Harakat Game Round Builder
  const startNewLetterGameRound = useCallback(
    (playAudio = true, modeOverride?: GameModeType) => {
      const activeModeType = modeOverride ?? gameModeType;
      if (activeModeType === 'harakat') {
        const targetLetter =
          ARABIC_LETTERS[Math.floor(Math.random() * ARABIC_LETTERS.length)];
        const allModes: HarakatMode[] = ['fatha', 'kasra', 'damma', 'sukun', 'shadda', 'madd'];
        const targetH = allModes[Math.floor(Math.random() * allModes.length)];
        const distractors = allModes
          .filter((m) => m !== targetH)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);
        const opts: GameOption[] = [targetH, ...distractors]
          .map((m) => ({ letterItem: targetLetter, mode: m }))
          .sort(() => Math.random() - 0.5);
        setGameTarget({ letterItem: targetLetter, mode: targetH });
        setGameOptions(opts);
        setGamePickedIdx(null);
        setGameStarted(true);
        if (playAudio) {
          playLetterAudio(targetLetter, targetH);
        }
      } else {
        const targetIdx = Math.floor(Math.random() * ARABIC_LETTERS.length);
        const pool = ARABIC_LETTERS.map((_, i) => i).filter((i) => i !== targetIdx);
        const distractors: number[] = [];
        while (distractors.length < 3 && pool.length > 0) {
          const pick = Math.floor(Math.random() * pool.length);
          distractors.push(pool.splice(pick, 1)[0]);
        }
        const targetLetter = ARABIC_LETTERS[targetIdx];
        const opts: GameOption[] = [targetIdx, ...distractors]
          .sort(() => Math.random() - 0.5)
          .map((idx) => ({ letterItem: ARABIC_LETTERS[idx], mode: 'plain' as HarakatMode }));
        setGameTarget({ letterItem: targetLetter, mode: 'plain' });
        setGameOptions(opts);
        setGamePickedIdx(null);
        setGameStarted(true);
        if (playAudio) {
          playLetterAudio(targetLetter, 'plain');
        }
      }
    },
    [gameModeType, playLetterAudio]
  );

  const handleGameOptionPick = (idx: number) => {
    if (gamePickedIdx !== null) return;
    setGamePickedIdx(idx);
    const chosen = gameOptions[idx];
    const isCorrect =
      chosen.letterItem.letter === gameTarget.letterItem.letter &&
      chosen.mode === gameTarget.mode;
    if (isCorrect) {
      playSoftChime(920);
      setGameStreak((s) => s + 1);
      setGameScore((s) => s + 1);
      setPracticedLetters((prev) =>
        prev.includes(gameTarget.letterItem.letter)
          ? prev
          : [...prev, gameTarget.letterItem.letter]
      );
    } else {
      playSoftChime(310);
      setGameStreak(0);
    }
  };

  const toggleDuaDone = (id: string) => {
    setCompletedDuas((prev) => {
      const adding = !prev.includes(id);
      if (adding) playSoftChime(784);
      return adding ? [...prev, id] : prev.filter((x) => x !== id);
    });
  };

  const filteredSurahs = useMemo(() => {
    return juzAmmaSurahs.filter((s) => {
      if (surahFilter === 'easy' && s.ayahCount > 10) return false;
      if (surahFilter === 'medium' && (s.ayahCount <= 10 || s.ayahCount > 25)) return false;
      if (surahFilter === 'memorized' && !memorized.includes(s.number)) return false;
      if (surahQuery.trim()) {
        const q = surahQuery.trim().toLowerCase();
        return (
          s.nameAr.includes(q) ||
          s.nameKu.toLowerCase().includes(q) ||
          s.meaningKu.toLowerCase().includes(q) ||
          String(s.number) === q
        );
      }
      return true;
    });
  }, [juzAmmaSurahs, surahFilter, surahQuery, memorized]);

  const filteredLetters = useMemo(() => {
    return ARABIC_LETTERS.filter((item) => {
      if (makhrajFilter === 'all') return true;
      if (makhrajFilter === 'halq') return item.makhrajRegion === 'halq';
      if (makhrajFilter === 'shafatan') return item.makhrajRegion === 'shafatan';
      if (makhrajFilter === 'heavy') return item.isHeavy;
      if (makhrajFilter === 'lisan') {
        return (
          item.makhrajRegion === 'aqsa_lisan' ||
          item.makhrajRegion === 'wasat_lisan' ||
          item.makhrajRegion === 'taraf_lisan'
        );
      }
      return true;
    });
  }, [makhrajFilter]);

  const filteredQuiz = useMemo(() => {
    const base =
      quizCategory === 'all'
        ? [...KIDS_QUIZ]
        : KIDS_QUIZ.filter((q) => q.category === quizCategory);
    if (quizShuffleSeed === 0) return base;
    const arr = [...base];
    let s = quizShuffleSeed * 9301 + 49297;
    for (let i = arr.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = s % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.map((q) => {
      const order = q.options.map((_, idx) => idx);
      for (let i = order.length - 1; i > 0; i--) {
        s = (s * 9301 + 49297) % 233280;
        const j = s % (i + 1);
        [order[i], order[j]] = [order[j], order[i]];
      }
      return {
        ...q,
        options: order.map((idx) => q.options[idx]),
        correctIndex: order.indexOf(q.correctIndex),
      };
    });
  }, [quizCategory, quizShuffleSeed]);

  // Inside selected Surah reader
  if (selectedSurah !== null) {
    const meta = SURAHS.find((s) => s.number === selectedSurah)!;
    const isMem = memorized.includes(selectedSurah);

    return (
      <div className="max-w-4xl mx-auto px-4 py-6 pb-28 space-y-5">
        <audio
          ref={hifzAudioRef}
          preload="none"
          onEnded={handleHifzAudioEnded}
          className="hidden"
        />
        <audio ref={wordAudioRef} preload="none" className="hidden" />

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedSurah(null)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl emerald-card text-xs font-bold text-[#f4f1e8] hover:border-[#efd077]/60 cursor-pointer whitespace-nowrap"
          >
            <ArrowRight className="w-4 h-4 text-[#efd077]" />
            <span>زڤڕین بۆ ئەکادیمیا</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSurahHifzHide((v) => !v);
                setRevealedKidsAyahs([]);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap border transition-colors ${
                surahHifzHide
                  ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                  : 'emerald-card text-[#f4f1e8] hover:border-[#efd077]/60'
              }`}
            >
              {surahHifzHide ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-[#efd077]" />
              )}
              <span>{surahHifzHide ? 'ئاشکراکرنا ئایەتان' : 'تاقیکرنا ژبەرکرنێ'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleMemorized(selectedSurah)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                isMem ? 'gold-cta' : 'emerald-card text-[#f4f1e8] hover:border-[#efd077]/60'
              }`}
            >
              <Star className="w-3.5 h-3.5" fill={isMem ? 'currentColor' : 'none'} />
              <span>{isMem ? 'من ژبەرکر (+٥ ★)' : 'نیشانا ژبەرکرنێ (+٥ ★)'}</span>
            </button>

            {ayahs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  stopHifzRepeat();
                  const isPlayingThis =
                    isAudioPlaying && ayahs.some((a) => a.number === playingGlobalAyah);
                  if (isPlayingThis) onTogglePlayPause();
                  else onPlayQueue(ayahs, 0);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gold-cta text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {isAudioPlaying && ayahs.some((a) => a.number === playingGlobalAyah) ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>گوهداریکرنا تەمام</span>
              </button>
            )}
          </div>
        </div>

        {/* Illuminated Kids Surah Stage & Hifz Repeat Controller */}
        <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#efd077]">
                سوورەتا {toArabicIndicNumber(meta.number)} · {toArabicIndicNumber(meta.ayahCount)} ئایەت · {meta.meaningKu}
              </p>
              <h2 className="font-amiri text-3xl sm:text-4xl font-bold text-white">
                سورة {meta.nameAr}
              </h2>
              <p className="text-xs text-[#c8d4cc] flex items-center gap-1.5 pt-0.5">
                <PenTool className="w-3.5 h-3.5 text-[#efd077] shrink-0" />
                <span>
                  {surahHifzHide
                    ? 'ئایەت هاتنە ڤەشارتن؛ ل سەر ئایەتێ بدە بۆ دیتنێ یان ل سەر پەیڤێ بدە بۆ گوهداریکرنێ'
                    : 'ل سەر هەر پەیڤەکێ بدە دا قەلەمێ خاندنێ بۆ تە بخوینیت'}
                </span>
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-2 bg-[#071f18]/86 border border-[#c8a951]/25 rounded-2xl p-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#efd077]">
                <Repeat className="w-3.5 h-3.5" />
                دوبارەکرنا ژبەرکرنێ
              </span>
              <div className="flex items-center gap-1.5">
                {([1, 3, 5] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setRepeatTarget(cnt)}
                    className={`min-w-[44px] py-1.5 px-3 rounded-xl text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                      repeatTarget === cnt
                        ? 'gold-cta'
                        : 'bg-[#0c231a] text-[#c8d4cc] border border-[#234f36] hover:border-[#efd077]/50'
                    }`}
                  >
                    ×{toArabicIndicNumber(cnt)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Mushaf Bismillah Header (omitted for Al-Fatiha where Ayah 1 is Bismillah, and At-Tawbah) */}
        {selectedSurah !== 1 && selectedSurah !== 9 && (
          <div className="py-2 text-center">
            <p
              dir="rtl"
              className="font-quran font-normal text-2xl sm:text-3xl text-emerald-300 leading-tight select-none"
            >
              {MUSHAF_BISMILLAH}
            </p>
          </div>
        )}

        {/* Word Reading Pen Spotlight */}
        {activeWord && (
          <div className="emerald-card rounded-2xl p-4 border-[#efd077]/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl gold-cta flex items-center justify-center shrink-0">
                <PenTool className="w-5 h-5 text-[#1c1405]" />
              </div>
              <div>
                <p className="text-[11px] text-[#9eb2a5]">
                  قەلەمێ خاندنێ
                  {activeWord.transliteration ? ` · ${activeWord.transliteration}` : ''}
                </p>
                <p dir="rtl" className="font-quran font-normal text-2xl sm:text-3xl text-[#efd077]">
                  {formatQuranDisplayText(activeWord.textUthmani)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => playWord(activeWord)}
              className="px-4 py-2.5 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4" />
              <span>دوبارە بێژە</span>
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center">
            <div className="w-8 h-8 border-2 border-[#efd077] border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : (
          <div className="space-y-4">
            {ayahs.map((ayah, idx) => {
              const key = `${ayah.surahNumber}:${ayah.numberInSurah}`;
              const words = wordsMap[key];
              const isPlaying = playingGlobalAyah === ayah.number;
              const isRepeating = repeatingAyahNum === ayah.number;
              const isHiddenForHifz = surahHifzHide && !revealedKidsAyahs.includes(ayah.number);

              return (
                <div
                  key={ayah.number}
                  data-kids-ayah={ayah.number}
                  className={`emerald-card rounded-3xl p-5 sm:p-6 space-y-4 transition-colors ${
                    isPlaying || isRepeating ? 'border-[#efd077] bg-[#0d281e]' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#c8a951]/15">
                    <span className="text-xs font-bold text-[#efd077] tabular-nums">
                      ئایەتا {toArabicIndicNumber(ayah.numberInSurah)}
                    </span>

                    <div className="flex items-center gap-2">
                      {surahHifzHide && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedKidsAyahs((prev) =>
                              prev.includes(ayah.number)
                                ? prev.filter((n) => n !== ayah.number)
                                : [...prev, ayah.number]
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#091c15] border border-[#234f36] text-xs font-bold text-[#efd077] cursor-pointer"
                        >
                          {isHiddenForHifz ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{isHiddenForHifz ? 'نیشان بدە' : 'ڤەشێرە'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => startHifzRepeat(ayah)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                          isRepeating
                            ? 'gold-cta'
                            : 'bg-[#091c15] text-[#efd077] border border-[#234f36] hover:border-[#efd077]/60'
                        }`}
                      >
                        {isRepeating ? (
                          <>
                            <Square className="w-3 h-3 fill-current" />
                            <span className="tabular-nums">
                              دوبارەبوون {toArabicIndicNumber(repeatProgress)} /{' '}
                              {toArabicIndicNumber(repeatTarget)}
                            </span>
                          </>
                        ) : (
                          <>
                            <Repeat className="w-3.5 h-3.5" />
                            <span>ژبەرکرن (×{toArabicIndicNumber(repeatTarget)})</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          stopHifzRepeat();
                          onPlayQueue(ayahs, idx);
                        }}
                        className="w-9 h-9 rounded-xl gold-cta flex items-center justify-center cursor-pointer"
                        title="گوهداریکرن"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {isHiddenForHifz ? (
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedKidsAyahs((prev) =>
                          prev.includes(ayah.number) ? prev : [...prev, ayah.number]
                        )
                      }
                      className="w-full py-6 rounded-2xl bg-[#071f18]/86 border border-dashed border-[#d7b264]/45 text-center space-y-1 cursor-pointer hover:border-[#efd077]"
                    >
                      <Eye className="w-5 h-5 text-[#efd077] mx-auto" />
                      <p className="text-xs font-bold text-[#fae7a5]">
                        ژ بەر بخوینە، پاشی ل ڤێرێ بدە دا خۆ بپشکنینی
                      </p>
                    </button>
                  ) : (
                    <>
                      {(() => {
                        const wordTokens =
                          words?.filter((w) => w.charType === 'word') ?? [];
                        const endBadge = (
                          <span
                            dir="rtl"
                            className="font-amiri font-normal text-[0.76em] text-[#efd077] select-none whitespace-nowrap"
                          >
                            ﴿{toArabicIndicNumber(ayah.numberInSurah)}﴾
                            {ayah.sajda ? (
                              <span className="text-[0.72em] text-amber-300 ms-1">۩</span>
                            ) : null}
                          </span>
                        );

                        if (wordTokens.length > 0) {
                          const lastIdx = wordTokens.length - 1;
                          return (
                            <p
                              dir="rtl"
                              className="font-quran font-normal text-3xl sm:text-4xl text-white leading-[2.38] text-right"
                            >
                              {wordTokens.slice(0, lastIdx).map((w) => (
                                <React.Fragment key={w.id}>
                                  <span
                                    onClick={() => playWord(w)}
                                    className={`cursor-pointer rounded-lg px-0.5 inline transition-colors ${
                                      activeWord?.id === w.id
                                        ? 'bg-[#e4ba5a] text-[#1a1306]'
                                        : 'hover:bg-[#e4ba5a]/25'
                                    }`}
                                  >
                                    {formatQuranDisplayText(w.textUthmani)}
                                  </span>{' '}
                                </React.Fragment>
                              ))}
                              <span className="whitespace-nowrap">
                                <span
                                  onClick={() => playWord(wordTokens[lastIdx])}
                                  className={`cursor-pointer rounded-lg px-0.5 inline transition-colors ${
                                    activeWord?.id === wordTokens[lastIdx].id
                                      ? 'bg-[#e4ba5a] text-[#1a1306]'
                                      : 'hover:bg-[#e4ba5a]/25'
                                  }`}
                                >
                                  {formatQuranDisplayText(wordTokens[lastIdx].textUthmani)}
                                </span>
                                {'\u00A0'}
                                {endBadge}
                              </span>
                            </p>
                          );
                        }

                        const rawWords = formatQuranDisplayText(ayah.textAr)
                          .trim()
                          .split(/\s+/)
                          .filter(Boolean);
                        const lastWord = rawWords.pop() ?? '';
                        return (
                          <p
                            dir="rtl"
                            className="font-quran font-normal text-3xl sm:text-4xl text-white leading-[2.38] text-right"
                          >
                            {rawWords.length > 0 ? `${rawWords.join(' ')} ` : ''}
                            <span className="whitespace-nowrap">
                              {lastWord}
                              {'\u00A0'}
                              {endBadge}
                            </span>
                          </p>
                        );
                      })()}

                      {ayah.textKu && (
                        <p dir="rtl" className="text-sm text-[#c8d4cc] leading-relaxed">
                          {ayah.textKu}
                        </p>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const currentQuestion = filteredQuiz[quizIndex % filteredQuiz.length] ?? KIDS_QUIZ[0];
  const activeRegionMeta = MAKHARIJ_REGIONS[selectedLetter.makhrajRegion];
  const currentQaidaLesson = QAIDA_LESSONS[qaidaLessonIdx] ?? QAIDA_LESSONS[0];

  const harakatColors: Record<HarakatMode, { chip: string; glow: string }> = {
    plain: {
      chip: 'bg-[#112c22] text-[#e7efe9] border-[#c8a951]/45',
      glow: 'text-[#f2d289]',
    },
    fatha: {
      chip: 'bg-amber-500/20 text-amber-200 border-amber-400/60',
      glow: 'text-amber-300',
    },
    kasra: {
      chip: 'bg-sky-500/20 text-sky-200 border-sky-400/60',
      glow: 'text-sky-300',
    },
    damma: {
      chip: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60',
      glow: 'text-emerald-300',
    },
    sukun: {
      chip: 'bg-violet-500/20 text-violet-200 border-violet-400/60',
      glow: 'text-violet-300',
    },
    shadda: {
      chip: 'bg-orange-500/20 text-orange-200 border-orange-400/60',
      glow: 'text-orange-300',
    },
    tanwin: {
      chip: 'bg-rose-500/20 text-rose-200 border-rose-400/60',
      glow: 'text-rose-300',
    },
    madd: {
      chip: 'bg-teal-500/20 text-teal-200 border-teal-400/60',
      glow: 'text-teal-300',
    },
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-28 space-y-6">
      <audio
        ref={duaAudioRef}
        preload="none"
        onEnded={() => setPlayingDuaId(null)}
        onError={() => setPlayingDuaId(null)}
        className="hidden"
      />
      <audio ref={letterAudioRef} preload="none" className="hidden" />

      {/* Starlight Kids Academy Sanctuary Banner */}
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-7 space-y-5 relative overflow-hidden">
        {/* Mushaf Bismillah Header across all Kids Academy sections */}
        <div className="text-center pb-3.5 border-b border-[#c8a951]/25">
          <p
            dir="rtl"
            className="font-quran font-normal text-2xl sm:text-3xl text-emerald-300 leading-tight select-none"
          >
            {MUSHAF_BISMILLAH}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <SectionEmblem id="kids" sizeClassName="w-12 h-12 sm:w-14 sm:h-14" />
            <div>
              <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f4d787]">
                ئەکادیمیا قورئانێ بۆ زارۆکان
              </h1>
              <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">
                جوزئێ عمّ ب قەلەمی · پیت و حەرەکات و مەخرەج · قاعیدا نورانی · دوعا و پێشبڕکێ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-center">
            <div className="text-center px-2">
              <p className="text-[11px] text-[#9eb2a5]">سوورەتێن ژبەرکری</p>
              <p className="text-lg font-bold text-white tabular-nums">
                {memorized.length} / {juzAmmaSurahs.length}
              </p>
            </div>
            <div className="h-8 w-px bg-[#fae39c]/25" aria-hidden="true" />
            <div className="px-4 py-2 rounded-2xl gold-cta text-center min-w-[96px]">
              <p className="text-[10px] text-[#1c1405]/85 font-bold">ئەستێرێن من</p>
              <p className="text-lg font-extrabold text-[#1c1405] tabular-nums">
                ★ {totalStars}
              </p>
            </div>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-[#071f18]/86 border border-[#fae39c]/35 text-xs sm:text-sm font-bold text-[#f2d289] hover:border-[#fae39c] hover:bg-[#0d2d23] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowRight className="w-4 h-4" />
                <span>سەرەکی</span>
              </button>
            )}
          </div>
        </div>

        {/* Kids Level Progress & Achievement Medal Row */}
        <div className="rounded-2xl bg-[#071f18]/84 border border-[#fae39c]/26 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#efd077]">
              <Trophy className="w-4 h-4" />
              ئاستێ {toArabicIndicNumber(levelInfo.level)}: {levelInfo.title}
            </span>
            <span className="text-[#c8d4cc] tabular-nums font-medium">
              {totalStars} / {levelInfo.nextTarget} ئەستێرە
            </span>
          </div>

          <progress
            value={Math.min(100, Math.max(6, levelInfo.progress))}
            max={100}
            aria-label="پێشکەفتنا زارۆکان"
            className="liquid-gold-progress w-full h-2.5 rounded-full overflow-hidden appearance-none [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fbe6a2] [&::-webkit-progress-value]:to-[#c99230] [&::-moz-progress-bar]:bg-[#e4ba5a]"
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[11px] font-bold transition-colors ${
                  b.unlocked
                    ? 'bg-[#efd077]/15 text-[#f4d787] border-[#efd077]/50'
                    : 'bg-[#081b14]/70 text-[#728c7e] border-[#1c4232]'
                }`}
              >
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate flex-1">{b.title}</span>
                {b.unlocked && <Check className="w-3 h-3 shrink-0" />}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Kids Ramadan Star Tracker & Short Stories */}
      {showKidsRamadan || kidsRamadanInfo.phase === 'active' ? (
        <KidsRamadanCorner hijriYear={kidsRamadanInfo.hijriYear} />
      ) : (
        <button
          type="button"
          onClick={() => setShowKidsRamadan(true)}
          className="w-full py-3 px-4 rounded-2xl border border-[#c8a951]/30 bg-[#041812] text-xs font-bold text-[#fae39c] hover:border-[#fae39c]/65 cursor-pointer"
        >
          ڤەکرنا دارا ستێرەیێن ڕەمەزانێ و چیرۆکێن زارۆکان
        </button>
      )}

      {/* 5 Kids Sanctuary Subject Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {(
          [
            { id: 'surahs', label: 'سوورەتێن جوزئێ عمّ', icon: BookOpen },
            { id: 'alphabet', label: 'پیت و حەرەکات و مەخرەج', icon: Sparkles },
            { id: 'qaida', label: 'قاعیدا نورانی و پەیڤ', icon: Puzzle },
            { id: 'kids_duas', label: 'دوعایێن زارۆکان', icon: Heart },
            { id: 'quiz', label: 'پێشبڕکێ و تاقیکرنەوە', icon: Trophy },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = academyTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAcademyTab(tab.id)}
              className={`min-h-[46px] inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-xs sm:text-[13px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                active ? 'gold-cta' : 'emerald-card text-[#f4f1e8] hover:border-[#efd077]/60'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: JUZ AMMA SURAHS */}
      {academyTab === 'surahs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-[#071f18]/86 border border-[#c8a951]/25">
              {(
                [
                  { id: 'all', label: `هەمی (${juzAmmaSurahs.length})` },
                  { id: 'easy', label: 'کورت (≤ ١٠ ئایەت)' },
                  { id: 'medium', label: 'ناڤنجی' },
                  { id: 'memorized', label: `ژبەرکری (${memorized.length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSurahFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    surahFilter === f.id
                      ? 'gold-cta'
                      : 'text-[#c8d4cc] hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-[#efd077] absolute top-1/2 -translate-y-1/2 right-3.5 pointer-events-none" />
              <input
                type="text"
                value={surahQuery}
                onChange={(e) => setSurahQuery(e.target.value)}
                placeholder="لێگەڕیان ب ناڤێ سوورەتێ..."
                className="w-full pr-10 pl-3.5 py-2.5 rounded-2xl bg-[#071f18]/86 border border-[#c8a951]/30 text-xs text-white placeholder-[#7f9688] focus:outline-none focus:border-[#efd077]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {filteredSurahs.map((s) => {
              const isMem = memorized.includes(s.number);
              const difficulty =
                s.ayahCount <= 10 ? 'ئاسان' : s.ayahCount <= 25 ? 'ناڤنجی' : 'درێژتر';
              return (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => setSelectedSurah(s.number)}
                  className={`rounded-2xl p-4 text-start transition-colors space-y-2.5 cursor-pointer ${
                    isMem
                      ? 'emerald-card-featured border-[#efd077]/70'
                      : 'emerald-card hover:border-[#efd077]/65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-8 h-8 rounded-xl bg-[#0a2319] border border-[#c8a951]/35 text-xs font-bold text-[#efd077] flex items-center justify-center tabular-nums">
                      {toArabicIndicNumber(s.number)}
                    </span>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#9eb2a5]">
                      <span>{difficulty}</span>
                      {isMem && (
                        <Star className="w-4 h-4 text-[#efd077]" fill="currentColor" />
                      )}
                    </div>
                  </div>
                  <p className="font-amiri text-2xl text-white font-bold">{s.nameAr}</p>
                  <p className="text-xs text-[#b7c8be] truncate">
                    {s.meaningKu} · {toArabicIndicNumber(s.ayahCount)} ئایەت
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: ADVANCED ARABIC ALPHABET, HARAKAT & MAKHRAJ STUDIO */}
      {academyTab === 'alphabet' && (
        <div className="space-y-5">
          {/* Sub-mode Navigation & Progress Header */}
          <div className="emerald-card rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              {(
                [
                  { id: 'explore', label: 'پیت و حەرەکات و مەخرەج', icon: Sparkles },
                  { id: 'forms', label: 'شێوێن پیتێ', icon: Layers },
                  { id: 'trace', label: 'نڤێسین ب دەست', icon: PenTool },
                  { id: 'game', label: 'یارییا پیت و حەرەکاتان', icon: Gamepad2 },
                ] as const
              ).map((sub) => {
                const SubIcon = sub.icon;
                const active = alphabetSubTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      clearAudioSequence();
                      setAlphabetSubTab(sub.id);
                      if (sub.id === 'game' && !gameStarted) {
                        startNewLetterGameRound(true);
                      }
                    }}
                    className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors border ${
                      active
                        ? 'gold-cta border-[#efd077]'
                        : 'bg-[#071f18]/86 border-[#1d4534] text-[#c8d4cc] hover:border-[#efd077]/60 hover:text-white'
                    }`}
                  >
                    <SubIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{sub.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between md:justify-end gap-3 px-1">
              <span className="text-xs font-bold text-[#efd077] tabular-nums">
                فێربوویی: {toArabicIndicNumber(practicedLetters.length)} /{' '}
                {toArabicIndicNumber(ARABIC_LETTERS.length)}
              </span>
              <div className="w-24 h-2 rounded-full bg-[#051812]/90 overflow-hidden border border-[#d7b264]/25">
                <div
                  className="h-full liquid-gold-progress transition-all"
                  style={{
                    width: `${Math.max(4, Math.round((practicedLetters.length / ARABIC_LETTERS.length) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Harakat & Tajwid Mode Selector Bar (Plays live audio on click!) */}
          {(alphabetSubTab === 'explore' || alphabetSubTab === 'trace') && (
            <div className="emerald-card rounded-2xl p-3 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {HARAKAT_META.map((h) => {
                  const active = harakatMode === h.id;
                  const isSeqNow = playingSeqMode === h.id;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => handleHarakatSelect(h.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer whitespace-nowrap transition-all ${
                        active || isSeqNow
                          ? `${harakatColors[h.id].chip} ${isSeqNow ? 'ring-2 ring-[#fae39c] scale-[1.03]' : ''}`
                          : 'bg-[#071f18]/86 border-[#1d4534] text-[#b4c6bc] hover:text-white'
                      }`}
                    >
                      {h.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#9eb3a6] px-1">
                حەرەکەتا نوكە:{' '}
                <strong className="text-[#fae7a5]">
                  {HARAKAT_META.find((m) => m.id === harakatMode)?.descKu}
                </strong>{' '}
                · ل سەر هەر پیتەکێ بدە دا ب ڤێ حەرەکەتێ بخوینیت.
              </p>
            </div>
          )}

          {/* SUB-TAB 1: EXPLORE LETTER, MAKHRAJ & 7 HARAKAT */}
          {alphabetSubTab === 'explore' && (
            <>
              <div className="emerald-card-featured rounded-3xl p-5 sm:p-7 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                  <div className="flex flex-col sm:flex-row items-start gap-4 flex-1">
                    <div className="flex items-center gap-2 self-center sm:self-auto shrink-0">
                      <button
                        type="button"
                        onClick={() => stepSelectedLetter(-1)}
                        aria-label="پیتا بەری"
                        className="w-10 h-10 rounded-xl bg-[#071f18]/86 border border-[#234f36] text-[#efd077] hover:border-[#efd077] flex items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleLetterClick(selectedLetter)}
                        className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-[#071f18]/86 border-2 border-[#efd077]/80 hover:border-[#fff3c4] flex flex-col items-center justify-center shadow-inner shrink-0 cursor-pointer group transition-transform active:scale-95"
                        title="لێبدە بۆ گوهداریکرنێ"
                      >
                        <span
                          dir="rtl"
                          className={`font-quran font-normal text-5xl sm:text-6xl leading-tight ${harakatColors[harakatMode].glow}`}
                        >
                          {toMadinahSukun(formatLetterWithHarakat(selectedLetter.letter, harakatMode))}
                        </span>
                        <span className="text-[11px] font-bold text-[#c8d4cc] group-hover:text-[#fae7a5] mt-0.5">
                          ({getHarakatPhoneticKu(selectedLetter, harakatMode)})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => stepSelectedLetter(1)}
                        aria-label="پیتا بهێت"
                        className="w-10 h-10 rounded-xl bg-[#071f18]/86 border border-[#234f36] text-[#efd077] hover:border-[#efd077] flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-2.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl sm:text-2xl font-bold text-white">
                          پیتا {selectedLetter.name}
                        </h2>
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${
                            selectedLetter.isHeavy
                              ? 'bg-amber-500/15 text-amber-200 border-amber-400/50'
                              : 'bg-emerald-500/15 text-emerald-200 border-emerald-400/50'
                          }`}
                        >
                          {selectedLetter.isHeavy ? 'قەڵەو (تفخيم)' : 'نەرم (ترقيق)'}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${activeRegionMeta.badgeClass}`}
                        >
                          مەخرەج: {activeRegionMeta.titleKu} ({activeRegionMeta.titleAr})
                        </span>
                      </div>

                      <div className="rounded-2xl bg-[#071f18]/82 border border-[#d7b264]/25 p-3 space-y-1.5">
                        <p className="text-xs text-[#e5ded0]">
                          <span className="text-[#9eb2a5]">جهێ دەرکەفتنێ (مەخرەج): </span>
                          <strong className="text-[#efd077]">{selectedLetter.makhrajKu}</strong>
                        </p>
                        <p className="text-[11px] text-[#9eb2a5]">
                          {activeRegionMeta.descKu}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {selectedLetter.tajweedTraitsKu.map((trait) => (
                            <span
                              key={trait}
                              className="px-2 py-0.5 rounded-md bg-[#0d281e] border border-[#234f36] text-[10px] font-semibold text-[#c8d4cc]"
                            >
                              {trait}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => playExampleWordAudio(selectedLetter)}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                            playingExample
                              ? 'gold-cta border-[#fff3c4]'
                              : 'bg-[#071f18]/86 border-[#d7b264]/40 hover:border-[#efd077] text-[#efd077]'
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5 shrink-0" />
                          <span>نموونە:</span>
                          <span className="font-quran font-normal text-xl text-current leading-none">
                            {toMadinahSukun(selectedLetter.exampleWord)}
                          </span>
                          <span className="text-[10px] opacity-80">
                            ({selectedLetter.exampleSurah})
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Interactive 8-Mode Harakat Audio Tiles + Play All 3 Sequence */}
                  <div className="flex flex-col gap-2.5 lg:w-80 shrink-0">
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['plain', 'fatha', 'kasra', 'damma', 'sukun', 'shadda', 'tanwin', 'madd'] as const).map((m) => {
                        const isActive = harakatMode === m || playingSeqMode === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => handleHarakatSelect(m)}
                            className={`py-2 px-1 rounded-2xl border text-center cursor-pointer transition-all ${
                              isActive
                                ? `${harakatColors[m].chip} ${playingSeqMode === m ? 'ring-2 ring-[#fae39c] scale-[1.03]' : ''}`
                                : 'bg-[#071f18]/86 border-[#234f36] text-white hover:border-[#efd077]'
                            }`}
                          >
                            <span dir="rtl" className="block font-quran font-normal text-xl sm:text-2xl leading-tight">
                              {toMadinahSukun(formatLetterWithHarakat(selectedLetter.letter, m))}
                            </span>
                            <span className="block text-[10px] opacity-85 font-semibold mt-0.5 truncate">
                              {getHarakatPhoneticKu(selectedLetter, m)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleLetterClick(selectedLetter)}
                        className="flex-1 px-4 py-2.5 rounded-xl gold-cta text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>بێژە</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => playHarakatSequence(selectedLetter)}
                        className="flex-1 px-3 py-2.5 rounded-xl bg-[#071f18]/86 border border-[#d7b264]/50 hover:border-[#fae7a5] text-xs font-bold text-[#fae7a5] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        title="گوهداریکرنا فەتحە و کەسرە و زەممە ب دویڤ ئێک دا"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>ـَ ـِ ـُ</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Makhraj Region Filter Bar */}
              <div className="flex flex-wrap items-center gap-1.5 px-1">
                <span className="text-xs font-bold text-[#d7b264] ml-1">مەخرەج:</span>
                {(
                  [
                    { id: 'all', label: 'هەمی (٢٨)' },
                    { id: 'halq', label: 'گەروو (٦)' },
                    { id: 'lisan', label: 'زمان و ددان (١٨)' },
                    { id: 'shafatan', label: 'لێڤان (٤)' },
                    { id: 'heavy', label: 'پیتێن قەڵەو (٧)' },
                  ] as const
                ).map((mf) => (
                  <button
                    key={mf.id}
                    type="button"
                    onClick={() => setMakhrajFilter(mf.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      makhrajFilter === mf.id
                        ? 'gold-cta border-transparent'
                        : 'bg-[#071f18]/86 border-[#1d4534] text-[#c8d4cc] hover:border-[#efd077]/50'
                    }`}
                  >
                    {mf.label}
                  </button>
                ))}
              </div>

              <div dir="rtl" className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
                {filteredLetters.map((item) => {
                  const isSelected = selectedLetter.letter === item.letter;
                  const isPracticed = practicedLetters.includes(item.letter);
                  return (
                    <button
                      key={item.letter}
                      type="button"
                      onClick={() => handleLetterClick(item)}
                      className={`rounded-2xl p-3 text-center transition-all cursor-pointer border ${
                        isSelected
                          ? 'gold-cta border-[#efd077]'
                          : 'emerald-card border-[#1f4830] hover:border-[#efd077]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className={isSelected ? 'text-[#1c1405] font-bold' : 'text-[#9eb2a5]'}>
                          {item.name}
                        </span>
                        {isPracticed && (
                          <CheckCircle2
                            className={`w-3.5 h-3.5 ${
                              isSelected ? 'text-[#1c1405]' : 'text-emerald-400'
                            }`}
                          />
                        )}
                      </div>
                      <p
                        className={`font-quran font-normal text-4xl py-1 leading-tight ${
                          isSelected ? 'text-[#1c1405]' : harakatColors[harakatMode].glow
                        }`}
                      >
                        {toMadinahSukun(formatLetterWithHarakat(item.letter, harakatMode))}
                      </p>
                      <p
                        className={`text-[10px] font-semibold ${
                          isSelected ? 'text-[#1c1405]/85' : 'text-[#9eb2a5]'
                        }`}
                      >
                        {getHarakatPhoneticKu(item, harakatMode)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* SUB-TAB 2: CONNECTED LETTER FORMS IN QURANIC WORDS */}
          {alphabetSubTab === 'forms' && (
            <div className="space-y-4">
              <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-white">
                      شێوێن پیتا «{selectedLetter.name}» د ناڤ پەیڤا قورئانی دا
                    </h2>
                    <p className="text-xs text-[#c8d4cc] mt-1">
                      {selectedLetter.joinsNext
                        ? 'ئەڤ پیتە ژ لایێ ڕاست و چەپێ ڤە ب پیتێن دی دگریت.'
                        : 'ئەڤ پیتە تەنێ ژ لایێ ڕاستێ ڤە ب پیتا بەری خۆ دگریت و ب پیتا پشت خۆ ناگریت.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stepSelectedLetter(-1)}
                      className="w-9 h-9 rounded-xl bg-[#071f18]/86 border border-[#234f36] text-[#efd077] flex items-center justify-center cursor-pointer"
                      aria-label="پیتا بەری"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLetterClick(selectedLetter, 'plain')}
                      className="px-4 py-2 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>{selectedLetter.name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => stepSelectedLetter(1)}
                      className="w-9 h-9 rounded-xl bg-[#071f18]/86 border border-[#234f36] text-[#efd077] flex items-center justify-center cursor-pointer"
                      aria-label="پیتا بهێت"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div dir="rtl" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {getLetterForms(selectedLetter).map((form) => (
                    <div
                      key={form.key}
                      className="rounded-2xl bg-[#071f18]/86 border border-[#c8a951]/35 p-4 text-center space-y-2"
                    >
                      <p className="text-[11px] font-bold text-[#9eb2a5]">{form.label}</p>
                      <p className="font-quran font-normal text-5xl text-[#f2d289] py-2 leading-tight">
                        {form.glyph}
                      </p>
                      <div className="pt-2 border-t border-[#1d4534]">
                        <p className="text-[10px] text-[#7f9688]">نموونە</p>
                        <p className="font-quran font-normal text-2xl text-white mt-0.5">{toMadinahSukun(form.word)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Compact 28-letter switcher */}
              <div dir="rtl" className="grid grid-cols-7 sm:grid-cols-14 gap-1.5">
                {ARABIC_LETTERS.map((item) => {
                  const isSelected = selectedLetter.letter === item.letter;
                  return (
                    <button
                      key={item.letter}
                      type="button"
                      onClick={() => handleLetterClick(item, 'plain')}
                      className={`h-11 rounded-xl font-quran font-normal text-2xl leading-none border cursor-pointer transition-colors ${
                        isSelected
                          ? 'gold-cta border-[#efd077]'
                          : 'bg-[#071f18]/86 border-[#1f4830] text-[#e7efe9] hover:border-[#efd077]/60'
                      }`}
                    >
                      {item.letter}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUB-TAB 3: INTERACTIVE FINGER TRACING BOARD */}
          {alphabetSubTab === 'trace' && (
            <div className="space-y-4">
              <div className="emerald-card-featured rounded-3xl p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      تەختێ نڤێسینا پیتا «{selectedLetter.name}» ({getHarakatPhoneticKu(selectedLetter, harakatMode)})
                    </h2>
                    <p className="text-xs text-[#c8d4cc]">
                      ب تبلێ خۆ ل سەر نەخشێ پیتێ بنڤێسە دا فێری شێوەیێ وێ ببی
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLetterClick(selectedLetter)}
                      className="px-3.5 py-2 rounded-xl bg-[#071f18]/86 border border-[#234f36] text-xs font-bold text-[#efd077] hover:border-[#efd077] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>بێژە</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTraceGuide((v) => !v)}
                      className="px-3.5 py-2 rounded-xl bg-[#071f18]/86 border border-[#234f36] text-xs font-bold text-[#c8d4cc] hover:border-[#efd077] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {showTraceGuide ? (
                        <Eye className="w-3.5 h-3.5 text-[#efd077]" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                      <span>ڕێنیشاندەر</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetTraceCanvas}
                      className="px-3.5 py-2 rounded-xl bg-[#071f18]/86 border border-[#234f36] text-xs font-bold text-[#c8d4cc] hover:border-[#efd077] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5 text-rose-300" />
                      <span>پاقژکرن</span>
                    </button>
                  </div>
                </div>

                {/* Drawing Pad */}
                <div className="relative w-full h-64 sm:h-72 rounded-3xl bg-[#04120d] border-2 border-[#c8a951]/45 overflow-hidden shadow-inner select-none">
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-6 top-1/4 border-t border-dashed border-[#244e3c]/60 pointer-events-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-6 top-2/3 border-t border-[#c8a951]/25 pointer-events-none"
                  />

                  {showTraceGuide && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
                    >
                      <span
                        dir="rtl"
                        className="font-quran font-normal text-[9.5rem] sm:text-[11rem] leading-none text-[#efd077]/20"
                      >
                        {toMadinahSukun(formatLetterWithHarakat(selectedLetter.letter, harakatMode))}
                      </span>
                    </div>
                  )}

                  <canvas
                    ref={traceCanvasRef}
                    onPointerDown={handleTracePointerDown}
                    onPointerMove={handleTracePointerMove}
                    onPointerUp={handleTracePointerUp}
                    onPointerCancel={handleTracePointerUp}
                    className="relative z-10 w-full h-full touch-none cursor-crosshair"
                  />

                  {traceSuccessNotice && (
                    <div className="absolute top-3 left-3 z-20 px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ئافەرین! تۆ فێری پیتا {selectedLetter.name} بووی ★</span>
                    </div>
                  )}
                </div>

                {/* Pen Controls & Complete Button */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[#9eb2a5] font-semibold">ڕەنگێ قەلەمی:</span>
                    {(
                      [
                        { hex: '#f2d289', label: 'زێڕین' },
                        { hex: '#34d399', label: 'زومڕود' },
                        { hex: '#f8fafc', label: 'سپی' },
                      ] as const
                    ).map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setTraceColor(c.hex)}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                          traceColor === c.hex
                            ? 'scale-110 border-white'
                            : 'border-[#234f36] opacity-75'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.label}
                        aria-label={c.label}
                      />
                    ))}

                    <div className="h-5 w-px bg-[#234f36] mx-1" aria-hidden="true" />

                    {([6, 10, 15] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setTraceLineWidth(sz)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          traceLineWidth === sz
                            ? 'gold-cta border-[#efd077]'
                            : 'bg-[#071f18]/86 border-[#234f36] text-[#c8d4cc]'
                        }`}
                      >
                        {sz === 6 ? 'باریک' : sz === 10 ? 'ناڤنجی' : 'ستوور'}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stepSelectedLetter(-1)}
                      className="w-9 h-9 rounded-xl bg-[#071f18]/86 border border-[#234f36] text-[#efd077] flex items-center justify-center cursor-pointer"
                      aria-label="پیتا بەری"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={traceStrokeCount === 0}
                      onClick={completeTracingLetter}
                      className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-opacity ${
                        traceStrokeCount > 0
                          ? 'gold-cta'
                          : 'bg-[#0a2319] text-[#728c7e] border border-[#1d4534] cursor-not-allowed'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      <span>تەمام! (+★)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => stepSelectedLetter(1)}
                      className="w-9 h-9 rounded-xl bg-[#071f18]/86 border border-[#234f36] text-[#efd077] flex items-center justify-center cursor-pointer"
                      aria-label="پیتا بهێت"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick 28-letter bar */}
              <div dir="rtl" className="grid grid-cols-7 sm:grid-cols-14 gap-1.5">
                {ARABIC_LETTERS.map((item) => {
                  const isSelected = selectedLetter.letter === item.letter;
                  const isPracticed = practicedLetters.includes(item.letter);
                  return (
                    <button
                      key={item.letter}
                      type="button"
                      onClick={() => handleLetterClick(item)}
                      className={`relative h-11 rounded-xl font-quran font-normal text-2xl leading-none border cursor-pointer transition-colors ${
                        isSelected
                          ? 'gold-cta border-[#efd077]'
                          : 'bg-[#071f18]/86 border-[#1f4830] text-[#e7efe9] hover:border-[#efd077]/60'
                      }`}
                    >
                      {item.letter}
                      {isPracticed && !isSelected && (
                        <span className="absolute top-1 left-1 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUB-TAB 4: INTERACTIVE ALPHABET & HARAKAT AUDIO DISCOVERY GAME */}
          {alphabetSubTab === 'game' && (
            <div className="emerald-card-featured rounded-3xl p-5 sm:p-7 max-w-2xl mx-auto space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#c8a951]/20">
                <div className="flex items-center gap-2">
                  <Gamepad2 className="w-5 h-5 text-[#efd077]" />
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    یارییا ناسینا پیت و حەرەکاتان
                  </h2>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                  <span className="px-3 py-1 rounded-xl bg-[#071f18]/86 border border-[#234f36] text-emerald-300">
                    زنجیرە: {toArabicIndicNumber(gameStreak)} 🔥
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-[#071f18]/86 border border-[#c8a951]/40 text-[#efd077]">
                    خاڵ: {toArabicIndicNumber(gameScore)} ★
                  </span>
                </div>
              </div>

              {/* Game Mode Toggle: Harakat vs Plain Letters */}
              <div className="flex items-center justify-center gap-2">
                {(
                  [
                    { id: 'harakat', label: 'تاقیکرنا حەرەکاتان (ـَ ـِ ـُ ـْ ـّ)' },
                    { id: 'letters', label: 'ناڤێ پیتان (٢٨ پیت)' },
                  ] as const
                ).map((gm) => (
                  <button
                    key={gm.id}
                    type="button"
                    onClick={() => {
                      setGameModeType(gm.id);
                      startNewLetterGameRound(true, gm.id);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      gameModeType === gm.id
                        ? 'gold-cta border-transparent'
                        : 'bg-[#071f18]/86 border-[#234f36] text-[#c8d4cc] hover:border-[#efd077]/60'
                    }`}
                  >
                    {gm.label}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl bg-[#071f18]/86 border border-[#c8a951]/30 p-5 text-center space-y-3">
                <p className="text-xs sm:text-sm text-[#c8d4cc]">
                  {gameModeType === 'harakat'
                    ? 'گوهێ خۆ بدە دەنگێ حەرەکەتێ و شێوەیێ دروست هەلبژێرە:'
                    : 'گوهێ خۆ بدە دەنگێ پیتێ و پیتا دروست هەلبژێرە:'}
                </p>
                <button
                  type="button"
                  onClick={() => playLetterAudio(gameTarget.letterItem, gameTarget.mode)}
                  className="px-6 py-3 rounded-2xl gold-cta text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-lg"
                >
                  <Volume2 className="w-5 h-5" />
                  <span>گوهداریا دەنگی بکە</span>
                </button>
                <p className="text-[11px] text-[#9eb2a5]">
                  مەخرەج: {gameTarget.letterItem.makhrajKu}
                </p>
              </div>

              <div dir="rtl" className="grid grid-cols-2 gap-3">
                {gameOptions.map((opt, idx) => {
                  const isTarget =
                    opt.letterItem.letter === gameTarget.letterItem.letter &&
                    opt.mode === gameTarget.mode;
                  const isPicked = gamePickedIdx === idx;
                  let cardStyle =
                    'bg-[#071f18]/86 border-[#234f36] text-white hover:border-[#efd077]/70';
                  if (gamePickedIdx !== null) {
                    if (isTarget) {
                      cardStyle = 'bg-emerald-600/25 border-emerald-400 text-emerald-200';
                    } else if (isPicked) {
                      cardStyle = 'bg-rose-600/25 border-rose-400 text-rose-200';
                    }
                  }

                  return (
                    <button
                      key={`${opt.letterItem.letter}-${opt.mode}`}
                      type="button"
                      disabled={gamePickedIdx !== null}
                      onClick={() => handleGameOptionPick(idx)}
                      className={`rounded-2xl border p-4 text-center space-y-1 transition-colors cursor-pointer ${cardStyle}`}
                    >
                      <p className="font-quran font-normal text-5xl leading-tight">
                        {toMadinahSukun(formatLetterWithHarakat(opt.letterItem.letter, opt.mode))}
                      </p>
                      {gamePickedIdx !== null && (
                        <p className="text-xs font-bold opacity-90">
                          {opt.mode === 'plain'
                            ? opt.letterItem.name
                            : `${HARAKAT_META.find((m) => m.id === opt.mode)?.shortLabel ?? ''} (${getHarakatPhoneticKu(opt.letterItem, opt.mode)})`}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              {gamePickedIdx !== null && (
                <div className="rounded-2xl bg-[#071f18]/86 border border-[#efd077]/45 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs sm:text-sm text-[#e6e1d3]">
                    {gameOptions[gamePickedIdx].letterItem.letter ===
                      gameTarget.letterItem.letter &&
                    gameOptions[gamePickedIdx].mode === gameTarget.mode ? (
                      <span className="font-bold text-emerald-300">
                        ★ ئافەرین!{' '}
                        {formatLetterWithHarakat(gameTarget.letterItem.letter, gameTarget.mode)} (
                        {getHarakatPhoneticKu(gameTarget.letterItem, gameTarget.mode)})
                      </span>
                    ) : (
                      <span className="font-bold text-amber-200">
                        بەرسڤا ڕاست{' '}
                        {formatLetterWithHarakat(gameTarget.letterItem.letter, gameTarget.mode)} (
                        {getHarakatPhoneticKu(gameTarget.letterItem, gameTarget.mode)}) بوو!
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => startNewLetterGameRound(true)}
                    className="px-5 py-2.5 rounded-xl gold-cta text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    پرسیارا بهێت ←
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: NOORANI QAIDA WORD-BUILDING & SYLLABLE BLENDING STUDIO */}
      {academyTab === 'qaida' && (
        <div className="space-y-5">
          {/* 4 Progressive Lesson Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {QAIDA_LESSONS.map((lesson, idx) => {
              const active = qaidaLessonIdx === idx;
              const doneCount = lesson.words.filter((w) => masteredWords.includes(w.id)).length;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    clearAudioSequence();
                    setQaidaLessonIdx(idx);
                  }}
                  className={`rounded-2xl p-3.5 text-start border transition-all cursor-pointer space-y-1 ${
                    active
                      ? 'gold-cta border-[#fff3c4]'
                      : 'emerald-card border-[#234f36] hover:border-[#efd077]/65 text-[#f4f1e8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{lesson.titleKu}</span>
                    <span
                      className={`text-[11px] font-bold tabular-nums ${
                        active ? 'text-[#1c1405]' : 'text-[#efd077]'
                      }`}
                    >
                      {toArabicIndicNumber(doneCount)}/{toArabicIndicNumber(lesson.words.length)}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] leading-snug ${
                      active ? 'text-[#1c1405]/85' : 'text-[#b7c8be]'
                    }`}
                  >
                    {lesson.subtitleKu}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Interactive Word Cards with Clickable Syllables */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentQaidaLesson.words.map((word) => {
              const isMastered = masteredWords.includes(word.id);
              const isBlendingThis = activeQaidaWordId === word.id;

              return (
                <div
                  key={word.id}
                  className={`emerald-card rounded-3xl p-5 space-y-4 border transition-colors ${
                    isBlendingThis
                      ? 'border-[#fff3c4] bg-[#113124]'
                      : isMastered
                        ? 'border-emerald-400/55'
                        : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-[#9eb2a5]">
                        ڕامان: <strong className="text-[#f4d787]">{word.meaningKu}</strong> · ({word.surahRef})
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          clearAudioSequence();
                          playAudioClip(word.audioUrl);
                        }}
                        className="font-quran font-normal text-4xl sm:text-5xl text-white hover:text-[#fae7a5] transition-colors cursor-pointer pt-1"
                        title="لێبدە بۆ خاندنا تەماما پەیڤێ"
                      >
                        {toMadinahSukun(word.wordAr)}
                      </button>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <button
                        type="button"
                        onClick={() => playQaidaWordBlend(word)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          isBlendingThis
                            ? 'gold-cta'
                            : 'bg-[#071f18]/86 border border-[#d7b264]/45 hover:border-[#fae7a5] text-[#fae7a5]'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>پێکڤە بخوینە</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleMasteredWord(word.id)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                          isMastered
                            ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/55'
                            : 'bg-[#071f18]/86 text-[#9eb2a5] border border-[#234f36] hover:text-white'
                        }`}
                      >
                        <Star className="w-3 h-3" fill={isMastered ? 'currentColor' : 'none'} />
                        <span>{isMastered ? 'فێربووم (+٢ ★)' : 'نیشان بکە (+٢ ★)'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Individual Syllable Sound Tiles */}
                  <div dir="rtl" className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#c8a951]/15">
                    <span className="text-[11px] text-[#9eb2a5] ml-1">لێکدان:</span>
                    {word.syllables.map((syl, sIdx) => {
                      const highlighted = isBlendingThis && activeQaidaSylIdx === sIdx;
                      return (
                        <button
                          key={`${word.id}-${sIdx}`}
                          type="button"
                          onClick={() => {
                            clearAudioSequence();
                            playAudioClip(syl.audioUrl);
                          }}
                          className={`min-w-[60px] px-3 py-2 rounded-2xl border text-center transition-all cursor-pointer active:scale-95 ${
                            highlighted
                              ? 'gold-cta border-[#fff3c4] scale-105 shadow-[0_0_16px_rgba(250,227,156,0.5)]'
                              : 'bg-[#071f18]/86 border-[#234f36] hover:border-[#efd077] text-white'
                          }`}
                        >
                          <span className="block font-quran font-normal text-2xl sm:text-3xl leading-tight">
                            {toMadinahSukun(syl.text)}
                          </span>
                          <span
                            className={`block text-[10px] font-semibold mt-0.5 ${
                              highlighted ? 'text-[#1c1405]' : 'text-[#d7b264]'
                            }`}
                          >
                            {syl.hintKu}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: KIDS DAILY DUAS & MANNERS */}
      {academyTab === 'kids_duas' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {KIDS_DUAS.map((dua) => {
            const done = completedDuas.includes(dua.id);
            const isPlayingThisDua = playingDuaId === dua.id;
            return (
              <div
                key={dua.id}
                className={`emerald-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 border transition-colors ${
                  isPlayingThisDua
                    ? 'border-[#efd077] bg-[#103024]'
                    : done
                      ? 'border-emerald-400/60'
                      : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-[#f4d787]">{dua.titleKu}</h3>
                      <p className="text-xs text-[#9eb2a5] mt-0.5">
                        {dua.occasionKu} · {dua.reciterKu}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePlayDua(dua.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                        isPlayingThisDua
                          ? 'gold-cta'
                          : 'bg-[#071f18]/86 border border-[#c8a951]/35 text-[#efd077] hover:border-[#efd077]'
                      }`}
                      title={isPlayingThisDua ? 'راوەستاندن' : 'گوهداریکرن'}
                    >
                      {isPlayingThisDua ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" />
                          <span>راوەستاندن</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4" />
                          <span>گوهداری</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="ivory-reading-sheet rounded-2xl px-4 py-3 text-center">
                    <p dir="rtl" className="font-quran font-normal text-2xl sm:text-3xl text-[#0e2a20] leading-[2.05]">
                      {toMadinahSukun(dua.arabic)}
                    </p>
                  </div>

                  <p className="text-xs sm:text-sm text-[#dce5df] leading-relaxed">{dua.meaningKu}</p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleDuaDone(dua.id)}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    done
                      ? 'gold-cta'
                      : 'bg-[#071f18]/86 text-[#efd077] border border-[#234f36] hover:border-[#efd077]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{done ? 'من ئەڤ دوعایە گۆت (+١ ★)' : 'من گۆت (+١ ★)'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 5: INTERACTIVE KIDS QUIZ ARENA */}
      {academyTab === 'quiz' && (
        <div className="emerald-card-featured rounded-3xl p-5 sm:p-7 space-y-5 max-w-2xl mx-auto">
          {/* Category Filters & Shuffle Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#c8a951]/20">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `هەمی (${toArabicIndicNumber(KIDS_QUIZ.length)})` },
                  { id: 'quran', label: 'ئایەت و سوورەت' },
                  { id: 'prophets', label: 'پێغەمبەر و ژیاننامە' },
                  { id: 'worship', label: 'نڤێژ و ڕەوشت' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setQuizCategory(cat.id);
                    setQuizIndex(0);
                    setSelectedOption(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    quizCategory === cat.id
                      ? 'gold-cta'
                      : 'bg-[#071f18]/86 text-[#c8d4cc] border border-[#234f36] hover:border-[#efd077]/60'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setQuizShuffleSeed((s) => s + 1);
                setQuizIndex(0);
                setSelectedOption(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0a2319] border border-[#efd077]/40 text-xs font-bold text-[#efd077] hover:border-[#efd077] cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>تێکەلکرن</span>
            </button>
          </div>

          <div className="flex items-center justify-between text-xs font-bold tabular-nums">
            <span className="text-[#efd077]">
              پرسیارا {toArabicIndicNumber((quizIndex % filteredQuiz.length) + 1)} ژ{' '}
              {toArabicIndicNumber(filteredQuiz.length)}
            </span>
            <span className="text-[#c8d4cc]">
              بەرسڤێن ڕاست: {quizCorrectIds.length} / {KIDS_QUIZ.length}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-white leading-relaxed">
            {renderWithMushafBismillah(currentQuestion.questionKu)}
          </h2>

          {currentQuestion.arabicSnippet && (
            <div className="rounded-2xl bg-[#071f18]/86 border border-[#c8a951]/35 p-4 text-center">
              <p dir="rtl" className="font-quran font-normal text-2xl sm:text-3xl text-[#f4d787]">
                ﴿ {toMadinahSukun(currentQuestion.arabicSnippet)} ﴾
              </p>
            </div>
          )}

          <div className="space-y-2.5">
            {currentQuestion.options.map((opt, idx) => {
              const isPicked = selectedOption === idx;
              const isCorrect = idx === currentQuestion.correctIndex;
              let btnStyle = 'bg-[#071f18]/86 text-white border-[#234f36] hover:border-[#efd077]/60';
              if (selectedOption !== null) {
                if (isCorrect) btnStyle = 'bg-emerald-600/30 text-emerald-200 border-emerald-400';
                else if (isPicked) btnStyle = 'bg-rose-600/30 text-rose-200 border-rose-400';
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => {
                    setSelectedOption(idx);
                    if (idx === currentQuestion.correctIndex) {
                      playSoftChime(920);
                      setQuizCorrectIds((prev) =>
                        prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]
                      );
                    } else {
                      playSoftChime(320);
                    }
                  }}
                  className={`w-full min-h-[48px] text-start px-4 py-3.5 rounded-2xl border text-sm font-bold transition-colors cursor-pointer ${btnStyle}`}
                >
                  {renderWithMushafBismillah(opt, true)}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <div className="rounded-2xl bg-[#071f18]/86 border border-[#efd077]/45 p-4 space-y-3">
              <p className="text-xs sm:text-sm text-[#e6e1d3] leading-relaxed">
                {selectedOption === currentQuestion.correctIndex ? '★ ' : ''}
                {renderWithMushafBismillah(currentQuestion.explanationKu)}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuizCorrectIds([]);
                    setQuizIndex(0);
                    setSelectedOption(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d271d] border border-[#234f36] text-xs font-bold text-[#c8d4cc] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>ژ نوکە دەستپێبکەڤە</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOption(null);
                    setQuizIndex((prev) => (prev + 1) % filteredQuiz.length);
                  }}
                  className="px-5 py-2 rounded-xl gold-cta text-xs font-bold cursor-pointer"
                >
                  {(quizIndex % filteredQuiz.length) + 1 < filteredQuiz.length
                    ? 'پرسیارا بهێت ←'
                    : 'زڤڕین بۆ ئێکەم پرسیار'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
