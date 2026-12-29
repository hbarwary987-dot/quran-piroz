import React, { useMemo, useState } from 'react';
import { ArrowRight, Mic, Search, X } from 'lucide-react';
import { JUZ_LIST, SURAHS } from '../data/surahs';
import { Translations } from '../data/i18n';
import { KhatmaState, LastReadState, ReaderMode, UILanguage } from '../types/quran';
import { toArabicIndicNumber } from '../services/quranApi';
import { SectionEmblem } from './SectionEmblem';

interface QuranIndexViewProps {
  lang: UILanguage;
  lastRead: LastReadState;
  khatma: KhatmaState;
  t: Translations;
  onOpenSurah: (surahNumber: number, ayahNumber?: number, mode?: ReaderMode) => void;
  onOpenPage: (pageNumber: number) => void;
  onOpenReciterList?: () => void;
  onClose?: () => void;
  onBack?: () => void;
}

export const QuranIndexView: React.FC<QuranIndexViewProps> = ({
  lang,
  lastRead,
  khatma,
  t,
  onOpenSurah,
  onOpenPage,
  onOpenReciterList,
  onClose,
  onBack,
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
    <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-5 pb-28 space-y-5">
      {/* Nocturnal Illuminated Index Header */}
      <div className="emerald-card-featured rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <SectionEmblem id="quran" sizeClassName="w-11 h-11 sm:w-12 sm:h-12" />
          <div>
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#fae7a5]">
              {t.surahIndexBtn}
            </h1>
            <p className="text-xs text-[#9eb3a6]">١١٤ سوورەت · ٣٠ جوزئـ · ٦٠٤ لاپەڕێن قورئانێ</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenPage(lastRead.page || 1)}
            className="px-4 py-2 rounded-xl gold-cta text-xs font-bold cursor-pointer"
          >
            {t.continueReading} ({t.pageLabel} {lastRead.page || 1})
          </button>
          {onOpenReciterList && (
            <button
              type="button"
              onClick={onOpenReciterList}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#071f18]/86 border border-[#fae39c]/38 text-xs font-semibold text-[#fae7a5] hover:border-[#f2d289] cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5 text-[#f2d289]" />
              <span>لیستا قورئان خوینان</span>
            </button>
          )}
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#071f18]/86 border border-[#fae39c]/35 text-xs font-bold text-[#f2d289] hover:border-[#fae39c] hover:bg-[#0d2d23] cursor-pointer whitespace-nowrap"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>سەرەکی</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-[#071f18]/86 border border-[#fae39c]/35 text-[#fae7a5] hover:border-[#f2d289] cursor-pointer"
              aria-label={t.close}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Tabs + Search Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#071f18]/86 border border-[#fae39c]/28 self-start">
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
              className={`px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                indexTab === tab.id
                  ? 'gold-cta font-bold'
                  : 'text-[#c8d4cc] hover:text-[#fae7a5]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {indexTab === 'surahs' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#d7b264] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full sm:w-64 ps-9 pe-3 py-2 text-sm rounded-xl border border-[#fae39c]/32 bg-[#071f18]/86 text-[#f5f1e8] placeholder:text-[#8ba092] focus:outline-none focus:border-[#f2d289]"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#071f18]/86 border border-[#fae39c]/28 self-start">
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
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    revFilter === f.id
                      ? 'gold-cta font-bold'
                      : 'text-[#c8d4cc] hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 114 Surahs Grid (Illuminated Rub-el-Hizb Number Badges) */}
      {indexTab === 'surahs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSurahs.map((surah) => (
            <button
              key={surah.number}
              type="button"
              onClick={() => onOpenSurah(surah.number, 1, 'mushaf')}
              className="group emerald-card rounded-2xl p-3.5 hover:border-[#fae7a5]/70 transition-all flex items-center justify-between gap-3 text-start cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#173f34] to-[#081a15] border border-[#d7b264]/45 group-hover:border-[#fae7a5] flex items-center justify-center text-xs font-bold tabular-nums text-[#fae7a5] shrink-0">
                  {surah.number}
                </div>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-bold text-[#f5f1e8] truncate">
                    {lang === 'en' ? surah.nameEn : surah.nameKu}
                  </p>
                  <p className="text-[11px] text-[#9eb3a6] truncate mt-0.5">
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
                <p className="font-amiri text-xl text-[#fae7a5]">
                  {surah.nameAr}
                </p>
                <p className="text-[10px] text-[#9eb3a6] tabular-nums">
                  {t.pageLabel} {surah.startPage}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* 30 Juz Grid */}
      {indexTab === 'juz' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {JUZ_LIST.map((juz) => {
            const startSurah = SURAHS.find((s) => s.number === juz.startSurah);
            const isDone = khatma.completedJuz.includes(juz.number);
            return (
              <button
                key={juz.number}
                type="button"
                onClick={() => onOpenSurah(juz.startSurah, juz.startAyah, 'mushaf')}
                className="emerald-card rounded-2xl p-4 hover:border-[#fae7a5]/70 transition-all flex items-center justify-between gap-4 text-start cursor-pointer"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-bold text-[#f5f1e8] truncate">
                    {lang === 'en'
                      ? juz.nameEn
                      : lang === 'ar'
                      ? `الجزء ${toArabicIndicNumber(juz.number)}`
                      : juz.nameKu}
                  </p>
                  <p className="text-xs text-[#9eb3a6] truncate">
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
                        <span className="text-emerald-400 font-bold">✓</span>
                      </>
                    )}
                  </p>
                </div>
                <span className="font-amiri text-xl text-[#fae7a5] shrink-0">
                  {juz.nameAr}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 604 Mushaf Pages Jumper */}
      {indexTab === 'pages' && (
        <div className="space-y-5">
          <form
            onSubmit={handleJumpToPage}
            className="emerald-card p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#fae7a5]">
                {t.mushafMode} (١ – ٦٠٤)
              </h3>
              <p className="text-xs text-[#9eb3a6]">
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
                className="w-24 px-3 py-2 text-sm rounded-xl border border-[#fae39c]/32 bg-[#071f18]/86 text-[#fae7a5] text-center font-bold tabular-nums focus:outline-none focus:border-[#f2d289]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl gold-cta text-sm font-bold cursor-pointer"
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
                className="emerald-card p-3 rounded-xl hover:border-[#fae7a5]/70 text-start transition-colors cursor-pointer"
              >
                <p className="text-xs font-bold text-[#fae7a5] tabular-nums">
                  {t.pageLabel} {juz.startPage}
                </p>
                <p className="text-[11px] text-[#9eb3a6] mt-0.5 truncate">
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
