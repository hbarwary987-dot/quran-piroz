import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  CheckCircle2,
  CloudDownload,
  Download,
  HardDrive,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { RECITERS, SURAHS } from '../data/surahs';
import { toArabicIndicNumber } from '../services/quranApi';
import { exportAppBackup, importAppBackupFile } from '../services/backupService';
import {
  clearAllOfflineAudio,
  deleteSurahAudioOffline,
  downloadAllSurahsForReciterOffline,
  downloadFullMushafOffline,
  downloadSurahAudioOffline,
  getCachedMushafStats,
  getOfflineAudioMap,
  getOfflineWordPenSurahs,
  normalizeOfflineReciterId,
} from '../services/offlineStorage';

interface OfflineManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  reciterId: string;
  onChangeReciter: (reciterId: string) => void;
  activeSurahNumber: number;
  onOfflineStateChanged?: () => void;
}

export const OfflineManagerModal: React.FC<OfflineManagerModalProps> = ({
  isOpen,
  onClose,
  reciterId,
  onChangeReciter,
  activeSurahNumber,
  onOfflineStateChanged,
}) => {
  const [pagesCount, setPagesCount] = useState(0);
  const [wordsCount, setWordsCount] = useState(0);
  const [storageUsedMB, setStorageUsedMB] = useState<number | null>(null);
  const [audioMap, setAudioMap] = useState<Record<string, number[]>>({});
  const [wordPenSurahsCount, setWordPenSurahsCount] = useState(0);

  const [packDownloading, setPackDownloading] = useState(false);
  const [packProgress, setPackProgress] = useState(0);
  const [packStatusText, setPackStatusText] = useState('');
  const [packError, setPackError] = useState('');
  const packAbortRef = useRef<AbortController | null>(null);

  const [mushafDownloading, setMushafDownloading] = useState(false);
  const [mushafProgress, setMushafProgress] = useState(0);
  const [mushafStatusText, setMushafStatusText] = useState('');
  const [mushafError, setMushafError] = useState('');
  const mushafAbortRef = useRef<AbortController | null>(null);

  const [downloadingSurah, setDownloadingSurah] = useState<number | null>(null);
  const [surahProgress, setSurahProgress] = useState(0);
  const [surahCountProgress, setSurahCountProgress] = useState('');
  const [surahError, setSurahError] = useState('');
  const [includeWordPen, setIncludeWordPen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [backupNotice, setBackupNotice] = useState('');
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const surahAbortRef = useRef<AbortController | null>(null);

  const handleExportBackup = () => {
    try {
      const res = exportAppBackup();
      setBackupNotice(`بیکئەپ ھاتە پاشەکەفت کرن (${res.count} بڕگە) ✓`);
      window.setTimeout(() => setBackupNotice(''), 4000);
    } catch {
      setBackupNotice('نەشیا بیکئەپ بھێتە دروست کرن');
    }
  };

  const handleImportBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const res = await importAppBackupFile(file);
      setBackupNotice(`${res.restored} بڕگە ھاتنە ڤەگەڕاندن — لاپەڕێ نوو بکەڤە ✓`);
      onOfflineStateChanged?.();
      window.setTimeout(() => window.location.reload(), 1200);
    } catch {
      setBackupNotice('فایلا بیکئەپێ نەدروستە');
    }
  };

  const refreshStats = async () => {
    const stats = await getCachedMushafStats();
    setPagesCount(stats.pagesCount);
    setWordsCount(stats.wordsCount);
    setStorageUsedMB(stats.storageUsedMB);
    setAudioMap(getOfflineAudioMap());
    setWordPenSurahsCount(getOfflineWordPenSurahs().length);
  };

  useEffect(() => {
    if (isOpen) {
      refreshStats();
      setConfirmClear(false);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      packAbortRef.current?.abort();
      mushafAbortRef.current?.abort();
      surahAbortRef.current?.abort();
    };
  }, []);

  const currentReciter = useMemo(
    () => RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0],
    [reciterId]
  );

  const normalizedReciterId = useMemo(
    () => normalizeOfflineReciterId(reciterId),
    [reciterId]
  );

  const downloadedForReciter = useMemo(
    () => new Set(audioMap[normalizedReciterId] ?? []),
    [audioMap, normalizedReciterId]
  );

  const activeSurahMeta = useMemo(
    () => SURAHS.find((s) => s.number === activeSurahNumber) ?? SURAHS[0],
    [activeSurahNumber]
  );

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        s.nameAr.includes(q) ||
        s.nameKu.toLowerCase().includes(q) ||
        String(s.number) === q
    );
  }, [searchQuery]);

  if (!isOpen) return null;

  const isFullMushafReady = pagesCount >= 604 && wordsCount >= 604;
  const isAllSurahsAudioReady = downloadedForReciter.size >= 114;
  const isAllWordPenReady = !includeWordPen || wordPenSurahsCount >= 114;
  const isCompletePackReady = isFullMushafReady && isAllSurahsAudioReady && isAllWordPenReady;
  const anyBusy = packDownloading || mushafDownloading || downloadingSurah !== null;

  const mapDownloadError = (err: unknown): string => {
    const e = err as { name?: string; code?: number; message?: string };
    if (e?.message === 'OFFLINE_NOW') {
      return 'تۆ نھا بێ ئینتەرنێتی — بۆ دابەزاندنێ پێدڤیە ئینتەرنێت ھەبیت؛ پاشان بێ ئینتەرنێت دێ کار کەت.';
    }
    if (
      e?.name === 'QuotaExceededError' ||
      e?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      e?.code === 22 ||
      e?.code === 1014 ||
      (typeof e?.message === 'string' && /quota/i.test(e.message))
    ) {
      return 'ڤالاهیا خەزنکرنا مۆبایلێ پڕ بوویە، پێدڤیە بەشەک ژ دەنگێن دابەزاندی پاقژ بکەی یان دەنگێ قەلەمێ نەھەلبژێری.';
    }
    return 'دەمێ دابەزاندنێ هێلا ئینتەرنێتێ بڕیا. جارەکا دی لێبدە دا ژ جهێ مایی بەردەوام بیت.';
  };

  const handleDownloadFullPack = async () => {
    if (anyBusy) return;
    setPackError('');
    setMushafError('');
    setSurahError('');
    setPackDownloading(true);
    setPackProgress(2);
    setPackStatusText('ئامادەکرنا پاکێجا تەمام...');

    const controller = new AbortController();
    packAbortRef.current = controller;

    try {
      const needsMushaf = !isFullMushafReady;
      const mushafShare = needsMushaf ? 20 : 0;
      const audioShare = 100 - mushafShare;

      if (needsMushaf) {
        await downloadFullMushafOffline(
          (pct, label) => {
            const next = Math.max(2, Math.round((pct / 100) * mushafShare));
            setPackProgress((prev) => Math.max(prev, next));
            setPackStatusText(label);
          },
          controller.signal
        );
        await refreshStats();
        onOfflineStateChanged?.();
      }

      await downloadAllSurahsForReciterOffline(
        reciterId,
        includeWordPen,
        (prog) => {
          const overall = mushafShare + Math.round((prog.percent / 100) * audioShare);
          const next = Math.min(100, Math.max(mushafShare + 1, overall));
          setPackProgress((prev) => Math.max(prev, next));
          const itemLabel =
            prog.itemTotal && prog.itemTotal > 0
              ? ` · ${toArabicIndicNumber(prog.itemDone ?? 0)}/${toArabicIndicNumber(prog.itemTotal)}`
              : '';
          if (prog.phase === 'wordpen') {
            setPackStatusText(
              `قەلەم · ${prog.surahNameAr}${itemLabel} (${toArabicIndicNumber(prog.surahNumber)}/١١٤)`
            );
          } else {
            setPackStatusText(
              `دەنگ · ${prog.surahNameAr}${itemLabel} (${toArabicIndicNumber(prog.surahNumber)}/١١٤)`
            );
          }
        },
        controller.signal,
        () => {
          refreshStats();
          onOfflineStateChanged?.();
        }
      );

      setPackProgress(100);
      setPackStatusText(
        includeWordPen
          ? 'ھەمی قورئان، تەفسیر، حفظ، قەلەم و دەنگ بێ ئینتەرنێت ئامادەنە ✓'
          : 'ھەمی قورئان، تەفسیر، حفظ و دەنگێ قاری بێ ئینتەرنێت ئامادەنە ✓'
      );
      await refreshStats();
      onOfflineStateChanged?.();
    } catch (err) {
      const e = err as Error;
      if (e?.name !== 'AbortError') {
        setPackError(mapDownloadError(err));
      }
      await refreshStats();
      onOfflineStateChanged?.();
    } finally {
      setPackDownloading(false);
      packAbortRef.current = null;
    }
  };

  const handleDownloadFullMushaf = async () => {
    if (anyBusy) return;
    setMushafError('');
    setMushafDownloading(true);
    setMushafProgress(2);
    setMushafStatusText('ئامادەکرن...');
    const controller = new AbortController();
    mushafAbortRef.current = controller;
    try {
      await downloadFullMushafOffline(
        (pct, label) => {
          setMushafProgress(pct);
          setMushafStatusText(label);
        },
        controller.signal
      );
      await refreshStats();
      onOfflineStateChanged?.();
    } catch (err) {
      const e = err as Error;
      if (e?.name !== 'AbortError') {
        setMushafError(mapDownloadError(err));
        await refreshStats();
      }
    } finally {
      setMushafDownloading(false);
      mushafAbortRef.current = null;
    }
  };

  const handleDownloadSurahAudio = async (surahNumber: number) => {
    if (anyBusy) return;
    setSurahError('');
    setDownloadingSurah(surahNumber);
    setSurahProgress(0);
    setSurahCountProgress('');
    const controller = new AbortController();
    surahAbortRef.current = controller;

    try {
      await downloadSurahAudioOffline(
        surahNumber,
        reciterId,
        includeWordPen,
        (pct, done, total) => {
          setSurahProgress(pct);
          setSurahCountProgress(`${done}/${total}`);
        },
        controller.signal
      );
      await refreshStats();
      onOfflineStateChanged?.();
    } catch (err) {
      const e = err as Error;
      if (e?.name !== 'AbortError') {
        setSurahError(mapDownloadError(err));
      }
    } finally {
      setDownloadingSurah(null);
      surahAbortRef.current = null;
    }
  };

  const handleDeleteSurah = async (surahNumber: number) => {
    await deleteSurahAudioOffline(surahNumber, reciterId);
    await refreshStats();
    onOfflineStateChanged?.();
  };

  const handleClearAudio = async () => {
    await clearAllOfflineAudio();
    setConfirmClear(false);
    await refreshStats();
    onOfflineStateChanged?.();
  };

  const hasPartialProgress =
    pagesCount > 0 || downloadedForReciter.size > 0 || wordPenSurahsCount > 0;

  return createPortal(
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        dir="rtl"
        className="emerald-card-featured w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-[#e4ba5a]/60 shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#c8a951]/25 bg-[#07140d]/95">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl gold-cta flex items-center justify-center shrink-0">
              <CloudDownload className="w-5 h-5 text-[#1c1405]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-bold text-[#f4f1e8] leading-snug">
                دابەزاندنا بێ ئینتەرنێت (١ کلیک)
              </h2>
              <p className="text-[11px] sm:text-xs text-[#b9c5bd] leading-snug">
                قورئان، تەفسیر، حفظ و دەنگێ قاری ب ئێک کلیک د مۆبایلێ دا خەزن بکە
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="گرتن"
            className="w-11 h-11 rounded-xl bg-[#0e2219] border border-[#c8a951]/25 text-[#d7e0da] hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Primary 1-Click Full Pack Section */}
          <section className="rounded-2xl bg-gradient-to-b from-[#0b261b] to-[#06150f] border border-[#fae39c]/50 p-4 sm:p-5 space-y-3.5 shadow-[0_12px_30px_rgba(0,0,0,0.45)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#fae39c] shrink-0" />
                  <h3 className="text-sm sm:text-base font-bold text-[#fff4c7]">
                    پاکێجا تەمام بێ ئینتەرنێت — ھەمی ب ئێک کلیک
                  </h3>
                </div>
                <p className="text-[11px] sm:text-xs text-[#c7d3cb] leading-relaxed">
                  قورئان (٦٠٤ لاپەڕ) · تەفسیرا بادینی و عەرەبی · تەجوید و حفظ · دەنگێ قاری (١١٤ سورەت)
                  {includeWordPen ? ' · قەلەمێ پەیڤ ب پەیڤ' : ''}
                </p>
              </div>

              <select
                value={reciterId}
                disabled={anyBusy}
                onChange={(e) => onChangeReciter(e.target.value)}
                aria-label="ھەلبژارتنا قورئان خوینی"
                dir="rtl"
                className="w-full sm:w-auto max-w-full min-w-0 h-10 px-3 rounded-xl border border-[#c8a951]/45 bg-[#071f18]/86 text-xs font-medium text-[#f4f1e8] cursor-pointer disabled:opacity-60"
              >
                {RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {`${r.nameAr} (${r.styleAr})`}
                  </option>
                ))}
              </select>
            </div>

            {/* Word-Pen Toggle */}
            <label className="flex items-start gap-2.5 text-xs text-[#dce5df] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeWordPen}
                disabled={anyBusy}
                onChange={(e) => setIncludeWordPen(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#e4ba5a] rounded cursor-pointer shrink-0"
              />
              <span className="leading-relaxed">
                دەنگێ قەلەمێ پەیڤ ب پەیڤ ژی دابەزینە (ئارەزوومەندانە · قەبارەکا مەزنە: نێزیکی ٧٧ هزار فایلێن پەیڤان؛ ھەلبژارتن نەپێدڤیە دا پاکێج زوو بگەھیتە ١٠٠٪)
              </span>
            </label>

            {/* Live Readiness Summary */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#071f18]/86 border border-[#c8a951]/20 py-2 px-1.5">
                <p className="text-[11px] text-[#a7b6ad]">قورئان و تەفسیر و حفظ</p>
                <p className="text-xs sm:text-sm font-bold text-[#fae7a5] mt-0.5 tabular-nums">
                  {isFullMushafReady ? '٦٠٤ / ٦٠٤ ✓' : `${pagesCount} / ٦٠٤`}
                </p>
              </div>
              <div className="rounded-xl bg-[#071f18]/86 border border-[#c8a951]/20 py-2 px-1.5">
                <p className="text-[11px] text-[#a7b6ad]">دەنگێ قاری</p>
                <p className="text-xs sm:text-sm font-bold text-[#fae7a5] mt-0.5 tabular-nums">
                  {isAllSurahsAudioReady ? '١١٤ / ١١٤ ✓' : `${downloadedForReciter.size} / ١١٤`}
                </p>
              </div>
              <div className={`rounded-xl bg-[#071f18]/86 border py-2 px-1.5 ${includeWordPen || wordPenSurahsCount >= 114 ? 'border-[#c8a951]/20' : 'border-[#c8a951]/10 opacity-75'}`}>
                <p className="text-[11px] text-[#a7b6ad]">
                  {includeWordPen || wordPenSurahsCount >= 114 ? 'قەلەمێ پەیڤ ب پەیڤ' : 'قەلەم (ئارەزوومەندانە)'}
                </p>
                <p className="text-xs sm:text-sm font-bold text-[#fae7a5] mt-0.5 tabular-nums">
                  {wordPenSurahsCount >= 114 ? '١١٤ / ١١٤ ✓' : `${wordPenSurahsCount} / ١١٤`}
                </p>
              </div>
            </div>

            {/* 1-Click Primary CTA & Progress */}
            {packDownloading ? (
              <div className="space-y-2 pt-1">
                <progress
                  value={packProgress}
                  max={100}
                  aria-label="پێشڤەچوونا دابەزاندنا پاکێجا تەمام"
                  className="w-full h-2.5 rounded-full overflow-hidden bg-[#132b1c] accent-[#efd077] [&::-webkit-progress-bar]:bg-[#132b1c] [&::-webkit-progress-value]:bg-[#efd077] [&::-moz-progress-bar]:bg-[#efd077]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#fae7a5] min-w-0 break-words leading-relaxed">{packStatusText}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="tabular-nums font-bold text-[#efd077]">{packProgress}%</span>
                    <button
                      type="button"
                      onClick={() => packAbortRef.current?.abort()}
                      className="min-h-[36px] px-3.5 py-1 rounded-xl bg-rose-500/25 border border-rose-400/50 text-xs font-bold text-rose-100 cursor-pointer"
                    >
                      ڕاوەستاندن
                    </button>
                  </div>
                </div>
              </div>
            ) : isCompletePackReady ? (
              <div className="flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-emerald-500/20 border border-emerald-400/45 text-xs sm:text-sm font-bold text-emerald-200 px-4 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>ھەمی پاکێج بێ ئینتەرنێت ئامادەیە ({currentReciter.nameAr})</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={anyBusy}
                onClick={handleDownloadFullPack}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-xl gold-cta text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(227,182,90,0.34)] cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50"
              >
                <CloudDownload className="w-4 h-4 shrink-0" />
                <span>
                  {hasPartialProgress
                    ? 'بەردەوامبوونا دابەزاندنا ھەمی تشتی (١ کلیک)'
                    : 'ھەمی تشت ب ئێک کلیک دابەزینە'}
                </span>
              </button>
            )}

            {packError && <p className="text-xs text-rose-300">{packError}</p>}
          </section>

          {/* Section 1: Mushaf + Badini Tafsir + Hifz Data Only */}
          <section className="rounded-2xl bg-[#071f18]/86 border border-[#c8a951]/35 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-[#efd077] shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    موسحەفا تەمام (٦٠٤ لاپەڕ) + تەفسیر و حفظ
                  </h3>
                  <p className="text-[11px] text-[#b9c5bd]">
                    {isFullMushafReady
                      ? 'ھەمی ٦٠٤ لاپەڕ، تەفسیر، حفظ و تەجوید د مۆبایلێ دا ھاتینە خەزنکرن ✓'
                      : `${pagesCount} ژ ٦٠٤ لاپەڕان د مۆبایلێ دا ھەنە`}
                  </p>
                </div>
              </div>

              {isFullMushafReady ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs font-bold text-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>ئامادەیە بێ ئینتەرنێت</span>
                </span>
              ) : mushafDownloading ? (
                <button
                  type="button"
                  onClick={() => mushafAbortRef.current?.abort()}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-rose-500/25 border border-rose-400/50 text-xs font-bold text-rose-100 cursor-pointer"
                >
                  ڕاوەستاندن
                </button>
              ) : (
                <button
                  type="button"
                  disabled={anyBusy}
                  onClick={handleDownloadFullMushaf}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#153523] border border-[#e4ba5a]/45 text-xs font-bold text-[#efd077] hover:bg-[#1c462e] disabled:opacity-45 cursor-pointer"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  <span>ب تنێ موسحەف و تەفسیر</span>
                </button>
              )}
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <progress
                value={
                  mushafDownloading
                    ? mushafProgress
                    : Math.min(100, Math.round((Math.min(pagesCount, wordsCount) / 604) * 100))
                }
                max={100}
                aria-label="پێشڤەچوونا دابەزاندنا موسحەفێ"
                className="w-full h-2 rounded-full overflow-hidden bg-[#132b1c] accent-[#efd077] [&::-webkit-progress-bar]:bg-[#132b1c] [&::-webkit-progress-value]:bg-[#efd077] [&::-moz-progress-bar]:bg-[#efd077]"
              />
              {mushafDownloading && (
                <div className="flex items-center justify-between text-[11px] text-[#efd077]">
                  <span>{mushafStatusText}</span>
                  <span className="tabular-nums font-bold">{mushafProgress}%</span>
                </div>
              )}
              {mushafError && <p className="text-xs text-rose-300">{mushafError}</p>}
            </div>
          </section>

          {/* Section 2: Reciter Audio Downloads per Surah */}
          <section className="rounded-2xl bg-[#09160e] border border-[#c8a951]/35 p-4 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <Volume2 className="w-5 h-5 text-[#efd077] shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    دابەزاندنا سورەتان ب تاکە تاکە
                  </h3>
                  <p className="text-[11px] text-[#b9c5bd]">
                    قورئان خوین: <span className="text-[#efd077] font-semibold">{currentReciter.nameAr}</span> ·{' '}
                    {downloadedForReciter.size} / ١١٤ سورەت دابەزاندینە
                  </p>
                </div>
              </div>
            </div>

            {/* Quick action for current Surah */}
            <div className="rounded-xl bg-[#0e2217] border border-[#e4ba5a]/35 p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs">
                <span className="text-[#b9c5bd]">سورەتا نھا: </span>
                <span className="font-bold text-[#efd077]">
                  {toArabicIndicNumber(activeSurahMeta.number)}. سورة {activeSurahMeta.nameAr}
                </span>
                <span className="text-[#9eb2a5] mr-2">
                  ({toArabicIndicNumber(activeSurahMeta.ayahCount)} ئایەت)
                </span>
              </div>

              {downloadedForReciter.has(activeSurahMeta.number) ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>بێ ئینتەرنێت ئامادەیە</span>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={anyBusy}
                  onClick={() => handleDownloadSurahAudio(activeSurahMeta.number)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl gold-cta text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  <span>دابەزاندنا ڤێ سورەتێ</span>
                </button>
              )}
            </div>

            {surahError && <p className="text-xs text-rose-300">{surahError}</p>}

            {/* Search Surah Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#9eb2a5] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ل سورەتەکێ بگەڕێ (نموونە: الكهف، يس، البقرة)..."
                className="w-full h-10 ps-9 pe-3 rounded-xl bg-[#0b1b12] border border-[#c8a951]/30 text-xs text-white placeholder:text-[#7e9286] focus:outline-none focus:border-[#efd077]"
              />
            </div>

            {/* 114 Surahs List */}
            <div className="max-h-56 overflow-y-auto space-y-1.5 pe-1">
              {filteredSurahs.map((surah) => {
                const isDone = downloadedForReciter.has(surah.number);
                const isThisDownloading = downloadingSurah === surah.number;

                return (
                  <div
                    key={surah.number}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#0c1d13] border border-[#c8a951]/15 hover:border-[#c8a951]/40 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-[#143020] text-[#efd077] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {toArabicIndicNumber(surah.number)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-[#f4f1e8] truncate">
                          سورة {surah.nameAr}
                        </p>
                        <p className="text-[11px] text-[#9eb2a5]">
                          {toArabicIndicNumber(surah.ayahCount)} ئایەت
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isThisDownloading ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#efd077] tabular-nums">
                            {surahProgress}% ({surahCountProgress})
                          </span>
                          <button
                            type="button"
                            onClick={() => surahAbortRef.current?.abort()}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/25 border border-rose-400/50 text-[11px] font-bold text-rose-100 cursor-pointer"
                          >
                            ڕاوەستاندن
                          </button>
                        </div>
                      ) : isDone ? (
                        <>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 text-[11px] font-bold text-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>دابەزاندیە</span>
                          </span>
                          <button
                            type="button"
                            disabled={anyBusy}
                            onClick={() => handleDeleteSurah(surah.number)}
                            title="ژێبرن"
                            className="p-2 rounded-lg bg-[#152c1e] text-rose-300 hover:bg-rose-500/20 cursor-pointer disabled:opacity-45"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={anyBusy}
                          onClick={() => handleDownloadSurahAudio(surah.number)}
                          className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#153523] border border-[#e4ba5a]/45 text-[11px] font-bold text-[#efd077] hover:bg-[#1c462e] disabled:opacity-45 cursor-pointer"
                        >
                          <CloudDownload className="w-3.5 h-3.5" />
                          <span>دابەزاندن</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer Storage & Portable Backup */}
        <div className="px-4 sm:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[#c8a951]/25 bg-[#07140d]/95 flex flex-wrap items-center justify-between gap-2 text-xs text-[#b9c5bd]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-[#efd077]" />
              <span>
                قەبارێ خەزنکری:{' '}
                <strong className="text-white tabular-nums">
                  {storageUsedMB !== null ? `${storageUsedMB} MB` : 'چالاکە'}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleExportBackup}
                title="داگرتنا بیکئەپا خەتمە و نیشانان"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#102619] border border-[#c8a951]/35 text-[11px] font-semibold text-[#fae6a2] hover:bg-[#173825] cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>بیکئەپ</span>
              </button>
              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                title="ڤەگەڕاندنا بیکئەپێ"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#102619] border border-[#c8a951]/35 text-[11px] font-semibold text-[#dce5df] hover:bg-[#173825] cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                <span>ڤەگەڕاندن</span>
              </button>
              <input
                ref={backupInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </div>
            {backupNotice && (
              <span className="text-[11px] text-emerald-300 font-medium">{backupNotice}</span>
            )}
          </div>

          {confirmClear ? (
            <div className="flex items-center gap-2">
              <span className="text-rose-200">پاقژکرنا ھەمی دەنگان؟</span>
              <button
                type="button"
                disabled={anyBusy}
                onClick={handleClearAudio}
                className="px-3 py-1.5 rounded-lg bg-rose-500/30 border border-rose-400/50 text-rose-100 font-bold cursor-pointer disabled:opacity-50"
              >
                بەلێ
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-1.5 rounded-lg bg-[#102619] text-[#dce5df] cursor-pointer"
              >
                نەخێر
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={anyBusy}
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1 text-rose-300/90 hover:text-rose-200 cursor-pointer disabled:opacity-45"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>پاقژکرنا دەنگێن دابەزاندی</span>
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
