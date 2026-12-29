import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  History,
  Play,
  RotateCcw,
  Search as SearchIcon,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { SectionEmblem } from './SectionEmblem';
import { AyahData, UILanguage } from '../types/quran';
import { Translations } from '../data/i18n';
import { SURAHS } from '../data/surahs';
import { toArabicIndicNumber } from '../services/quranApi';
import {
  loadQuranSearchCorpus,
  QuranRevelationFilter,
  QuranSearchMode,
  QuranSearchResponse,
  QuranSearchSort,
  searchQuranAccurate,
  tokenizeUthmaniWithHighlights,
} from '../services/quranSearchEngine';

interface SearchViewProps {
  lang: UILanguage;
  t: Translations;
  onJumpToAyah: (surahNumber: number, ayahNumber: number) => void;
  onPlayAyah?: (ayah: AyahData) => void;
  onBack?: () => void;
}

const RECENT_SEARCHES_KEY = 'quran_piroz_recent_searches_ar_v2';
const PAGE_SIZE = 30;

const ARABIC_SUGGESTIONS: string[] = [
  'الرحمة',
  'الصبر',
  'الصلاة',
  'الجنة',
  'النور',
  'بذكر الله',
  'الوالدين',
  'التوبة',
  'لا تقنطوا',
  '2:255',
];

const MODE_LABELS: Record<UILanguage, Array<{ id: QuranSearchMode; label: string; hint: string }>> = {
  ku: [
    { id: 'smart', label: 'زیرەک', hint: 'هاوتایێ تەمام + پێشگرێن عەرەبی (و، ف، ب، ل، ال)' },
    { id: 'exact', label: 'دەقاودەق', hint: 'ب تنێ پەیڤ یان ڕستەیا تەمام بێ زێدەهی' },
    { id: 'contains', label: 'ڕەگ و گشتی', hint: 'لێگەڕیان د ناڤ هەمی پەیڤان دا' },
  ],
  ar: [
    { id: 'smart', label: 'ذكي', hint: 'المطابقة التامة مع السوابق العربية (و، ف، ب، ل، ال)' },
    { id: 'exact', label: 'مطابقة تامة', hint: 'الكلمة أو العبارة كاملةً بدون زيادة' },
    { id: 'contains', label: 'جزئي / جذر', hint: 'البحث داخل الكلمات عن جزء أو جذر' },
  ],
  en: [
    { id: 'smart', label: 'Smart', hint: 'Exact matches plus Arabic prefixes (و, ف, ب, ل, ال)' },
    { id: 'exact', label: 'Exact', hint: 'Strict whole word or contiguous phrase' },
    { id: 'contains', label: 'Contains', hint: 'Substring / root match inside words' },
  ],
};

function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 8) : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(q: string): string[] {
  const clean = q.trim();
  if (!clean) return loadRecentSearches();
  const next = [clean, ...loadRecentSearches().filter((x) => x !== clean)].slice(0, 8);
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export const SearchView: React.FC<SearchViewProps> = ({
  lang,
  t,
  onJumpToAyah,
  onPlayAyah,
  onBack,
}) => {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<QuranSearchMode>('smart');
  const [matchDiacritics, setMatchDiacritics] = useState(false);
  const [surahFilter, setSurahFilter] = useState<number | null>(null);
  const [juzFilter, setJuzFilter] = useState<number | null>(null);
  const [revelationFilter, setRevelationFilter] = useState<QuranRevelationFilter>('all');
  const [sortBy, setSortBy] = useState<QuranSearchSort>('relevance');
  const [showFilters, setShowFilters] = useState(false);

  const [response, setResponse] = useState<QuranSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [corpusReady, setCorpusReady] = useState(false);
  const [error, setError] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const [executedQuery, setExecutedQuery] = useState('');

  const inputRef = useRef<HTMLInputElement | null>(null);
  const searchSeqRef = useRef(0);

  // Preload the offline 6,236-ayah Arabic Quran corpus silently on mount for instant search
  useEffect(() => {
    let active = true;
    loadQuranSearchCorpus()
      .then(() => {
        if (active) setCorpusReady(true);
      })
      .catch(() => {
        if (active) setCorpusReady(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const executeSearch = async (
    text: string,
    opts?: {
      mode?: QuranSearchMode;
      matchDiacritics?: boolean;
      surahNumber?: number | null;
      juzNumber?: number | null;
      revelation?: QuranRevelationFilter;
      sort?: QuranSearchSort;
      saveHistory?: boolean;
    }
  ) => {
    const trimmed = text.trim();
    if (!trimmed) {
      setResponse(null);
      setExecutedQuery('');
      setError(false);
      setLoading(false);
      return;
    }

    const seq = ++searchSeqRef.current;
    setLoading(true);
    setError(false);
    setVisibleCount(PAGE_SIZE);

    try {
      const res = await searchQuranAccurate(trimmed, {
        mode: opts?.mode ?? mode,
        matchDiacritics: opts?.matchDiacritics ?? matchDiacritics,
        surahNumber: opts?.surahNumber !== undefined ? opts.surahNumber : surahFilter,
        juzNumber: opts?.juzNumber !== undefined ? opts.juzNumber : juzFilter,
        revelation: opts?.revelation ?? revelationFilter,
        sort: opts?.sort ?? sortBy,
      });
      if (seq !== searchSeqRef.current) return;
      setResponse(res);
      setExecutedQuery(trimmed);
      setCorpusReady(true);
      if (opts?.saveHistory && (res.totalVerses > 0 || res.quickJump)) {
        setRecentSearches(saveRecentSearch(trimmed));
      }
    } catch {
      if (seq !== searchSeqRef.current) return;
      setError(true);
      setResponse(null);
    } finally {
      if (seq === searchSeqRef.current) {
        setLoading(false);
      }
    }
  };

  // Live debounced search when typing or changing filters/modes
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      searchSeqRef.current++;
      setResponse(null);
      setExecutedQuery('');
      setLoading(false);
      return;
    }
    const timer = window.setTimeout(() => {
      executeSearch(trimmed, { saveHistory: false });
    }, 180);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, mode, matchDiacritics, surahFilter, juzFilter, revelationFilter, sortBy]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query, { saveHistory: true });
  };

  const handleCopyVerse = async (ayahNum: number, textUthmani: string, surahNameAr: string, surahNum: number, numInSurah: number) => {
    const formatted = `${textUthmani}\n[سورة ${surahNameAr} — ${surahNum}:${numInSurah}]`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedId(ayahNum);
      window.setTimeout(() => setCopiedId((prev) => (prev === ayahNum ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const hasActiveFilters = Boolean(surahFilter || juzFilter || revelationFilter !== 'all' || matchDiacritics);
  const resetFilters = () => {
    setSurahFilter(null);
    setJuzFilter(null);
    setRevelationFilter('all');
    setMatchDiacritics(false);
    setSortBy('relevance');
  };

  const visibleResults = useMemo(() => {
    if (!response) return [];
    return response.results.slice(0, visibleCount);
  }, [response, visibleCount]);

  const formatNum = (n: number) => (lang === 'en' ? String(n) : toArabicIndicNumber(n));

  const copyText = {
    ku: {
      badge: 'لێگەڕیانا تەمام د دەقێ قورئانێ دا · ٦٢٣٦ ئایەت',
      placeholder: 'پەیڤ، ڕستە، ناڤێ سوورەتێ یان ژمارە (٢:٢٥٥)...',
      filterBtn: 'فلتەر',
      diacritics: 'ب تەشکیل',
      surah: 'سوورەت',
      allSurahs: 'هەمی سوورەت',
      juz: 'جوزئـ',
      allJuz: 'هەمی جوزئـ',
      revelation: 'جۆر',
      all: 'هەمی',
      meccan: 'مەککی',
      medinan: 'مەدەنی',
      sort: 'ڕێزبەندی',
      sortRelevance: 'باشترین هاوتا',
      sortMushaf: 'ڕیزا قورئانێ',
      reset: 'سفرکرنا فلتەران',
      versesFound: 'ئایەت',
      occurrences: 'جار دووبارە بوو',
      surahsCount: 'سوورەت',
      recent: 'لێگەڕیانێن دوایین',
      suggestions: 'پێشنیارێن لێگەڕیانێ',
      quickJumpAyah: 'چوون بۆ ئایەتێ',
      quickJumpSurah: 'ڤەکرنا سوورەتێ',
      showMore: 'ئەنجامێن زێدەتر',
      remaining: 'مایە',
      matchExactPhrase: 'هاوتایێ ڕستێ',
      matchExactWord: 'پەیڤا تەمام',
      matchPrefix: 'ب پێشگر',
      matchAllWords: 'هەمی پەیڤ',
      matchPartial: 'گشتی',
      copyDone: 'هاتە کۆپیکرن',
      ready: 'ئامادەیە بێ ئینتەرنێت',
    },
    ar: {
      badge: 'البحث الدقيق في نص القرآن فقط · ٦٢٣٦ آية',
      placeholder: 'اكتب كلمة أو آية أو اسم سورة أو مرجعاً (2:255)...',
      filterBtn: 'تصفية',
      diacritics: 'بالتشكيل',
      surah: 'السورة',
      allSurahs: 'كل السور',
      juz: 'الجزء',
      allJuz: 'كل الأجزاء',
      revelation: 'النزول',
      all: 'الكل',
      meccan: 'مكية',
      medinan: 'مدنية',
      sort: 'الترتيب',
      sortRelevance: 'الأكثر مطابقة',
      sortMushaf: 'ترتيب المصحف',
      reset: 'إعادة ضبط',
      versesFound: 'آية',
      occurrences: 'موضع تكرار',
      surahsCount: 'سورة',
      recent: 'عمليات البحث الأخيرة',
      suggestions: 'كلمات مقترحة',
      quickJumpAyah: 'الانتقال إلى الآية',
      quickJumpSurah: 'فتح السورة',
      showMore: 'عرض المزيد',
      remaining: 'متبقية',
      matchExactPhrase: 'عبارة مطابقة',
      matchExactWord: 'كلمة مطابقة',
      matchPrefix: 'بسابقة عربية',
      matchAllWords: 'جميع الكلمات',
      matchPartial: 'جزئي',
      copyDone: 'تم النسخ',
      ready: 'يعمل بدون إنترنت',
    },
    en: {
      badge: 'Exact Arabic Quran Search Only · 6,236 verses',
      placeholder: 'Type an Arabic word, phrase, Surah name, or ref (2:255)...',
      filterBtn: 'Filters',
      diacritics: 'Tashkeel',
      surah: 'Surah',
      allSurahs: 'All Surahs',
      juz: 'Juz',
      allJuz: 'All Juz',
      revelation: 'Type',
      all: 'All',
      meccan: 'Meccan',
      medinan: 'Medinan',
      sort: 'Sort',
      sortRelevance: 'Best Match',
      sortMushaf: 'Mushaf Order',
      reset: 'Reset',
      versesFound: 'verses',
      occurrences: 'occurrences',
      surahsCount: 'Surahs',
      recent: 'Recent Searches',
      suggestions: 'Suggested Searches',
      quickJumpAyah: 'Jump to Verse',
      quickJumpSurah: 'Open Surah',
      showMore: 'Show More',
      remaining: 'left',
      matchExactPhrase: 'Exact Phrase',
      matchExactWord: 'Exact Word',
      matchPrefix: 'With Prefix',
      matchAllWords: 'All Words',
      matchPartial: 'Partial',
      copyDone: 'Copied',
      ready: 'Offline ready',
    },
  }[lang];

  const getMatchBadgeLabel = (mt: QuranSearchResponse['results'][number]['matchType']) => {
    switch (mt) {
      case 'exact_phrase':
        return copyText.matchExactPhrase;
      case 'exact_word':
        return copyText.matchExactWord;
      case 'prefix_word':
        return copyText.matchPrefix;
      case 'all_words':
        return copyText.matchAllWords;
      default:
        return copyText.matchPartial;
    }
  };

  const activeModeMeta = MODE_LABELS[lang].find((m) => m.id === mode)!;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 space-y-5">
      {/* Header */}
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <SectionEmblem id="search" sizeClassName="w-12 h-12 sm:w-[52px] sm:h-[52px]" />
          <div className="min-w-0">
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f4d787]">
              {t.searchTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#c8d4cc] mt-1">
              {copyText.badge}
              {corpusReady && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="text-[#efd077]">{copyText.ready}</span>
                </>
              )}
            </p>
          </div>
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

      {/* Search Form */}
      <form onSubmit={handleSubmit} className="emerald-card rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <SearchIcon className="w-4 h-4 text-[#efd077] absolute top-1/2 -translate-y-1/2 start-4 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              dir="rtl"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copyText.placeholder}
              autoComplete="off"
              className="w-full ps-11 pe-10 py-3 rounded-2xl border border-[#fae39c]/35 bg-[#071f18]/88 text-base font-amiri text-white placeholder-[#7f9688] focus:outline-none focus:border-[#efd077]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResponse(null);
                  setExecutedQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#9eb2a5] hover:text-white absolute top-1/2 -translate-y-1/2 end-2.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="min-h-[48px] px-7 py-2.5 rounded-2xl gold-cta disabled:opacity-50 text-sm font-bold whitespace-nowrap cursor-pointer"
          >
            {loading ? t.searching : t.searchBtn}
          </button>
        </div>

        {/* Mode Selector & Filter Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#071f18]/88 border border-[#fae39c]/26">
            {MODE_LABELS[lang].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  mode === item.id ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMatchDiacritics((v) => !v)}
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                matchDiacritics
                  ? 'bg-[#efd077]/20 border-[#efd077] text-[#fff5cc]'
                  : 'bg-[#071f18]/88 border-[#fae39c]/28 text-[#c8d4cc] hover:border-[#efd077]/70'
              }`}
            >
              {copyText.diacritics}
            </button>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                showFilters || hasActiveFilters
                  ? 'bg-[#efd077]/15 border-[#efd077] text-[#efd077]'
                  : 'bg-[#071f18]/88 border-[#fae39c]/28 text-[#c8d4cc] hover:border-[#efd077]/70'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{copyText.filterBtn}</span>
              {hasActiveFilters && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#efd077]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <p className="text-[11px] sm:text-xs text-[#9eb2a5]">{activeModeMeta.hint}</p>

        {/* Expandable Advanced Filters */}
        {showFilters && (
          <div className="pt-3 border-t border-[#c8a951]/20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1.5">
              <span className="text-[11px] font-bold text-[#efd077] block">{copyText.surah}</span>
              <select
                value={surahFilter ?? ''}
                onChange={(e) => setSurahFilter(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-2 rounded-xl bg-[#071f18]/86 border border-[#c8a951]/35 text-xs text-white focus:outline-none focus:border-[#efd077]"
              >
                <option value="">{copyText.allSurahs}</option>
                {SURAHS.map((s) => (
                  <option key={s.number} value={s.number}>
                    {formatNum(s.number)}. {s.nameAr}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-[11px] font-bold text-[#efd077] block">{copyText.juz}</span>
              <select
                value={juzFilter ?? ''}
                onChange={(e) => setJuzFilter(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-2 rounded-xl bg-[#071f18]/86 border border-[#c8a951]/35 text-xs text-white focus:outline-none focus:border-[#efd077]"
              >
                <option value="">{copyText.allJuz}</option>
                {Array.from({ length: 30 }, (_, idx) => idx + 1).map((j) => (
                  <option key={j} value={j}>
                    {copyText.juz} {formatNum(j)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-[11px] font-bold text-[#efd077] block">{copyText.revelation}</span>
              <select
                value={revelationFilter}
                onChange={(e) => setRevelationFilter(e.target.value as QuranRevelationFilter)}
                className="w-full px-3 py-2 rounded-xl bg-[#071f18]/86 border border-[#c8a951]/35 text-xs text-white focus:outline-none focus:border-[#efd077]"
              >
                <option value="all">{copyText.all}</option>
                <option value="Meccan">{copyText.meccan}</option>
                <option value="Medinan">{copyText.medinan}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-[11px] font-bold text-[#efd077] block">{copyText.sort}</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as QuranSearchSort)}
                className="w-full px-3 py-2 rounded-xl bg-[#071f18]/86 border border-[#c8a951]/35 text-xs text-white focus:outline-none focus:border-[#efd077]"
              >
                <option value="relevance">{copyText.sortRelevance}</option>
                <option value="mushaf">{copyText.sortMushaf}</option>
              </select>
            </label>

            {hasActiveFilters && (
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#efd077] hover:bg-[#071f18]/86 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{copyText.reset}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Suggestions & Recent Searches */}
        {!query.trim() && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-[#9eb2a5] me-1">{copyText.suggestions}:</span>
              {ARABIC_SUGGESTIONS.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => {
                    setQuery(word);
                    executeSearch(word, { saveHistory: true });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#071f18]/86 border border-[#c8a951]/30 text-xs font-semibold text-[#efd077] hover:border-[#efd077] cursor-pointer whitespace-nowrap"
                >
                  {word}
                </button>
              ))}
            </div>

            {recentSearches.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#c8a951]/15">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9eb2a5] me-1">
                  <History className="w-3.5 h-3.5 text-[#efd077]" />
                  {copyText.recent}:
                </span>
                {recentSearches.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setQuery(item);
                      executeSearch(item, { saveHistory: false });
                    }}
                    className="px-3 py-1 rounded-xl bg-[#071f18]/82 border border-[#c8a951]/25 text-xs text-[#dce5df] hover:text-[#efd077] hover:border-[#efd077]/60 cursor-pointer whitespace-nowrap"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </form>

      {/* Quick Reference Jump Card (e.g. 2:255 or الكهف) */}
      {response?.quickJump && (
        <div className="emerald-card-featured rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5 min-w-0 flex-1">
            <p className="text-xs font-bold text-[#efd077]">
              {response.quickJump.type === 'ayah' ? copyText.quickJumpAyah : copyText.quickJumpSurah}
              <span aria-hidden="true"> · </span>
              <span>
                سورة {response.quickJump.surahNameAr} (
                {formatNum(response.quickJump.surahNumber)}
                {response.quickJump.type === 'ayah' ? `:${formatNum(response.quickJump.ayahNumber)}` : ''})
              </span>
            </p>
            {response.quickJump.previewAr && (
              <p dir="rtl" className="font-quran text-xl sm:text-2xl text-white leading-relaxed line-clamp-2">
                {response.quickJump.previewAr}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onJumpToAyah(response.quickJump!.surahNumber, response.quickJump!.ayahNumber)}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-2xl gold-cta text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap"
          >
            <span>{t.openSurah}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="py-12 text-center">
          <div className="w-7 h-7 border-2 border-[#efd077] border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <p className="text-sm text-rose-400 text-center py-6">{t.errorLoading}</p>
      )}

      {/* Results & Concordance Stats */}
      {!loading && !error && response && executedQuery && (
        <div className="space-y-4">
          {/* Stats Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold tabular-nums">
              <span className="text-[#efd077]">
                {formatNum(response.totalVerses)} {copyText.versesFound}
              </span>
              {response.totalOccurrences > 0 && (
                <span className="text-[#c8d4cc]">
                  {formatNum(response.totalOccurrences)} {copyText.occurrences}
                </span>
              )}
              {response.surahBreakdown.length > 0 && (
                <span className="text-[#9eb2a5]">
                  {formatNum(response.surahBreakdown.length)} {copyText.surahsCount}
                </span>
              )}
            </div>
            {surahFilter && (
              <button
                type="button"
                onClick={() => setSurahFilter(null)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#efd077] hover:underline cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{copyText.allSurahs}</span>
              </button>
            )}
          </div>

          {/* Clickable Surah Distribution Chips */}
          {response.surahBreakdown.length > 1 && !surahFilter && (
            <div className="flex flex-wrap items-center gap-1.5">
              {response.surahBreakdown.slice(0, 12).map((sb) => (
                <button
                  key={sb.surahNumber}
                  type="button"
                  onClick={() => {
                    setSurahFilter(sb.surahNumber);
                    setShowFilters(true);
                  }}
                  className="px-2.5 py-1 rounded-xl bg-[#071f18]/86 border border-[#c8a951]/25 hover:border-[#efd077] text-[11px] font-semibold text-[#dce5df] hover:text-[#efd077] tabular-nums cursor-pointer whitespace-nowrap"
                >
                  {sb.nameAr} ({formatNum(sb.verseCount)})
                </button>
              ))}
            </div>
          )}

          {/* Verse Results List */}
          {response.results.length === 0 ? (
            !response.quickJump && (
              <div className="emerald-card p-8 rounded-3xl text-center space-y-2">
                <p className="text-sm text-[#dce5df] font-semibold">{t.noResults}</p>
                {mode === 'exact' && (
                  <button
                    type="button"
                    onClick={() => setMode('smart')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 mt-2 rounded-xl bg-[#071f18]/86 border border-[#efd077]/50 text-xs font-bold text-[#efd077] cursor-pointer"
                  >
                    {MODE_LABELS[lang][0].label}
                  </button>
                )}
              </div>
            )
          ) : (
            <div className="space-y-3">
              {visibleResults.map((match) => {
                const tokens = tokenizeUthmaniWithHighlights(
                  match.textUthmani,
                  executedQuery,
                  mode,
                  matchDiacritics
                );

                return (
                  <article
                    key={match.number}
                    className="emerald-card rounded-3xl p-5 sm:p-6 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-[#9eb2a5] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-bold text-[#efd077]">
                          سورة {match.surahNameAr} ({formatNum(match.surahNumber)}:
                          {formatNum(match.numberInSurah)})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {t.pageLabel} {formatNum(match.page)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {t.juzLabel} {formatNum(match.juz)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#c8d4cc]">
                          {match.revelationType === 'Meccan' ? copyText.meccan : copyText.medinan}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#efd077]/90">
                          {getMatchBadgeLabel(match.matchType)}
                          {match.matchCount > 1 ? ` ×${formatNum(match.matchCount)}` : ''}
                        </span>
                      </p>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyVerse(
                              match.number,
                              match.textUthmani,
                              match.surahNameAr,
                              match.surahNumber,
                              match.numberInSurah
                            )
                          }
                          title={t.copyAyah}
                          className="w-8 h-8 rounded-xl bg-[#071f18]/86 border border-[#c8a951]/30 hover:border-[#efd077] text-[#efd077] flex items-center justify-center cursor-pointer"
                        >
                          {copiedId === match.number ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {onPlayAyah && (
                          <button
                            type="button"
                            onClick={() =>
                              onPlayAyah({
                                number: match.number,
                                numberInSurah: match.numberInSurah,
                                surahNumber: match.surahNumber,
                                surahNameAr: match.surahNameAr,
                                textAr: match.textUthmani,
                                textKu: '',
                                textEn: '',
                                tafsirAr: '',
                                page: match.page,
                                juz: match.juz,
                                hizbQuarter: 1,
                                sajda: false,
                              })
                            }
                            title={t.listenVerse}
                            className="w-8 h-8 rounded-xl gold-cta flex items-center justify-center cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onJumpToAyah(match.surahNumber, match.numberInSurah)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#071f18]/86 border border-[#c8a951]/35 hover:border-[#efd077] text-xs font-bold text-[#efd077] cursor-pointer whitespace-nowrap"
                        >
                          <span>{t.openSurah}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="ivory-reading-sheet rounded-2xl px-4 py-3.5">
                      <p
                        dir="rtl"
                        className="font-quran text-2xl sm:text-[1.75rem] text-[#0e2a20] leading-[2.2] text-right"
                      >
                        {tokens.map((tok, i) =>
                          tok.isMatch ? (
                            <mark
                              key={i}
                              className="bg-[#e8bd5a]/45 text-[#092017] rounded-lg px-1 py-0.5 border border-[#b58732]/45 font-normal"
                            >
                              {tok.text}
                            </mark>
                          ) : (
                            <React.Fragment key={i}>{tok.text}</React.Fragment>
                          )
                        )}{' '}
                        <span className="text-[#8c5d12] text-xl font-amiri">
                          ﴿{toArabicIndicNumber(match.numberInSurah)}﴾
                        </span>
                      </p>
                    </div>
                  </article>
                );
              })}

              {/* Load More Pagination */}
              {visibleCount < response.results.length && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#071f18]/86 border border-[#efd077]/50 hover:border-[#efd077] text-sm font-bold text-[#efd077] cursor-pointer tabular-nums"
                  >
                    <span>{copyText.showMore}</span>
                    <span className="text-xs text-[#c8d4cc]">
                      ({formatNum(response.results.length - visibleCount)} {copyText.remaining})
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
