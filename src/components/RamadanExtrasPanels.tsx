import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  HandCoins,
  Heart,
  Lightbulb,
  MoonStar,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  AUTHENTIC_FASTING_RULINGS,
  AUTHENTIC_FASTING_SUNNAHS,
  AUTHENTIC_ITIKAF_GUIDE,
  FitrPrefs,
  FIVE_PRAYER_SLOTS,
  QADR_DEEDS,
  RAMADAN_DUAS,
  RamadanGuideItem,
  WORSHIP_DEEDS,
  YearPrayerKhatmaStore,
  YearQadrStore,
  YearWorshipStore,
  countDayDeeds,
  getDayPrayerPagePlan,
  loadFitrPrefs,
  loadFivePrayerKhatma,
  loadQadrStore,
  loadWorshipStore,
  saveFitrPrefs,
  saveQadrNight,
  toggleFivePrayerSlot,
  toggleWorshipDeed,
} from '../services/ramadanStore';

// ==========================================
// 1. Daily Ramadan Worship Tracker Panel
// ==========================================
export const RamadanWorshipTrackerPanel: React.FC<{
  hijriYear: number;
  currentDay: number;
  monthLength?: number;
}> = ({ hijriYear, currentDay, monthLength = 30 }) => {
  const [selectedDay, setSelectedDay] = useState<number>(() =>
    Math.min(monthLength, Math.max(1, currentDay || 1))
  );
  const [store, setStore] = useState<YearWorshipStore>(() => loadWorshipStore(hijriYear));

  useEffect(() => {
    setSelectedDay(Math.min(monthLength, Math.max(1, currentDay || 1)));
  }, [currentDay, monthLength]);

  useEffect(() => {
    setStore(loadWorshipStore(hijriYear));
  }, [hijriYear]);

  const dayMap = store[String(selectedDay)] ?? {};
  const todayDone = countDayDeeds(dayMap);
  const todayPct = Math.round((todayDone / WORSHIP_DEEDS.length) * 100);

  const monthSummary = useMemo(() => {
    let totalDone = 0;
    const totalPossible = monthLength * WORSHIP_DEEDS.length;
    for (let d = 1; d <= monthLength; d++) {
      totalDone += countDayDeeds(store[String(d)]);
    }
    return {
      totalDone,
      pct: totalPossible > 0 ? Math.round((totalDone / totalPossible) * 100) : 0,
    };
  }, [store, monthLength]);

  const handleToggle = (key: (typeof WORSHIP_DEEDS)[number]['key']) => {
    setStore(toggleWorshipDeed(hijriYear, selectedDay, key));
  };

  return (
    <div className="space-y-3.5" dir="rtl">
      {/* Day Selector + Today Progress */}
      <div className="rounded-2xl border border-[#c8a951]/30 bg-[#041812] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
              aria-label="ڕۆژا بەری"
              className="w-8 h-8 rounded-lg border border-[#c8a951]/30 bg-[#071f18] flex items-center justify-center text-[#fae39c] hover:border-[#fae39c]/65 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="text-center">
              <div className="text-xs font-bold text-[#fae39c]">
                ڕۆژا {selectedDay} ژ ڕەمەزانێ
              </div>
              <div className="text-[10.5px] text-[#c8d4cc] tabular-nums">
                {todayDone} ژ {WORSHIP_DEEDS.length} عیبادەت تەمام بوون
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDay((d) => Math.min(monthLength, d + 1))}
              aria-label="ڕۆژا پاشتر"
              className="w-8 h-8 rounded-lg border border-[#c8a951]/30 bg-[#071f18] flex items-center justify-center text-[#fae39c] hover:border-[#fae39c]/65 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
          <span className="font-mono-num tabular-nums text-sm font-bold text-[#fff8dc]">
            {todayPct}%
          </span>
        </div>

        {/* Jeweled Emerald-Gold Progress Bar */}
        <div className="h-2 rounded-full bg-[#020a07] border border-[#c8a951]/25 overflow-hidden p-[1px]">
          <div
            className="h-full rounded-full bg-gradient-to-l from-[#fff7d6] via-[#e5b95b] to-[#148658] transition-[width] duration-300"
            style={{ width: `${todayPct}%` }}
          />
        </div>

        {/* 7 Daily Worship Checkboxes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
          {WORSHIP_DEEDS.map((deed) => {
            const done = Boolean(dayMap[deed.key]);
            return (
              <button
                key={deed.key}
                type="button"
                onClick={() => handleToggle(deed.key)}
                className={`min-h-[42px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-semibold transition-all cursor-pointer active:scale-[0.98] ${
                  done
                    ? 'bg-gradient-to-l from-[#144a37] to-[#0a2a1f] border-[#fae39c]/60 text-[#fff8dc]'
                    : 'bg-[#071f18]/80 border-[#c8a951]/20 text-[#d8e3dc] hover:border-[#c8a951]/50'
                }`}
              >
                <span>{deed.label}</span>
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                    done
                      ? 'bg-[#fae39c] text-[#051a14]'
                      : 'border border-[#c8a951]/40 bg-[#020c09]'
                  }`}
                >
                  {done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 30-Day Mini Heatmap */}
      <div className="rounded-2xl border border-[#c8a951]/22 bg-[#04140f] p-3 space-y-2">
        <div className="flex items-center justify-between text-[11px] text-[#c8d4cc]">
          <span>پێشکەفتنا هەیڤێ ({monthLength} ڕۆژ)</span>
          <span className="font-mono-num tabular-nums font-bold text-[#fae39c]">
            {monthSummary.pct}%
          </span>
        </div>
        <div className="grid grid-cols-10 gap-1">
          {Array.from({ length: monthLength }).map((_, idx) => {
            const d = idx + 1;
            const c = countDayDeeds(store[String(d)]);
            const isSel = d === selectedDay;
            const bgClass =
              c === 0
                ? 'bg-[#071d16] text-[#9eb3a6]/75'
                : c < 4
                ? 'bg-[#104e38] text-[#e8f5ef]'
                : c < 7
                ? 'bg-[#1b7a57] text-[#fff8dc]'
                : 'bg-gradient-to-br from-[#fae39c] to-[#c89634] text-[#071c15] font-bold';
            return (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDay(d)}
                className={`h-7 rounded-md text-[10px] font-mono-num tabular-nums transition-transform cursor-pointer ${bgClass} ${
                  isSel ? 'ring-1.5 ring-[#fff7d6] scale-105' : ''
                }`}
              >
                {d}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 2. Last 10 Nights & Laylat al-Qadr Hub
// ==========================================
const ODD_NIGHTS = new Set([21, 23, 25, 27, 29]);

export const LaylatAlQadrPanel: React.FC<{
  hijriYear: number;
  currentDay: number;
}> = ({ hijriYear, currentDay }) => {
  const defaultNight = currentDay >= 20 && currentDay <= 30 ? currentDay : 21;
  const [sectionTab, setSectionTab] = useState<'qadr' | 'itikaf'>('qadr');
  const [selectedNight, setSelectedNight] = useState<number>(defaultNight);
  const [store, setStore] = useState<YearQadrStore>(() => loadQadrStore(hijriYear));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (currentDay >= 20 && currentDay <= 30) {
      setSelectedNight(currentDay);
    }
  }, [currentDay]);

  useEffect(() => {
    setStore(loadQadrStore(hijriYear));
  }, [hijriYear]);

  const nightState = store[String(selectedNight)] ?? { tasbih: 0, deeds: {} };
  const isOdd = ODD_NIGHTS.has(selectedNight);

  const handleCopyQadrDua = () => {
    const text = `${RAMADAN_DUAS.qadrAr}\n${RAMADAN_DUAS.qadrKu}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => null);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleIncrementTasbih = () => {
    setStore(saveQadrNight(hijriYear, selectedNight, (prev) => ({ ...prev, tasbih: prev.tasbih + 1 })));
  };

  const handleResetTasbih = () => {
    setStore(saveQadrNight(hijriYear, selectedNight, (prev) => ({ ...prev, tasbih: 0 })));
  };

  const handleToggleDeed = (deed: (typeof QADR_DEEDS)[number]['key']) => {
    setStore(
      saveQadrNight(hijriYear, selectedNight, (prev) => ({
        ...prev,
        deeds: { ...prev.deeds, [deed]: !prev.deeds[deed] },
      }))
    );
  };

  return (
    <div className="space-y-4" dir="rtl">
      {/* 2-Tab Switcher: Laylat al-Qadr vs I'tikaf Guide */}
      <div className="flex items-center gap-1 p-1 rounded-2xl border border-[#c8a951]/28 bg-[#04110e]">
        {(
          [
            { id: 'qadr', label: 'شەڤا قەدری و تەسبیح' },
            { id: 'itikaf', label: 'ڕێبەرێ ئعتیکافێ' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSectionTab(tab.id)}
            className={`flex-1 min-h-[44px] px-3 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              sectionTab === tab.id ? 'gold-cta' : 'text-[#d2dfd6] hover:bg-[#0b231c]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {sectionTab === 'qadr' ? (
        <div className="space-y-3.5">
          {/* Night Selector (20..29 with Odd Nights Glowing Gold) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#d2dfd6]">
              <span className="font-semibold text-[#fae39c]">دەهـ شەڤێن دووماهیێ (شەڤێن تاک ب زێڕین دیارن)</span>
              {isOdd && <span className="text-[#ffe89a] font-bold">★ شەڤا تاک</span>}
            </div>
        <div className="grid grid-cols-5 gap-1.5">
          {[21, 22, 23, 24, 25, 26, 27, 28, 29, 30].map((night) => {
            const odd = ODD_NIGHTS.has(night);
            const active = selectedNight === night;
            return (
              <button
                key={night}
                type="button"
                onClick={() => setSelectedNight(night)}
                className={`min-h-[38px] rounded-xl text-xs font-mono-num tabular-nums font-bold border transition-all cursor-pointer ${
                  active
                    ? 'gold-cta border-[#fff3c4]'
                    : odd
                    ? 'bg-[#123326] border-[#fae39c]/55 text-[#fae39c] hover:border-[#fff3c4]'
                    : 'bg-[#041611] border-[#c8a951]/20 text-[#b7cbc0] hover:border-[#c8a951]/45'
                }`}
              >
                شەڤا {night}
              </button>
            );
          })}
        </div>
      </div>

      {/* Authentic Laylat al-Qadr Dua */}
      <div
        className={`rounded-2xl border p-4 space-y-2.5 ${
          isOdd
            ? 'border-[#fae39c]/55 bg-gradient-to-br from-[#0c2d21] via-[#061c15] to-[#04120e]'
            : 'border-[#c8a951]/30 bg-[#041812]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#fae39c]">
            <MoonStar className="w-4 h-4" />
            <span>دوعایا شەڤا قەدری</span>
          </span>
          <button
            type="button"
            onClick={handleCopyQadrDua}
            className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#c8a951]/30 bg-[#020c09] text-[11px] text-[#e8e4d8] hover:border-[#fae39c]/60 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#fae39c]" />
                <span>هاتە کۆپیکرن</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>کۆپیکرن</span>
              </>
            )}
          </button>
        </div>
        <p className="font-amiri text-xl sm:text-2xl leading-loose text-center text-[#fff8dc]">
          {RAMADAN_DUAS.qadrAr}
        </p>
        <p className="text-xs text-center text-[#d2dfd6] leading-relaxed">
          {RAMADAN_DUAS.qadrKu}
        </p>
      </div>

      {/* Gentle Night Tasbih + Deeds Checklist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[#c8a951]/30 bg-[#041812] p-3.5 flex flex-col items-center justify-center gap-2 text-center">
          <span className="text-[11px] text-[#c8d4cc]">
            تەسبیحا دوعایا شەڤا {selectedNight}
          </span>
          <button
            type="button"
            onClick={handleIncrementTasbih}
            className="w-24 h-24 rounded-full border-2 border-[#fae39c]/65 bg-gradient-to-b from-[#0d3527] to-[#041711] shadow-[0_0_24px_rgba(250,224,136,0.2)] flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-transform"
          >
            <span className="font-mono-num tabular-nums text-2xl font-bold text-[#fff8dc]">
              {nightState.tasbih}
            </span>
            <span className="text-[10px] text-[#fae39c]">کلیک بکە</span>
          </button>
          <button
            type="button"
            onClick={handleResetTasbih}
            className="inline-flex items-center gap-1 text-[10.5px] text-[#b7cbc0] hover:text-[#fae39c] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>سفرکرن</span>
          </button>
        </div>

        <div className="rounded-2xl border border-[#c8a951]/30 bg-[#041812] p-3 space-y-1.5">
          <div className="text-[11px] font-bold text-[#fae39c] pb-1">
            کارێن ئیحیاکرنا شەڤا {selectedNight}
          </div>
          {QADR_DEEDS.map((deed) => {
            const done = Boolean(nightState.deeds[deed.key]);
            return (
              <button
                key={deed.key}
                type="button"
                onClick={() => handleToggleDeed(deed.key)}
                className={`w-full min-h-[34px] px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11.5px] transition-colors cursor-pointer ${
                  done
                    ? 'bg-[#103b2c] border-[#fae39c]/55 text-[#fff8dc]'
                    : 'bg-[#071f18]/70 border-[#c8a951]/18 text-[#d2dfd6] hover:border-[#c8a951]/45'
                }`}
              >
                <span>{deed.label}</span>
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                    done ? 'bg-[#fae39c] text-[#051a14]' : 'border border-[#c8a951]/40'
                  }`}
                >
                  {done && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
        </div>
      ) : (
        <RamadanAuthenticGuideList
          title="الاعتكاف في العشر الأواخر · ڕێبەرێ ئعتیکافێ"
          subtitle="پوختەیەک ل سەر ئاداب، مەرج و حوکمێن ئعتیکافێ د دەهـ شەڤێن دووماهیێ دا ب ژێدەرێن ڕەسەن"
          items={AUTHENTIC_ITIKAF_GUIDE}
        />
      )}
    </div>
  );
};

// ==========================================
// 3. Zakat al-Fitr & Fidya Calculator Card
// ==========================================
export const RamadanFitrCalculatorCard: React.FC = () => {
  const [prefs, setPrefs] = useState<FitrPrefs>(() => loadFitrPrefs());

  const update = (patch: Partial<FitrPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveFitrPrefs(next);
      return next;
    });
  };

  const result = useMemo(() => {
    if (prefs.mode === 'fitr') {
      if (prefs.method === 'food') {
        const kg = prefs.peopleCount * 2.5;
        return {
          label: 'کۆیێ گشتی یێ خوارنێ (برنج / گەنم)',
          value: `${kg.toLocaleString(undefined, { maximumFractionDigits: 1 })} کغم`,
          note: 'نێزیکی ٢.٥ کغم بۆ هەر ئەندامەکێ خێزانێ ل دویڤ ساعێ نەبەوی.',
        };
      }
      const unit = prefs.currency === 'IQD' ? prefs.amountPerPersonIQD : prefs.amountPerPersonUSD;
      const total = Math.max(0, prefs.peopleCount) * Math.max(0, unit);
      return {
        label: 'کۆیێ گشتی یێ زەکاتا فترێ',
        value: `${total.toLocaleString()} ${prefs.currency === 'IQD' ? 'دینار' : '$'}`,
        note: 'بۆ هەر کەسەکێ د ناڤ خێزانێ دا دڤێت بەری نڤێژا جەژنێ بهێتە دان.',
      };
    }
    const unit = prefs.currency === 'IQD' ? prefs.fidyaPerDayIQD : prefs.fidyaPerDayUSD;
    const total = Math.max(0, prefs.fidyaDays) * Math.max(0, unit);
    return {
      label: 'کۆیێ گشتی یێ فدییا ڕۆژیێ',
      value: `${total.toLocaleString()} ${prefs.currency === 'IQD' ? 'دینار' : '$'}`,
      note: 'بۆ هەر ڕۆژەکێ ژ ڕۆژێن نەشیایی بگری تێرکرنا هەژارەکێ واجب دبیت.',
    };
  }, [prefs]);

  return (
    <div
      dir="rtl"
      className="rounded-3xl border border-[#c8a951]/35 bg-gradient-to-br from-[#062018] via-[#041611] to-[#020b08] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-xl border border-[#fae39c]/35 bg-[#0b2a1f] flex items-center justify-center text-[#fae39c] shrink-0">
            <HandCoins className="w-5 h-5" />
          </span>
          <div>
            <h3 className="font-amiri text-xl font-bold text-[#fae39c]">
              زەکاتا فترێ و فدییا ڕۆژیێ
            </h3>
            <p className="text-[11.5px] text-[#c8d4cc]">
              حیسابکرن ب پارەی (دینار / دۆلار) یان ب کێشا خوارنێ
            </p>
          </div>
        </div>

        <div className="inline-flex gap-1 p-1 rounded-xl bg-[#020b08] border border-[#c8a951]/25">
          <button
            type="button"
            onClick={() => update({ mode: 'fitr' })}
            className={`px-3 min-h-[34px] rounded-lg text-xs font-bold cursor-pointer ${
              prefs.mode === 'fitr' ? 'gold-cta' : 'text-[#c8d4cc]'
            }`}
          >
            زەکاتا فترێ
          </button>
          <button
            type="button"
            onClick={() => update({ mode: 'fidya' })}
            className={`px-3 min-h-[34px] rounded-lg text-xs font-bold cursor-pointer ${
              prefs.mode === 'fidya' ? 'gold-cta' : 'text-[#c8d4cc]'
            }`}
          >
            فدیە
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {prefs.mode === 'fitr' ? (
          <>
            <label className="block space-y-1 text-xs text-[#d2dfd6]">
              <span>ژمارا ئەندامێن خێزانێ</span>
              <input
                type="number"
                min={1}
                value={prefs.peopleCount}
                onChange={(e) => update({ peopleCount: Math.max(1, Number(e.target.value) || 1) })}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#020c09] border border-[#c8a951]/30 text-[#fff8dc] font-mono-num tabular-nums focus:outline-none focus:border-[#fae39c]"
              />
            </label>
            <div className="space-y-1 text-xs text-[#d2dfd6]">
              <span>شێوازێ دەرکرنێ</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => update({ method: 'money' })}
                  className={`min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer ${
                    prefs.method === 'money'
                      ? 'bg-[#123d2d] border-[#fae39c]/65 text-[#fff8dc]'
                      : 'bg-[#020c09] border-[#c8a951]/25 text-[#c8d4cc]'
                  }`}
                >
                  پارە
                </button>
                <button
                  type="button"
                  onClick={() => update({ method: 'food' })}
                  className={`min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer ${
                    prefs.method === 'food'
                      ? 'bg-[#123d2d] border-[#fae39c]/65 text-[#fff8dc]'
                      : 'bg-[#020c09] border-[#c8a951]/25 text-[#c8d4cc]'
                  }`}
                >
                  خوارن (٢.٥ کغم)
                </button>
              </div>
            </div>
          </>
        ) : (
          <label className="block space-y-1 text-xs text-[#d2dfd6]">
            <span>ژمارا ڕۆژێن فدیێ</span>
            <input
              type="number"
              min={1}
              max={30}
              value={prefs.fidyaDays}
              onChange={(e) =>
                update({ fidyaDays: Math.min(30, Math.max(1, Number(e.target.value) || 1)) })
              }
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#020c09] border border-[#c8a951]/30 text-[#fff8dc] font-mono-num tabular-nums focus:outline-none focus:border-[#fae39c]"
            />
          </label>
        )}

        {(prefs.mode === 'fidya' || prefs.method === 'money') && (
          <>
            <div className="space-y-1 text-xs text-[#d2dfd6]">
              <span>جۆرێ دراڤی</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['IQD', 'USD'] as const).map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => update({ currency: cur })}
                    className={`min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer ${
                      prefs.currency === cur
                        ? 'bg-[#123d2d] border-[#fae39c]/65 text-[#fff8dc]'
                        : 'bg-[#020c09] border-[#c8a951]/25 text-[#c8d4cc]'
                    }`}
                  >
                    {cur === 'IQD' ? 'دینار' : 'دۆلار ($)'}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1 text-xs text-[#d2dfd6]">
              <span>
                {prefs.mode === 'fitr' ? 'بهایا هەر کەسەکێ' : 'بهایا تێرکرنا هەژارەکێ'} (
                {prefs.currency === 'IQD' ? 'دینار' : '$'})
              </span>
              <input
                type="number"
                min={0}
                value={
                  prefs.mode === 'fitr'
                    ? prefs.currency === 'IQD'
                      ? prefs.amountPerPersonIQD
                      : prefs.amountPerPersonUSD
                    : prefs.currency === 'IQD'
                    ? prefs.fidyaPerDayIQD
                    : prefs.fidyaPerDayUSD
                }
                onChange={(e) => {
                  const v = Math.max(0, Number(e.target.value) || 0);
                  if (prefs.mode === 'fitr') {
                    update(prefs.currency === 'IQD' ? { amountPerPersonIQD: v } : { amountPerPersonUSD: v });
                  } else {
                    update(prefs.currency === 'IQD' ? { fidyaPerDayIQD: v } : { fidyaPerDayUSD: v });
                  }
                }}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#020c09] border border-[#c8a951]/30 text-[#fff8dc] font-mono-num tabular-nums focus:outline-none focus:border-[#fae39c]"
              />
            </label>
          </>
        )}
      </div>

      {/* Grand Total Readout */}
      <div className="rounded-2xl border border-[#fae39c]/45 bg-[#0a261c] p-4 text-center space-y-1">
        <div className="text-xs text-[#d2dfd6]">{result.label}</div>
        <div className="font-mono-num tabular-nums text-2xl sm:text-3xl font-bold text-[#fae39c]">
          {result.value}
        </div>
        <p className="text-[11px] text-[#c8d4cc] leading-relaxed">{result.note}</p>
      </div>
    </div>
  );
};

// ==========================================
// 4. 5-Prayer Ramadan Khatma Card (4 pages/prayer)
// ==========================================
export const RamadanFivePrayerKhatmaCard: React.FC<{
  hijriYear: number;
  currentDay: number;
  onOpenMushafPage?: (page: number) => void;
}> = ({ hijriYear, currentDay, onOpenMushafPage }) => {
  const [selectedDay, setSelectedDay] = useState<number>(() =>
    Math.min(30, Math.max(1, currentDay || 1))
  );
  const [store, setStore] = useState<YearPrayerKhatmaStore>(() => loadFivePrayerKhatma(hijriYear));

  useEffect(() => {
    setSelectedDay(Math.min(30, Math.max(1, currentDay || 1)));
  }, [currentDay]);

  useEffect(() => {
    setStore(loadFivePrayerKhatma(hijriYear));
  }, [hijriYear]);

  const plan = useMemo(() => getDayPrayerPagePlan(selectedDay), [selectedDay]);
  const dayMap = store[String(selectedDay)] ?? {};

  const totalCompletedSlots = useMemo(() => {
    let count = 0;
    for (let d = 1; d <= 30; d++) {
      const m = store[String(d)];
      if (!m) continue;
      for (const s of FIVE_PRAYER_SLOTS) {
        if (m[s.key]) count++;
      }
    }
    return count;
  }, [store]);

  const overallPct = Math.round((totalCompletedSlots / (30 * 5)) * 100);

  return (
    <section
      dir="rtl"
      className="rounded-3xl border border-[#c8a951]/35 bg-gradient-to-br from-[#062018] via-[#041611] to-[#020b08] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#fae39c]">
            خەتما ڕەمەزانێ ل سەر ٥ نڤێژان
          </h2>
          <p className="text-xs text-[#c8d4cc]">
            هەر نڤێژەکێ نزیکی ٤ پەڕان · ب تەمامی ٦٠٤ پەڕە د ٣٠ ڕۆژان دا
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-xl bg-[#0b2a1f] border border-[#fae39c]/35 font-mono-num tabular-nums text-xs font-bold text-[#fae39c]">
          {overallPct}% · {totalCompletedSlots}/150
        </span>
      </div>

      {/* Day Switcher */}
      <div className="flex items-center justify-between gap-2 bg-[#020b08] border border-[#c8a951]/22 rounded-xl px-2.5 py-2">
        <button
          type="button"
          onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
          className="w-8 h-8 rounded-lg border border-[#c8a951]/28 flex items-center justify-center text-[#fae39c] cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <span className="text-xs font-bold text-[#fff8dc]">
          ڕۆژا {selectedDay} ژ ٣٠ یا ڕەمەزانێ
        </span>
        <button
          type="button"
          onClick={() => setSelectedDay((d) => Math.min(30, d + 1))}
          className="w-8 h-8 rounded-lg border border-[#c8a951]/28 flex items-center justify-center text-[#fae39c] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* 5 Prayer Slots */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
        {plan.map((item) => {
          const done = Boolean(dayMap[item.slot]);
          return (
            <div
              key={item.slot}
              className={`rounded-2xl border p-3 flex sm:flex-col items-center justify-between sm:justify-center gap-2 text-center transition-colors ${
                done
                  ? 'bg-[#103b2c] border-[#fae39c]/60 text-[#fff8dc]'
                  : 'bg-[#041812] border-[#c8a951]/22 text-[#d2dfd6]'
              }`}
            >
              <div className="text-right sm:text-center">
                <div className="text-xs font-bold text-[#fae39c]">{item.label}</div>
                <div className="text-[11px] font-mono-num tabular-nums text-[#c8d4cc]">
                  پەڕە {item.startPage}–{item.endPage}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {onOpenMushafPage && (
                  <button
                    type="button"
                    onClick={() => onOpenMushafPage(item.startPage)}
                    aria-label={`ڤەکرنا پەڕە ${item.startPage}`}
                    className="h-8 px-2.5 rounded-lg bg-[#020c09] border border-[#c8a951]/30 text-[10.5px] font-semibold text-[#fae39c] inline-flex items-center gap-1 cursor-pointer hover:border-[#fae39c]"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>بخوینە</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStore(toggleFivePrayerSlot(hijriYear, selectedDay, item.slot))}
                  aria-label={`تەمامکرنا ${item.label}`}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center border cursor-pointer ${
                    done
                      ? 'bg-[#fae39c] border-[#fff3c4] text-[#051a14]'
                      : 'bg-[#020c09] border-[#c8a951]/35 text-[#fae39c]'
                  }`}
                >
                  {done && <Check className="w-4 h-4 stroke-[3]" />}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

// ==========================================
// 5. Kids Islamic Learning & Good Manners Academy
// ==========================================
type KidsTabId = 'manners' | 'knowledge' | 'duas' | 'sunnah' | 'facts';

const KIDS_ADVICE_AND_MANNERS: Array<{
  id: string;
  title: string;
  tip: string;
  action: string;
}> = [
  {
    id: 'm-truth',
    title: 'ڕاستگۆیی',
    tip: 'هەردەم ڕاستییێ بێژە، چۆنکی خودایێ مەزن ژ مرۆڤێ ڕاستگۆ حەز دکەت و پێغەمبەرێ مە ﷺ ناڤێ وی «الصادق الأمین» بوو.',
    action: 'ئەڤرۆ خۆ ئەگەر تە شاشیەک کر، ب بوێری ڕاستییێ بێژە.',
  },
  {
    id: 'm-parents',
    title: 'ڕێزگرتنا دایک و بابان',
    tip: 'ب نەرمی و دەنگەکێ نزم دگەل دایک و بابان باخڤە و نەبێژە «ئۆف»؛ دوعا بکە کو خودێ وان بپارێزیت.',
    action: 'ئەڤرۆ ب دلخۆشی د هەمی کارێن مالێ دا هاریکارییا وان بکە.',
  },
  {
    id: 'm-kindness',
    title: 'دڵۆڤانی و ڕەحم',
    tip: 'دگەل خویشکان، برایان، هەڤالان و گیانەوەران ژی یێ نەرم و دڵۆڤان بە. خودێ ڕەحمێ ب وان دبەت یێن ڕەحمێ دکەن.',
    action: 'ئەڤرۆ پێکەنینەکێ و پەیڤەکا شیرین بدە کەسەکێ نێزیکی خۆ.',
  },
  {
    id: 'm-salam',
    title: 'سلاڤکرنا ب «السلام علیکم»',
    tip: 'هەر دەمێ تو دچییە د مالێ دا یان خەلکەکی دبینی، ب ڕوویەکێ خۆش سلاڤێ بکە؛ ئەڤە خێر و ئاشتیێ زێدە دکەت.',
    action: 'ئەڤرۆ تو یەکەم کەس بە کو «السلام علیکم» بێژی.',
  },
  {
    id: 'm-share',
    title: 'بەشکرن و خێرخوازی',
    tip: 'ئەو تشتێن تە هەنە — خوارن، یاریک یان پێنوس — دگەل هەڤال و هەژاران بەش بکە، چۆنکی دەرێ بەرەکەتێ ڤەدکەت.',
    action: 'پارچەیەکا خوارنێ یان دیارییەکا بچووک دگەل هەڤالەکێ بەش بکە.',
  },
  {
    id: 'm-tongue',
    title: 'پاراستنا ئەزمانێ خۆ',
    tip: 'ژ گۆتنێن نەجوان، جنێودان، تووڕەبوون و گالتەکرنێ ب خەلکی خۆ بپارێزە؛ گۆتنا خۆش وەکی سەدەقێ یە.',
    action: 'هەر دەمێ تووڕە بووی، بێژە «أعوذ بالله من الشيطان الرجيم».',
  },
  {
    id: 'm-forgive',
    title: 'لێبۆرین',
    tip: 'ئەگەر هەڤالەکێ تە دلێ تە ئێشاند، ژ بەر خودێ لێ ببۆرە؛ لێبۆرین نیشانا هێز و مەزنییا دلێ تە یە.',
    action: 'سلاڤ ل کەسەکی بکە یێ تە دگەل وی دڵخرابی هەبوو.',
  },
  {
    id: 'm-clean',
    title: 'پاقژی ژ ئیمانێ یە',
    tip: 'جلک، دەست، ددان، ژوورا خۆ و جهێ یاریێ پاقژ بهێلە. خودایێ مەزن ژ پاقژییێ حەز دکەت.',
    action: 'پشتی یاریێ یان خوارنێ، تشتێن خۆ ب خۆ ڕێک و پێک بکە.',
  },
  {
    id: 'm-gratitude',
    title: 'شوکرکرنا خودێ',
    tip: 'بۆ هەر نعمەتەکێ — ئاڤ، خوارن، ساخلەمی و خێزان — بێژە «الحمد لله».',
    action: 'ئەڤرۆ ٣ نعمەتێن خۆ یێن مەزن بهژمێرە و شوکرا خودێ بکە.',
  },
  {
    id: 'm-promise',
    title: 'وەفا و پاراستنا سۆزێ',
    tip: 'هەر دەمێ تە سۆزەک دا دایک، باب یان هەڤالەکێ خۆ، ل سەر سۆزا خۆ بمینە و ئەمانەتێن وان بپارێزە.',
    action: 'کارەکێ باش یێ تە سۆزا وی دای، ئەڤرۆ تەمام بکە.',
  },
  {
    id: 'm-patience',
    title: 'سەبر و ئارامی',
    tip: 'د دەمێ ماندیبوون، نەخۆشی یان خاندنێ دا سەبرێ بکێشە؛ خودایێ مەزن دگەل سەبرکەرانە.',
    action: 'ئەڤرۆ ب ئارامی و بێ قەرەبالغ ئەرکێن خۆ بکە.',
  },
  {
    id: 'm-humility',
    title: 'تەوازع و نەفێخۆری',
    tip: 'خۆ ب سەر هەڤالێن خۆ دا بلند نەکە؛ هەمی مرۆڤ د بەرامبەر خودێ دا یەکسانن و باشترین کەس ب تەقواترینە.',
    action: 'ئەڤرۆ سوپاسیا هەڤالەکێ بکە و هاریکارییا بچووکتر ژ خۆ بکە.',
  },
  {
    id: 'm-knowledge',
    title: 'حەزکرن ژ زانست و قورئانێ',
    tip: 'خاندنا قورئانێ و فێربوونا زانستێ باش ڕێکا بەهەشتێ ب ساناهی دکەت و مرۆڤی زیرەک دکەت.',
    action: 'ئەڤرۆ ئایەتەک یان زانیارییەکا نوی ژ بەر بکە.',
  },
  {
    id: 'm-iftar',
    title: 'هاریکاری ل دەمێ فتارێ',
    tip: 'بەری بانگێ مەغرەبێ، قەسب و ئاڤێ بینە سەر سفرێ و دوعایان بۆ خۆ و هەمی موسلمانان بکە.',
    action: 'ئەڤرۆ سفرا فتارێ دگەل مالێ ئامادە بکە.',
  },
];

const ISLAM_PILLARS = [
  'شەهادەتدان: لا إله إلا الله محمد رسول الله',
  'کرنا ٥ نڤێژێن ڕۆژانە',
  'دانا زەکاتێ بۆ هەژاران',
  'گرتنا ڕۆژییێن هەیڤا ڕەمەزانێ',
  'حەجکرن بۆ مالێ خودێ (ئەگەر شیان هەبن)',
];

const IMAN_PILLARS = [
  'باوەری ب خودایێ تاک و تەنیا',
  'باوەری ب مەلائیکەتێن خودێ',
  'باوەری ب پەرتووکێن ئەسمانی (قورئان و یێن دی)',
  'باوەری ب هەمی پێغەمبەران',
  'باوەری ب ڕۆژا دویماهیێ (قیامەت)',
  'باوەری ب قەزا و قەدەرێ (باشی و نەخۆشی)',
];

const FIVE_PRAYERS_INFO = [
  { name: 'سپێدە (الفجر)', rakaat: '٢ ڕەکاعەت فەرز' },
  { name: 'نیڤرۆ (الظهر)', rakaat: '٤ ڕەکاعەت فەرز' },
  { name: 'ئێڤار (العصر)', rakaat: '٤ ڕەکاعەت فەرز' },
  { name: 'مەغرەب (المغرب)', rakaat: '٣ ڕەکاعەت فەرز' },
  { name: 'عەیشا (العشاء)', rakaat: '٤ ڕەکاعەت فەرز' },
];

const WUDU_STEPS = [
  'نییەت د دلی دا و گۆتنا «بسم الله»',
  'شوشتنا هەردو دەستان ٣ جاران',
  'ئاڤدانە دەڤ و لووتێ ٣ جاران',
  'شوشتنا هەمی سەرچاڤی ٣ جاران',
  'شوشتنا هەردو دەستان تا ئەنیێ ٣ جاران',
  'مەسحکرنا سەری و هەردو گوهان ١ جار',
  'شوشتنا هەردو پیان تا قولێن پیی ٣ جاران',
];

const ALLAH_NAMES_FOR_KIDS = [
  { ar: 'الرَّحْمَن', ku: 'دڵۆڤان و مەزنترین ڕەحمدار بۆ هەمی ئافراوان' },
  { ar: 'الرَّحِيم', ku: 'زۆر ڕەحمدار بۆ باوەرداران' },
  { ar: 'الْخَالِق', ku: 'ئافرێنەرێ ئەرد و ئەسمان و هەمی تشتان' },
  { ar: 'الرَّزَّاق', ku: 'یێ خوارن و ئاڤ و ڕزقێ هەمییان ددەت' },
  { ar: 'الْعَلِيم', ku: 'ئەوێ هەمی تشتێن ئاشکرا و نهێنی دزانیت' },
  { ar: 'السَّمِيع', ku: 'یێ هەمی دەنگ و دوعایێن مە دبیستیت' },
  { ar: 'الْبَصِير', ku: 'یێ هەمی کارێن مە دبینیت، خۆ د تاریێ دا' },
  { ar: 'الْغَفُور', ku: 'یێ زۆر ل گونەهان دبۆریت دەمێ توبە دکەین' },
];

const KIDS_DAILY_DUAS = [
  { label: 'بەری خوارنێ', ar: 'بِسْمِ اللَّهِ', ku: 'ب ناڤێ خودێ.' },
  {
    label: 'پشتی خوارنێ',
    ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِينَ',
    ku: 'سوپاس بۆ خودێ یێ خوارن و ڤەخوارن دایە مە و ئەم کرینە موسلمان.',
  },
  {
    label: 'بەری نڤستنێ',
    ar: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    ku: 'خودایێ من، ب ناڤێ تە دمرم و زیندی دبم.',
  },
  {
    label: 'پشتی هشیاربوونێ',
    ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    ku: 'سوپاس بۆ خودێ یێ پشتی نڤستنێ ئەم زیندی کرینەڤە و ڤەگەڕیان بۆ لای وی یە.',
  },
  {
    label: 'ل دەمێ چوونا ناڤ مزگەفتێ',
    ar: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
    ku: 'خودایێ من، دەرگەهێن ڕەحما خۆ بۆ من ڤەکە.',
  },
  {
    label: 'ل دەمێ دەرکەفتن ژ مزگەفتێ',
    ar: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',
    ku: 'خودایێ من، داخوازێ ژ چاکە و فەزلا تە دکەم.',
  },
  {
    label: 'دەرکەفتن ژ مالێ',
    ar: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ',
    ku: 'ب ناڤێ خودێ، من پشت ب خودێ گەرێدا.',
  },
  {
    label: 'دوعا بۆ دایک و بابان',
    ar: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    ku: 'خودایێ من، ڕەحمێ پێ ببە وەک چاوا د زارۆکینیێ دا ئەز پەروەردە کرم.',
  },
  {
    label: 'دوعا بۆ زانستێ ب مفا',
    ar: 'رَبِّ زِدْنِي عِلْمًا',
    ku: 'خودایێ من، زانستێ من زێدە بکە.',
  },
  {
    label: 'دوعایا شەڤا قەدری',
    ar: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    ku: 'خودایێ من، تو لێبۆرێی و حەز ژ لێبۆرینێ دکەی، ل من ببۆرە.',
  },
];

const KIDS_SUNNAH_GROUPS: Array<{ title: string; items: string[] }> = [
  {
    title: 'ئەدەبێن خوارن و ڤەخوارنێ',
    items: [
      'دەستێن خۆ بەری خوارنێ و پشتی خوارنێ بشۆ.',
      'بێژە «بسم الله» و ب دەستێ ڕاستێ بخۆ.',
      'ژ بەرامبەری خۆ بخۆ و خوارنێ عەیب نەکە.',
      'ب ڕوونشتن و ب سێ قومان ئاڤێ ڤەخۆ.',
      'پشتی تێربوونێ بێژە «الحمد لله».',
    ],
  },
  {
    title: 'ئەدەبێن مزگەفتێ',
    items: [
      'ب پێیا ڕاستێ و ب دوعا بچۆ ناڤ مزگەفتێ.',
      'دەنگێ خۆ نزم بکە و ڕێزێ ل نڤێژکەران بگرە.',
      'ب جلکێن پاقژ و بۆنخۆش بچۆ مزگەفتێ.',
      'جهێ نڤێژێ پاقژ بهێلە و ب پێیا چەپێ دەرکەڤە.',
    ],
  },
  {
    title: 'ئەدەبێن ئاخفتن و هەڤالینیێ',
    items: [
      'دەمێ تە کەسەک دیت، ب پێکەنین «السلام علیکم» بێژە.',
      'ئاخفتنا کەسێ نەبڕە و ب ڕێز گوهێ خۆ بدێ.',
      'دگەل مەزنان ب ڕێز و دگەل بچووکان ب نەرمی بە.',
      'ناڤێن خراب ل هەڤالێن خۆ نەدانە.',
    ],
  },
  {
    title: 'ئەدەبێن نڤستن و سپێدێ',
    items: [
      'ب دەستنڤێژ و ل سەر تەنیشتا ڕاستێ بنڤە.',
      'ئایەتولکورسی و سێ «قل» بخوینە بەری نڤستنێ.',
      'ب ناڤێ خودێ و دوعایێ هشیار ببە و جێ خۆ ڕێک بکە.',
    ],
  },
  {
    title: 'ئەدەبێن قورئانا پیرۆز',
    items: [
      'ب دەستنڤێژ و ب دلەکێ خاوێن قورئانێ بگرە.',
      'دەمێ قورئان دهێتە خاندن، بێ دەنگ بە و گوهێ خۆ بدێ.',
      'قورئانێ ل جهەکێ بلند و پاقژ بدانە.',
    ],
  },
];

const KIDS_ISLAMIC_FACTS: Array<{ q: string; a: string }> = [
  { q: 'چەند سورەت د قورئانا پیرۆز دا هەنە؟', a: '١١٤ سورەت، یەکەم سورەت الفاتحة یە و دویماهیێ سورەت الناس یە.' },
  { q: 'یەکەم ئایەت کو هاتییە خوارێ چ بوو؟', a: '«اقرأ باسم ربك الذي خلق» — واتا: بخوینە ب ناڤێ خودایێ خۆ!' },
  { q: 'چەند نڤێژێن فەرز ل سەر موسلمانان هەنە؟', a: '٥ نڤێژ د هەر ڕۆژەکێ دا، و پاداشتێ وان وەک ٥٠ نڤێژانە!' },
  { q: 'قورئان د کیژ هەیڤێ دا هاتە خوارێ؟', a: 'د هەیڤا ڕەمەزانا پیرۆز دا، د شەڤا قەدری دا.' },
  { q: 'ب سەرپەرشتییا کیژ مەلائیکەتی قورئان دهات؟', a: 'سەیدنا جبرائیل (علیه السلام).' },
  { q: 'سێ مەزنترین مزگەفت د ئیسلامێ دا کیشن؟', a: 'مزگەفتا حەرام (مەککە)، مزگەفتا پێغەمبەری ﷺ (مەدینە)، و مزگەفتا ئەقسا (قودس).' },
  { q: 'پێکەنین د ڕوییێ هەڤالی دا چ پاداشت هەیە؟', a: 'پێغەمبەر ﷺ گۆت: پێکەنینا تە د ڕوییێ برایێ تە دا خێر و سەدەقە یە!' },
  { q: 'چ ڕێز ل شەڤا قەدری هەیە؟', a: 'خێر و عیبادەتێ وێ ژ هزار هەیڤان (زێدەتر ژ ٨٣ سالان) باشترە!' },
  { q: 'چۆن دێ قورئانێ باشتر ژ بەر کەی؟', a: 'هەر ڕۆژ کێم بخوینە بەلێ بەردەوام بە، و گوهێ خۆ بدە قارییەکی.' },
  { q: 'ئەم بۆچی دگۆتن: «صلی الله علیه وسلم»؟', a: 'دا ڕێز و سلاڤێ ل پێغەمبەرێ خۆ یێ خۆشتڤی محەممەد ﷺ بکەین؛ خودێ ١٠ جاران سلاڤێ ل مە ددەت!' },
];

export const KidsRamadanCorner: React.FC<{ hijriYear?: number }> = () => {
  const [activeTab, setActiveTab] = useState<KidsTabId>('manners');
  const [copiedDuaKey, setCopiedDuaKey] = useState<string | null>(null);

  const kidsTabs: Array<{ id: KidsTabId; label: string; icon: React.ReactNode }> = [
    { id: 'manners', label: 'شیرەت و ڕەوشت', icon: <Heart className="w-3.5 h-3.5" /> },
    { id: 'knowledge', label: 'زانستێن ئایینی', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'duas', label: 'دوعا و زکر', icon: <MoonStar className="w-3.5 h-3.5" /> },
    { id: 'sunnah', label: 'سوننەت و ئەدەب', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'facts', label: 'بزانی؟', icon: <Lightbulb className="w-3.5 h-3.5" /> },
  ];

  const handleCopyDua = (label: string, ar: string, ku: string) => {
    navigator.clipboard?.writeText(`${ar}\n${ku}`).catch(() => null);
    setCopiedDuaKey(label);
    window.setTimeout(() => setCopiedDuaKey(null), 1500);
  };

  return (
    <section
      dir="rtl"
      className="rounded-3xl border border-[#fae39c]/40 bg-gradient-to-br from-[#08261b] via-[#041812] to-[#020c09] p-4 sm:p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <span className="w-11 h-11 rounded-2xl bg-[#fae39c]/15 border border-[#fae39c]/45 flex items-center justify-center text-[#fae39c] shrink-0">
          <Sparkles className="w-5 h-5" />
        </span>
        <div>
          <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#fae39c]">
            قوتابخانا زارۆکان
          </h2>
          <p className="text-xs text-[#d2dfd6]">
            شیرەت، ڕەوشتێن جوان، زانستێن ئایینی، دوعا، سوننەت و زانیاریێن ب مفا
          </p>
        </div>
      </div>

      {/* Scrollable 5-Tab Bar */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl border border-[#c8a951]/25 bg-[#03110d] overflow-x-auto no-scrollbar">
        {kidsTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 flex-1 transition-colors cursor-pointer whitespace-nowrap ${
                active ? 'gold-cta' : 'text-[#d2dfd6] hover:bg-[#0b261d]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Advice & Good Manners */}
      {activeTab === 'manners' && (
        <div className="space-y-2.5">
          <p className="text-xs text-[#c8d4cc] px-0.5">
            ١٤ شیرەت و ڕەوشتێن جوانێن ئیسلامی کو هەر زارۆکەکێ زیرەک د ژیانا خۆ دا دکەت:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {KIDS_ADVICE_AND_MANNERS.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#c8a951]/28 bg-[#04140f] p-3.5 space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#fae39c]/16 border border-[#fae39c]/40 text-[#fae39c] text-[11px] font-mono-num font-bold inline-flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <h3 className="text-sm font-bold text-[#fff8dc]">{item.title}</h3>
                </div>
                <p className="text-xs text-[#d2dfd6] leading-relaxed">{item.tip}</p>
                <p className="text-[11px] text-[#fae39c]/95 bg-[#09281d] border border-[#fae39c]/22 rounded-xl px-2.5 py-1.5 leading-snug">
                  <span className="font-bold">ئەرکێ ئەڤرۆ: </span>
                  {item.action}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Useful Islamic Knowledge */}
      {activeTab === 'knowledge' && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Pillars of Islam */}
            <div className="rounded-2xl border border-[#fae39c]/32 bg-[#04140f] p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#fae39c]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>٥ ستوینێن ئیسلامێ</span>
              </div>
              <ol className="space-y-1.5 text-xs text-[#dce6df]">
                {ISLAM_PILLARS.map((p, i) => (
                  <li key={i} className="flex items-start gap-2 leading-snug">
                    <span className="w-5 h-5 rounded-full bg-[#114231] text-[#fae39c] text-[10.5px] font-mono-num font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span>{p}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Pillars of Iman */}
            <div className="rounded-2xl border border-[#c8a951]/28 bg-[#04140f] p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#fae39c]">
                <MoonStar className="w-4 h-4 shrink-0" />
                <span>٦ ستوینێن ئیمانێ</span>
              </div>
              <ol className="space-y-1.5 text-xs text-[#dce6df]">
                {IMAN_PILLARS.map((p, i) => (
                  <li key={i} className="flex items-start gap-2 leading-snug">
                    <span className="w-5 h-5 rounded-full bg-[#114231] text-[#fae39c] text-[10.5px] font-mono-num font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span>{p}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* 5 Daily Prayers & Rakaat */}
            <div className="rounded-2xl border border-[#c8a951]/28 bg-[#04140f] p-3.5 space-y-2">
              <h3 className="text-sm font-bold text-[#fae39c]">٥ نڤێژێن ڕۆژانە و ڕەکاعەت</h3>
              <div className="space-y-1.5">
                {FIVE_PRAYERS_INFO.map((p) => (
                  <div
                    key={p.name}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#072017] border border-[#fae39c]/16 px-3 py-2 text-xs"
                  >
                    <span className="font-bold text-[#fff8dc]">{p.name}</span>
                    <span className="text-[#fae39c] font-semibold">{p.rakaat}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Wudu Steps */}
            <div className="rounded-2xl border border-[#c8a951]/28 bg-[#04140f] p-3.5 space-y-2">
              <h3 className="text-sm font-bold text-[#fae39c]">فێربوونا دەستنڤێژێ ب ڕێز</h3>
              <ol className="space-y-1.5 text-xs text-[#dce6df]">
                {WUDU_STEPS.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 leading-snug">
                    <span className="w-5 h-5 rounded-full bg-[#114231] text-[#fae39c] text-[10.5px] font-mono-num font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Gentle Names of Allah for Kids */}
          <div className="rounded-2xl border border-[#fae39c]/28 bg-[#04140f] p-3.5 space-y-2.5">
            <h3 className="text-sm font-bold text-[#fae39c]">
              هندەک ژ ناڤێن جوانێن خودێ (بۆ زارۆکان)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ALLAH_NAMES_FOR_KIDS.map((n) => (
                <div
                  key={n.ar}
                  className="rounded-xl bg-[#072017] border border-[#c8a951]/25 p-2.5 text-center space-y-1"
                >
                  <div className="font-amiri text-lg font-bold text-[#fae39c]">{n.ar}</div>
                  <p className="text-[10.5px] text-[#d2dfd6] leading-snug">{n.ku}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Essential Daily Duas & Azkar */}
      {activeTab === 'duas' && (
        <div className="space-y-2.5">
          <p className="text-xs text-[#c8d4cc] px-0.5">
            ١٠ دوعایێن کورت و زۆر ب مفا یێن ڕۆژانە بۆ ژبەرکرنێ:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {KIDS_DAILY_DUAS.map((d) => {
              const copied = copiedDuaKey === d.label;
              return (
                <div
                  key={d.label}
                  className="rounded-2xl border border-[#c8a951]/26 bg-[#04140f] p-3.5 space-y-1.5 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-bold text-[#fae39c]">{d.label}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyDua(d.label, d.ar, d.ku)}
                        aria-label={`کۆپیکرنا ${d.label}`}
                        className="w-7 h-7 rounded-lg border border-[#c8a951]/28 bg-[#072017] text-[#fae39c] inline-flex items-center justify-center cursor-pointer hover:border-[#fae39c]"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className="font-amiri text-[17px] text-[#fff8dc] leading-relaxed">{d.ar}</p>
                  </div>
                  <p className="text-[11.5px] text-[#c8d4cc] leading-snug pt-1 border-t border-[#c8a951]/14">
                    {d.ku}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 4: Prophetic Sunnahs & Daily Etiquette */}
      {activeTab === 'sunnah' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {KIDS_SUNNAH_GROUPS.map((group) => (
            <div
              key={group.title}
              className="rounded-2xl border border-[#c8a951]/28 bg-[#04140f] p-3.5 space-y-2"
            >
              <h3 className="text-sm font-bold text-[#fae39c]">{group.title}</h3>
              <ul className="space-y-1.5 text-xs text-[#dce6df]">
                {group.items.map((item, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 rounded-xl bg-[#072017] border border-[#fae39c]/16 px-2.5 py-2 leading-snug"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Tab 5: Fun & True Islamic Facts ("Did You Know?") */}
      {activeTab === 'facts' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {KIDS_ISLAMIC_FACTS.map((fact, idx) => (
            <div
              key={fact.q}
              className="rounded-2xl border border-[#c8a951]/28 bg-[#04140f] p-3.5 space-y-1.5"
            >
              <div className="flex items-start gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#114231] border border-[#fae39c]/35 text-[#fae39c] text-[11px] font-mono-num font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <h3 className="text-xs sm:text-[13px] font-bold text-[#fff8dc] leading-snug">
                  {fact.q}
                </h3>
              </div>
              <p className="text-xs text-[#d2dfd6] leading-relaxed bg-[#072017] border border-[#fae39c]/16 rounded-xl px-3 py-2">
                {fact.a}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

// ==========================================
// 6. Authentic Guide Cards Helper & Fasting Rulings / Sunnahs
// ==========================================
const RamadanAuthenticGuideList: React.FC<{
  title: string;
  subtitle: string;
  items: RamadanGuideItem[];
}> = ({ title, subtitle, items }) => (
  <div className="space-y-3.5" dir="rtl">
    <div className="rounded-2xl border border-[#c8a951]/28 bg-[#041611] px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 className="font-amiri text-xl sm:text-2xl font-bold text-[#fae39c]">{title}</h3>
        <p className="text-xs text-[#c8d4cc] mt-0.5 leading-relaxed">{subtitle}</p>
      </div>
      <span className="font-mono-num tabular-nums text-xs font-bold text-[#efd077] whitespace-nowrap">
        {items.length} خال
      </span>
    </div>

    <div className="space-y-3">
      {items.map((item, idx) => (
        <article
          key={item.id}
          className="rounded-2xl border border-[#c8a951]/28 bg-[#041611] p-4 space-y-3"
        >
          <div className="flex items-start gap-2.5">
            <span className="font-mono-num tabular-nums text-xs font-bold text-[#efd077] pt-0.5 shrink-0">
              {String(idx + 1).padStart(2, '0')}.
            </span>
            <h4 className="text-[13.5px] sm:text-sm font-bold text-[#fff8dc] leading-snug">
              {item.titleKu}
            </h4>
          </div>

          <ul className="space-y-1.5 text-xs sm:text-[13px] text-[#e2ece5] leading-relaxed">
            {item.pointsKu.map((pt, ptIdx) => (
              <li key={ptIdx} className="flex items-start gap-2">
                <span
                  className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                  aria-hidden="true"
                />
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-xl bg-[#020e0a] border border-[#c8a951]/22 px-3.5 py-2.5 space-y-1.5">
            <div className="text-[11px] font-bold text-[#efd077]">
              بەلگەیا شەرعی (النص العربي):
            </div>
            <p
              dir="rtl"
              className="font-amiri text-[16.5px] sm:text-[18px] leading-loose text-[#fff8dc]"
            >
              {item.evidenceAr}
            </p>
            <p className="text-[11.5px] font-medium text-[#efd077]/90 pt-0.5">
              ژێدەر: {item.sourceRef}
            </p>
          </div>
        </article>
      ))}
    </div>
  </div>
);

export const RamadanFastingRulingsPanel: React.FC = () => {
  const [sectionTab, setSectionTab] = useState<'rulings' | 'sunnahs'>('rulings');
  const [rulingFilter, setRulingFilter] = useState<'all' | 'safe' | 'breaks'>('all');

  const safeCount = useMemo(
    () => AUTHENTIC_FASTING_RULINGS.filter((r) => !r.breaksFast).length,
    []
  );
  const breaksCount = AUTHENTIC_FASTING_RULINGS.length - safeCount;

  const filteredRulings = useMemo(() => {
    if (rulingFilter === 'safe') return AUTHENTIC_FASTING_RULINGS.filter((r) => !r.breaksFast);
    if (rulingFilter === 'breaks') return AUTHENTIC_FASTING_RULINGS.filter((r) => r.breaksFast);
    return AUTHENTIC_FASTING_RULINGS;
  }, [rulingFilter]);

  return (
    <section dir="rtl" className="space-y-4">
      {/* Top Switcher: Fasting Rulings vs Fasting Sunnahs */}
      <div className="flex items-center gap-1 p-1 rounded-2xl border border-[#c8a951]/28 bg-[#04110e]">
        {(
          [
            { id: 'rulings', label: 'ئەحکامێن ڕۆژییێ' },
            { id: 'sunnahs', label: 'سوننەت و ئادابێن ڕۆژییێ' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSectionTab(tab.id)}
            className={`flex-1 min-h-[44px] px-3 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              sectionTab === tab.id ? 'gold-cta' : 'text-[#d2dfd6] hover:bg-[#0b231c]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {sectionTab === 'sunnahs' ? (
        <RamadanAuthenticGuideList
          title="سنن الصيام وآدابه · سوننەتێن ڕۆژییێ"
          subtitle="سوننەت و ئادابێن ڕەسەنێن پێغەمبەری ﷺ د ڕۆژێن ڕەمەزانا پیرۆز دا دگەل دەقێن عەرەبی و ژێدەران"
          items={AUTHENTIC_FASTING_SUNNAHS}
        />
      ) : (
        <>
          {/* Header Banner */}
          <div className="rounded-2xl border border-[#c8a951]/28 bg-[#041611] px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-amiri text-xl sm:text-2xl font-bold text-[#fae39c]">
                أحكام الصيام · ئەحکامێن ڕۆژییێ
              </h3>
              <p className="text-xs text-[#c8d4cc] mt-0.5 leading-relaxed">
                خاڵێن ڕوون ل سەر تشتێن ڕۆژیێ دشکێنن و ناشکێنن دگەل دەقێن عەرەبی و ژێدەرێن باوەڕپێکری
              </p>
            </div>
            <span className="font-mono-num tabular-nums text-xs font-bold text-[#efd077] whitespace-nowrap">
              {filteredRulings.length} / {AUTHENTIC_FASTING_RULINGS.length} خال
            </span>
          </div>

          {/* Interactive Ruling Filter */}
          <div className="flex items-center gap-1 p-1 rounded-2xl border border-[#c8a951]/28 bg-[#04110e]">
            {(
              [
                { id: 'all', label: `هەموو (${AUTHENTIC_FASTING_RULINGS.length})` },
                { id: 'safe', label: `ڕۆژیێ ناشکێنیت (${safeCount})` },
                { id: 'breaks', label: `ڕۆژیێ دشکێنیت (${breaksCount})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRulingFilter(f.id)}
                className={`flex-1 min-h-[44px] px-2.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  rulingFilter === f.id ? 'gold-cta' : 'text-[#c8d4cc] hover:bg-[#0b231c]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Authentic Rulings List */}
          <div className="space-y-3">
            {filteredRulings.map((item, idx) => (
              <article
                key={item.id}
                className="rounded-2xl border border-[#c8a951]/28 bg-[#041611] p-4 sm:p-4.5 space-y-3"
              >
                {/* Title + Unboxed Color Verdict */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="font-mono-num tabular-nums text-xs font-bold text-[#efd077] pt-0.5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <h4 className="text-[13.5px] sm:text-sm font-bold text-[#fff8dc] leading-snug">
                      {item.titleKu}
                    </h4>
                  </div>
                  <span
                    className={`text-[11.5px] font-bold whitespace-nowrap shrink-0 ${
                      item.breaksFast ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {item.breaksFast ? 'ڕۆژیێ دشکێنیت' : 'ڕۆژیێ ناشکێنیت'}
                  </span>
                </div>

                {/* Clear Scannable Badini Points */}
                <ul className="space-y-1.5 text-xs sm:text-[13px] text-[#e2ece5] leading-relaxed">
                  {item.pointsKu.map((pt, ptIdx) => (
                    <li key={ptIdx} className="flex items-start gap-2">
                      <span
                        className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                          item.breaksFast ? 'bg-amber-300' : 'bg-emerald-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>

                {/* Authentic Arabic Evidence & Verified Reference */}
                <div className="rounded-xl bg-[#020e0a] border border-[#c8a951]/22 px-3.5 py-2.5 space-y-1.5">
                  <div className="text-[11px] font-bold text-[#efd077]">
                    بەلگەیا شەرعی (النص العربي):
                  </div>
                  <p
                    dir="rtl"
                    className="font-amiri text-[16.5px] sm:text-[18px] leading-loose text-[#fff8dc]"
                  >
                    {item.evidenceAr}
                  </p>
                  <p className="text-[11.5px] font-medium text-[#efd077]/90 pt-0.5">
                    ژێدەر: {item.sourceRef}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
};

// ==========================================
// 7. Taraweeh, Tahajjud, Witr & Authentic Duas
// ==========================================
type NightGuideTab = 'taraweeh' | 'witr' | 'duas';

export const RamadanTaraweehWitrPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NightGuideTab>('taraweeh');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, ar: string, ku: string) => {
    const text = `${ar}\n${ku}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => null);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  return (
    <section dir="rtl" className="space-y-4">
      {/* 3-Tab Night Prayer Switcher */}
      <div className="flex items-center gap-1 p-1 rounded-2xl border border-[#c8a951]/28 bg-[#04110e] overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'taraweeh', label: 'تەراویح و تەهەجود' },
            { id: 'witr', label: 'نڤێژا وەتر و قونوت' },
            { id: 'duas', label: 'دوعایێن باوەرپێکری' },
          ] as { id: NightGuideTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              activeTab === tab.id ? 'gold-cta' : 'text-[#d9d5c8] hover:bg-[#0b231c]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Taraweeh & Tahajjud Step-by-Step Authentic Guide */}
      {activeTab === 'taraweeh' && (
        <div className="space-y-3">
          <div className="rounded-3xl border border-[#c8a951]/35 bg-gradient-to-br from-[#062018] via-[#041611] to-[#020b08] p-4 sm:p-5 space-y-2.5">
            <h3 className="font-amiri text-xl font-bold text-[#fae39c]">
              نڤێژا تەراویح (قیامێ ڕەمەزانێ)
            </h3>
            <p className="font-amiri text-base sm:text-lg text-[#fff8dc] leading-relaxed">
              «مَنْ قَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ»
            </p>
            <p className="text-xs text-[#d2dfd6] leading-relaxed">
              هەر کەسێ ب باوەری و هیڤیا پاداشتێ خودێ شەڤێن ڕەمەزانێ ب نڤێژێ ڕابیت، گونەهێن وی یێن بۆری دێ هێنە ژێبرن.
            </p>
            <p className="text-[11px] text-[#efd077]/90">ژێدەر: صحیح البخاری ٣٧ · صحیح مسلم ٧٥٩</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#c8a951]/26 bg-[#041611] p-4 space-y-1.5">
              <h4 className="text-xs sm:text-sm font-bold text-[#fae39c]">
                دەم و شێوازێ کرنێ
              </h4>
              <p className="text-xs text-[#d2dfd6] leading-relaxed">
                پشتی سوننەتا نڤێژا عەیشایێ دەستپێدکەت تا بەری بانگێ سپێدێ. ب دوو ڕەکعەت دوو ڕەکعەت دهێتە کرن و پشتی هەر دوو ڕەکعەتان سەلام دهێتە ڤەدان.
              </p>
              <p className="text-[11px] text-[#efd077]/88">
                ژێدەر: «صَلَاةُ اللَّيْلِ مَثْنَى مَثْنَى» · صحیح البخاری ٩٩٠ · صحیح مسلم ٧٤٩
              </p>
            </div>

            <div className="rounded-2xl border border-[#c8a951]/26 bg-[#041611] p-4 space-y-1.5">
              <h4 className="text-xs sm:text-sm font-bold text-[#fae39c]">
                ژمارا ڕەکعەتان
              </h4>
              <p className="text-xs text-[#d2dfd6] leading-relaxed">
                پێغەمبەر ﷺ زێدەتر ژ ٨ ڕەکعەت دگەل ٣ وەتر (١١ ڕەکعەت) نەدکرن، و د سەردەمێ عومەرێ کوڕێ خەتتابی دا ٢٠ ڕەکعەت ژی ب جماعەت هاتنە کرن؛ هەردوو ب سوننەتا دروست ڕێپێداینە.
              </p>
              <p className="text-[11px] text-[#efd077]/88">
                ژێدەر: صحیح البخاری ١١٤٧ · صحیح مسلم ٧٣٨ · موطأ مالك ١/١١٥
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#c8a951]/26 bg-[#041611] p-4 space-y-1.5">
            <h4 className="text-xs sm:text-sm font-bold text-[#fae39c]">
              شەڤنڤێژ و تەهەجود (سێیەکا دووماهیێ یا شەڤێ)
            </h4>
            <p className="text-xs text-[#d2dfd6] leading-relaxed">
              باشترین دەم بۆ تەهەجود و دوعا و ئستیغفارێ دەمێ بەری پاشێڤێ یە؛ ل دەمێ شەڤنڤێژا دوو ڕەکعەتی دا دوعا دهێتە قەبیلکرن و دل ئارام دبیت.
            </p>
            <p className="text-[11px] text-[#efd077]/88">
              ژێدەر: صحیح البخاری ١١٤٥ · صحیح مسلم ٧٥٨ · سورة الذاريات ١٨
            </p>
          </div>
        </div>
      )}

      {/* Tab 2: Witr Prayer & Authentic Qunut Dua */}
      {activeTab === 'witr' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-[#c8a951]/28 bg-[#041611] p-4 space-y-2">
            <h3 className="text-sm font-bold text-[#fae39c]">شێوازێ نڤێژا وەترێ</h3>
            <p className="text-xs text-[#d2dfd6] leading-relaxed">
              وەتر دووماهییا نڤێژا شەڤێ یە، دکەڤیتە پشتی تەراویحێ یان پشتی تەهەجودێ. ب ١، ٣، یان ٥ ڕەکعەتان دهێتە کرن؛ ل مەزهەبێ شافعی ٣ ڕەکعەت ب دوو سەلامانە (٢ ڕەکعەت پاشی ١ ڕەکعەت) و قونوت د ڕەکعەتا دووماهیێ دا پشتی ڕوکوعێ دهێتە خواندن.
            </p>
            <p className="text-[11px] text-[#efd077]/88">
              ژێدەر: صحیح البخاری ٩٩٨ · صحیح مسلم ٧٥١ · المجموع للنووي
            </p>
          </div>

          {/* Authentic Qunut Dua Card */}
          <div className="rounded-3xl border border-[#fae39c]/42 bg-gradient-to-br from-[#072018] via-[#041611] to-[#020c09] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#fae39c]">
                دوعایا قونوتا وەترێ (فەرموودا صەحیح)
              </span>
              <button
                type="button"
                onClick={() => handleCopy('qunut', RAMADAN_DUAS.qunutAr, RAMADAN_DUAS.qunutKu)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#c8a951]/35 bg-[#04110e] text-xs font-semibold text-[#fae39c] hover:border-[#fae39c] cursor-pointer"
              >
                {copiedId === 'qunut' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>هاتە کۆپیکرن</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>کۆپیکرن</span>
                  </>
                )}
              </button>
            </div>
            <p className="font-amiri text-lg sm:text-xl leading-loose text-center text-[#fff8dc]">
              {RAMADAN_DUAS.qunutAr}
            </p>
            <p className="text-xs text-[#d2dfd6] leading-relaxed text-center border-t border-[#c8a951]/18 pt-2.5">
              {RAMADAN_DUAS.qunutKu}
            </p>
            <p className="text-[11px] text-[#efd077]/90 text-center">
              ژێدەر: {RAMADAN_DUAS.qunutRef}
            </p>
          </div>

          {/* Post-Witr Tasbih */}
          <div className="rounded-2xl border border-[#c8a951]/26 bg-[#041611] p-4 space-y-1.5 text-center">
            <div className="text-xs font-bold text-[#fae39c]">زکرێ پشتی سەلاما وەترێ</div>
            <p className="font-amiri text-lg text-[#fff8dc] leading-relaxed">
              {RAMADAN_DUAS.witrTasbihAr}
            </p>
            <p className="text-xs text-[#d2dfd6]">{RAMADAN_DUAS.witrTasbihKu}</p>
            <p className="text-[11px] text-[#efd077]/88">ژێدەر: {RAMADAN_DUAS.witrTasbihRef}</p>
          </div>
        </div>
      )}

      {/* Tab 3: Selected Authentic Ramadan Duas */}
      {activeTab === 'duas' && (
        <div className="space-y-3">
          {[
            {
              id: 'iftar',
              title: 'دوعایا شکاندنا ڕۆژییێ (فتارە)',
              ar: RAMADAN_DUAS.iftarAr,
              ku: RAMADAN_DUAS.iftarKu,
              source: RAMADAN_DUAS.iftarRef,
            },
            {
              id: 'guest',
              title: 'دوعا بۆ یێ فتارە دایە تە',
              ar: RAMADAN_DUAS.guestIftarAr,
              ku: RAMADAN_DUAS.guestIftarKu,
              source: RAMADAN_DUAS.guestIftarRef,
            },
            {
              id: 'suhoor',
              title: 'نییەتا ڕۆژییا پاشێڤێ',
              ar: RAMADAN_DUAS.suhoorAr,
              ku: RAMADAN_DUAS.suhoorKu,
              source: 'نییەت ب دلی دهێتە کرن بەری سپێدێ',
            },
          ].map((d) => (
            <div
              key={d.id}
              className="rounded-2xl border border-[#c8a951]/28 bg-[#041611] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs sm:text-sm font-bold text-[#fae39c]">{d.title}</h4>
                <button
                  type="button"
                  onClick={() => handleCopy(d.id, d.ar, d.ku)}
                  className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#c8a951]/30 bg-[#04110e] text-[11px] text-[#fae39c] hover:border-[#fae39c] cursor-pointer"
                >
                  {copiedId === d.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>هاتە کۆپیکرن</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>کۆپیکرن</span>
                    </>
                  )}
                </button>
              </div>
              <p className="font-amiri text-xl leading-loose text-center text-[#fff8dc]">{d.ar}</p>
              <p className="text-xs text-[#d2dfd6] text-center leading-relaxed">{d.ku}</p>
              <p className="text-[11px] text-[#efd077]/88 text-center">ژێدەر: {d.source}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
