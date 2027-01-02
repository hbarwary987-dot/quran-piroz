import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  HandHeart,
  Loader2,
  MoonStar,
  ShieldCheck,
  Sparkles,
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

import {
  RAMADAN_DUAS,
  RAMADAN_TEST_EVENT,
  getRamadanTestState,
  setRamadanTestState,
} from '../services/ramadanStore';
import {
  LaylatAlQadrPanel,
  RamadanFastingRulingsPanel,
  RamadanTaraweehWitrPanel,
  RamadanWorshipTrackerPanel,
} from './RamadanExtrasPanels';
import { PrayerIcon, PrayerIconKey } from './PrayerIcon';

export type RamadanTab =
  | 'today'
  | 'imsakiyah'
  | 'taraweeh'
  | 'rulings'
  | 'worship'
  | 'qadr'
  | 'dua_khatma';

interface RamadanCompanionCardProps {
  selectedCity: CityPreset;
  khatma?: KhatmaState;
  offsets?: PrayerOffsets;
  onOpenMushafPage?: (pageNumber: number) => void;
  onOpenHijriCalendar?: () => void;
  compact?: boolean;
  initialSubTab?: RamadanTab;
  hideTabBar?: boolean;
  mode?: 'sanctuary-today' | 'sanctuary-schedule' | 'prayer-summary' | 'full';
}

const IFTAR_DUA_AR = RAMADAN_DUAS.iftarAr;
const IFTAR_DUA_KU = RAMADAN_DUAS.iftarKu;

function compactTime12h(hhmm: string): string {
  return formatTime12h(hhmm)
    .replace(/[\u2066\u2069]/g, '')
    .replace(/\s?(AM|PM)$/i, '');
}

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
  initialSubTab = 'today',
  hideTabBar = false,
  mode = 'full',
}) => {
  const [dayOffset, setDayOffset] = useState<number>(() => getHijriDayOffset());
  const [now, setNow] = useState<Date>(() => new Date());
  const [localOffsets, setLocalOffsets] = useState<PrayerOffsets>(() =>
    getPrayerOffsets(selectedCity.id)
  );
  const [calcTick, setCalcTick] = useState(0);
  const [activeTab, setActiveTab] = useState<RamadanTab>(initialSubTab);

  useEffect(() => {
    setActiveTab(initialSubTab);
  }, [initialSubTab]);
  const [countdownTableOpen, setCountdownTableOpen] = useState(false);
  const [imsakiyah, setImsakiyah] = useState<ImsakiyahDay[]>([]);
  const [loadingImsakiyah, setLoadingImsakiyah] = useState(false);
  const [copiedDua, setCopiedDua] = useState(false);
  const [storedKhatma, setStoredKhatma] = useState<KhatmaState>(() => readStoredKhatma());
  const [testState, setTestState] = useState(() => getRamadanTestState());

  const effectiveOffsets = offsets ?? localOffsets;
  const effectiveKhatma = khatma ?? storedKhatma;

  useEffect(() => {
    setLocalOffsets(getPrayerOffsets(selectedCity.id));
    const onHijriChange = () => {
      setDayOffset(getHijriDayOffset());
      setNow(new Date());
    };
    const onTestChange = () => {
      setTestState(getRamadanTestState());
      setNow(new Date());
    };
    const onOffsetsChange = () => setLocalOffsets(getPrayerOffsets(selectedCity.id));
    const onCalcChange = () => setCalcTick((t) => t + 1);
    const onStorage = () => {
      setDayOffset(getHijriDayOffset());
      setTestState(getRamadanTestState());
      setLocalOffsets(getPrayerOffsets(selectedCity.id));
      setStoredKhatma(readStoredKhatma());
    };

    window.addEventListener(HIJRI_OFFSET_EVENT, onHijriChange);
    window.addEventListener(RAMADAN_TEST_EVENT, onTestChange);
    window.addEventListener('prayer-offsets-updated', onOffsetsChange);
    window.addEventListener('prayer-calc-updated', onCalcChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(HIJRI_OFFSET_EVENT, onHijriChange);
      window.removeEventListener(RAMADAN_TEST_EVENT, onTestChange);
      window.removeEventListener('prayer-offsets-updated', onOffsetsChange);
      window.removeEventListener('prayer-calc-updated', onCalcChange);
      window.removeEventListener('storage', onStorage);
    };
  }, [selectedCity.id]);

  const status = useMemo(
    () => getRamadanStatus(now, dayOffset),
    // Re-evaluate only when local calendar day, sighting offset, or test mode changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now.getFullYear(), now.getMonth(), now.getDate(), dayOffset, testState.enabled, testState.day]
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
        label: 'پاشێڤ (بەسکرنا خوارنێ)',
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
        label: 'فتارە (مەغرەب)',
        targetTime: todayRow.maghrib,
        remainingSec: maghribSec - nowSec,
        kind: 'iftar' as const,
        fastProgress: progress,
      };
    }
    const nextImsakTime = tomorrowRow ? tomorrowRow.imsak : todayRow.imsak;
    const nextImsakSec = timeToSeconds(nextImsakTime);
    return {
      label: tomorrowRow ? 'پاشێڤا سبەهی' : 'پاشێڤ',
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
          <span>ئامادەکرنا خشتێ ڕەمەزانا پیرۆز...</span>
        </div>
      );
    }
    if (imsakiyah.length === 0) {
      return (
        <div className="py-6 text-center text-xs text-[#c8d4cc]">
          دەمێن خشتێ ڕەمەزانا پیرۆز نەهاتنە ئامادەکرن.
        </div>
      );
    }
    return (
      <div className="space-y-3">
        {/* Clean City & Hijri Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11.5px] text-[#d2dfd6]">
          <span className="font-bold text-[#fae39c]">
            خشتێ ڕەمەزانا پیرۆز
            <span className="mx-1.5 text-[#c8a951]/55" aria-hidden="true">·</span>
            {selectedCity.nameKu}
          </span>
          <span className="font-mono-num tabular-nums text-[#c8d4cc]">
            {status.hijriYear} هـ · {status.monthLength} ڕۆژ
          </span>
        </div>

        {/* Today's Key Fasting Highlights Strip (only when not inside sanctuary-schedule to avoid duplicating Today & Iftar) */}
        {todayRow && mode !== 'sanctuary-schedule' && (
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {
                  key: 'imsak',
                  label: 'پاشێڤا ئەڤرۆ',
                  time: todayRow.imsak,
                  icon: 'Imsak' as PrayerIconKey,
                  featured: false,
                },
                {
                  key: 'fajr',
                  label: 'سپێدەیا ئەڤرۆ',
                  time: todayRow.fajr,
                  icon: 'Fajr' as PrayerIconKey,
                  featured: false,
                },
                {
                  key: 'maghrib',
                  label: 'فتارا ئەڤرۆ',
                  time: todayRow.maghrib,
                  icon: 'Maghrib' as PrayerIconKey,
                  featured: true,
                },
              ] as const
            ).map((card) => (
              <div
                key={card.key}
                className={`rounded-2xl px-2 py-2.5 text-center flex flex-col items-center justify-between gap-1.5 ${
                  card.featured
                    ? 'sapphire-gold-card-featured'
                    : 'sapphire-gold-card'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="text-[10.5px] sm:text-[11px] font-bold text-[#fae39c]">
                    {card.label}
                  </div>
                  <div
                    dir="ltr"
                    className="font-mono-num tabular-nums text-xs sm:text-base font-extrabold text-[#fff8dc]"
                  >
                    {formatTime12h(card.time)}
                  </div>
                </div>
                <div className="w-full pt-1.5 flex flex-col items-center">
                  <span
                    aria-hidden="true"
                    className="w-10 h-px mb-1.5"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(246,212,126,0.45) 50%, transparent 100%)',
                    }}
                  />
                  <PrayerIcon
                    prayer={card.icon}
                    active={card.featured}
                    className="w-5 h-5 sm:w-6 sm:h-6"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Full-Width All-Visible 7-Column Ramadan Imsakiyah Table */}
        <div className="rounded-2xl border border-[#c8a951]/32 bg-[#04110e]/95 overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
          <div className="overflow-x-auto">
            <table className="w-full table-fixed sm:table-auto text-center border-collapse">
              <thead className="sticky top-0 z-20 bg-[#071f17] border-b border-[#c8a951]/32">
                <tr className="text-[#fae39c] font-bold text-[10px] sm:text-xs">
                  <th className="w-[22%] sm:w-auto py-2.5 pr-2 pl-1 sm:px-3 text-right whitespace-nowrap">
                    ڕۆژ
                  </th>
                  <th className="w-[13%] sm:w-auto py-2.5 px-0.5 sm:px-2.5 bg-[#c8a951]/[0.08] whitespace-nowrap">
                    پاشێڤ
                  </th>
                  <th className="w-[13%] sm:w-auto py-2.5 px-0.5 sm:px-2.5 whitespace-nowrap">
                    سپێدە
                  </th>
                  <th className="w-[13%] sm:w-auto py-2.5 px-0.5 sm:px-2.5 text-[#d7dfd9] whitespace-nowrap">
                    نیڤرۆ
                  </th>
                  <th className="w-[13%] sm:w-auto py-2.5 px-0.5 sm:px-2.5 text-[#d7dfd9] whitespace-nowrap">
                    ئێڤار
                  </th>
                  <th className="w-[13%] sm:w-auto py-2.5 px-0.5 sm:px-2.5 bg-emerald-500/[0.1] text-[#9efbd2] whitespace-nowrap">
                    فتارە
                  </th>
                  <th className="w-[13%] sm:w-auto py-2.5 px-0.5 sm:px-2.5 text-[#d7dfd9] whitespace-nowrap">
                    عەیشا
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c8a951]/14 text-[#ede9dc] text-[10.5px] sm:text-xs">
                {imsakiyah.map((row) => (
                  <tr
                    key={row.isoDate}
                    className={
                      row.isToday
                        ? 'bg-gradient-to-l from-[#154533] via-[#0f3425] to-[#082118] text-[#fff8dc] font-bold'
                        : 'odd:bg-[#04140f]/60 even:bg-[#030e0b]/80 hover:bg-[#0b231c]/75 transition-colors'
                    }
                  >
                    <td
                      className={`py-2 pr-2 pl-1 sm:px-3 text-right align-middle ${
                        row.isToday ? 'text-[#fae39c]' : 'text-[#e8e4d8]'
                      }`}
                    >
                      <div className="flex items-center gap-1 leading-tight whitespace-nowrap">
                        <span className="font-mono-num tabular-nums font-bold text-[11px] sm:text-xs">
                          {row.hijriDay}
                        </span>
                        <span className="text-[9.5px] sm:text-[11px] font-medium text-[#d2dfd6] truncate">
                          {row.weekdayKu}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-mono-num tabular-nums text-[#a9bdb0] mt-0.5 whitespace-nowrap">
                        <span>{row.gregorianLabel}</span>
                        {row.isToday && (
                          <span className="font-sans font-bold text-[#9efbd2]">· ئەڤرۆ</span>
                        )}
                      </div>
                    </td>
                    <td
                      dir="ltr"
                      className="py-2 px-0.5 sm:px-2.5 font-mono-num tabular-nums font-bold text-[#fae39c] bg-[#c8a951]/[0.05] whitespace-nowrap"
                    >
                      {compactTime12h(row.imsak)}
                    </td>
                    <td
                      dir="ltr"
                      className="py-2 px-0.5 sm:px-2.5 font-mono-num tabular-nums font-semibold whitespace-nowrap"
                    >
                      {compactTime12h(row.fajr)}
                    </td>
                    <td
                      dir="ltr"
                      className="py-2 px-0.5 sm:px-2.5 font-mono-num tabular-nums text-[#c8d4cc] whitespace-nowrap"
                    >
                      {compactTime12h(row.dhuhr)}
                    </td>
                    <td
                      dir="ltr"
                      className="py-2 px-0.5 sm:px-2.5 font-mono-num tabular-nums text-[#c8d4cc] whitespace-nowrap"
                    >
                      {compactTime12h(row.asr)}
                    </td>
                    <td
                      dir="ltr"
                      className="py-2 px-0.5 sm:px-2.5 font-mono-num tabular-nums font-bold text-[#9efbd2] bg-emerald-500/[0.06] whitespace-nowrap"
                    >
                      {compactTime12h(row.maghrib)}
                    </td>
                    <td
                      dir="ltr"
                      className="py-2 px-0.5 sm:px-2.5 font-mono-num tabular-nums text-[#c8d4cc] whitespace-nowrap"
                    >
                      {compactTime12h(row.isha)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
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
            <span>خشتێ ڕەمەزانا پیرۆز ({status.monthLength} ڕۆژ)</span>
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
              پاشێڤ (بەسکرنا خوارنێ) ١٠ خولەک بەری بانگێ سپێدێ یە · هەموو دەم ب پێوانا ئوم ئولقورا ({dayOffset >= 0 ? `+${dayOffset}` : dayOffset} ڕۆژ)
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
      className={
        compact
          ? 'space-y-4'
          : 'relative rounded-[24px] border border-[#c8a951]/40 bg-gradient-to-br from-[#071f17] via-[#051611] to-[#04110e] p-4 sm:p-6 space-y-4'
      }
    >
      {/* Top Header (Full view shows MoonStar badge; Compact Sanctuary view keeps flat live milestone strip cleanly without redundant borders) */}
      {compact ? (
        milestone && (
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#c8a951]/20">
            <div className="text-xs text-[#d2dfd6]">
              <span>مایە بۆ </span>
              <strong className="text-[#fae39c]">{milestone.label}</strong>
            </div>
            <div className="font-mono-num tabular-nums text-lg sm:text-xl font-bold text-[#fae39c] tracking-wide">
              {formatCountdownHMS(milestone.remainingSec)}
            </div>
          </div>
        )
      ) : (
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
      )}

      {/* Compact Day Switcher when Previewing Ramadan outside Sanctuary Modal */}
      {!compact && testState.enabled && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#c8a951]/30 bg-[#071f18]/90 px-3 py-2 text-[11px] text-[#fff8dc]">
          <span className="font-bold text-[#fae39c]">دیتنا ڕۆژێن ڕەمەزانێ · ڕۆژا {testState.day}</span>
          <div className="flex flex-wrap items-center gap-1">
            {[1, 15, 21, 27, 29].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setRamadanTestState(true, d)}
                className={`min-w-[28px] h-7 px-2 rounded-lg font-mono-num tabular-nums font-bold cursor-pointer transition-colors ${
                  testState.day === d
                    ? 'gold-cta'
                    : 'bg-[#04140f] border border-[#c8a951]/30 text-[#fae39c] hover:border-[#fae39c]/60'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Segmented Navigation Bar (hidden in sanctuary-schedule; focused without duplicates in sanctuary-today & prayer-summary) */}
      {!hideTabBar && (
        <div className="flex items-center gap-1 p-1 rounded-2xl border border-[#c8a951]/25 bg-[#04110e] overflow-x-auto no-scrollbar">
          {(mode === 'sanctuary-today'
            ? [
                { id: 'today' as RamadanTab, label: 'ئەڤرۆ و فتارە', Icon: MoonStar },
                { id: 'worship' as RamadanTab, label: 'پەرستنا ئەڤرۆ', Icon: Check },
              ]
            : mode === 'prayer-summary'
            ? [
                { id: 'today' as RamadanTab, label: 'ئەڤرۆ و فتارە', Icon: MoonStar },
                { id: 'imsakiyah' as RamadanTab, label: 'خشتێ ڕەمەزانا پیرۆز', Icon: CalendarDays },
              ]
            : [
                { id: 'today' as RamadanTab, label: 'ئەڤرۆ', Icon: MoonStar },
                { id: 'imsakiyah' as RamadanTab, label: 'خشتێ ڕەمەزانا پیرۆز', Icon: CalendarDays },
                { id: 'taraweeh' as RamadanTab, label: 'تەراویح و قونوت', Icon: Sparkles },
                { id: 'rulings' as RamadanTab, label: 'ئەحکامێن ڕۆژییێ', Icon: ShieldCheck },
                { id: 'worship' as RamadanTab, label: 'پەرستن', Icon: Check },
                { id: 'qadr' as RamadanTab, label: 'شەڤا قەدری', Icon: MoonStar },
                { id: 'dua_khatma' as RamadanTab, label: 'دوعا و خەتمە', Icon: HandHeart },
              ]
          ).map((tab) => {
            const active = activeTab === tab.id;
            const IconComp = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[42px] px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex-1 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active ? 'gold-cta' : 'text-[#d9d5c8] hover:bg-[#0b231c]'
                }`}
              >
                <IconComp className="w-3.5 h-3.5 shrink-0 opacity-90" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Tab: Taraweeh, Tahajjud, Witr & Qunut */}
      {activeTab === 'taraweeh' && <RamadanTaraweehWitrPanel />}

      {/* Tab: Authentic Fasting Rulings */}
      {activeTab === 'rulings' && <RamadanFastingRulingsPanel />}

      {/* Tab: Daily Worship Tracker */}
      {activeTab === 'worship' && (
        <RamadanWorshipTrackerPanel
          hijriYear={status.hijriYear}
          currentDay={status.currentDay || 1}
          monthLength={status.monthLength}
        />
      )}

      {/* Tab: Last 10 Nights & Laylat al-Qadr */}
      {activeTab === 'qadr' && (
        <LaylatAlQadrPanel
          hijriYear={status.hijriYear}
          currentDay={status.currentDay || 21}
        />
      )}

      {/* Tab 1: Today's Suhoor, Iftar & All Daily Prayers (Unified Luxury Cards with Bottom Icons) */}
      {activeTab === 'today' && (
        <div className="space-y-3.5">
          {todayRow ? (
            <>
              {/* Primary Fasting Milestones: Suhoor, Fajr, Iftar — Icon Anchored at Bottom */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {(
                  [
                    {
                      key: 'imsak',
                      title: 'پاشێڤ',
                      subtitle: 'بەسکرنا خوارنێ',
                      time: todayRow.imsak,
                      prayerKey: 'Imsak' as PrayerIconKey,
                      featured: false,
                    },
                    {
                      key: 'fajr',
                      title: 'سپێدە',
                      subtitle: 'دەستپێکا ڕۆژییێ',
                      time: todayRow.fajr,
                      prayerKey: 'Fajr' as PrayerIconKey,
                      featured: false,
                    },
                    {
                      key: 'maghrib',
                      title: 'فتارە (مەغرەب)',
                      subtitle: 'شکاندنا ڕۆژییێ',
                      time: todayRow.maghrib,
                      prayerKey: 'Maghrib' as PrayerIconKey,
                      featured: true,
                    },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.key}
                    className={`relative overflow-hidden rounded-[20px] flex flex-col items-center justify-between text-center px-2 pt-3 pb-2.5 sm:px-3.5 sm:pt-4 sm:pb-3 ${
                      item.featured
                        ? 'sapphire-gold-card-featured'
                        : 'sapphire-gold-card'
                    }`}
                  >
                    <div className="space-y-1 w-full">
                      <div
                        className={`text-[11px] sm:text-xs font-bold leading-tight ${
                          item.featured ? 'text-[#fae39c]' : 'text-[#efd077]'
                        }`}
                      >
                        {item.title}
                      </div>
                      <div
                        dir="ltr"
                        className={`font-mono-num tabular-nums text-[13.5px] sm:text-lg font-extrabold tracking-tight ${
                          item.featured ? 'text-[#fff8dc]' : 'text-[#f5f1e8]'
                        }`}
                      >
                        {formatTime12h(item.time)}
                      </div>
                      <div
                        className={`text-[9.5px] sm:text-[10.5px] leading-tight ${
                          item.featured ? 'text-[#efd077]/90' : 'text-[#c8d4cc]/80'
                        }`}
                      >
                        {item.subtitle}
                      </div>
                    </div>

                    {/* Lower Emerald-Gold Tray + Centered Bottom Icon (ئایکۆن ل خوارێ) */}
                    <div className="w-full pt-2 mt-2 flex flex-col items-center relative">
                      <span
                        aria-hidden="true"
                        className="w-4/5 h-px mb-2"
                        style={{
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(246,212,126,0.48) 50%, transparent 100%)',
                        }}
                      />
                      <PrayerIcon
                        prayer={item.prayerKey}
                        active={item.featured}
                        className="w-7 h-7 sm:w-8 sm:h-8 drop-shadow-[0_2px_8px_rgba(250,224,136,0.28)]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Complementary Daytime & Night Prayers of Today (Same Bottom-Icon Card Language) */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {(
                  [
                    {
                      key: 'dhuhr',
                      title: 'نیڤرۆ',
                      time: todayRow.dhuhr,
                      prayerKey: 'Dhuhr' as PrayerIconKey,
                    },
                    {
                      key: 'asr',
                      title: 'ئێڤار',
                      time: todayRow.asr,
                      prayerKey: 'Asr' as PrayerIconKey,
                    },
                    {
                      key: 'isha',
                      title: 'عەیشا',
                      time: todayRow.isha,
                      prayerKey: 'Isha' as PrayerIconKey,
                    },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.key}
                    className="sapphire-gold-card relative overflow-hidden rounded-[18px] flex flex-col items-center justify-between text-center px-2 pt-2.5 pb-2 sm:px-3 sm:pt-3 sm:pb-2.5"
                  >
                    <div className="space-y-0.5 w-full">
                      <div className="text-[11px] font-bold text-[#d2dfd6]">{item.title}</div>
                      <div
                        dir="ltr"
                        className="font-mono-num tabular-nums text-xs sm:text-sm font-bold text-[#f5f1e8]"
                      >
                        {formatTime12h(item.time)}
                      </div>
                    </div>

                    <div className="w-full pt-1.5 mt-1.5 flex flex-col items-center">
                      <span
                        aria-hidden="true"
                        className="w-3/4 h-px mb-1.5"
                        style={{
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(246,212,126,0.34) 50%, transparent 100%)',
                        }}
                      />
                      <PrayerIcon prayer={item.prayerKey} className="w-6 h-6 sm:w-7 sm:h-7" />
                    </div>
                  </div>
                ))}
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

      {/* Tab 2: 29/30-Day Ramadan Schedule Table */}
      {activeTab === 'imsakiyah' && (
        <div className="space-y-2">
          {renderImsakiyahTable()}
          <p className="text-[11px] text-[#c8d4cc]/80 text-center">
            پاشێڤ (بەسکرنا خوارنێ) ١٠ خولەک بەری بانگێ سپێدێ یە · ئوم ئولقورا ({dayOffset >= 0 ? `+${dayOffset}` : dayOffset} ڕۆژ)
          </p>
        </div>
      )}

      {/* Tab 3: Authentic Suhoor & Iftar Duas + Ramadan Khatma Progress */}
      {activeTab === 'dua_khatma' && (
        <div className="space-y-3.5">
          {/* Iftar Dua Card */}
          <div className="rounded-2xl border border-[#c8a951]/30 bg-[#071812] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#efd077]">دوعایا شکاندنا ڕۆژییێ (فتارە)</span>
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

          {/* Suhoor Intention Dua Card */}
          <div className="rounded-2xl border border-[#c8a951]/25 bg-[#051510] p-4 space-y-2 text-center">
            <span className="block text-xs font-bold text-[#efd077]">دوعایا نییەتا پاشێڤێ</span>
            <p className="font-amiri text-lg sm:text-xl leading-loose text-[#fff8dc]">
              {RAMADAN_DUAS.suhoorAr}
            </p>
            <p className="text-xs text-[#c8d4cc] leading-relaxed">
              {RAMADAN_DUAS.suhoorKu}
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
