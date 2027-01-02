import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellRing,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Droplets,
  Flame,
  RotateCcw,
  Shuffle,
  Sparkles,
  Square,
  Trophy,
  Volume2,
} from 'lucide-react';
import {
  ADULT_QUIZ_STATS_KEY,
  AdultQuizQuestion,
  IBADAH_HABIT_ITEMS,
  IBADAH_TRACKER_KEY,
  PRAYER_RAKATS_TABLE,
  PRAYER_STEPS,
  QuizCategory,
  QuizDifficulty,
  ReminderSettings,
  WUDU_NULLIFIERS,
  WUDU_STEPS,
  loadReminderSettings,
  saveReminderSettings,
} from '../data/newSections';
import { ALL_QUIZ_QUESTIONS, TOTAL_QUIZ_COUNT } from '../data/quizBank';
import { MUSHAF_BISMILLAH } from '../data/i18n';
import { PrayerTimesData } from '../types/quran';
import {
  applyPrayerOffsets,
  getPrayerOffsets,
  shiftTimeHHMM,
} from '../services/prayerApi';
import { formatTime12h } from '../data/muezzins';
import { showAppNotification } from '../services/notifications';
import {
  RamadanAlertPrefs,
  loadRamadanAlertPrefs,
  saveRamadanAlertPrefs,
} from '../services/ramadanStore';
import {
  NativeNotificationDiagnostics,
  getNativeNotificationDiagnostics,
  requestNativeNotificationAndExactAlarmPermissions,
  triggerNativeAdhanTestNotification,
} from '../services/nativeAdhanScheduler';
import { FiqhBookReaderView } from './FiqhBookReaderView';
import { SectionEmblem } from './SectionEmblem';

// ==================================================
// #3: WUDU & PRAYER GUIDE VIEW (Badini + Human Voice)
// ==================================================
export const WuduPrayerGuideView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [tab, setTab] = useState<'wudu' | 'prayer' | 'rakats'>('wudu');
  const [checkedWudu, setCheckedWudu] = useState<Record<number, boolean>>({});
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const toggleAudio = (key: string, url?: string) => {
    if (!url) return;
    if (playingKey === key && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setPlayingKey(null);
      return;
    }
    try {
      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const el = audioRef.current;
      el.pause();
      el.src = url;
      el.onended = () => setPlayingKey(null);
      el.onerror = () => setPlayingKey(null);
      el.play()
        .then(() => setPlayingKey(key))
        .catch(() => setPlayingKey(null));
    } catch {
      setPlayingKey(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-5">
      {/* Sky Purification Sanctuary Header */}
      <div className="relative overflow-hidden emerald-card-featured rounded-3xl p-5 sm:p-6 border border-sky-400/35">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-l from-sky-400/14 via-transparent to-transparent"
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <SectionEmblem id="wudu_prayer" sizeClassName="w-12 h-12 sm:w-[52px] sm:h-[52px]" />
            <div className="min-w-0">
              <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f8f3e3] leading-snug">
                ڕێبەرێ دەستنڤێژ و نڤێژکرنێ
              </h1>
              <p className="text-xs sm:text-sm text-[#c8d4cc] mt-1">
                قۆناغ ب قۆناغ ب بادینی دگەل زیکرێن ڕاستەقینە ب دەنگێ قورئان خوینان
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-[#071f18]/86 border border-[#fae39c]/35 text-xs sm:text-sm font-bold text-[#f2d289] hover:border-[#fae39c] hover:bg-[#0d2d23] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowRight className="w-4 h-4" />
            <span>سەرەکی</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#071f18]/86 border border-[#fae39c]/28">
        <button
          type="button"
          onClick={() => setTab('wudu')}
          className={`px-4 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
            tab === 'wudu' ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
          }`}
        >
          دەستنڤێژ ({WUDU_STEPS.length} قۆناغ)
        </button>
        <button
          type="button"
          onClick={() => setTab('prayer')}
          className={`px-4 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
            tab === 'prayer' ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
          }`}
        >
          چەوانیا نڤێژکرنێ ({PRAYER_STEPS.length} قۆناغ)
        </button>
        <button
          type="button"
          onClick={() => setTab('rakats')}
          className={`px-4 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
            tab === 'rakats' ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
          }`}
        >
          رەکعەت · قنووت · سوجدەیا سەهوێ
        </button>
      </div>

      {tab === 'wudu' && (
        <div className="space-y-4">
          <div className="space-y-3.5">
            {WUDU_STEPS.map((step) => {
              const key = `wudu_${step.id}`;
              const isPlaying = playingKey === key;
              const done = Boolean(checkedWudu[step.id]);
              return (
                <div
                  key={step.id}
                  className={`emerald-card rounded-3xl p-5 space-y-3 transition-colors ${
                    done ? 'border-sky-400/55 bg-[#0b231d]' : 'border-sky-400/20'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCheckedWudu((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                      }
                      className="flex items-center gap-3 text-start cursor-pointer min-w-0"
                    >
                      <span
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                          done
                            ? 'bg-sky-400 border-sky-300 text-[#051822]'
                            : 'bg-[#071f18]/86 border-sky-400/40 text-transparent'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-bold text-[#f2d289]">
                          {step.titleKu}
                        </h2>
                        {step.repeatNote && (
                          <p className="text-xs font-semibold text-sky-300/90 mt-0.5">
                            {step.repeatNote}
                          </p>
                        )}
                      </div>
                    </button>

                    {step.audioUrl && (
                      <button
                        type="button"
                        onClick={() => toggleAudio(key, step.audioUrl)}
                        className={`inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl border text-xs font-bold cursor-pointer transition-colors shrink-0 ${
                          isPlaying
                            ? 'gold-cta border-[#efd077]'
                            : 'bg-[#071f18]/86 border-sky-400/35 text-sky-200 hover:border-sky-300'
                        }`}
                      >
                        {isPlaying ? (
                          <Square className="w-3 h-3 fill-current" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                        <span>{isPlaying ? 'ڕاوەستە' : step.reciterKu || 'گوهداری'}</span>
                      </button>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-[#dce5df] leading-relaxed">
                    {step.descKu}
                  </p>

                  {step.arabic && (
                    <div className="ivory-reading-sheet rounded-2xl px-4 py-3.5 text-center">
                      <p
                        dir="rtl"
                        className="font-quran font-normal text-xl sm:text-2xl text-[#0e2a20] leading-loose"
                      >
                        {step.arabic}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="emerald-card rounded-3xl p-5 sm:p-6 border-amber-400/35 space-y-3">
            <h3 className="text-sm sm:text-base font-bold text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>شکێنەرێن دەستنڤێژێ (نواقض الوضوء)</span>
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-[#dce5df]">
              {WUDU_NULLIFIERS.map((n, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="text-[#efd077] font-bold">✦</span>
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === 'prayer' && (
        <div className="space-y-3.5">
          {PRAYER_STEPS.map((step) => {
            const key = `prayer_${step.id}`;
            const isPlaying = playingKey === key;
            return (
              <div key={step.id} className="emerald-card rounded-3xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <p className="text-xs font-bold text-sky-300">{step.postureKu}</p>
                    <h2 className="text-sm sm:text-base font-bold text-[#f2d289] mt-0.5">
                      {step.titleKu}
                    </h2>
                  </div>

                  {step.audioUrl && (
                    <button
                      type="button"
                      onClick={() => toggleAudio(key, step.audioUrl)}
                      className={`inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                        isPlaying
                          ? 'gold-cta border-[#efd077]'
                          : 'bg-[#071f18]/86 border-[#c8a951]/30 text-[#efd077] hover:border-[#efd077]'
                      }`}
                    >
                      {isPlaying ? (
                        <Square className="w-3 h-3 fill-current" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isPlaying ? 'ڕاوەستە' : step.reciterKu || 'گوهداری'}</span>
                    </button>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-[#dce5df] leading-relaxed">
                  {step.descKu}
                </p>

                {step.arabic && (
                  <div className="ivory-reading-sheet rounded-2xl px-4 py-3.5 text-center">
                    <p
                      dir="rtl"
                      className="font-quran font-normal text-xl sm:text-2xl text-[#0e2a20] leading-loose"
                    >
                      {step.arabic}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'rakats' && (
        <div className="space-y-4">
          <div className="space-y-3">
            {PRAYER_RAKATS_TABLE.map((row) => (
              <div key={row.id} className="emerald-card rounded-3xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-amiri text-lg sm:text-xl font-bold text-[#f2d289]">
                    {row.nameKu}
                  </h3>
                  <span className="text-xs font-semibold text-[#9eb2a5]">{row.timeNoteKu}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="bg-[#071f18]/86 px-3.5 py-2.5 rounded-xl border border-[#fae39c]/24">
                    <span className="text-[#9eb2a5]">سوننەتا بەری فەرزی: </span>
                    <span className="text-white font-bold">{row.sunnahBefore}</span>
                  </div>
                  <div className="bg-[#0e2e23]/92 px-3.5 py-2.5 rounded-xl border border-[#efd077]/50">
                    <span className="text-[#efd077] font-bold">فەرز: </span>
                    <span className="text-white font-bold">{row.fard}</span>
                  </div>
                  <div className="bg-[#071f18]/86 px-3.5 py-2.5 rounded-xl border border-[#fae39c]/24">
                    <span className="text-[#9eb2a5]">سوننەتا پشتی فەرزی: </span>
                    <span className="text-white font-bold">{row.sunnahAfter}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="emerald-card rounded-3xl p-5 space-y-3">
              <h3 className="text-sm sm:text-base font-bold text-[#efd077]">
                دوعایا قنووتێ د نڤێژا وترێ دا
              </h3>
              <p className="text-xs text-[#dce5df] leading-relaxed">
                ل رەکعەتا دویماهیێ یا نڤێژا وترێ پشتی ڕابوون ژ ڕکوعێ (ل مەزهەبێ شافعی و حەنبەلی) یان بەری ڕکوعێ (ل حەنەفی) دەستان بلند دکەی و ئەڤێ دوعایێ دبێژی:
              </p>
              <div className="ivory-reading-sheet rounded-2xl p-4 text-center">
                <p
                  dir="rtl"
                  className="font-quran text-lg sm:text-xl text-[#0e2a20] leading-loose"
                >
                  اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ، وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ، وَبَارِكْ لِي فِيمَا أَعْطَيْتَ، وَقِنِي شَرَّ مَا قَضَيْتَ، إِنَّكَ تَقْضِي وَلَا يُقْضَىٰ عَلَيْكَ
                </p>
              </div>
            </div>

            <div className="emerald-card rounded-3xl p-5 space-y-3">
              <h3 className="text-sm sm:text-base font-bold text-[#efd077]">
                چەوانیا سوجدەیا سەهوێ
              </h3>
              <ul className="space-y-2.5 text-xs text-[#dce5df] leading-relaxed">
                <li>
                  <strong className="text-white">١. کێماسی (وەک ژبیرچوونا تەشەهوودا ئێکێ):</strong> ل دویماهیا نڤێژێ بەری سەلامدانێ دوو سوجدەیێن سەهوێ دبەی و پاشی سەلام ددەی.
                </li>
                <li>
                  <strong className="text-white">٢. زێدەبوون (وەک رەکعەتەک زێدە کر):</strong> پشتی سەلامدانێ دوو سوجدەیان دبەی و تەشەهوود نەپێدڤیە و دیسان سەلام ددەی.
                </li>
                <li>
                  <strong className="text-white">٣. گومان د ناڤبەرا ٣ یان ٤ رەکعەتان دا:</strong> ل سەر کێمترێ (٣) ئاڤا بکە، رەکعەتا چوارێ بینە و بەری سەلامێ دوو سوجدەیان ببە.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// =======================================
// #4: DAILY IBADAH HABIT TRACKER VIEW
// =======================================
export const IbadahTrackerView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [records, setRecords] = useState<Record<string, string[]>>(() => {
    try {
      const raw = localStorage.getItem(IBADAH_TRACKER_KEY);
      return raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(IBADAH_TRACKER_KEY, JSON.stringify(records));
    } catch {
      // ignore storage errors
    }
  }, [records]);

  const checkedIds = records[selectedDate] ?? [];

  const toggleHabit = (id: string) => {
    setRecords((prev) => {
      const list = prev[selectedDate] ?? [];
      const nextList = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      return { ...prev, [selectedDate]: nextList };
    });
  };

  const resetSelectedDay = () => {
    setRecords((prev) => ({ ...prev, [selectedDate]: [] }));
  };

  const totalPoints = useMemo(() => {
    return IBADAH_HABIT_ITEMS.filter((i) => checkedIds.includes(i.id)).reduce(
      (sum, i) => sum + i.points,
      0
    );
  }, [checkedIds]);

  const maxPoints = useMemo(
    () => IBADAH_HABIT_ITEMS.reduce((sum, i) => sum + i.points, 0),
    []
  );

  const percent = Math.round((checkedIds.length / IBADAH_HABIT_ITEMS.length) * 100);

  // Recent 7 days strip
  const last7Days = useMemo(() => {
    const arr: Array<{ date: string; label: string; pct: number }> = [];
    const base = new Date();
    const dayNames = ['یەکشەم', 'دووشەم', 'سێشەم', 'چوارشەم', 'پێنجشەم', 'ئەینی', 'شەمبی'];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(base);
      d.setDate(base.getDate() - offset);
      const iso = d.toISOString().slice(0, 10);
      const done = (records[iso] ?? []).length;
      const pct = Math.round((done / IBADAH_HABIT_ITEMS.length) * 100);
      arr.push({
        date: iso,
        label: offset === 0 ? 'ئەڤرۆ' : dayNames[d.getDay()],
        pct,
      });
    }
    return arr;
  }, [records]);

  // Streak count ending today or yesterday
  const streak = useMemo(() => {
    let s = 0;
    const base = new Date();
    for (let i = 0; i < 60; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const count = (records[iso] ?? []).length;
      if (count >= 5) {
        s++;
      } else if (i === 0) {
        continue; // allow today not completed yet if yesterday was active
      } else {
        break;
      }
    }
    return s;
  }, [records]);

  const categories: Array<{ id: 'fard' | 'sunnah' | 'quran_zikr' | 'ethics'; title: string }> = [
    { id: 'fard', title: 'پێنج نڤێژێن فەرز' },
    { id: 'sunnah', title: 'نڤێژێن سوننەت و شەڤێ' },
    { id: 'quran_zikr', title: 'قورئانا پیرۆز و زیکر' },
    { id: 'ethics', title: 'خێر و سڵاڤەت' },
  ];

  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (percent / 100) * ringCircumference;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-5">
      {/* Emerald Habit Ring & 7-Day Streak Sanctuary Header */}
      <div className="relative overflow-hidden emerald-card-featured rounded-3xl p-5 sm:p-6 space-y-5 border border-emerald-400/35">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-l from-emerald-400/14 via-transparent to-transparent"
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {/* SVG Completion Dial */}
            <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(215,178,100,0.18)"
                  strokeWidth="5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <span className="absolute font-mono-num text-xs font-bold text-[#fae6a2] tabular-nums">
                {percent}٪
              </span>
            </div>

            <div className="min-w-0">
              <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f8f3e3] leading-snug">
                خشتەیێ عیبادەتێن ڕۆژانە
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#c8d4cc] mt-1">
                <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                  <Flame className="w-3.5 h-3.5" />
                  <span>{streak} ڕۆژ بەردەوام</span>
                </span>
                <span>·</span>
                <span className="tabular-nums font-semibold text-emerald-300">
                  {checkedIds.length} / {IBADAH_HABIT_ITEMS.length} تەمام
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-[#071f18]/90 border border-[#c8a951]/40 text-xs sm:text-sm font-bold text-[#f2d289] hover:border-[#f2d289] hover:bg-[#0e2d23] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowRight className="w-4 h-4" />
            <span>سەرەکی</span>
          </button>
        </div>

        <div className="relative space-y-2">
          <div className="flex items-center justify-between text-xs text-[#c8d4cc]">
            <span className="font-semibold">
              خاڵێن ئەڤرۆ: <strong className="text-[#f2d289] tabular-nums">{totalPoints}</strong> ژ{' '}
              <span className="tabular-nums">{maxPoints}</span>
            </span>
            {checkedIds.length > 0 && (
              <button
                type="button"
                onClick={resetSelectedDay}
                className="inline-flex items-center gap-1 font-semibold text-[#efd077] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>سفرکرنا وێ ڕۆژێ</span>
              </button>
            )}
          </div>
          <progress
            value={percent}
            max={100}
            aria-label="ڕێژەیا تەمامکرنا عیبادەتان"
            className="w-full h-2.5 rounded-full overflow-hidden bg-[#051812]/90 accent-[#e4ba5a] [&::-webkit-progress-bar]:bg-[#051812]/90 [&::-webkit-progress-value]:bg-[#e4ba5a] [&::-moz-progress-bar]:bg-[#e4ba5a]"
          />
        </div>

        {/* Last 7 Days Quick Selector */}
        <div className="relative grid grid-cols-7 gap-1.5 pt-1">
          {last7Days.map((d) => {
            const active = d.date === selectedDate;
            return (
              <button
                key={d.date}
                type="button"
                onClick={() => setSelectedDate(d.date)}
                className={`py-2 px-1 rounded-xl text-center border transition-colors cursor-pointer ${
                  active
                    ? 'gold-cta border-[#efd077]'
                    : 'bg-[#071f18]/84 border-white/10 text-[#c8d4cc] hover:border-[#c8a951]/40'
                }`}
              >
                <p className="text-[10px] font-bold truncate">{d.label}</p>
                <p className="text-[11px] font-mono-num font-bold mt-0.5 tabular-nums">
                  {d.pct}٪
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Categorized Checklist */}
      <div className="space-y-4">
        {categories.map((cat) => {
          const items = IBADAH_HABIT_ITEMS.filter((i) => i.category === cat.id);
          return (
            <div key={cat.id} className="emerald-card rounded-3xl p-4 sm:p-5 space-y-3">
              <h2 className="font-amiri text-lg sm:text-xl font-bold text-[#f2d289]">
                {cat.title}
              </h2>
              <div className="space-y-2">
                {items.map((item) => {
                  const checked = checkedIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleHabit(item.id)}
                      className={`w-full text-start p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        checked
                          ? 'bg-[#103324] border-emerald-400/55 text-white'
                          : 'bg-[#071f18]/80 border-white/10 text-[#dce5df] hover:border-[#c8a951]/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'bg-emerald-400 border-emerald-300 text-[#07140d]'
                              : 'bg-[#0a1d16] border-[#c8a951]/45 text-transparent'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold">{item.titleKu}</p>
                          <p className="text-[11px] text-[#9eb2a5] mt-0.5">{item.subtitleKu}</p>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[#efd077] tabular-nums shrink-0">
                        +{item.points}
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
  );
};

// ==========================================
// #6: NOTIFICATIONS & REMINDER SETTINGS VIEW
// ==========================================
export const NotificationsSettingsView: React.FC<{
  prayerData: PrayerTimesData | null;
  onBack: () => void;
  onTestReminder: (title: string, body: string) => void;
}> = ({ prayerData, onBack, onTestReminder }) => {
  const [settings, setSettings] = useState<ReminderSettings>(() => loadReminderSettings());
  const [perm, setPerm] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [nativeDiag, setNativeDiag] = useState<NativeNotificationDiagnostics | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [ramadanAlerts, setRamadanAlerts] = useState<RamadanAlertPrefs>(() =>
    loadRamadanAlertPrefs()
  );

  const updateRamadanAlerts = (patch: Partial<RamadanAlertPrefs>) => {
    setRamadanAlerts((prev) => {
      const next = { ...prev, ...patch };
      saveRamadanAlertPrefs(next);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 1400);
      return next;
    });
  };

  useEffect(() => {
    const refreshDiag = () => {
      getNativeNotificationDiagnostics()
        .then((diag) => {
          setNativeDiag(diag);
          if (diag.isNativeAndroid) {
            setPerm(diag.notificationsPermission);
          }
        })
        .catch(() => null);
    };
    const syncSettings = () => {
      setSettings(loadReminderSettings());
    };
    refreshDiag();
    window.addEventListener('native-schedule-synced', refreshDiag);
    window.addEventListener('focus', refreshDiag);
    window.addEventListener('reminder-settings-updated', syncSettings);
    window.addEventListener('storage', syncSettings);
    return () => {
      window.removeEventListener('native-schedule-synced', refreshDiag);
      window.removeEventListener('focus', refreshDiag);
      window.removeEventListener('reminder-settings-updated', syncSettings);
      window.removeEventListener('storage', syncSettings);
    };
  }, []);

  const updateSettings = (next: ReminderSettings) => {
    setSettings(next);
    saveReminderSettings(next);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1500);
  };

  const requestNotificationPermission = async () => {
    if (nativeDiag?.isNativeAndroid) {
      const updated = await requestNativeNotificationAndExactAlarmPermissions(true);
      setNativeDiag(updated);
      setPerm(updated.notificationsPermission);
      window.dispatchEvent(new Event('adhan-settings-updated'));
      if (updated.notificationsPermission === 'granted') {
        onTestReminder(
          'ئاگادارکەرێ ئەندرۆید چالاک بوو',
          'حەتا دەمێ بەرنامە گرتی ژی بیت ل دەمێ نڤێژان بانگ دێ هێتە دان.'
        );
      }
      return;
    }

    if (typeof Notification === 'undefined') return;
    try {
      const result = await Notification.requestPermission();
      setPerm(result);
      if (result === 'granted') {
        const title = 'ئاگادارکەر چالاک بوو';
        const body =
          'بۆ دەمێن بانگ، زیکرێن سپێدە و ئێڤاری و سورەتا الکهف ل ڕۆژا ئەینی دێ هێیە ئاگادارکرن.';
        showAppNotification(title, body, 'quran-perm-granted').catch(() => null);
        onTestReminder(title, body);
      }
    } catch {
      // ignore iframe restrictions
    }
  };

  const prayers: Array<{ key: keyof ReminderSettings['prayerAlerts']; label: string }> = [
    { key: 'Fajr', label: 'سپێدە (الفجر)' },
    { key: 'Dhuhr', label: 'نیڤڕۆ (الظهر)' },
    { key: 'Asr', label: 'ئێڤاری (العصر)' },
    { key: 'Maghrib', label: 'مەغرەب (المغرب)' },
    { key: 'Isha', label: 'عەیشا (العشاء)' },
  ];

  const adjustedTimings = useMemo(() => {
    if (!prayerData) return null;
    return applyPrayerOffsets(prayerData.timings, getPrayerOffsets());
  }, [prayerData]);

  const autoMorningAzkarTime = adjustedTimings ? shiftTimeHHMM(adjustedTimings.Fajr, 15) : null;
  const autoEveningAzkarTime = adjustedTimings ? shiftTimeHHMM(adjustedTimings.Asr, 15) : null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-5">
      {/* Warm Amber Adhan & Reminder Console Header */}
      <div className="relative overflow-hidden emerald-card-featured rounded-3xl p-5 sm:p-6 border border-amber-400/35">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-l from-amber-400/14 via-transparent to-transparent"
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 text-[#1b1203] shadow-[0_6px_20px_rgba(245,158,11,0.28)] flex items-center justify-center shrink-0">
              <BellRing className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f8f3e3] leading-snug">
                ئاگادارکەرێن بانگ و سوننەتان
              </h1>
              <p className="text-xs sm:text-sm text-[#c8d4cc] mt-1">
                ئاگادارکرن بۆ پێنج نڤێژان، زکرێ سپێدە و ئێڤاری، و سورەتا الکهف ل ئەینیان
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {savedToast && (
              <span className="text-xs font-bold text-emerald-300 whitespace-nowrap">
                ✓ هاتە هەلگرتن
              </span>
            )}
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-[#071f18]/90 border border-[#c8a951]/40 text-xs sm:text-sm font-bold text-[#f2d289] hover:border-[#f2d289] hover:bg-[#0e2d23] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowRight className="w-4 h-4" />
              <span>سەرەکی</span>
            </button>
          </div>
        </div>
      </div>

      {/* Browser / Android Permission Card */}
      <div className="emerald-card rounded-3xl p-5 space-y-3 border-amber-400/25">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 min-w-0 flex-1">
            <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#efd077] shrink-0" />
              <span>ڕەوشا ئاگادارکرنا مۆبایل و ئەندرۆید</span>
            </h2>
            <p className="text-xs text-[#9eb2a5] leading-relaxed">
              {nativeDiag?.isNativeAndroid
                ? perm === 'granted' && nativeDiag.exactAlarmPermission === 'granted'
                  ? `سیستەمێ ئەندرۆید ب تەمامی چالاکە (${nativeDiag.scheduledCount} ئاگادارکەر بۆ ٧ ڕۆژێن بهێت هاتنە دانان). حەتا دەمێ بەرنامە گرتی ژی بیت بانگ دێ هێتە دان.`
                  : 'بۆ هندێ دەمێ بەرنامە گرتی ژی بیت بانگ بدەت، ڕێپێدانا ئاگادارکرن و زەنگێ دقیق چالاک بکە.'
                : perm === 'granted'
                ? 'ڕێپێدانا ئاگادارکەرێ چالاکە؛ هەم دناڤ بەرنامەی دا و هەم وەک نۆتیفیکەیشن دێ هێت.'
                : perm === 'denied'
                ? 'ل برۆزەری هاتیە گرتن؛ بەلێ ئاگادارکرنا ناڤ بەرنامەی و دەنگێ بانگی هەر دێ کار کەن.'
                : 'دەستوورێ بدە دا ئاگادارکەرێن بانگ و زیکران ل دەمێ خۆ بگەهنە تە.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(nativeDiag?.isNativeAndroid
              ? perm !== 'granted' || nativeDiag.exactAlarmPermission !== 'granted'
              : perm !== 'granted' && perm !== 'unsupported') && (
              <button
                type="button"
                onClick={requestNotificationPermission}
                className="px-4 min-h-[40px] rounded-xl gold-cta text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                ڕێپێدانێ بدە
              </button>
            )}
            {nativeDiag?.isNativeAndroid && (
              <button
                type="button"
                onClick={() => {
                  const mId = localStorage.getItem('quran_muezzin') || 'ahmad-alnufais';
                  triggerNativeAdhanTestNotification('نڤێژ', mId).catch(() => null);
                }}
                className="px-4 min-h-[40px] rounded-xl bg-[#071f18]/86 border border-emerald-400/40 text-xs font-bold text-emerald-200 hover:border-emerald-300 cursor-pointer whitespace-nowrap"
              >
                تاقیکرنا بانگێ ئەندرۆید (٣ چرکە)
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                onTestReminder(
                  'تاقیکرنا ئاگادارکەری',
                  'سیستەمێ ئاگادارکرنا بانگ و زیکران ب دروستی کار دکەت.'
                )
              }
              className="px-4 min-h-[40px] rounded-xl bg-[#071f18]/86 border border-[#c8a951]/35 text-xs font-bold text-[#efd077] hover:border-[#efd077] cursor-pointer whitespace-nowrap"
            >
              تاقیکرنا ئاگادارکەری
            </button>
          </div>
        </div>
      </div>

      {/* 5 Prayers Selection + Lead Time */}
      <div className="emerald-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="font-amiri text-lg sm:text-xl font-bold text-[#f2d289]">
            ئاگادارکەرێ پێنج نڤێژان
          </h2>
          <div className="flex flex-wrap items-center gap-1 bg-[#071f18]/86 p-1 rounded-xl border border-[#c8a951]/25">
            {([0, 5, 10] as const).map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => updateSettings({ ...settings, prayerLeadMinutes: mins })}
                className={`px-3 min-h-[34px] rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  settings.prayerLeadMinutes === mins
                    ? 'gold-cta'
                    : 'text-[#c8d4cc] hover:text-white'
                }`}
              >
                {mins === 0 ? 'د دەمێ بانگی دا' : `${mins} خۆلەک بەری بانگی`}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {prayers.map((p) => {
            const enabled = settings.prayerAlerts[p.key];
            const timeVal = prayerData?.timings[p.key];
            return (
              <button
                key={p.key}
                type="button"
                onClick={() =>
                  updateSettings({
                    ...settings,
                    prayerAlerts: {
                      ...settings.prayerAlerts,
                      [p.key]: !enabled,
                    },
                  })
                }
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  enabled
                    ? 'bg-[#103324] border-emerald-400/50 text-white'
                    : 'bg-[#071f18]/84 border-white/10 text-[#9eb2a5]'
                }`}
              >
                <div className="text-start">
                  <p className="text-xs sm:text-sm font-bold">{p.label}</p>
                  {timeVal && (
                    <p className="text-xs text-[#efd077] font-mono-num mt-0.5 tabular-nums" dir="ltr">
                      {timeVal}
                    </p>
                  )}
                </div>
                <span
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap ${
                    enabled ? 'bg-emerald-500 text-[#07140d]' : 'bg-white/10 text-[#c8d4cc]'
                  }`}
                >
                  {enabled ? 'چالاکە' : 'گرتی یە'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Azkar & Friday Reminders */}
      <div className="emerald-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="font-amiri text-lg sm:text-xl font-bold text-[#f2d289] flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-300" />
            <span>ئاگادارکەرێن زیکران و ڕۆژا ئەینی</span>
          </h2>

          <div className="flex items-center gap-1 bg-[#071f18]/86 p-1 rounded-xl border border-[#c8a951]/25">
            <button
              type="button"
              onClick={() => updateSettings({ ...settings, azkarScheduleMode: 'prayer' })}
              className={`px-3 min-h-[34px] rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                settings.azkarScheduleMode === 'prayer'
                  ? 'gold-cta'
                  : 'text-[#c8d4cc] hover:text-white'
              }`}
            >
              ل سپێدێ و ئێڤاری (خودکار)
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ ...settings, azkarScheduleMode: 'custom' })}
              className={`px-3 min-h-[34px] rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                settings.azkarScheduleMode === 'custom'
                  ? 'gold-cta'
                  : 'text-[#c8d4cc] hover:text-white'
              }`}
            >
              دەمێ دیارکری
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <div className="p-4 rounded-2xl bg-[#071f18]/86 border border-[#c8a951]/20 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm font-bold text-white">زکرێ سپێدەهیان</p>
              <p className="text-[11px] text-[#9eb2a5] mt-0.5">
                {settings.azkarScheduleMode === 'prayer' ? (
                  <>
                    پشتی بانگێ سپێدێ (الفجر) ب ١٥ خۆلەکان
                    {autoMorningAzkarTime && (
                      <>
                        {' · ئەڤرۆ: '}
                        <span dir="ltr" className="font-mono-num tabular-nums">
                          {formatTime12h(autoMorningAzkarTime)}
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  'بیریانینا ڕۆژانە بۆ خاندنا زیکرێن سپێدێ'
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {settings.azkarScheduleMode === 'prayer' ? (
                autoMorningAzkarTime && (
                  <span
                    className="px-2.5 min-h-[36px] inline-flex items-center rounded-xl bg-[#0e261e] border border-[#c8a951]/30 text-xs text-[#efd077] font-mono-num tabular-nums"
                    dir="ltr"
                  >
                    {formatTime12h(autoMorningAzkarTime)}
                  </span>
                )
              ) : (
                <input
                  type="time"
                  value={settings.morningAzkarTime}
                  onChange={(e) =>
                    updateSettings({ ...settings, morningAzkarTime: e.target.value })
                  }
                  className="px-2.5 min-h-[36px] rounded-xl bg-[#0e261e] border border-[#c8a951]/30 text-xs text-white font-mono-num"
                  dir="ltr"
                />
              )}
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    ...settings,
                    morningAzkarEnabled: !settings.morningAzkarEnabled,
                  })
                }
                className={`px-3.5 min-h-[36px] rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                  settings.morningAzkarEnabled ? 'gold-cta' : 'bg-white/10 text-[#c8d4cc]'
                }`}
              >
                {settings.morningAzkarEnabled ? 'چالاکە' : 'گرتی یە'}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#071f18]/86 border border-[#c8a951]/20 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm font-bold text-white">زکرێ ئێڤاران</p>
              <p className="text-[11px] text-[#9eb2a5] mt-0.5">
                {settings.azkarScheduleMode === 'prayer' ? (
                  <>
                    پشتی بانگێ ئێڤاری (العصر) ب ١٥ خۆلەکان — بەری مەغرەب
                    {autoEveningAzkarTime && (
                      <>
                        {' · ئەڤرۆ: '}
                        <span dir="ltr" className="font-mono-num tabular-nums">
                          {formatTime12h(autoEveningAzkarTime)}
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  'بیریانینا ڕۆژانە بۆ زیکرێن ئێڤاری (بەری مەغرەب)'
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {settings.azkarScheduleMode === 'prayer' ? (
                autoEveningAzkarTime && (
                  <span
                    className="px-2.5 min-h-[36px] inline-flex items-center rounded-xl bg-[#0e261e] border border-[#c8a951]/30 text-xs text-[#efd077] font-mono-num tabular-nums"
                    dir="ltr"
                  >
                    {formatTime12h(autoEveningAzkarTime)}
                  </span>
                )
              ) : (
                <input
                  type="time"
                  value={settings.eveningAzkarTime}
                  onChange={(e) =>
                    updateSettings({ ...settings, eveningAzkarTime: e.target.value })
                  }
                  className="px-2.5 min-h-[36px] rounded-xl bg-[#0e261e] border border-[#c8a951]/30 text-xs text-white font-mono-num"
                  dir="ltr"
                />
              )}
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    ...settings,
                    eveningAzkarEnabled: !settings.eveningAzkarEnabled,
                  })
                }
                className={`px-3.5 min-h-[36px] rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                  settings.eveningAzkarEnabled ? 'gold-cta' : 'bg-white/10 text-[#c8d4cc]'
                }`}
              >
                {settings.eveningAzkarEnabled ? 'چالاکە' : 'گرتی یە'}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#071f18]/86 border border-[#c8a951]/20 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm font-bold text-white">
                ڕۆژا ئەینی: سوورەتا الكهف و سڵاڤەت
              </p>
              <p className="text-[11px] text-[#9eb2a5] mt-0.5">هەر ڕۆژەکا ئەینیێ ل دەمێ هەلبژارتی</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={settings.fridayKahfTime}
                onChange={(e) =>
                  updateSettings({ ...settings, fridayKahfTime: e.target.value })
                }
                className="px-2.5 min-h-[36px] rounded-xl bg-[#0e261e] border border-[#c8a951]/30 text-xs text-white font-mono-num"
                dir="ltr"
              />
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    ...settings,
                    fridayKahfEnabled: !settings.fridayKahfEnabled,
                  })
                }
                className={`px-3.5 min-h-[36px] rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                  settings.fridayKahfEnabled ? 'gold-cta' : 'bg-white/10 text-[#c8d4cc]'
                }`}
              >
                {settings.fridayKahfEnabled ? 'چالاکە' : 'گرتی یە'}
              </button>
            </div>
          </div>

          {/* Ramadan Suhoor & Iftar Optional Reminders */}
          <div className="p-4 rounded-2xl bg-[#071f18]/86 border border-[#fae39c]/28 space-y-3">
            <div className="text-xs sm:text-sm font-bold text-[#fae39c]">
              ئاگەهدارییێن هێمنێن ڕەمەزانێ (پاشێڤ و فتارە)
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white">
              <span>ئاگەهدارییا پاشێڤێ ({ramadanAlerts.suhoorMinutesBefore} خولەک بەری سپێدێ)</span>
              <div className="flex items-center gap-2">
                <select
                  value={ramadanAlerts.suhoorMinutesBefore}
                  onChange={(e) =>
                    updateRamadanAlerts({ suhoorMinutesBefore: Number(e.target.value) || 30 })
                  }
                  className="px-2 min-h-[34px] rounded-lg bg-[#0e261e] border border-[#c8a951]/30 text-xs text-white"
                >
                  {[15, 30, 45].map((m) => (
                    <option key={m} value={m}>
                      {m} خولەک
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    updateRamadanAlerts({ suhoorEnabled: !ramadanAlerts.suhoorEnabled })
                  }
                  className={`px-3.5 min-h-[34px] rounded-xl text-xs font-bold cursor-pointer ${
                    ramadanAlerts.suhoorEnabled ? 'gold-cta' : 'bg-white/10 text-[#c8d4cc]'
                  }`}
                >
                  {ramadanAlerts.suhoorEnabled ? 'چالاکە' : 'گرتی یە'}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white">
              <span>ئاگەهدارییا فتارێ ({ramadanAlerts.iftarMinutesBefore} خولەک بەری مەغرەبێ)</span>
              <div className="flex items-center gap-2">
                <select
                  value={ramadanAlerts.iftarMinutesBefore}
                  onChange={(e) =>
                    updateRamadanAlerts({ iftarMinutesBefore: Number(e.target.value) || 15 })
                  }
                  className="px-2 min-h-[34px] rounded-lg bg-[#0e261e] border border-[#c8a951]/30 text-xs text-white"
                >
                  {[10, 15, 30].map((m) => (
                    <option key={m} value={m}>
                      {m} خولەک
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    updateRamadanAlerts({ iftarEnabled: !ramadanAlerts.iftarEnabled })
                  }
                  className={`px-3.5 min-h-[34px] rounded-xl text-xs font-bold cursor-pointer ${
                    ramadanAlerts.iftarEnabled ? 'gold-cta' : 'bg-white/10 text-[#c8d4cc]'
                  }`}
                >
                  {ramadanAlerts.iftarEnabled ? 'چالاکە' : 'گرتی یە'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ====================================================
// #9: FIQH BOOK READER VIEW (192-Page Badini PDF)
// ====================================================
export const FiqhQAView: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <FiqhBookReaderView onBack={onBack} />
);

// ==============================================
// #12: ADULT & YOUTH ISLAMIC KNOWLEDGE QUIZ VIEW
// ==============================================
export const AdultQuizView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [catFilter, setCatFilter] = useState<'all' | QuizCategory>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | QuizDifficulty>('all');
  const [roundSize, setRoundSize] = useState<10 | 25 | 50 | 'all'>(25);
  const [shuffleSeed, setShuffleSeed] = useState<number>(() => Date.now());
  const [index, setIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [roundDone, setRoundDone] = useState(false);

  const [stats, setStats] = useState<{ bestPct: number; totalAnswered: number; totalCorrect: number }>(() => {
    try {
      const raw = localStorage.getItem(ADULT_QUIZ_STATS_KEY);
      return raw ? JSON.parse(raw) : { bestPct: 0, totalAnswered: 0, totalCorrect: 0 };
    } catch {
      return { bestPct: 0, totalAnswered: 0, totalCorrect: 0 };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(ADULT_QUIZ_STATS_KEY, JSON.stringify(stats));
    } catch {
      // ignore
    }
  }, [stats]);

  const catCounts = useMemo(() => {
    const counts: Record<'all' | QuizCategory, number> = {
      all: ALL_QUIZ_QUESTIONS.length,
      quran: 0,
      fiqh: 0,
      seerah: 0,
      aqidah: 0,
    };
    for (const q of ALL_QUIZ_QUESTIONS) {
      counts[q.category] += 1;
    }
    return counts;
  }, []);

  const filteredCount = useMemo(() => {
    return ALL_QUIZ_QUESTIONS.filter((q) => {
      if (catFilter !== 'all' && q.category !== catFilter) return false;
      if (diffFilter !== 'all' && q.difficulty !== diffFilter) return false;
      return true;
    }).length;
  }, [catFilter, diffFilter]);

  const pool: AdultQuizQuestion[] = useMemo(() => {
    const filtered = ALL_QUIZ_QUESTIONS.filter((q) => {
      if (catFilter !== 'all' && q.category !== catFilter) return false;
      if (diffFilter !== 'all' && q.difficulty !== diffFilter) return false;
      return true;
    });
    // Deterministic Fisher-Yates shuffle keyed by shuffleSeed
    const copy = [...filtered];
    let seed = (shuffleSeed >>> 0) || 1;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    const selected = roundSize === 'all' ? copy : copy.slice(0, roundSize);
    return selected.map((q) => {
      const order = q.optionsKu.map((_, idx) => idx);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(nextRand() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      return {
        ...q,
        optionsKu: order.map((idx) => q.optionsKu[idx]),
        correctIndex: order.indexOf(q.correctIndex),
      };
    });
  }, [catFilter, diffFilter, roundSize, shuffleSeed]);

  const current = pool[index];

  const restartRound = (
    nextCat = catFilter,
    nextDiff = diffFilter,
    nextSize: 10 | 25 | 50 | 'all' = roundSize
  ) => {
    setCatFilter(nextCat);
    setDiffFilter(nextDiff);
    setRoundSize(nextSize);
    setShuffleSeed((s) => s + Math.floor(Math.random() * 9973) + 1);
    setIndex(0);
    setSelectedOpt(null);
    setScore(0);
    setRoundDone(false);
  };

  const handleChoose = (optIdx: number) => {
    if (selectedOpt !== null || !current) return;
    setSelectedOpt(optIdx);
    const isCorrect = optIdx === current.correctIndex;
    const nextScore = isCorrect ? score + 1 : score;
    if (isCorrect) setScore(nextScore);

    setStats((prev) => {
      const nextAnswered = prev.totalAnswered + 1;
      const nextCorrect = prev.totalCorrect + (isCorrect ? 1 : 0);
      const roundPct =
        index + 1 >= pool.length && pool.length > 0
          ? Math.round((nextScore / pool.length) * 100)
          : prev.bestPct;
      return {
        bestPct: Math.max(prev.bestPct, roundPct),
        totalAnswered: nextAnswered,
        totalCorrect: nextCorrect,
      };
    });
  };

  const handleNext = () => {
    if (index + 1 < pool.length) {
      setIndex((i) => i + 1);
      setSelectedOpt(null);
    } else {
      setRoundDone(true);
    }
  };

  const diffLabels: Record<'all' | QuizDifficulty, string> = {
    all: 'هەمی ئاست',
    easy: 'ئاسان',
    medium: 'ناڤنجی',
    hard: 'پێشکەفتی',
  };

  const catLabels: Record<'all' | QuizCategory, string> = {
    all: 'هەمی بەش',
    quran: 'قورئان و تەفسیر',
    fiqh: 'فقهـ و عیبادەت',
    seerah: 'ژیاننامە و مێژوو',
    aqidah: 'عەقیدە و فەرموودە',
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-5">
      {/* Championship Gold-Chalice Arena Header */}
      <div className="relative overflow-hidden emerald-card-featured rounded-3xl p-5 sm:p-6 space-y-4 border border-[#e4ba5a]/45">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[#e4ba5a]/14 via-transparent to-transparent"
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <SectionEmblem id="quiz" sizeClassName="w-12 h-12 sm:w-[52px] sm:h-[52px]" />
            <div className="min-w-0">
              <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f8f3e3] leading-snug">
                پێشبڕکێ و تاقیکرنا ئایینی
              </h1>
              <p className="text-xs sm:text-sm text-[#c8d4cc] mt-1">
                بانکا <span className="tabular-nums font-bold text-[#efd077]">{TOTAL_QUIZ_COUNT}</span> پرسیارێن باوەرپێکری ب چاڤکانییێن خۆ یێن فەرمی
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-[#071f18]/86 border border-[#fae39c]/35 text-xs sm:text-sm font-bold text-[#f2d289] hover:border-[#fae39c] hover:bg-[#0d2d23] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowRight className="w-4 h-4" />
            <span>سەرەکی</span>
          </button>
        </div>

        {/* Clean Unboxed KPI Bar */}
        <div className="relative grid grid-cols-2 gap-3 pt-3 border-t border-[#fae39c]/22">
          <div className="bg-[#071f18]/86 rounded-2xl px-4 py-2.5 border border-[#fae39c]/24">
            <p className="text-[11px] text-[#9eb2a5]">باشترین ئەنجام</p>
            <p className="font-mono-num text-lg font-bold text-[#efd077] tabular-nums">
              {stats.bestPct}٪
            </p>
          </div>
          <div className="bg-[#071f18]/86 rounded-2xl px-4 py-2.5 border border-emerald-400/28">
            <p className="text-[11px] text-[#9eb2a5]">کۆمێ بەرسڤێن ڕاست</p>
            <p className="font-mono-num text-lg font-bold text-emerald-300 tabular-nums">
              {stats.totalCorrect} / {stats.totalAnswered}
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="emerald-card rounded-3xl p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'quran', 'fiqh', 'seerah', 'aqidah'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => restartRound(c, diffFilter, roundSize)}
              className={`px-3.5 min-h-[38px] rounded-xl text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                catFilter === c
                  ? 'gold-cta'
                  : 'bg-[#071f18]/86 border border-[#c8a951]/25 text-[#c8d4cc] hover:text-white'
              }`}
            >
              {catLabels[c]} <span className="tabular-nums opacity-80">({catCounts[c]})</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#c8a951]/15">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'easy', 'medium', 'hard'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => restartRound(catFilter, d, roundSize)}
                className={`px-3 min-h-[36px] rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  diffFilter === d
                    ? 'bg-emerald-500 text-[#07140d]'
                    : 'bg-[#071f18]/86 border border-white/10 text-[#9eb2a5] hover:text-white'
                }`}
              >
                {diffLabels[d]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#9eb2a5] ml-1">گەڕ:</span>
            {([10, 25, 50, 'all'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => restartRound(catFilter, diffFilter, sz)}
                className={`px-2.5 min-h-[34px] rounded-lg text-[11px] font-bold cursor-pointer transition-colors tabular-nums whitespace-nowrap ${
                  roundSize === sz
                    ? 'bg-[#c8a951]/30 border border-[#efd077]/60 text-[#fae39c]'
                    : 'bg-[#071f18]/86 border border-white/10 text-[#9eb2a5] hover:text-white'
                }`}
              >
                {sz === 'all' ? `هەمی (${filteredCount})` : sz}
              </button>
            ))}
            <button
              type="button"
              onClick={() => restartRound(catFilter, diffFilter, roundSize)}
              title="گەڕەکا نوی و تێکەلکری"
              className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-lg border border-[#c8a951]/35 bg-[#0b231c] text-[11px] font-bold text-[#efd077] hover:border-[#fae39c] cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>گەڕا نوی</span>
            </button>
          </div>
        </div>
      </div>

      {/* Question Card or End Summary */}
      {pool.length === 0 ? (
        <div className="emerald-card rounded-3xl p-8 text-center text-sm text-[#9eb2a5]">
          چ پرسیارەک بۆ ڤی ئاست و بەشی ب پێکڤە نینن؛ فلتەرەکا دی هەلبژێرە.
        </div>
      ) : roundDone ? (
        <div className="emerald-card-featured rounded-3xl p-6 sm:p-8 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl gold-cta flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-[#1c1405]" />
          </div>
          <h2 className="font-amiri text-2xl sm:text-3xl font-bold text-white">
            تە تاقیکرن تەمام کر!
          </h2>
          <p className="text-base text-[#efd077] font-bold tabular-nums">
            ئەنجام: {score} ژ {pool.length} ({Math.round((score / pool.length) * 100)}٪)
          </p>
          <button
            type="button"
            onClick={() => restartRound()}
            className="inline-flex items-center gap-2 px-6 min-h-[44px] rounded-xl gold-cta text-sm font-bold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>دووبارە دەستپێبکە</span>
          </button>
        </div>
      ) : (
        current && (
          <div className="emerald-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#efd077] font-bold tabular-nums">
                  پرسیار {index + 1} ژ {pool.length}
                </span>
                <span className="text-[#c8d4cc] font-semibold">
                  {catLabels[current.category]} · {diffLabels[current.difficulty]} ·{' '}
                  <strong className="text-emerald-300 tabular-nums">خاڵ: {score}</strong>
                </span>
              </div>
              <progress
                value={index + 1}
                max={pool.length}
                aria-label="پێشڤەچوونا تاقیکرنێ"
                className="w-full h-1.5 rounded-full overflow-hidden bg-[#071f18]/86 accent-[#d7b264] [&::-webkit-progress-bar]:bg-[#071f18]/86 [&::-webkit-progress-value]:bg-[#e4ba5a] [&::-moz-progress-bar]:bg-[#e4ba5a]"
              />
            </div>

            <h2 className="text-base sm:text-lg font-bold text-white leading-relaxed">
              {current.questionKu.includes(MUSHAF_BISMILLAH)
                ? current.questionKu.split(MUSHAF_BISMILLAH).map((part, idx, arr) => (
                    <React.Fragment key={idx}>
                      {part}
                      {idx < arr.length - 1 && (
                        <span
                          dir="rtl"
                          className="font-quran font-normal text-[1.22em] text-[#efd077] leading-none select-none inline-block px-0.5"
                        >
                          {MUSHAF_BISMILLAH}
                        </span>
                      )}
                    </React.Fragment>
                  ))
                : current.questionKu}
            </h2>

            <div className="space-y-2.5">
              {current.optionsKu.map((opt, idx) => {
                const isSelected = selectedOpt === idx;
                const isCorrect = idx === current.correctIndex;
                let cls =
                  'bg-[#071f18]/88 border-white/15 text-[#e8efe9] hover:border-[#c8a951]/50';
                if (selectedOpt !== null) {
                  if (isCorrect) {
                    cls = 'bg-[#103824] border-emerald-400 text-white font-bold';
                  } else if (isSelected) {
                    cls = 'bg-rose-950/60 border-rose-400 text-rose-100';
                  } else {
                    cls = 'bg-[#071f18]/55 border-white/5 text-[#7f9387]';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={selectedOpt !== null}
                    onClick={() => handleChoose(idx)}
                    className={`w-full text-start p-3.5 sm:p-4 min-h-[48px] rounded-xl border text-xs sm:text-sm transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span>{opt}</span>
                    {selectedOpt !== null && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOpt !== null && (
              <div className="space-y-3 pt-3 border-t border-[#c8a951]/20">
                <div className="bg-[#071f18]/86 p-4 rounded-2xl border border-[#c8a951]/25 space-y-2">
                  <p className="text-xs sm:text-sm text-[#dce5df] leading-relaxed">
                    <span className="text-[#efd077] font-bold">✦ شرۆڤە: </span>
                    {current.explanationKu}
                  </p>
                  {current.sourceKu && (
                    <p className="text-[11px] sm:text-xs text-[#c8a951] border-t border-[#c8a951]/15 pt-2">
                      <span className="font-bold">چاڤکانی: </span>
                      <span>{current.sourceKu}</span>
                    </p>
                  )}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 px-5 min-h-[42px] rounded-xl gold-cta text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <span>
                      {index + 1 < pool.length ? 'پرسیارا بهێت' : 'دیتنا ئەنجامی'}
                    </span>
                    <BookOpen className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};
