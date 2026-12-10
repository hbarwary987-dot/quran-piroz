import React, { useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  ClipboardCopy,
  Download,
  RotateCcw,
  ShieldCheck,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { BookmarkItem, KhatmaState, UILanguage } from '../types/quran';
import { Translations } from '../data/i18n';
import { JUZ_LIST, SURAHS } from '../data/surahs';
import { toArabicIndicNumber } from '../services/quranApi';
import {
  countBackupEntries,
  createBackupPayload,
  restoreBackupFromText,
} from '../services/backupStorage';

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
  onBackupRestored?: () => void;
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
  onBackupRestored,
}) => {
  const [backupStatus, setBackupStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const completedCount = khatma.completedJuz.length;
  const readPagesCount = khatma.readPages?.length ?? 0;
  const percent = Math.round((completedCount / 30) * 100);
  const remainingPages = Math.max(0, 604 - Math.max(readPagesCount, Math.round((completedCount / 30) * 604)));
  const pagesPerDay = Math.max(1, Math.ceil(604 / Math.max(1, khatma.targetDays)));
  const daysLeftAtPace = Math.ceil(remainingPages / pagesPerDay);

  const handleExportFile = () => {
    try {
      const payload = createBackupPayload();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `quran-piroz-backup-${stamp}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setBackupStatus({
        type: 'success',
        message: 'فایلا پاراستنا زانیاریان ب سەرکەفتی هاتە دابەزاندن ✓',
      });
    } catch {
      setBackupStatus({
        type: 'error',
        message: 'دابەزاندنا فایلێ سەرنەگرت؛ دوگمەیا «کۆپیکرنا کۆدی» بکاربینە.',
      });
    }
  };

  const handleCopyBackupJson = async () => {
    try {
      const payload = createBackupPayload();
      await navigator.clipboard.writeText(JSON.stringify(payload));
      setBackupStatus({
        type: 'success',
        message: 'کۆدێ پاراستنێ هاتە کۆپیکرن؛ د جھەکێ پاراستی دا هەلگرە ✓',
      });
    } catch {
      setBackupStatus({
        type: 'error',
        message: 'نەشیا کۆدێ پاراستنێ کۆپی بکەت.',
      });
    }
  };

  const applyRestoreText = (raw: string) => {
    try {
      const { restoredKeys } = restoreBackupFromText(raw);
      onBackupRestored?.();
      setPasteOpen(false);
      setPasteText('');
      setBackupStatus({
        type: 'success',
        message: `هەمی زانیاری ب سەرکەفتی هاتنە ڤەگەڕاندن (${restoredKeys} بەش) ✓`,
      });
    } catch {
      setBackupStatus({
        type: 'error',
        message: 'فایل یان کۆدێ هەلبژارتی دروست نینە؛ فایلا پاراستنێ یا قورئانا پیرۆز هەلبژێرە.',
      });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      applyRestoreText(text);
    } catch {
      setBackupStatus({
        type: 'error',
        message: 'نەشیا فایلا هەلبژارتی بخوینیت.',
      });
    }
  };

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

      {/* Personal Progress Backup & Restore Card */}
      <section className="emerald-card-featured rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#071812] border border-[#f2d289]/50 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#f4d787]" />
            </div>
            <div>
              <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#f4d787]">
                پاراستن و ڤەگەڕاندنا زانیاریان (Backup)
              </h2>
              <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5 leading-relaxed">
                خەتمە، نیشانێن ئایەتان، تەسبیح، حەفز، دۆسیەیا عیبادەتان و رێکخستنێن خۆ وەک فایلەکێ بپارێزە یان ب ئاسانی ڤەگەڕینە سەر موبایلەکا دی.
              </p>
            </div>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-[#071812] border border-[#c8a951]/30 text-xs font-semibold text-[#efd077] tabular-nums whitespace-nowrap">
            {countBackupEntries()} تۆمارێن پاراستی
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportFile}
          className="hidden"
          aria-label="هەلبژارتنا فایلا پاراستنێ"
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportFile}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl gold-cta text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>دابەزاندنا فایلا پاراستنێ</span>
          </button>

          <button
            type="button"
            onClick={handleCopyBackupJson}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#071812] border border-[#c8a951]/35 hover:border-[#efd077] text-xs sm:text-sm font-semibold text-[#efd077] cursor-pointer whitespace-nowrap"
          >
            <ClipboardCopy className="w-4 h-4" />
            <span>کۆپیکرنا کۆدی</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#102e23] border border-emerald-400/40 hover:border-emerald-300 text-xs sm:text-sm font-bold text-emerald-100 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>ڤەگەڕاندنا ژ فایلێ</span>
          </button>

          <button
            type="button"
            onClick={() => setPasteOpen((v) => !v)}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#071812] border border-white/15 hover:border-[#efd077]/50 text-xs font-semibold text-[#dce5df] cursor-pointer whitespace-nowrap"
          >
            <span>ڤەگەڕاندن ب کۆدی</span>
          </button>
        </div>

        {pasteOpen && (
          <div className="p-4 rounded-2xl bg-[#06140f] border border-[#c8a951]/30 space-y-3">
            <textarea
              dir="ltr"
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder='{"app":"quran-piroz","version":1,...}'
              className="w-full p-3 rounded-xl bg-[#040d0a] border border-[#c8a951]/30 text-xs text-white font-mono-num placeholder:text-[#6f8578] focus:outline-none focus:border-[#efd077]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!pasteText.trim()}
                onClick={() => applyRestoreText(pasteText)}
                className="px-4 min-h-[38px] rounded-xl gold-cta disabled:opacity-45 text-xs font-bold cursor-pointer"
              >
                ڤەگەڕاندنا زانیاریان
              </button>
              <button
                type="button"
                onClick={() => {
                  setPasteOpen(false);
                  setPasteText('');
                }}
                className="px-3.5 min-h-[38px] rounded-xl bg-[#0b1f17] text-xs font-semibold text-[#c8d4cc] cursor-pointer"
              >
                داخستن
              </button>
            </div>
          </div>
        )}

        {backupStatus && (
          <div
            className={`p-3 rounded-2xl border text-xs sm:text-sm font-semibold ${
              backupStatus.type === 'success'
                ? 'bg-emerald-950/55 border-emerald-400/45 text-emerald-200'
                : 'bg-rose-950/55 border-rose-400/45 text-rose-200'
            }`}
          >
            {backupStatus.message}
          </div>
        )}
      </section>
    </div>
  );
};

