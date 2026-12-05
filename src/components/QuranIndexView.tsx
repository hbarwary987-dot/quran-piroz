import React, { useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { JUZ_LIST, SURAHS } from '../data/surahs';
import { Translations } from '../data/i18n';
import { KhatmaState, LastReadState, ReaderMode, UILanguage } from '../types/quran';
import { toArabicIndicNumber } from '../services/quranApi';

interface QuranIndexViewProps {
  lang: UILanguage;
  lastRead: LastReadState;
  khatma: KhatmaState;
  t: Translations;
  onOpenSurah: (surahNumber: number, ayahNumber?: number, mode?: ReaderMode) => void;
  onOpenPage: (pageNumber: number) => void;
  onClose?: () => void;
}

export const QuranIndexView: React.FC<QuranIndexViewProps> = ({
  lang,
  lastRead,
  khatma,
  t,
  onOpenSurah,
  onOpenPage,
  onClose,
}) => {
  const [indexTab, setIndexTab] = useState<'surahs' | 'juz' | 'pages'>('surahs');
  const [filterText, setFilterText] = useState('');
  const [revFilter, setRevFilter] = useState<'all' | 'Meccan' | 'Medinan'>('all');
  const [pageInput, setPageInput] = useState(String(lastRead.page || 1));

  const filteredSurahs = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return SURAHS.filter((s) => {
      if (revFilter !== 'all' && s.revelationType !== revFilter) return false;
      if (!q) return true;
      return (
        String(s.number) === q ||
        s.nameAr.includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.meaningEn.toLowerCase().includes(q) ||
        s.nameKu.includes(q) ||
        s.meaningKu.includes(q)
      );
    });
  }, [filterText, revFilter]);

  const handleJumpToPage = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.min(604, Math.max(1, Number(pageInput) || 1));
    onOpenPage(num);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 space-y-6">
      {/* Clean Index Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d6c8ad]/80 dark:border-stone-800 pb-4">
        <div className="flex items-center gap-3">
          <BookOpen className="w-5 h-5 text-[#114B36] dark:text-emerald-400" />
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
            {t.surahIndexBtn}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenPage(lastRead.page || 1)}
            className="px-4 py-2 rounded-lg bg-[#114B36] hover:bg-[#0d3b2a] text-white text-xs font-semibold cursor-pointer"
          >
            {t.continueReading} ({t.pageLabel} {lastRead.page || 1})
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border border-[#d6c8ad] dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-200/40 dark:hover:bg-stone-800 cursor-pointer"
              aria-label={t.close}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Tabs + Search Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-stone-200/70 dark:bg-stone-800/80 self-start">
          {(
            [
              { id: 'surahs', label: t.surahTab },
              { id: 'juz', label: t.juzTab },
              { id: 'pages', label: t.pageTab },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setIndexTab(tab.id)}
              className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                indexTab === tab.id
                  ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 shadow-sm'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {indexTab === 'surahs' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full sm:w-64 ps-9 pe-3 py-2 text-sm rounded-lg border border-[#d6c8ad] dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#114B36]"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-stone-200/70 dark:bg-stone-800/80 self-start">
              {(
                [
                  { id: 'all', label: t.filterAll },
                  { id: 'Meccan', label: t.filterMeccan },
                  { id: 'Medinan', label: t.filterMedinan },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRevFilter(f.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    revFilter === f.id
                      ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 shadow-sm'
                      : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 114 Surahs Grid (Opens straight to that Surah's Mushaf Page!) */}
      {indexTab === 'surahs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredSurahs.map((surah) => (
            <button
              key={surah.number}
              type="button"
              onClick={() => onOpenSurah(surah.number, 1, 'mushaf')}
              className="group text-start p-4 rounded-xl border border-[#d6c8ad]/80 dark:border-stone-800 bg-[#fcf7ea]/90 dark:bg-[#151b17] hover:border-[#9E742A] dark:hover:border-amber-500/70 transition-colors flex items-center justify-between gap-4 cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg border border-[#c8ac71]/70 dark:border-stone-700 group-hover:border-[#114B36] flex items-center justify-center text-sm font-semibold tabular-nums text-[#7c5a1e] dark:text-amber-300 shrink-0">
                  {surah.number}
                </div>
                <div className="min-w-0">
                  <p className="text-base font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {lang === 'en' ? surah.nameEn : surah.nameKu}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
                    <span>{lang === 'en' ? surah.meaningEn : surah.meaningKu}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{surah.revelationType === 'Meccan' ? t.meccan : t.medinan}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">
                      {surah.ayahCount} {t.ayahsLabel}
                    </span>
                  </p>
                </div>
              </div>

              <div className="text-end shrink-0">
                <p className="font-amiri text-xl text-[#114B36] dark:text-emerald-400">
                  {surah.nameAr}
                </p>
                <p className="text-[11px] text-stone-500 tabular-nums">
                  {t.pageLabel} {surah.startPage}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* 30 Juz Grid */}
      {indexTab === 'juz' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {JUZ_LIST.map((juz) => {
            const startSurah = SURAHS.find((s) => s.number === juz.startSurah);
            const isDone = khatma.completedJuz.includes(juz.number);
            return (
              <button
                key={juz.number}
                type="button"
                onClick={() => onOpenSurah(juz.startSurah, juz.startAyah, 'mushaf')}
                className="text-start p-4 rounded-xl border border-[#d6c8ad]/80 dark:border-stone-800 bg-[#fcf7ea]/90 dark:bg-[#151b17] hover:border-[#9E742A] transition-colors flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {lang === 'en'
                      ? juz.nameEn
                      : lang === 'ar'
                      ? `الجزء ${toArabicIndicNumber(juz.number)}`
                      : juz.nameKu}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                    <span>
                      {startSurah?.nameAr} ({juz.startAyah})
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">
                      {t.pageLabel} {juz.startPage}
                    </span>
                    {isDone && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          ✓
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <span className="font-amiri text-xl text-[#114B36] dark:text-emerald-400 shrink-0">
                  {juz.nameAr}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 604 Mushaf Pages Jumper */}
      {indexTab === 'pages' && (
        <div className="space-y-6">
          <form
            onSubmit={handleJumpToPage}
            className="p-5 rounded-xl border border-[#d6c8ad] dark:border-stone-800 bg-[#fcf7ea]/90 dark:bg-[#151b17] flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                {t.mushafMode} (١ – ٦٠٤)
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {t.pageLabel} 1 — 604
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={604}
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                className="w-24 px-3 py-2 text-sm rounded-lg border border-[#d6c8ad] dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 tabular-nums"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#114B36] hover:bg-[#0d3b2a] text-white text-sm font-medium cursor-pointer"
              >
                {t.goToPage}
              </button>
            </div>
          </form>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
            {JUZ_LIST.map((juz) => (
              <button
                key={juz.number}
                type="button"
                onClick={() => onOpenPage(juz.startPage)}
                className="p-3 rounded-xl border border-[#d6c8ad]/80 dark:border-stone-800 bg-[#fcf7ea]/85 dark:bg-[#151b17] hover:border-[#9E742A] text-start transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                  {t.pageLabel} {juz.startPage}
                </p>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                  {t.juzLabel} {juz.number} · {juz.nameAr}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
