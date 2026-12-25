import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  MoonStar,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { CityPreset, KhatmaState } from '../types/quran';
import { JUZ_LIST } from '../data/surahs';
import { formatTime12h } from '../data/muezzins';
import {
  HIJRI_OFFSET_EVENT,
  ImsakiyahDay,
  PrayerOffsets,
  fetchRamadanImsakiyah,
  getHijriDayOffset,
  getPrayerOffsets,
  getRamadanStatus,
} from '../services/prayerApi';

interface RamadanCompanionCardProps {
  selectedCity: CityPreset;
  khatma?: KhatmaState;
  offsets?: PrayerOffsets;
  onOpenMushafPage?: (pageNumber: number) => void;
  onOpenHijriCalendar?: () => void;
  compact?: boolean;
}

type RamadanTab = 'today' | 'imsakiyah' | 'dua_khatma';

const IFTAR_DUA_AR =
  'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ';
const IFTAR_DUA_KU =
  'تێهنیاتی چوو و دەمار تەر بوون، و پاداشت ب ئانەهیا خودێ جێگیر بوو.';

function timeToSeconds(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 3600 + m * 60;
}

function formatCountdownHMS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(
    2,
    '0'
  )}`;
}

function formatGregorianShort(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${Number(parts[2])}/${Number(parts[1])}/${parts[0]}`;
}

function readStoredKhatma(): KhatmaState {
  try {
    const raw = localStorage.getItem('quran_khatma');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<KhatmaState>;
      return {
        completedJuz: Array.isArray(parsed.completedJuz) ? parsed.completedJuz : [],
        readPages: Array.isArray(parsed.readPages) ? parsed.readPages : [],
        targetDays: typeof parsed.targetDays === 'number' ? parsed.targetDays : 30,
        startDate: typeof parsed.startDate === 'string' ? parsed.startDate : '',
        dailyPagesRead: typeof parsed.dailyPagesRead === 'number' ? parsed.dailyPagesRead : 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    completedJuz: [],
    readPages: [],
    targetDays: 30,
    startDate: '',
    dailyPagesRead: 0,
  };
}

export const RamadanCompanionCard: React.FC<RamadanCompanionCardProps> = ({
  selectedCity,
  khatma,
  offsets,
  onOpenMushafPage,
  onOpenHijriCalendar,
  compact = false,
}) => {
  const [dayOffset, setDayOffset] = useState<number>(() => getHijriDayOffset());
  const [now, setNow] = useState<Date>(() => new Date());
  const [localOffsets, setLocalOffsets] = useState<PrayerOffsets>(() =>
    getPrayerOffsets(selectedCity.id)
  );
  const [calcTick, setCalcTick] = useState(0);
  const [activeTab, setActiveTab] = useState<RamadanTab>('today');
  const [countdownTableOpen, setCountdownTableOpen] = useState(false);
  const [imsakiyah, setImsakiyah] = useState<ImsakiyahDay[]>([]);
  const [loadingImsakiyah, setLoadingImsakiyah] = useState(false);
  const [copiedDua, setCopiedDua] = useState(false);
  const [storedKhatma, setStoredKhatma] = useState<KhatmaState>(() => readStoredKhatma());

  const effectiveOffsets = offsets ?? localOffsets;
  const effectiveKhatma = khatma ?? storedKhatma;

  useEffect(() => {
    setLocalOffsets(getPrayerOffsets(selectedCity.id));
    const onHijriChange = () => {
      setDayOffset(getHijriDayOffset());
      setNow(new Date());
    };
    const onOffsetsChange = () => setLocalOffsets(getPrayerOffsets(selectedCity.id));
    const onCalcChange = () => setCalcTick((t) => t + 1);
    const onStorage = () => {
      setDayOffset(getHijriDayOffset());
      setLocalOffsets(getPrayerOffsets(selectedCity.id));
      setStoredKhatma(readStoredKhatma());
    };

    window.addEventListener(HIJRI_OFFSET_EVENT, onHijriChange);
    window.addEventListener('prayer-offsets-updated', onOffsetsChange);
    window.addEventListener('prayer-calc-updated', onCalcChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(HIJRI_OFFSET_EVENT, onHijriChange);
      window.removeEventListener('prayer-offsets-updated', onOffsetsChange);
      window.removeEventListener('prayer-calc-updated', onCalcChange);
      window.removeEventListener('storage', onStorage);
    };
  }, [selectedCity.id]);

  const status = useMemo(
    () => getRamadanStatus(now, dayOffset),
    // Re-evaluate only when local calendar day or sighting offset changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now.getFullYear(), now.getMonth(), now.getDate(), dayOffset]
  );

  // Tick every second while Ramadan is active; every minute otherwise for midnight rollover
  useEffect(() => {
    const intervalMs = status.phase === 'active' ? 1000 : 60000;
    const timer = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(timer);
  }, [status.phase]);

  // Fetch the 29/30-day Imsakiyah schedule whenever needed
  const shouldLoadSchedule =
    status.phase === 'active' || (status.phase === 'countdown' && countdownTableOpen);

  useEffect(() => {
    if (!shouldLoadSchedule) return;
    let cancelled = false;
    setLoadingImsakiyah(true);
    fetchRamadanImsakiyah(selectedCity, status, effectiveOffsets)
      .then((rows) => {
        if (!cancelled) setImsakiyah(rows);
      })
      .catch(() => {
        if (!cancelled) setImsakiyah([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingImsakiyah(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    shouldLoadSchedule,
    selectedCity.id,
    selectedCity.lat,
    selectedCity.lng,
    status.phase,
    status.hijriYear,
    status.todayISO,
    dayOffset,
    calcTick,
    effectiveOffsets.Fajr,
    effectiveOffsets.Dhuhr,
    effectiveOffsets.Asr,
    effectiveOffsets.Maghrib,
    effectiveOffsets.Isha,
  ]);

  const todayRow = useMemo(() => {
    if (imsakiyah.length === 0) return null;
    return imsakiyah.find((r) => r.isToday) ?? imsakiyah[status.currentDay - 1] ?? imsakiyah[0];
  }, [imsakiyah, status.currentDay]);

  const tomorrowRow = useMemo(() => {
    if (imsakiyah.length === 0 || !todayRow) return null;
    const idx = imsakiyah.findIndex((r) => r.isoDate === todayRow.isoDate);
    return idx >= 0 && idx + 1 < imsakiyah.length ? imsakiyah[idx + 1] : null;
  }, [imsakiyah, todayRow]);

  const milestone = useMemo(() => {
    if (status.phase !== 'active' || !todayRow) return null;
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const imsakSec = timeToSeconds(todayRow.imsak);
    const fajrSec = timeToSeconds(todayRow.fajr);
    const maghribSec = timeToSeconds(todayRow.maghrib);

    if (nowSec < imsakSec) {
      return {
        label: 'ئیمساک (پاشێڤ)',
        targetTime: todayRow.imsak,
        remainingSec: imsakSec - nowSec,
        kind: 'suhoor' as const,
        fastProgress: 0,
      };
    }
    if (nowSec < fajrSec) {
      return {
        label: 'بانگێ سپێدێ',
        targetTime: todayRow.fajr,
        remainingSec: fajrSec - nowSec,
        kind: 'fajr' as const,
        fastProgress: 0,
      };
    }
    if (nowSec < maghribSec) {
      const total = Math.max(1, maghribSec - fajrSec);
      const progress = Math.min(100, Math.max(0, ((nowSec - fajrSec) / total) * 100));
      return {
        label: 'فتار (مەغرەب)',
        targetTime: todayRow.maghrib,
        remainingSec: maghribSec - nowSec,
        kind: 'iftar' as const,
        fastProgress: progress,
      };
    }
    const nextImsakTime = tomorrowRow ? tomorrowRow.imsak : todayRow.imsak;
    const nextImsakSec = timeToSeconds(nextImsakTime);
    return {
      label: tomorrowRow ? 'ئیمساکا سبەهی' : 'ئیمساک',
      targetTime: nextImsakTime,
      remainingSec: 86400 - nowSec + nextImsakSec,
      kind: 'suhoor' as const,
      fastProgress: 100,
    };
  }, [now, status.phase, todayRow, tomorrowRow]);

  const khatmaProgress = useMemo(() => {
    const completedSet = new Set(effectiveKhatma.completedJuz ?? []);
    const completedCount = completedSet.size;
    const readPagesCount = effectiveKhatma.readPages?.length ?? 0;
    const pct =
      readPagesCount > 0
        ? Math.min(100, Math.round((readPagesCount / 604) * 100))
        : Math.min(100, Math.round((completedCount / 30) * 100));

    let nextJuzNumber = 1;
    for (let j = 1; j <= 30; j++) {
      if (!completedSet.has(j)) {
        nextJuzNumber = j;
        break;
      }
    }
    const targetJuz =
      JUZ_LIST.find((j) => j.number === nextJuzNumber) ?? JUZ_LIST[0];
    const todaySuggestedJuz =
      status.phase === 'active'
        ? JUZ_LIST.find((j) => j.number === Math.min(30, Math.max(1, status.currentDay))) ?? targetJuz
        : targetJuz;

    return {
      completedCount,
      readPagesCount,
      pct,
      targetJuz,
      todaySuggestedJuz,
    };
  }, [effectiveKhatma, status.phase, status.currentDay]);

  const handleCopyDua = () => {
    const text = `${IFTAR_DUA_AR}\n${IFTAR_DUA_KU}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => null);
    }
    setCopiedDua(true);
    window.setTimeout(() => setCopiedDua(false), 1800);
  };

  // Completely invisible outside the 30-day pre-Ramadan window and Ramadan itself
  if (status.phase === 'hidden') return null;

  const renderImsakiyahTable = () => {
    if (loadingImsakiyah && imsakiyah.length === 0) {
      return (
        <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#c8d4cc]">
          <Loader2 className="w-4 h-4 animate-spin text-[#efd077]" />
          <span>ئامادەکرنا ئیمساکییا ڕەمەزانێ...</span>
        </div>
      );
    }
    if (imsakiyah.length === 0) {
      return (
        <div className="py-6 text-center text-xs text-[#c8d4cc]">
          دەمێن ئیمساکیێ نەهاتنە ئامادەکرن.
        </div>
      );
    }
    return (
      <div className="overflow-x-auto rounded-2xl border border-[#c8a951]/25 bg-[#04110e]/85">
        <table className="w-full min-w-[600px] text-center text-[11px] sm:text-xs">
          <thead>
            <tr className="border-b border-[#c8a951]/25 bg-[#071812] text-[#efd077] font-bold">
              <th className="sticky right-0 z-10 bg-[#071812] py-2.5 px-2.5 text-right whitespace-nowrap">
                ڕۆژ
              </th>
              <th className="py-2.5 px-2 whitespace-nowrap">بەروار</th>
              <th className="py-2.5 px-2 whitespace-nowrap text-[#f9e29c]">ئیمساک</th>
              <th className="py-2.5 px-2 whitespace-nowrap">سپێدە</th>
              <th className="py-2.5 px-2 whitespace-nowrap">نیڤرۆ</th>
              <th className="py-2.5 px-2 whitespace-nowrap">ئێڤار</th>
              <th className="py-2.5 px-2 whitespace-nowrap text-[#f9e29c]">فتار</th>
              <th className="py-2.5 px-2 whitespace-nowrap">عەیشا</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#c8a951]/12 text-[#e8e4d8]">
            {imsakiyah.map((row) => (
              <tr
                key={row.isoDate}
                className={
                  row.isToday
                    ? 'bg-[#c8a951]/18 text-[#fff8dc] font-bold'
                    : 'hover:bg-[#0b231c]/70 transition-colors'
                }
              >
                <td
                  className={`sticky right-0 z-10 py-2 px-2.5 text-right whitespace-nowrap ${
                    row.isToday ? 'bg-[#1c2c1b] text-[#fae39c]' : 'bg-[#04110e]'
                  }`}
                >
                  <span className="tabular-nums">{row.hijriDay}</span>
                  <span className="mx-1 text-[#c8a951]/50">·</span>
                  <span className="text-[10px] sm:text-[11px] font-normal text-[#c8d4cc]">
                    {row.weekdayKu}
                  </span>
                </td>
                <td className="py-2 px-2 tabular-nums text-[#c8d4cc] whitespace-nowrap">
                  {row.gregorianLabel}
                </td>
                <td className="py-2 px-2 tabular-nums font-bold text-[#efd077] whitespace-nowrap">
                  {formatTime12h(row.imsak)}
                </td>
                <td className="py-2 px-2 tabular-nums whitespace-nowrap">
                  {formatTime12h(row.fajr)}
                </td>
                <td className="py-2 px-2 tabular-nums whitespace-nowrap text-[#c8d4cc]">
                  {formatTime12h(row.dhuhr)}
                </td>
                <td className="py-2 px-2 tabular-nums whitespace-nowrap text-[#c8d4cc]">
                  {formatTime12h(row.asr)}
                </td>
                <td className="py-2 px-2 tabular-nums font-bold text-[#efd077] whitespace-nowrap">
                  {formatTime12h(row.maghrib)}
                </td>
                <td className="py-2 px-2 tabular-nums whitespace-nowrap text-[#c8d4cc]">
                  {formatTime12h(row.isha)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // Phase 1: 30-day Pre-Ramadan Countdown
  if (status.phase === 'countdown') {
    return (
      <section
        dir="rtl"
        className={`relative rounded-[24px] border border-[#c8a951]/35 bg-gradient-to-br from-[#071e17] via-[#051510] to-[#04110e] ${
          compact ? 'p-4' : 'p-4 sm:p-5'
        } space-y-3.5`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl border border-[#c8a951]/35 bg-[#0b261d] flex items-center justify-center shrink-0 text-[#efd077]">
              <MoonStar className="w-5 h-5" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#f4d787]">
                  ڕەمەزانا پیرۆز · {status.hijriYear} هـ
                </h2>
              </div>
              <p className="text-xs text-[#c8d4cc]">
                دەستپێکا چاڤەرێکری: {formatGregorianShort(status.startGregorianISO)}
                <span className="mx-1.5 text-[#c8a951]/60">·</span>
                {selectedCity.nameKu}
                <span className="mx-1.5 text-[#c8a951]/60">·</span>
                {status.monthLength} ڕۆژ
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 border-[#c8a951]/20 pt-2.5 sm:pt-0">
            <div className="text-right sm:text-center">
              <div className="text-[11px] text-[#c8d4cc]">مایە بۆ ڕەمەزانێ</div>
              <div className="font-mono-num tabular-nums text-xl sm:text-2xl font-bold text-[#fae39c]">
                {status.daysUntilStart} ڕۆژ
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setCountdownTableOpen((v) => !v)}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gold-cta text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <CalendarDays className="w-4 h-4" />
            <span>ئیمساکیە ({status.monthLength} ڕۆژ)</span>
            {countdownTableOpen ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {onOpenHijriCalendar && (
            <button
              type="button"
              onClick={onOpenHijriCalendar}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#c8a951]/30 bg-[#071812] text-xs font-semibold text-[#f5f1e8] hover:border-[#efd077]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>ڕۆژ ژمێریا کۆچی</span>
            </button>
          )}
        </div>

        {countdownTableOpen && (
          <div className="space-y-2 pt-1">
            {renderImsakiyahTable()}
            <p className="text-[11px] text-[#c8d4cc]/80 text-center">
              ئیمساک ١٠ خولەک بەری بانگێ سپێدێ یە · هەموو دەم ب پێوانا ئوم ئولقورا ({dayOffset >= 0 ? `+${dayOffset}` : dayOffset} ڕۆژ)
            </p>
          </div>
        )}
      </section>
    );
  }

  // Phase 2: Active Ramadan (1 Ramadan through 29/30 Ramadan)
  return (
    <section
      dir="rtl"
      className={`relative rounded-[24px] border border-[#c8a951]/40 bg-gradient-to-br from-[#071f17] via-[#051611] to-[#04110e] ${
        compact ? 'p-4' : 'p-4 sm:p-6'
      } space-y-4`}
    >
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl border border-[#c8a951]/40 bg-[#0b281e] flex items-center justify-center shrink-0 text-[#efd077]">
            <MoonStar className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#f4d787]">
              ڕەمەزانا پیرۆز · {status.hijriYear} هـ
            </h2>
            <p className="text-xs text-[#c8d4cc]">
              ڕۆژا <span className="tabular-nums font-semibold text-[#fae39c]">{status.currentDay}</span> ژ{' '}
              <span className="tabular-nums">{status.monthLength}</span>
              <span className="mx-1.5 text-[#c8a951]/55">·</span>
              {selectedCity.nameKu}
            </p>
          </div>
        </div>

        {milestone && (
          <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 border-[#c8a951]/20 pt-2 sm:pt-0">
            <div className="text-right sm:text-left">
              <div className="text-[11px] text-[#c8d4cc]">
                مایە بۆ {milestone.label}
              </div>
              <div className="font-mono-num tabular-nums text-xl sm:text-2xl font-bold text-[#fae39c] tracking-wide">
                {formatCountdownHMS(milestone.remainingSec)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Segmented Single-Line Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl border border-[#c8a951]/25 bg-[#04110e]">
        {(
          [
            { id: 'today', label: 'ئەڤرۆ' },
            { id: 'imsakiyah', label: `ئیمساکیە (${status.monthLength})` },
            { id: 'dua_khatma', label: 'دوعا و خەتمە' },
          ] as { id: RamadanTab; label: string }[]
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'gold-cta'
                  : 'text-[#d9d5c8] hover:bg-[#0b231c]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Today's Suhoor, Imsak & Iftar */}
      {activeTab === 'today' && (
        <div className="space-y-3">
          {todayRow ? (
            <>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="rounded-2xl border border-[#c8a951]/28 bg-[#071812] p-3 text-center space-y-1">
                  <div className="flex items-center justify-center gap-1 text-[11px] text-[#efd077] font-semibold">
                    <MoonStar className="w-3.5 h-3.5" />
                    <span>ئیمساک</span>
                  </div>
                  <div className="font-mono-num tabular-nums text-sm sm:text-lg font-bold text-[#f5f1e8]">
                    {formatTime12h(todayRow.imsak)}
                  </div>
                  <div className="text-[10px] text-[#c8d4cc]/80">بەسکرنا خوارنێ</div>
                </div>

                <div className="rounded-2xl border border-[#c8a951]/28 bg-[#071812] p-3 text-center space-y-1">
                  <div className="flex items-center justify-center gap-1 text-[11px] text-[#efd077] font-semibold">
                    <Sunrise className="w-3.5 h-3.5" />
                    <span>سپێدە (پاشێڤ)</span>
                  </div>
                  <div className="font-mono-num tabular-nums text-sm sm:text-lg font-bold text-[#f5f1e8]">
                    {formatTime12h(todayRow.fajr)}
                  </div>
                  <div className="text-[10px] text-[#c8d4cc]/80">دەستپێکا ڕۆژییێ</div>
                </div>

                <div className="rounded-2xl border border-[#c8a951]/45 bg-[#0e261d] p-3 text-center space-y-1">
                  <div className="flex items-center justify-center gap-1 text-[11px] text-[#fae39c] font-semibold">
                    <Sunset className="w-3.5 h-3.5" />
                    <span>فتار (مەغرەب)</span>
                  </div>
                  <div className="font-mono-num tabular-nums text-sm sm:text-lg font-bold text-[#fff8dc]">
                    {formatTime12h(todayRow.maghrib)}
                  </div>
                  <div className="text-[10px] text-[#efd077]/90">شکاندنا ڕۆژییێ</div>
                </div>
              </div>

              {milestone && milestone.kind === 'iftar' && (
                <div className="space-y-1.5 px-1">
                  <div className="flex items-center justify-between text-[11px] text-[#c8d4cc]">
                    <span>ڕۆژییا ئەڤرۆ</span>
                    <span className="tabular-nums text-[#efd077]">
                      {Math.round(milestone.fastProgress)}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#04110e] border border-[#c8a951]/20 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-[#fae39c] to-[#c8a951] transition-all duration-1000"
                      style={{ width: `${milestone.fastProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Subtle inline Khatma link + Hijri Calendar jump */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#c8d4cc]">
                <span>
                  خەتمەیا قورئانێ:{' '}
                  <strong className="text-[#efd077] tabular-nums">
                    {khatmaProgress.completedCount} ژ ٣٠ جوزئان
                  </strong>
                </span>
                <div className="flex items-center gap-2">
                  {onOpenMushafPage && (
                    <button
                      type="button"
                      onClick={() => onOpenMushafPage(khatmaProgress.todaySuggestedJuz.startPage)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#c8a951]/30 bg-[#071812] text-[11px] font-semibold text-[#fae39c] hover:border-[#efd077]/60 cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>جوزئێ {khatmaProgress.todaySuggestedJuz.number}</span>
                    </button>
                  )}
                  {onOpenHijriCalendar && (
                    <button
                      type="button"
                      onClick={onOpenHijriCalendar}
                      className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#c8a951]/25 bg-[#04110e] text-[11px] font-semibold text-[#e8e4d8] hover:border-[#c8a951]/55 cursor-pointer whitespace-nowrap"
                    >
                      <span>ڕۆژ ژمێریا کۆچی</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center gap-2 py-6 text-xs text-[#c8d4cc]">
              <Loader2 className="w-4 h-4 animate-spin text-[#efd077]" />
              <span>ئامادەکرنا دەمێن پاشێڤ و فتارێ...</span>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: 29/30-Day Imsakiyah Table */}
      {activeTab === 'imsakiyah' && (
        <div className="space-y-2">
          {renderImsakiyahTable()}
          <p className="text-[11px] text-[#c8d4cc]/80 text-center">
            ئیمساک ١٠ خولەک بەری بانگێ سپێدێ یە · ئوم ئولقورا ({dayOffset >= 0 ? `+${dayOffset}` : dayOffset} ڕۆژ)
          </p>
        </div>
      )}

      {/* Tab 3: Authentic Iftar Dua + Ramadan Khatma Progress */}
      {activeTab === 'dua_khatma' && (
        <div className="space-y-3.5">
          {/* Iftar Dua Card */}
          <div className="rounded-2xl border border-[#c8a951]/30 bg-[#071812] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#efd077]">دوعایا شکاندنا ڕۆژییێ (فتار)</span>
              <button
                type="button"
                onClick={handleCopyDua}
                className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#c8a951]/25 bg-[#04110e] text-[11px] text-[#e8e4d8] hover:border-[#efd077]/55 cursor-pointer"
              >
                {copiedDua ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#efd077]" />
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
              {IFTAR_DUA_AR}
            </p>
            <p className="text-xs sm:text-sm text-center text-[#c8d4cc] leading-relaxed">
              {IFTAR_DUA_KU}
            </p>
          </div>

          {/* Ramadan Khatma Strip */}
          <div className="rounded-2xl border border-[#c8a951]/30 bg-[#071812] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#efd077]">خەتمەیا قورئانێ د ڕەمەزانێ دا</div>
                <div className="text-[11px] text-[#c8d4cc] mt-0.5">
                  <span className="tabular-nums font-semibold text-[#f5f1e8]">
                    {khatmaProgress.completedCount}
                  </span>{' '}
                  ژ ٣٠ جوزئان تەمام بووینە
                  {khatmaProgress.readPagesCount > 0 && (
                    <>
                      <span className="mx-1.5 text-[#c8a951]/55">·</span>
                      <span className="tabular-nums">
                        {khatmaProgress.readPagesCount} / ٦٠٤ لاپەڕ
                      </span>
                    </>
                  )}
                </div>
              </div>
              <span className="font-mono-num tabular-nums text-sm font-bold text-[#fae39c]">
                {khatmaProgress.pct}%
              </span>
            </div>

            <div className="h-2 rounded-full bg-[#04110e] border border-[#c8a951]/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#fae39c] to-[#c8a951] transition-all"
                style={{ width: `${khatmaProgress.pct}%` }}
              />
            </div>

            {onOpenMushafPage && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] text-[#c8d4cc]">
                  پێشنیارا ئەڤرۆ (ڕۆژا {status.currentDay}): جوزئێ{' '}
                  <strong className="text-[#f5f1e8]">{khatmaProgress.todaySuggestedJuz.number}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onOpenMushafPage(khatmaProgress.targetJuz.startPage)}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gold-cta text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>بەردەوامیا خاندنێ (جوزئێ {khatmaProgress.targetJuz.number})</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
