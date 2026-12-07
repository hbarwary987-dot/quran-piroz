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
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Droplets,
  Flame,
  HelpCircle,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Trophy,
  Volume2,
} from 'lucide-react';
import {
  ADULT_QUIZ_QUESTIONS,
  ADULT_QUIZ_STATS_KEY,
  AdultQuizQuestion,
  FIQH_QA_ITEMS,
  FiqhCategory,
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
import { PrayerTimesData } from '../types/quran';
import {
  applyPrayerOffsets,
  getPrayerOffsets,
  shiftTimeHHMM,
} from '../services/prayerApi';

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
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-[#153122] border border-[#c8a951]/30 text-[#efd077] flex items-center justify-center cursor-pointer"
            aria-label="زڤڕین"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <Droplets className="w-5 h-5 text-sky-300" />
              <span>ڕێبەرێ دەستنڤێژ و نڤێژکرنێ</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">
              قۆناغ ب قۆناغ ب بادینی دگەل زیکرێن ڕاستەقینە ب دەنگێ قارئان
            </p>
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-[#09160e] border border-[#c8a951]/25">
        <button
          type="button"
          onClick={() => setTab('wudu')}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
            tab === 'wudu' ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
          }`}
        >
          دەستنڤێژ ({WUDU_STEPS.length} قۆناغ)
        </button>
        <button
          type="button"
          onClick={() => setTab('prayer')}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
            tab === 'prayer' ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
          }`}
        >
          چەوانیا نڤێژکرنێ ({PRAYER_STEPS.length} قۆناغ)
        </button>
        <button
          type="button"
          onClick={() => setTab('rakats')}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
            tab === 'rakats' ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
          }`}
        >
          رەکعەت · قنووت · سوجدەیا سەهوێ
        </button>
      </div>

      {tab === 'wudu' && (
        <div className="space-y-4">
          <div className="space-y-3">
            {WUDU_STEPS.map((step) => {
              const key = `wudu_${step.id}`;
              const isPlaying = playingKey === key;
              const done = Boolean(checkedWudu[step.id]);
              return (
                <div
                  key={step.id}
                  className={`emerald-card rounded-2xl p-4 sm:p-5 space-y-2.5 transition-colors ${
                    done ? 'border-emerald-400/50 bg-[#0d2418]/90' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCheckedWudu((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                      }
                      className="flex items-center gap-2 text-start cursor-pointer"
                    >
                      <span
                        className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                          done
                            ? 'bg-emerald-500 border-emerald-400 text-[#07140d]'
                            : 'border-[#c8a951]/45 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <h2 className="text-sm sm:text-base font-bold text-[#efd077]">
                        {step.titleKu}
                      </h2>
                    </button>

                    <div className="flex items-center gap-2">
                      {step.repeatNote && (
                        <span className="px-2.5 py-1 rounded-full bg-[#153122] border border-[#c8a951]/25 text-[11px] text-[#c8d4cc]">
                          {step.repeatNote}
                        </span>
                      )}
                      {step.audioUrl && (
                        <button
                          type="button"
                          onClick={() => toggleAudio(key, step.audioUrl)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                            isPlaying
                              ? 'gold-cta border-[#efd077]'
                              : 'bg-[#153122] border-[#c8a951]/30 text-[#efd077]'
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
                  </div>

                  <p className="text-xs sm:text-sm text-[#dce5df] leading-relaxed">
                    {step.descKu}
                  </p>

                  {step.arabic && (
                    <p
                      dir="rtl"
                      className="font-quran text-xl sm:text-2xl text-white bg-[#08150d] px-4 py-3 rounded-xl border border-[#c8a951]/20 leading-loose"
                    >
                      {step.arabic}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="emerald-card rounded-2xl p-5 border-amber-400/35 space-y-3">
            <h3 className="text-sm sm:text-base font-bold text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              <span>شکێنەرێن دەستنڤێژێ (نواقض الوضوء)</span>
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-[#dce5df]">
              {WUDU_NULLIFIERS.map((n, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-[#efd077] font-bold">•</span>
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === 'prayer' && (
        <div className="space-y-3">
          {PRAYER_STEPS.map((step) => {
            const key = `prayer_${step.id}`;
            const isPlaying = playingKey === key;
            return (
              <div key={step.id} className="emerald-card rounded-2xl p-4 sm:p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#efd077]">
                      {step.titleKu}
                    </h2>
                    <span className="text-[11px] text-[#9eb2a5]">{step.postureKu}</span>
                  </div>

                  {step.audioUrl && (
                    <button
                      type="button"
                      onClick={() => toggleAudio(key, step.audioUrl)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                        isPlaying
                          ? 'gold-cta border-[#efd077]'
                          : 'bg-[#153122] border-[#c8a951]/30 text-[#efd077]'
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
                  <p
                    dir="rtl"
                    className="font-quran text-xl sm:text-2xl text-white bg-[#08150d] px-4 py-3 rounded-xl border border-[#c8a951]/20 leading-loose"
                  >
                    {step.arabic}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'rakats' && (
        <div className="space-y-4">
          <div className="space-y-2.5">
            {PRAYER_RAKATS_TABLE.map((row) => (
              <div key={row.id} className="emerald-card rounded-2xl p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-[#efd077]">{row.nameKu}</h3>
                  <span className="text-[11px] text-[#9eb2a5]">{row.timeNoteKu}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="bg-[#09160e] px-3 py-2 rounded-xl border border-[#c8a951]/15">
                    <span className="text-[#9eb2a5]">سوننەتا بەری فەرزی: </span>
                    <span className="text-white font-semibold">{row.sunnahBefore}</span>
                  </div>
                  <div className="bg-[#143020] px-3 py-2 rounded-xl border border-[#efd077]/35">
                    <span className="text-[#efd077]">فەرز: </span>
                    <span className="text-white font-bold">{row.fard}</span>
                  </div>
                  <div className="bg-[#09160e] px-3 py-2 rounded-xl border border-[#c8a951]/15">
                    <span className="text-[#9eb2a5]">سوننەتا پشتی فەرزی: </span>
                    <span className="text-white font-semibold">{row.sunnahAfter}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="emerald-card rounded-2xl p-5 space-y-2.5">
              <h3 className="text-sm sm:text-base font-bold text-[#efd077]">
                دوعایا قنووتێ د نڤێژا وترێ دا
              </h3>
              <p className="text-xs text-[#dce5df] leading-relaxed">
                ل رەکعەتا دویماهیێ یا نڤێژا وترێ پشتی ڕابوون ژ ڕکوعێ (ل مەزهەبێ شافعی و حەنبەلی) یان بەری ڕکوعێ (ل حەنەفی) دەستان بلند دکەی و ئەڤێ دوعایێ دبێژی:
              </p>
              <p
                dir="rtl"
                className="font-quran text-lg text-white bg-[#08150d] p-3.5 rounded-xl border border-[#c8a951]/20 leading-loose"
              >
                اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ، وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ، وَبَارِكْ لِي فِيمَا أَعْطَيْتَ، وَقِنِي شَرَّ مَا قَضَيْتَ، إِنَّكَ تَقْضِي وَلَا يُقْضَىٰ عَلَيْكَ
              </p>
            </div>

            <div className="emerald-card rounded-2xl p-5 space-y-2.5">
              <h3 className="text-sm sm:text-base font-bold text-[#efd077]">
                چەوانیا سوجدەیا سەهوێ
              </h3>
              <ul className="space-y-2 text-xs text-[#dce5df] leading-relaxed">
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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-5">
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 rounded-full bg-[#153122] border border-[#c8a951]/30 text-[#efd077] flex items-center justify-center cursor-pointer"
              aria-label="زڤڕین"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-emerald-300" />
                <span>خشتەیێ عیبادەتێن ڕۆژانە</span>
              </h1>
              <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">
                چاڤدێریا نڤێژ، قورئان و زیکرێن خۆ بکە هەر ڕۆژ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#153122] border border-amber-400/35 text-xs font-bold text-amber-300">
              <Flame className="w-3.5 h-3.5" />
              <span>{streak} ڕۆژ بەردەوام</span>
            </span>
            <span className="px-3.5 py-1.5 rounded-full gold-cta text-xs font-bold tabular-nums">
              {percent}٪ ({checkedIds.length}/{IBADAH_HABIT_ITEMS.length})
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#c8d4cc]">
            <span>خاڵێن ئەڤرۆ: {totalPoints} ژ {maxPoints}</span>
            {checkedIds.length > 0 && (
              <button
                type="button"
                onClick={resetSelectedDay}
                className="inline-flex items-center gap-1 text-[#efd077] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>سفرکرنا وێ ڕۆژێ</span>
              </button>
            )}
          </div>
          <div className="h-2.5 rounded-full bg-[#08150d] overflow-hidden border border-[#c8a951]/25">
            <div
              className="h-full bg-gradient-to-l from-[#efd077] to-emerald-400 transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {/* Last 7 Days Quick Selector */}
        <div className="grid grid-cols-7 gap-1.5 pt-1">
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
                    : 'bg-[#08150d]/80 border-white/10 text-[#c8d4cc] hover:border-[#c8a951]/35'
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
            <div key={cat.id} className="emerald-card rounded-2xl p-4 sm:p-5 space-y-3">
              <h2 className="text-sm sm:text-base font-bold text-[#efd077]">{cat.title}</h2>
              <div className="space-y-2">
                {items.map((item) => {
                  const checked = checkedIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleHabit(item.id)}
                      className={`w-full text-start p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        checked
                          ? 'bg-[#123823] border-emerald-400/55 text-white'
                          : 'bg-[#08150d]/70 border-white/10 text-[#dce5df] hover:border-[#c8a951]/40'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-emerald-400 border-emerald-300 text-[#07140d]'
                              : 'border-[#c8a951]/45 text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                        <div>
                          <p className="text-xs sm:text-sm font-bold">{item.titleKu}</p>
                          <p className="text-[11px] text-[#9eb2a5]">{item.subtitleKu}</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#153122] border border-[#c8a951]/25 text-[11px] font-bold text-[#efd077] shrink-0">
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
  const [savedToast, setSavedToast] = useState(false);

  const updateSettings = (next: ReminderSettings) => {
    setSettings(next);
    saveReminderSettings(next);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1500);
  };

  const requestNotificationPermission = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const result = await Notification.requestPermission();
      setPerm(result);
      if (result === 'granted') {
        onTestReminder(
          'ئاگادارکەر چالاک بوو',
          'بۆ دەمێن بانگ، زیکرێن سپێدە و ئێڤاری و سورەتا الکهف ل ڕۆژا ئەینی دێ هێیە ئاگادارکرن.'
        );
      }
    } catch {
      // ignore iframe restrictions
    }
  };

  const prayers: Array<{ key: keyof ReminderSettings['prayerAlerts']; label: string }> = [
    { key: 'Fajr', label: 'سپێدە (الفجر)' },
    { key: 'Dhuhr', label: 'نیڤرۆ (الظهر)' },
    { key: 'Asr', label: 'ئێڤار (العصر)' },
    { key: 'Maghrib', label: 'مەغرەب (المغرب)' },
    { key: 'Isha', label: 'عیشا (العشاء)' },
  ];

  const adjustedTimings = useMemo(() => {
    if (!prayerData) return null;
    return applyPrayerOffsets(prayerData.timings, getPrayerOffsets());
  }, [prayerData]);

  const autoMorningAzkarTime = adjustedTimings ? shiftTimeHHMM(adjustedTimings.Fajr, 15) : null;
  const autoEveningAzkarTime = adjustedTimings ? shiftTimeHHMM(adjustedTimings.Asr, 15) : null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-5">
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-[#153122] border border-[#c8a951]/30 text-[#efd077] flex items-center justify-center cursor-pointer"
            aria-label="زڤڕین"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <BellRing className="w-5 h-5 text-[#efd077]" />
              <span>ئاگادارکەرێن بانگ و سوننەتان</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">
              ئاگادارکرن بۆ پێنج نڤێژان، زکرێ سپێدە و ئێڤاری، و سورەتا الکهف ل ئەینیان
            </p>
          </div>
        </div>

        {savedToast && (
          <span className="px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-xs font-bold text-emerald-300">
            ✓ هاتە هەلگرتن
          </span>
        )}
      </div>

      {/* Browser Permission Card */}
      <div className="emerald-card rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#efd077]" />
              <span>ڕەوشا ئاگادارکرنا مۆبایل و برۆزەری</span>
            </h2>
            <p className="text-xs text-[#9eb2a5]">
              {perm === 'granted'
                ? 'ڕێپێدانا ئاگادارکەرێ چالاکە؛ هەم دناڤ بەرنامەی دا و هەم وەک نۆتیفیکەیشن دێ هێت.'
                : perm === 'denied'
                ? 'ل برۆزەری هاتیە گرتن؛ بەلێ ئاگادارکرنا ناڤ بەرنامەی و دەنگێ بانگی هەر دێ کار کەن.'
                : 'دەستوورێ بدە دا ئاگادارکەرێن بانگ و زیکران ل دەمێ خۆ بگەهنە تە.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {perm !== 'granted' && perm !== 'unsupported' && (
              <button
                type="button"
                onClick={requestNotificationPermission}
                className="px-4 py-2 rounded-full gold-cta text-xs font-bold cursor-pointer"
              >
                ڕێپێدانێ بدە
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
              className="px-4 py-2 rounded-full bg-[#153122] border border-[#c8a951]/35 text-xs font-bold text-[#efd077] hover:border-[#efd077] cursor-pointer"
            >
              تاقیکرنا ئاگادارکەری
            </button>
          </div>
        </div>
      </div>

      {/* 5 Prayers Selection + Lead Time */}
      <div className="emerald-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-bold text-[#efd077]">
            ئاگادارکەرێ پێنج نڤێژان
          </h2>
          <div className="flex items-center gap-1.5 bg-[#09160e] p-1 rounded-full border border-[#c8a951]/25">
            {([0, 5, 10] as const).map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => updateSettings({ ...settings, prayerLeadMinutes: mins })}
                className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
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
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  enabled
                    ? 'bg-[#123823] border-emerald-400/50 text-white'
                    : 'bg-[#08150d]/80 border-white/10 text-[#9eb2a5]'
                }`}
              >
                <div className="text-start">
                  <p className="text-xs sm:text-sm font-bold">{p.label}</p>
                  {timeVal && (
                    <p className="text-[11px] text-[#efd077] font-mono-num" dir="ltr">
                      {timeVal}
                    </p>
                  )}
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-bold ${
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
      <div className="emerald-card rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-bold text-[#efd077] flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span>ئاگادارکەرێن زیکران و ڕۆژا ئەینی</span>
          </h2>

          <div className="flex items-center gap-1 bg-[#09160e] p-1 rounded-full border border-[#c8a951]/25">
            <button
              type="button"
              onClick={() => updateSettings({ ...settings, azkarScheduleMode: 'prayer' })}
              className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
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
              className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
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
          <div className="p-3.5 rounded-xl bg-[#08150d] border border-[#c8a951]/20 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm font-bold text-white">زکرێ سپێدەهیان</p>
              <p className="text-[11px] text-[#9eb2a5]">
                {settings.azkarScheduleMode === 'prayer'
                  ? `پشتی بانگێ سپێدێ (الفجر) ب ١٥ خۆلەکان${
                      autoMorningAzkarTime ? ` · ئەڤرۆ: ${autoMorningAzkarTime}` : ''
                    }`
                  : 'بیریانینا ڕۆژانە بۆ خواندنا زیکرێن سپێدێ'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {settings.azkarScheduleMode === 'prayer' ? (
                autoMorningAzkarTime && (
                  <span
                    className="px-2.5 py-1.5 rounded-lg bg-[#153122] border border-[#c8a951]/30 text-xs text-[#efd077] font-mono-num"
                    dir="ltr"
                  >
                    {autoMorningAzkarTime}
                  </span>
                )
              ) : (
                <input
                  type="time"
                  value={settings.morningAzkarTime}
                  onChange={(e) =>
                    updateSettings({ ...settings, morningAzkarTime: e.target.value })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-[#153122] border border-[#c8a951]/30 text-xs text-white font-mono-num"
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
                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  settings.morningAzkarEnabled ? 'gold-cta' : 'bg-white/10 text-[#c8d4cc]'
                }`}
              >
                {settings.morningAzkarEnabled ? 'چالاکە' : 'گرتی یە'}
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#08150d] border border-[#c8a951]/20 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm font-bold text-white">زکرێ ئێڤاران</p>
              <p className="text-[11px] text-[#9eb2a5]">
                {settings.azkarScheduleMode === 'prayer'
                  ? `پشتی بانگێ ئێڤاری (العصر) ب ١٥ خۆلەکان — بەری مەغرەب${
                      autoEveningAzkarTime ? ` · ئەڤرۆ: ${autoEveningAzkarTime}` : ''
                    }`
                  : 'بیریانینا ڕۆژانە بۆ زیکرێن ئێڤاری (بەری مەغرەب)'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {settings.azkarScheduleMode === 'prayer' ? (
                autoEveningAzkarTime && (
                  <span
                    className="px-2.5 py-1.5 rounded-lg bg-[#153122] border border-[#c8a951]/30 text-xs text-[#efd077] font-mono-num"
                    dir="ltr"
                  >
                    {autoEveningAzkarTime}
                  </span>
                )
              ) : (
                <input
                  type="time"
                  value={settings.eveningAzkarTime}
                  onChange={(e) =>
                    updateSettings({ ...settings, eveningAzkarTime: e.target.value })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-[#153122] border border-[#c8a951]/30 text-xs text-white font-mono-num"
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
                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  settings.eveningAzkarEnabled ? 'gold-cta' : 'bg-white/10 text-[#c8d4cc]'
                }`}
              >
                {settings.eveningAzkarEnabled ? 'چالاکە' : 'گرتی یە'}
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#08150d] border border-[#c8a951]/20 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm font-bold text-white">
                ڕۆژا ئەینی: سوورەتا الكهف و سڵاڤەت
              </p>
              <p className="text-[11px] text-[#9eb2a5]">هەر ڕۆژەکا ئەینیێ ل دەمێ هەلبژارتی</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={settings.fridayKahfTime}
                onChange={(e) =>
                  updateSettings({ ...settings, fridayKahfTime: e.target.value })
                }
                className="px-2.5 py-1.5 rounded-lg bg-[#153122] border border-[#c8a951]/30 text-xs text-white font-mono-num"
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
                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  settings.fridayKahfEnabled ? 'gold-cta' : 'bg-white/10 text-[#c8d4cc]'
                }`}
              >
                {settings.fridayKahfEnabled ? 'چالاکە' : 'گرتی یە'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ====================================
// #9: FIQH & SHARIA Q&A VIEW (Badini)
// ====================================
export const FiqhQAView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [category, setCategory] = useState<'all' | FiqhCategory>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(FIQH_QA_ITEMS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const cats: Array<{ id: 'all' | FiqhCategory; label: string }> = [
    { id: 'all', label: `هەمی (${FIQH_QA_ITEMS.length})` },
    { id: 'taharah', label: 'پاقژی و دەستنڤێژ' },
    { id: 'salah', label: 'نڤێژ' },
    { id: 'sawm', label: 'ڕۆژی' },
    { id: 'zakah', label: 'زەکات و خێر' },
    { id: 'aqidah', label: 'عەقیدە' },
    { id: 'muamalat', label: 'ژیان و مامەڵە' },
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FIQH_QA_ITEMS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.questionKu.toLowerCase().includes(q) ||
        item.answerKu.toLowerCase().includes(q) ||
        item.dalilKu.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-5">
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-[#153122] border border-[#c8a951]/30 text-[#efd077] flex items-center justify-center cursor-pointer"
            aria-label="زڤڕین"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-teal-300" />
              <span>پرسیار و بەرسڤێن فقهی و شەرعی</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">
              بەرسڤێن زانستی ب بادینی دگەل دەلیلێن قورئان و سوننەتێ
            </p>
          </div>
        </div>
      </div>

      {/* Search + Category Pills */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#efd077] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="لێگەڕیان د پرسیاران دا (وەک: دەستنڤێژ، سەفەر، ڕۆژی، زەکات...)"
            className="w-full ps-10 pe-4 py-3 rounded-2xl bg-[#09160e] border border-[#c8a951]/30 text-xs sm:text-sm text-white focus:outline-none focus:border-[#efd077]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {cats.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                category === c.id
                  ? 'gold-cta'
                  : 'bg-[#09160e] border border-[#c8a951]/25 text-[#c8d4cc] hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="emerald-card rounded-2xl p-8 text-center text-sm text-[#9eb2a5]">
            چ پرسیارەک ب ڤێ پەیڤێ نەهاتە دیتن.
          </div>
        ) : (
          filtered.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="emerald-card rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full text-start p-4 sm:p-5 flex items-start justify-between gap-3 cursor-pointer hover:bg-white/5"
                >
                  <div className="space-y-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#153122] border border-[#c8a951]/25 text-[10px] font-bold text-[#efd077]">
                      {item.categoryKu}
                    </span>
                    <h2 className="text-sm sm:text-base font-bold text-white leading-relaxed">
                      {item.questionKu}
                    </h2>
                  </div>
                  <span className="text-[#efd077] mt-1 shrink-0">
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-[#c8a951]/15 space-y-3 bg-[#08150d]/50">
                    <p className="text-xs sm:text-sm text-[#e4ebe6] leading-relaxed">
                      {item.answerKu}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0d2217] px-3.5 py-2.5 rounded-xl border border-[#c8a951]/20">
                      <p className="text-[11px] sm:text-xs text-[#efd077]">
                        ✦ دەلیل: {item.dalilKu}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            `${item.questionKu}\n\n${item.answerKu}\n(${item.dalilKu})`
                          );
                          setCopiedId(item.id);
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#153122] border border-[#c8a951]/30 text-[11px] text-[#efd077] cursor-pointer"
                      >
                        {copiedId === item.id ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedId === item.id ? 'کۆپی بوو' : 'کۆپی'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

// ==============================================
// #12: ADULT & YOUTH ISLAMIC KNOWLEDGE QUIZ VIEW
// ==============================================
export const AdultQuizView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [catFilter, setCatFilter] = useState<'all' | QuizCategory>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | QuizDifficulty>('all');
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

  const pool: AdultQuizQuestion[] = useMemo(() => {
    return ADULT_QUIZ_QUESTIONS.filter((q) => {
      if (catFilter !== 'all' && q.category !== catFilter) return false;
      if (diffFilter !== 'all' && q.difficulty !== diffFilter) return false;
      return true;
    });
  }, [catFilter, diffFilter]);

  const current = pool[index];

  const restartRound = (nextCat = catFilter, nextDiff = diffFilter) => {
    setCatFilter(nextCat);
    setDiffFilter(nextDiff);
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
    seerah: 'سیرەت و مێژوو',
    aqidah: 'عەقیدە و فەرموودە',
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-5">
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-[#153122] border border-[#c8a951]/30 text-[#efd077] flex items-center justify-center cursor-pointer"
            aria-label="زڤڕین"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-300" />
              <span>پێشبرکی و تاقیکرنا ئایینی</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">
              تاقیکرنا زانینا ئایینی بۆ گەنجان و مەزنان ب شرۆڤەکرنا بادینی
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-full bg-[#153122] border border-[#c8a951]/30 text-[#efd077] font-bold">
            باشترین ئەنجام: {stats.bestPct}٪
          </span>
          <span className="px-3 py-1.5 rounded-full gold-cta font-bold tabular-nums">
            ڕاست: {stats.totalCorrect} / {stats.totalAnswered}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="emerald-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'quran', 'fiqh', 'seerah', 'aqidah'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => restartRound(c, diffFilter)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                catFilter === c
                  ? 'gold-cta'
                  : 'bg-[#09160e] border border-[#c8a951]/25 text-[#c8d4cc]'
              }`}
            >
              {catLabels[c]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#c8a951]/15">
          {(['all', 'easy', 'medium', 'hard'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => restartRound(catFilter, d)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                diffFilter === d
                  ? 'bg-emerald-500 text-[#07140d]'
                  : 'bg-[#09160e] border border-white/10 text-[#9eb2a5]'
              }`}
            >
              {diffLabels[d]}
            </button>
          ))}
        </div>
      </div>

      {/* Question Card or End Summary */}
      {pool.length === 0 ? (
        <div className="emerald-card rounded-2xl p-8 text-center text-sm text-[#9eb2a5]">
          چ پرسیارەک بۆ ڤی ئاست و بەشی ب پێکڤە نینن؛ فلتەرەکا دی هەلبژێرە.
        </div>
      ) : roundDone ? (
        <div className="emerald-card-featured rounded-3xl p-6 sm:p-8 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full gold-cta flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-[#1c1405]" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">تە تاقیکرن تەمام کر!</h2>
          <p className="text-base text-[#efd077] font-bold tabular-nums">
            ئەنجام: {score} ژ {pool.length} ({Math.round((score / pool.length) * 100)}٪)
          </p>
          <button
            type="button"
            onClick={() => restartRound()}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full gold-cta text-sm font-bold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>دووبارە دەستپێبکە</span>
          </button>
        </div>
      ) : (
        current && (
          <div className="emerald-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#efd077] font-bold">
                پرسیار {index + 1} ژ {pool.length}
              </span>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#153122] border border-[#c8a951]/25 text-[#c8d4cc]">
                  {catLabels[current.category]} · {diffLabels[current.difficulty]}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#153122] border border-emerald-400/35 text-emerald-300 font-bold tabular-nums">
                  خاڵ: {score}
                </span>
              </div>
            </div>

            <h2 className="text-base sm:text-lg font-bold text-white leading-relaxed">
              {current.questionKu}
            </h2>

            <div className="space-y-2.5">
              {current.optionsKu.map((opt, idx) => {
                const isSelected = selectedOpt === idx;
                const isCorrect = idx === current.correctIndex;
                let cls =
                  'bg-[#08150d]/85 border-white/15 text-[#e8efe9] hover:border-[#c8a951]/50';
                if (selectedOpt !== null) {
                  if (isCorrect) {
                    cls = 'bg-[#123d25] border-emerald-400 text-white font-bold';
                  } else if (isSelected) {
                    cls = 'bg-rose-950/60 border-rose-400 text-rose-100';
                  } else {
                    cls = 'bg-[#08150d]/50 border-white/5 text-[#7f9387]';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={selectedOpt !== null}
                    onClick={() => handleChoose(idx)}
                    className={`w-full text-start p-3.5 sm:p-4 rounded-xl border text-xs sm:text-sm transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${cls}`}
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
              <div className="space-y-3 pt-2 border-t border-[#c8a951]/20">
                <p className="text-xs sm:text-sm text-[#dce5df] bg-[#09160e] p-3.5 rounded-xl border border-[#c8a951]/25 leading-relaxed">
                  <span className="text-[#efd077] font-bold">✦ شرۆڤە: </span>
                  {current.explanationKu}
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full gold-cta text-xs sm:text-sm font-bold cursor-pointer"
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
