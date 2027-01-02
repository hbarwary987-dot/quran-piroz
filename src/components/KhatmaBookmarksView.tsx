import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ClipboardCopy,
  Download,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { SectionEmblem } from './SectionEmblem';
import { RamadanFivePrayerKhatmaCard } from './RamadanExtrasPanels';
import { RAMADAN_TEST_EVENT } from '../services/ramadanStore';
import { getRamadanStatus } from '../services/prayerApi';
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
  onBack?: () => void;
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
  onBack,
}) => {
  const [backupStatus, setBackupStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [ramadanInfo, setRamadanInfo] = React.useState(() => getRamadanStatus());
  const [showRamadanPlan, setShowRamadanPlan] = useState(
    () => getRamadanStatus().phase === 'active'
  );

  React.useEffect(() => {
    const sync = () => {
      const next = getRamadanStatus();
      setRamadanInfo(next);
      if (next.phase === 'active') setShowRamadanPlan(true);
    };
    window.addEventListener(RAMADAN_TEST_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(RAMADAN_TEST_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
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
          <SectionEmblem id="khatma" sizeClassName="w-12 h-12 sm:w-[52px] sm:h-[52px]" />
          <div>
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f4d787]">
              {t.khatmaTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">{t.khatmaSubtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-4 py-2 rounded-2xl gold-cta text-center min-w-[110px]">
            <p className="text-[10px] font-bold text-[#171003]/80">ڕێژەیا تەمامبوونێ</p>
            <p className="text-base font-extrabold tabular-nums">
              {completedCount} / 30 ({percent}%)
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

      {/* Ramadan 5-Prayer Khatma (4 pages per prayer) */}
      {showRamadanPlan || ramadanInfo.phase === 'active' ? (
        <RamadanFivePrayerKhatmaCard
          hijriYear={ramadanInfo.hijriYear}
          currentDay={ramadanInfo.currentDay || 1}
          onOpenMushafPage={(page) => {
            const matchingJuz = [...JUZ_LIST]
              .reverse()
              .find((j) => j.startPage <= page) ?? JUZ_LIST[0];
            if (matchingJuz) {
              const s = SURAHS.find((sr) => sr.number === matchingJuz.startSurah);
              if (s) onJumpToAyah(s.number, 1);
            }
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => setShowRamadanPlan(true)}
          className="w-full py-3 px-4 rounded-2xl border border-[#c8a951]/30 bg-[#041812] text-xs font-bold text-[#fae39c] hover:border-[#fae39c]/65 cursor-pointer"
        >
          ڤەکرنا بەرنامێ خەتما ڕەمەزانێ (٤ پەڕە دگەل هەر نڤێژەکێ)
        </button>
      )}

      {/* Khatma Summary & Pace Planner (Ivory Satin Manuscript + Liquid Gold Track) */}
      <section className="ivory-manuscript-surface rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pb-3 border-b border-[#9a7026]/22">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#765218]">{t.juzCompleted}</p>
            <p className="text-3xl font-bold text-[#0e2a20] tabular-nums">
              {completedCount} / 30{' '}
              <span className="text-base font-medium text-[#543d19]">({percent}%)</span>
            </p>
            <p className="text-xs font-medium text-[#3b2e19] tabular-nums">
              {readPagesCount} / ٦٠٤ لاپەڕێن موسحەفێ هاتینە خاندن
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="khatma-days" className="block text-xs font-semibold text-[#765218]">
              {t.targetDaysLabel}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                id="khatma-days"
                value={khatma.targetDays}
                onChange={(e) => onChangeTargetDays(Number(e.target.value))}
                className="min-h-[40px] px-4 py-1.5 rounded-xl border border-[#9a7026]/38 bg-white/75 text-sm font-bold text-[#0e2a20] tabular-nums"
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
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/65 border border-[#9a7026]/35 text-xs font-bold text-[#153a2d] hover:bg-white/95 hover:border-[#8c6018] cursor-pointer whitespace-nowrap transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.resetKhatma}</span>
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#765218]">{t.dailyGoalLabel}</p>
            <p className="text-2xl font-bold text-[#0e2a20] tabular-nums">
              {pagesPerDay} {t.pagesPerDay}
            </p>
            <p className="text-xs font-bold text-[#8a5d14] tabular-nums">
              {remainingPages} {t.pageLabel} ماین · ~{daysLeftAtPace} ڕۆژ
            </p>
          </div>
        </div>

        <progress
          value={percent}
          max={100}
          aria-label={t.juzCompleted}
          className="liquid-gold-progress w-full h-3 rounded-full overflow-hidden appearance-none [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fbe6a2] [&::-webkit-progress-value]:via-[#dfa742] [&::-webkit-progress-value]:to-[#a66d17] [&::-moz-progress-bar]:bg-[#dfa742]"
        />
      </section>

      {/* 30 Juz Smoked Forest-Jade Manuscript Plaques */}
      <section className="emerald-card rounded-3xl p-5 sm:p-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
          {JUZ_LIST.map((juz) => {
            const done = khatma.completedJuz.includes(juz.number);
            return (
              <div
                key={juz.number}
                className={`p-3 rounded-2xl border transition-colors flex flex-col justify-between gap-2.5 ${
                  done
                    ? 'bg-gradient-to-b from-[#174232]/95 to-[#0b231a]/95 border-[#fae39c]/65 text-white shadow-[inset_0_1px_0_rgba(255,248,214,0.22)]'
                    : 'bg-[#071a14]/82 border-[#c8a951]/22 text-[#d8dfd9] hover:border-[#fae39c]/50'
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
                  <span>خاندن</span>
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
                        className="w-9 h-9 rounded-xl bg-[#071f18]/86 border border-rose-500/30 text-rose-300 hover:bg-rose-950/60 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="ivory-reading-sheet rounded-2xl px-4 py-3.5 text-center">
                    <p dir="rtl" className="font-quran text-2xl sm:text-3xl text-[#0e2a20] leading-loose">
                      {bm.textAr}{' '}
                      <span className="font-amiri text-[#8c5d12] text-xl">
                        ﴿{toArabicIndicNumber(bm.ayahNumberInSurah)}﴾
                      </span>
                    </p>
                  </div>

                  {bm.textKu && (
                    <p dir="rtl" className="text-sm text-[#dce5df] leading-relaxed">
                      {bm.textKu}
                    </p>
                  )}

                  {bm.note && (
                    <div className="p-3.5 rounded-2xl border border-[#fae39c]/32 bg-[#071f18]/85 text-xs sm:text-sm text-[#f4d787]">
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
            <div className="w-11 h-11 rounded-2xl bg-[#071f18]/90 border border-[#fae39c]/45 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#f4d787]" />
            </div>
            <div>
              <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#f4d787]">
                پاراستن و ڤەگەڕاندنا زانیاریان (Backup)
              </h2>
              <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5 leading-relaxed">
                خەتمە، نیشانێن ئایەتان، تەسبیح، حفظ، دۆسیەیا عیبادەتان و ڕێکخستنێن خۆ وەک فایلەکێ بپارێزە یان ب ئاسانی ڤەگەڕینە سەر مۆبایلەکا دی.
              </p>
            </div>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-[#071f18]/88 border border-[#fae39c]/30 text-xs font-semibold text-[#efd077] tabular-nums whitespace-nowrap">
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
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#071f18]/88 border border-[#fae39c]/35 hover:border-[#fae39c] text-xs sm:text-sm font-semibold text-[#efd077] cursor-pointer whitespace-nowrap"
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
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#071f18]/88 border border-white/15 hover:border-[#fae39c]/55 text-xs font-semibold text-[#dce5df] cursor-pointer whitespace-nowrap"
          >
            <span>ڤەگەڕاندن ب کۆدی</span>
          </button>
        </div>

        {pasteOpen && (
          <div className="p-4 rounded-2xl bg-[#071f18]/90 border border-[#fae39c]/28 space-y-3">
            <textarea
              dir="ltr"
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder='{"app":"quran-piroz","version":1,...}'
              className="w-full p-3 rounded-xl bg-[#051812] border border-[#fae39c]/30 text-xs text-white font-mono-num placeholder:text-[#6f8578] focus:outline-none focus:border-[#efd077]"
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
                className="px-3.5 min-h-[38px] rounded-xl bg-[#0b261d] text-xs font-semibold text-[#c8d4cc] cursor-pointer"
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

