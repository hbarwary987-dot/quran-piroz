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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 space-y-7">
      {/* Illuminated Khatma Ledger Header */}
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-[#071812] border border-[#f2d289]/55 flex items-center justify-center shrink-0">
            <Target className="w-6 h-6 text-[#f4d787]" />
          </div>
          <div>
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f4d787]">
              {t.khatmaTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">{t.khatmaSubtitle}</p>
          </div>
        </div>
        <div className="px-4 py-2 rounded-2xl gold-cta text-center min-w-[110px]">
          <p className="text-[10px] font-bold text-[#171003]/80">ڕێژەیا تەمامبوونێ</p>
          <p className="text-base font-extrabold tabular-nums">
            {completedCount} / 30 ({percent}%)
          </p>
        </div>
      </div>

      {/* Khatma Summary & Pace Planner */}
      <section className="emerald-card rounded-3xl p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pb-2 border-b border-[#c8a951]/15">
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

          <div className="space-y-2">
            <label htmlFor="khatma-days" className="block text-xs text-[#9eb2a5]">
              {t.targetDaysLabel}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                id="khatma-days"
                value={khatma.targetDays}
                onChange={(e) => onChangeTargetDays(Number(e.target.value))}
                className="min-h-[40px] px-4 py-1.5 rounded-xl border border-[#c8a951]/35 bg-[#071812] text-sm font-semibold text-white tabular-nums"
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
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#071812] border border-[#c8a951]/30 text-xs font-semibold text-[#c8d4cc] hover:text-white hover:border-[#efd077]/60 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.resetKhatma}</span>
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-[#9eb2a5]">{t.dailyGoalLabel}</p>
            <p className="text-2xl font-bold text-white tabular-nums">
              {pagesPerDay} {t.pagesPerDay}
            </p>
            <p className="text-xs text-[#efd077] tabular-nums">
              {remainingPages} {t.pageLabel} ماین · ~{daysLeftAtPace} ڕۆژ
            </p>
          </div>
        </div>

        <progress
          value={percent}
          max={100}
          aria-label={t.juzCompleted}
          className="w-full h-3 rounded-full overflow-hidden appearance-none bg-[#061511] border border-[#c8a951]/25 [&::-webkit-progress-bar]:bg-[#061511] [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fae6a2] [&::-webkit-progress-value]:to-[#c99230] [&::-moz-progress-bar]:bg-[#e4ba5a]"
        />

        {/* 30 Juz Manuscript Plaques with Direct Mushaf Jump */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
          {JUZ_LIST.map((juz) => {
            const done = khatma.completedJuz.includes(juz.number);
            return (
              <div
                key={juz.number}
                className={`p-3 rounded-2xl border transition-colors flex flex-col justify-between gap-2.5 ${
                  done
                    ? 'bg-gradient-to-b from-[#173e2f] to-[#0b231a] border-[#efd077]/75 text-white'
                    : 'bg-[#071812]/85 border-[#c8a951]/20 text-[#d8dfd9] hover:border-[#c8a951]/45'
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
                    <p className="text-xs opacity-90 truncate font-amiri">{juz.nameAr}</p>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                      done ? 'gold-cta' : 'border border-[#c8a951]/40 bg-[#04110e]'
                    }`}
                  >
                    {done && <Check className="w-3.5 h-3.5 text-[#1c1405]" />}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onJumpToAyah(juz.startSurah, juz.startAyah)}
                  className="w-full inline-flex items-center justify-between text-[11px] font-semibold text-[#9eb2a5] hover:text-[#efd077] pt-1.5 border-t border-white/10 cursor-pointer"
                >
                  <span>خواندن</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bookmarks & Personal Study Notes */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-amiri text-2xl font-bold text-white flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-[#efd077]" />
            <span>{t.bookmarksTitle}</span>
          </h2>
          <span className="text-xs font-bold text-[#efd077] tabular-nums">
            {bookmarks.length} نیشان
          </span>
        </div>

        {bookmarks.length === 0 ? (
          <div className="emerald-card p-8 rounded-3xl text-center text-sm text-[#9eb2a5]">
            {t.noBookmarks}
          </div>
        ) : (
          <div className="space-y-3.5">
            {bookmarks.map((bm) => {
              const surah = SURAHS.find((s) => s.number === bm.surahNumber);
              return (
                <div key={bm.id} className="emerald-card rounded-3xl p-5 sm:p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[#c8a951]/15">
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
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl gold-cta text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <span>{t.openSurah}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(bm.globalAyahNumber)}
                        title={t.deleteBookmark}
                        className="w-9 h-9 rounded-xl bg-[#071812] border border-rose-500/30 text-rose-300 hover:bg-rose-950/60 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p dir="rtl" className="font-quran text-2xl sm:text-3xl text-white leading-loose">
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
                    <div className="p-3.5 rounded-2xl border border-[#c8a951]/35 bg-[#071812] text-xs sm:text-sm text-[#f4d787]">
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
