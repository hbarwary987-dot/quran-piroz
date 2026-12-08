import React from 'react';
import { ArrowUpRight, Bookmark, Check, RotateCcw, Target, Trash2 } from 'lucide-react';
import { BookmarkItem, KhatmaState, UILanguage } from '../types/quran';
import { Translations } from '../data/i18n';
import { JUZ_LIST, SURAHS } from '../data/surahs';
import { toArabicIndicNumber } from '../services/quranApi';

interface KhatmaBookmarksViewProps {
  khatma: KhatmaState;
  bookmarks: BookmarkItem[];
  lang: UILanguage;
  t: Translations;
  onToggleJuz: (juzNumber: number) => void;
  onChangeTargetDays: (days: number) => void;
  onResetKhatma: () => void;
  onRemoveBookmark: (globalAyahNumber: number) => void;
  onJumpToAyah: (surahNumber: number, ayahNumber: number) => void;
}

export const KhatmaBookmarksView: React.FC<KhatmaBookmarksViewProps> = ({
  khatma,
  bookmarks,
  lang,
  t,
  onToggleJuz,
  onChangeTargetDays,
  onResetKhatma,
  onRemoveBookmark,
  onJumpToAyah,
}) => {
  const completedCount = khatma.completedJuz.length;
  const readPagesCount = khatma.readPages?.length ?? 0;
  const percent = Math.round((completedCount / 30) * 100);
  const remainingPages = Math.max(0, 604 - Math.max(readPagesCount, Math.round((completedCount / 30) * 604)));
  const pagesPerDay = Math.max(1, Math.ceil(604 / Math.max(1, khatma.targetDays)));
  const daysLeftAtPace = Math.ceil(remainingPages / pagesPerDay);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 space-y-8">
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl gold-cta flex items-center justify-center shrink-0">
            <Target className="w-6 h-6 text-[#1c1405]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">{t.khatmaTitle}</h1>
            <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">{t.khatmaSubtitle}</p>
          </div>
        </div>
        <span className="px-4 py-1.5 rounded-full gold-cta text-xs font-bold tabular-nums">
          {completedCount} / 30 جزء ({percent}%)
        </span>
      </div>

      {/* Khatma Summary & Pace Planner */}
      <section className="emerald-card rounded-3xl p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="space-y-1">
            <p className="text-xs text-[#9eb2a5]">{t.juzCompleted}</p>
            <p className="text-3xl font-bold text-[#f3d77f] tabular-nums">
              {completedCount} / 30{' '}
              <span className="text-base font-normal text-[#c8d4cc]">({percent}%)</span>
            </p>
            <p className="text-xs text-[#c8d4cc] tabular-nums">
              {readPagesCount} / ٦٠٤ لاپەڕێن موسحەفێ هاتینە خواندن
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="khatma-days" className="block text-xs text-[#9eb2a5]">
              {t.targetDaysLabel}
            </label>
            <div className="flex items-center gap-2">
              <select
                id="khatma-days"
                value={khatma.targetDays}
                onChange={(e) => onChangeTargetDays(Number(e.target.value))}
                className="px-3.5 py-2 rounded-full border border-[#c8a951]/35 bg-[#09160e] text-sm text-white tabular-nums"
              >
                <option value={15}>15 ڕۆژ</option>
                <option value={30}>30 ڕۆژ</option>
                <option value={45}>45 ڕۆژ</option>
                <option value={60}>60 ڕۆژ</option>
                <option value={90}>90 ڕۆژ</option>
              </select>
              <button
                type="button"
                onClick={onResetKhatma}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#153122] border border-[#c8a951]/30 text-xs text-[#c8d4cc] hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.resetKhatma}</span>
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-[#9eb2a5]">{t.dailyGoalLabel}</p>
            <p className="text-xl font-bold text-white tabular-nums">
              {pagesPerDay} {t.pagesPerDay}
            </p>
            <p className="text-xs text-[#efd077] tabular-nums">
              {remainingPages} {t.pageLabel} ماین · ~{daysLeftAtPace} ڕۆژ
            </p>
          </div>
        </div>

        <div className="h-3 w-full rounded-full bg-[#09160e] border border-[#c8a951]/20 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#dca842] to-[#f3d77f] transition-[width] duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* 30 Juz Toggle Grid with Direct Mushaf Jump */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
          {JUZ_LIST.map((juz) => {
            const done = khatma.completedJuz.includes(juz.number);
            return (
              <div
                key={juz.number}
                className={`p-3 rounded-2xl border transition-colors flex flex-col justify-between gap-2 ${
                  done
                    ? 'bg-[#1a3e29] border-[#efd077]/70 text-white'
                    : 'bg-[#09160e]/85 border-[#c8a951]/20 text-[#d8dfd9]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleJuz(juz.number)}
                  className="w-full flex items-center justify-between gap-1 text-start cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold tabular-nums text-[#efd077]">
                      {t.juzLabel} {juz.number}
                    </p>
                    <p className="text-[11px] opacity-85 truncate font-amiri">{juz.nameAr}</p>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                      done ? 'gold-cta' : 'border border-[#c8a951]/40'
                    }`}
                  >
                    {done && <Check className="w-3.5 h-3.5 text-[#1c1405]" />}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onJumpToAyah(juz.startSurah, juz.startAyah)}
                  className="w-full inline-flex items-center justify-between text-[10px] text-[#9eb2a5] hover:text-[#efd077] pt-1 border-t border-white/5 cursor-pointer"
                >
                  <span>خواندن</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bookmarks & Personal Notes */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-[#efd077]" />
            <span>{t.bookmarksTitle}</span>
          </h2>
          <span className="px-3 py-1 rounded-full emerald-card text-xs text-[#efd077] tabular-nums">
            {bookmarks.length}
          </span>
        </div>

        {bookmarks.length === 0 ? (
          <div className="emerald-card p-8 rounded-2xl text-center text-sm text-[#9eb2a5]">
            {t.noBookmarks}
          </div>
        ) : (
          <div className="space-y-3">
            {bookmarks.map((bm) => {
              const surah = SURAHS.find((s) => s.number === bm.surahNumber);
              return (
                <div key={bm.id} className="emerald-card rounded-2xl p-5 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-xs text-[#9eb2a5] tabular-nums">
                      <span className="font-bold text-[#efd077]">
                        {surah?.nameAr} ({bm.surahNumber}:{bm.ayahNumberInSurah})
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{lang === 'en' ? surah?.nameEn : surah?.nameKu}</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {t.pageLabel} {bm.page}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpToAyah(bm.surahNumber, bm.ayahNumberInSurah)}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full gold-cta text-xs font-bold cursor-pointer"
                      >
                        <span>{t.openSurah}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(bm.globalAyahNumber)}
                        title={t.deleteBookmark}
                        className="p-2 rounded-full bg-[#153122] text-rose-300 hover:bg-rose-950/60 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p dir="rtl" className="font-quran text-2xl text-white leading-loose">
                    {bm.textAr}{' '}
                    <span className="font-amiri text-[#efd077] text-xl">
                      ﴿{toArabicIndicNumber(bm.ayahNumberInSurah)}﴾
                    </span>
                  </p>

                  {bm.textKu && (
                    <p dir="rtl" className="text-sm text-[#c8d4cc] leading-relaxed">
                      {bm.textKu}
                    </p>
                  )}

                  {bm.note && (
                    <div className="p-3 rounded-xl border border-[#c8a951]/35 bg-[#09160e] text-xs sm:text-sm text-[#efd077]">
                      {bm.note}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
