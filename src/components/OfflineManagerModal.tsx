import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  CheckCircle2,
  CloudDownload,
  HardDrive,
  Search,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { RECITERS, SURAHS } from '../data/surahs';
import { toArabicIndicNumber } from '../services/quranApi';
import {
  clearAllOfflineAudio,
  deleteSurahAudioOffline,
  downloadFullMushafOffline,
  downloadSurahAudioOffline,
  getCachedMushafStats,
  getOfflineAudioMap,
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
  const surahAbortRef = useRef<AbortController | null>(null);

  const refreshStats = async () => {
    const stats = await getCachedMushafStats();
    setPagesCount(stats.pagesCount);
    setWordsCount(stats.wordsCount);
    setStorageUsedMB(stats.storageUsedMB);
    setAudioMap(getOfflineAudioMap());
  };

  useEffect(() => {
    if (isOpen) {
      refreshStats();
      setMushafError('');
      setSurahError('');
      setConfirmClear(false);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      mushafAbortRef.current?.abort();
      surahAbortRef.current?.abort();
    };
  }, []);

  const currentReciter = useMemo(
    () => RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0],
    [reciterId]
  );

  const downloadedForReciter = useMemo(
    () => new Set(audioMap[reciterId] ?? []),
    [audioMap, reciterId]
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

  const handleDownloadFullMushaf = async () => {
    if (mushafDownloading) return;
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
        if (e?.message === 'OFFLINE_NOW') {
          setMushafError(
            'تۆ نھا بێ ئینتەرنێتی — بۆ دابەزاندنێ پێدڤیە ئینتەرنێت ھەبیت؛ پاشان بێ ئینتەرنێت دێ کار کەت.'
          );
        } else if (e?.name === 'QuotaExceededError') {
          setMushafError(
            'بۆشاییا خەزنکرنا مۆبایلێ پڕ بوویە، پێدڤیە بەشەک ژ دەنگێن دابەزاندی پاقژ بکەی.'
          );
        } else {
          setMushafError(
            'دەمێ دابەزاندنێ خەتی ئینتەرنێتێ بڕا. جارەکا دی بدە دا ژ جھێ ماویی بەردەوام بیت.'
          );
        }
        await refreshStats();
      }
    } finally {
      setMushafDownloading(false);
      mushafAbortRef.current = null;
    }
  };

  const handleDownloadSurahAudio = async (surahNumber: number) => {
    if (downloadingSurah !== null) return;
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
        if (e?.message === 'OFFLINE_NOW') {
          setSurahError('تۆ نھا بێ ئینتەرنێتی — بۆ دابەزاندنا دەنگی پێدڤیە ئینتەرنێت ھەبیت.');
        } else if (e?.name === 'QuotaExceededError') {
          setSurahError('بۆشاییا مۆبایلێ پڕ بوویە، ھندەک دەنگان پاقژ بکە.');
        } else {
          setSurahError('دەنگ نەھاتە دابەزاندن. دووبارە ب ھەبوونا ئینتەرنێتێ تاقی بکە.');
        }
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

  return createPortal(
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="emerald-card-featured w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-[#e4ba5a]/60 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#c8a951]/25 bg-[#07140d]/95">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gold-cta flex items-center justify-center shrink-0">
              <CloudDownload className="w-5 h-5 text-[#1c1405]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#f4f1e8]">
                خاندن و گوھداریکرن بێ ئینتەرنێت
              </h2>
              <p className="text-[11px] sm:text-xs text-[#b9c5bd]">
                موسحەفا ٦٠٤ لاپەڕ، تەفسیرا بادینی و دەنگێ سورەتان د مۆبایلێ دا خەزن بکە
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="گرتن"
            className="w-9 h-9 rounded-xl bg-[#0e2219] border border-[#c8a951]/25 text-[#d7e0da] hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Section 1: Full 604-Page Mushaf + Badini Tafsir */}
          <section className="rounded-2xl bg-[#071510] border border-[#c8a951]/35 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-[#efd077] shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    موسحەفا تەمام (٦٠٤ لاپەڕ) + تەفسیرا بادینی
                  </h3>
                  <p className="text-[11px] text-[#b9c5bd]">
                    {isFullMushafReady
                      ? 'ھەمی ٦٠٤ لاپەڕ و تەجوید د مۆبایلێ دا ھاتینە خەزنکرن ✓'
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
                  className="px-3.5 py-1.5 rounded-xl bg-rose-500/25 border border-rose-400/50 text-xs font-bold text-rose-100 cursor-pointer"
                >
                  ڕاوەستاندن
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDownloadFullMushaf}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gold-cta text-xs font-bold cursor-pointer"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  <span>دابەزاندنا ھەمی موسحەفێ</span>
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
                    دەنگێ سورەتان بێ ئینتەرنێت
                  </h3>
                  <p className="text-[11px] text-[#b9c5bd]">
                    قورئان خوین: <span className="text-[#efd077] font-semibold">{currentReciter.nameAr}</span> ·{' '}
                    {downloadedForReciter.size} سورەت دابەزاندینە
                  </p>
                </div>
              </div>

              <select
                value={reciterId}
                onChange={(e) => onChangeReciter(e.target.value)}
                aria-label="ھەلبژارتنا قورئان خوینی"
                dir="rtl"
                className="h-9 px-3 rounded-xl border border-[#c8a951]/35 bg-[#0b1b12] text-xs font-medium text-[#f4f1e8] cursor-pointer"
              >
                {RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {`${r.nameAr} (${r.styleAr})`}
                  </option>
                ))}
              </select>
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
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-bold text-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>بێ ئینتەرنێت ئامادەیە</span>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={downloadingSurah !== null}
                  onClick={() => handleDownloadSurahAudio(activeSurahMeta.number)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl gold-cta text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  <span>دابەزاندنا ڤێ سورەتێ</span>
                </button>
              )}
            </div>

            {/* Optional Word-Pen Audio toggle */}
            <label className="flex items-center gap-2 text-xs text-[#dce5df] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeWordPen}
                onChange={(e) => setIncludeWordPen(e.target.checked)}
                className="w-4 h-4 accent-[#e4ba5a] rounded cursor-pointer"
              />
              <span>
                دەنگێ قەلەمێ پەیڤ ب پەیڤ ژی د گەل دا دابەزینە (قەبارە زێدەتر دبیت)
              </span>
            </label>

            {surahError && <p className="text-xs text-rose-300">{surahError}</p>}

            {/* Search Surah Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#9eb2a5] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ل سورەتەکێ بگەڕێ (نموونە: الكهف، يس، البقرة)..."
                className="w-full h-9 ps-9 pe-3 rounded-xl bg-[#0b1b12] border border-[#c8a951]/30 text-xs text-white placeholder:text-[#7e9286] focus:outline-none focus:border-[#efd077]"
              />
            </div>

            {/* 114 Surahs List */}
            <div className="max-h-60 overflow-y-auto space-y-1.5 pe-1">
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
                            className="px-2.5 py-1 rounded-lg bg-rose-500/25 border border-rose-400/50 text-[11px] font-bold text-rose-100 cursor-pointer"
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
                            onClick={() => handleDeleteSurah(surah.number)}
                            title="ژێبرن"
                            className="p-1.5 rounded-lg bg-[#152c1e] text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={downloadingSurah !== null}
                          onClick={() => handleDownloadSurahAudio(surah.number)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#153523] border border-[#e4ba5a]/45 text-[11px] font-bold text-[#efd077] hover:bg-[#1c462e] disabled:opacity-45 cursor-pointer"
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

        {/* Footer Storage Info */}
        <div className="px-4 sm:px-6 py-3 border-t border-[#c8a951]/25 bg-[#07140d]/95 flex flex-wrap items-center justify-between gap-2 text-xs text-[#b9c5bd]">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#efd077]" />
            <span>
              قەبارێ خەزنکری:{' '}
              <strong className="text-white">
                {storageUsedMB !== null ? `${storageUsedMB} MB` : 'چالاکە'}
              </strong>
            </span>
          </div>

          {confirmClear ? (
            <div className="flex items-center gap-2">
              <span className="text-rose-200">پاقژکرنا ھەمی دەنگان؟</span>
              <button
                type="button"
                onClick={handleClearAudio}
                className="px-3 py-1 rounded-lg bg-rose-500/30 border border-rose-400/50 text-rose-100 font-bold cursor-pointer"
              >
                بەلێ
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-1 rounded-lg bg-[#102619] text-[#dce5df] cursor-pointer"
              >
                نەخێر
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1 text-rose-300/90 hover:text-rose-200 cursor-pointer"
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
