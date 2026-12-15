import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Copy,
  Moon,
  Plus,
  RotateCcw,
  Square,
  Sun,
  Sunrise,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Tasbih3DHeroCard } from './Tasbih3DHeroCard';
import { UILanguage } from '../types/quran';
import { Translations } from '../data/i18n';
import {
  AFTER_PRAYER_AND_SLEEP_ADHKAR,
  DhikrItem,
  EVENING_ADHKAR,
  MORNING_ADHKAR,
  QURAN_DUAS,
  TASBIH_PRESETS,
} from '../data/adhkar';
import { SURAHS } from '../data/surahs';
import { getBadiniTafsirForAyah, loadBadiniTafsirLines } from '../services/badiniTafsir';

interface AdhkarTasbihViewProps {
  lang: UILanguage;
  t: Translations;
  lifetimeTasbih: number;
  onIncrementLifetimeTasbih: () => void;
  onJumpToAyah: (surahNumber: number, ayahNumber: number) => void;
}

type AdhkarSubTab = 'tasbih' | 'morning' | 'evening' | 'prayer_sleep' | 'duas';

function playSubtleClickChime(completed = false) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(completed ? 880 : 560, ctx.currentTime);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (completed ? 0.25 : 0.06));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (completed ? 0.26 : 0.07));
    setTimeout(() => ctx.close().catch(() => null), 400);
  } catch {
    // ignore WebAudio restrictions
  }
}

export const AdhkarTasbihView: React.FC<AdhkarTasbihViewProps> = ({
  lang,
  t,
  lifetimeTasbih,
  onIncrementLifetimeTasbih,
  onJumpToAyah,
}) => {
  const [subTab, setSubTab] = useState<AdhkarSubTab>('tasbih');
  const [selectedPreset, setSelectedPreset] = useState(TASBIH_PRESETS[0]);
  const [customText, setCustomText] = useState('');
  const [customTarget, setCustomTarget] = useState(33);
  const [usingCustom, setUsingCustom] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [count, setCount] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [tapSignal, setTapSignal] = useState(0);
  const [dhikrCounts, setDhikrCounts] = useState<Record<string, number>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [badiniLines, setBadiniLines] = useState<string[] | null>(null);
  const [playingDhikrId, setPlayingDhikrId] = useState<string | null>(null);
  const dhikrAudioRef = useRef<HTMLAudioElement | null>(null);
  const advanceTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    loadBadiniTafsirLines()
      .then((lines) => {
        if (active) setBadiniLines(lines);
      })
      .catch(() => null);
    return () => {
      active = false;
      if (dhikrAudioRef.current) {
        dhikrAudioRef.current.pause();
      }
      if (advanceTimeoutRef.current !== null) {
        window.clearTimeout(advanceTimeoutRef.current);
      }
    };
  }, []);

  const stopDhikrAudio = () => {
    if (dhikrAudioRef.current) {
      dhikrAudioRef.current.pause();
      dhikrAudioRef.current.currentTime = 0;
    }
    setPlayingDhikrId(null);
  };

  const toggleDhikrAudio = (item: DhikrItem) => {
    if (!item.audioUrl) return;
    if (playingDhikrId === item.id) {
      stopDhikrAudio();
      return;
    }
    try {
      if (!dhikrAudioRef.current) {
        dhikrAudioRef.current = new Audio();
      }
      const el = dhikrAudioRef.current;
      el.pause();
      el.src = item.audioUrl;
      el.onended = () => setPlayingDhikrId(null);
      el.onerror = () => setPlayingDhikrId(null);
      el.play()
        .then(() => setPlayingDhikrId(item.id))
        .catch(() => setPlayingDhikrId(null));
    } catch {
      setPlayingDhikrId(null);
    }
  };

  const activeText = usingCustom && customText.trim() ? customText.trim() : selectedPreset.arabic;
  const activeTarget = usingCustom ? Math.max(1, customTarget) : selectedPreset.target;

  const clearPendingAdvance = () => {
    if (advanceTimeoutRef.current !== null) {
      window.clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    setIsAdvancing(false);
  };

  const handleSelectPreset = (preset: (typeof TASBIH_PRESETS)[number]) => {
    clearPendingAdvance();
    setUsingCustom(false);
    setSelectedPreset(preset);
    setCount(0);
  };

  const handleStepPreset = (delta: -1 | 1) => {
    clearPendingAdvance();
    const len = TASBIH_PRESETS.length;
    if (usingCustom) {
      setUsingCustom(false);
      setSelectedPreset(TASBIH_PRESETS[delta > 0 ? 0 : len - 1]);
      setCount(0);
      return;
    }
    const idx = TASBIH_PRESETS.findIndex((p) => p.id === selectedPreset.id);
    const baseIdx = idx >= 0 ? idx : 0;
    const targetIdx = (baseIdx + delta + len) % len;
    setSelectedPreset(TASBIH_PRESETS[targetIdx]);
    setCount(0);
  };

  const handleResetTasbih = () => {
    clearPendingAdvance();
    setCount(0);
  };

  const handleTap = () => {
    if (isAdvancing) return;

    const next = count + 1;
    setTapSignal((s) => s + 1);
    onIncrementLifetimeTasbih();

    if (next >= activeTarget) {
      if (next === activeTarget || autoAdvance) {
        setRounds((r) => r + 1);
      }
      if (soundEnabled) playSubtleClickChime(true);
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([25, 35, 25]);
      }

      if (autoAdvance) {
        setCount(activeTarget);
        setIsAdvancing(true);
        if (advanceTimeoutRef.current !== null) {
          window.clearTimeout(advanceTimeoutRef.current);
        }
        advanceTimeoutRef.current = window.setTimeout(() => {
          advanceTimeoutRef.current = null;
          if (!usingCustom) {
            const idx = TASBIH_PRESETS.findIndex((p) => p.id === selectedPreset.id);
            const nextIdx = idx >= 0 ? (idx + 1) % TASBIH_PRESETS.length : 0;
            setSelectedPreset(TASBIH_PRESETS[nextIdx]);
          }
          setCount(0);
          setIsAdvancing(false);
        }, 520);
      } else {
        setCount(next);
      }
    } else {
      setCount(next);
      if (soundEnabled) playSubtleClickChime(false);
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(16);
      }
    }
  };

  const renderDhikrList = (
    items: DhikrItem[],
    listTitle: string,
    accentBadge: string,
    atmosphere: 'morning' | 'evening' | 'sleep'
  ) => {
    const completedCount = items.filter((it) => (dhikrCounts[it.id] ?? 0) >= it.target).length;
    const listProgress = Math.round((completedCount / items.length) * 100);
    const toneClass =
      atmosphere === 'morning'
        ? 'border-amber-400/35 bg-gradient-to-l from-amber-500/10 to-[#071812]'
        : atmosphere === 'evening'
          ? 'border-sky-400/35 bg-gradient-to-l from-sky-500/10 to-[#071812]'
          : 'border-[#c8a951]/35 bg-[#071812]';

    return (
      <div className="space-y-4">
        {/* Progress Header */}
        <div className={`rounded-3xl p-4 sm:p-5 space-y-3 border ${toneClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-amiri text-xl sm:text-2xl font-bold text-white">{listTitle}</h2>
              <p className="text-xs text-[#b7c8be]">{accentBadge}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3.5 py-1.5 rounded-xl gold-cta text-xs font-bold tabular-nums">
                {completedCount} / {items.length} تەمام
              </span>
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setDhikrCounts((prev) => {
                      const next = { ...prev };
                      items.forEach((it) => {
                        delete next[it.id];
                      });
                      return next;
                    });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#071812] border border-[#c8a951]/30 text-xs font-semibold text-[#efd077] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>سفرکرن</span>
                </button>
              )}
            </div>
          </div>

          <progress
            value={listProgress}
            max={100}
            aria-label={listTitle}
            className="w-full h-2 rounded-full overflow-hidden appearance-none bg-[#04110d] [&::-webkit-progress-bar]:bg-[#04110d] [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fae6a2] [&::-webkit-progress-value]:to-[#c99230] [&::-moz-progress-bar]:bg-[#e4ba5a]"
          />
        </div>

        {/* All Adhkar Cards */}
        <div className="space-y-3.5">
          {items.map((item) => {
            const current = dhikrCounts[item.id] ?? 0;
            const done = current >= item.target;

            return (
              <div
                key={item.id}
                className={`emerald-card rounded-3xl p-5 sm:p-6 space-y-3 transition-colors ${
                  done ? 'border-emerald-400/60 bg-[#0d271d]' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#c8a951]/15">
                  <span className="text-xs sm:text-sm font-bold text-[#efd077]">{item.titleKu}</span>
                  <div className="flex items-center gap-2">
                    {item.audioUrl && (
                      <button
                        type="button"
                        onClick={() => toggleDhikrAudio(item)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                          playingDhikrId === item.id
                            ? 'gold-cta border-[#efd077]'
                            : 'bg-[#071812] border-[#c8a951]/25 text-[#efd077] hover:border-[#efd077]/60'
                        }`}
                        aria-label="گوهداری بکە"
                      >
                        {playingDhikrId === item.id ? (
                          <Square className="w-3 h-3 fill-current" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {playingDhikrId === item.id ? 'ڕاوەستە' : item.reciterKu || 'گوهداری'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`${item.arabic}\n${item.kurdish}`);
                        setCopiedId(item.id);
                        setTimeout(() => setCopiedId(null), 1500);
                      }}
                      className="w-8 h-8 rounded-xl bg-[#071812] border border-[#c8a951]/25 text-[#efd077] flex items-center justify-center cursor-pointer"
                      aria-label="کۆپی"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <p dir="rtl" className="font-quran text-2xl sm:text-[27px] text-white leading-[2.15]">
                  {item.arabic}
                </p>

                <p
                  dir={lang === 'en' ? 'ltr' : 'rtl'}
                  className="text-xs sm:text-sm text-[#dce5df] leading-relaxed"
                >
                  {lang === 'en' ? item.english : item.kurdish}
                </p>

                <p className="text-[11px] sm:text-xs text-[#9eb2a5] bg-[#071812]/90 px-3.5 py-2.5 rounded-2xl border border-[#c8a951]/15">
                  {item.virtueKu}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (done) return;
                      const next = current + 1;
                      setDhikrCounts((prev) => ({ ...prev, [item.id]: next }));
                      onIncrementLifetimeTasbih();
                      if (soundEnabled) playSubtleClickChime(next >= item.target);
                      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                        navigator.vibrate(next >= item.target ? [25, 35, 25] : 14);
                      }
                    }}
                    className={`flex-1 sm:flex-none min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-bold tabular-nums transition-all cursor-pointer whitespace-nowrap ${
                      done
                        ? 'gold-cta'
                        : 'bg-[#071812] border border-[#c8a951]/45 text-[#efd077] hover:border-[#efd077] active:scale-[0.98]'
                    }`}
                  >
                    {done && <CheckCheck className="w-4 h-4" />}
                    <span>
                      {current} / {item.target} · {done ? 'تەمام بوو' : 'لێبدە بۆ هژمارتنێ'}
                    </span>
                  </button>

                  {current > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDhikrCounts((prev) => ({ ...prev, [item.id]: 0 }))
                      }
                      className="text-xs text-[#9eb2a5] hover:text-white px-3 py-1.5 cursor-pointer"
                    >
                      {t.resetCounter}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const tabStats = useMemo(
    () => ({
      morningDone: MORNING_ADHKAR.filter((i) => (dhikrCounts[i.id] ?? 0) >= i.target).length,
      eveningDone: EVENING_ADHKAR.filter((i) => (dhikrCounts[i.id] ?? 0) >= i.target).length,
    }),
    [dhikrCounts]
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 space-y-6">
      {/* Sanctuary Header */}
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f4d787]">
            {t.adhkarTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">
            تەسبیحا دەستی · زکرێ سپێدە و ئێڤاران · پشتی نڤێژان · دوعایێن قورئانی
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl emerald-card text-xs font-semibold text-[#efd077] cursor-pointer whitespace-nowrap"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundEnabled ? 'دەنگ هەیە' : 'بێ دەنگ'}</span>
          </button>

          <span className="min-h-[40px] inline-flex items-center px-4 py-1.5 rounded-xl gold-cta text-xs font-bold tabular-nums whitespace-nowrap">
            {t.totalCount}: {lifetimeTasbih.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Dedicated 5-Tab Sanctuary Switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        <button
          type="button"
          onClick={() => setSubTab('tasbih')}
          className={`min-h-[44px] px-3 py-2 text-xs sm:text-sm font-bold rounded-2xl transition-colors whitespace-nowrap cursor-pointer ${
            subTab === 'tasbih' ? 'gold-cta' : 'emerald-card text-[#c8d4cc] hover:text-white'
          }`}
        >
          تەسبیح ({TASBIH_PRESETS.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('morning')}
          className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-bold rounded-2xl transition-colors whitespace-nowrap cursor-pointer ${
            subTab === 'morning' ? 'gold-cta' : 'emerald-card text-[#c8d4cc] hover:text-white'
          }`}
        >
          <Sunrise className="w-4 h-4 shrink-0" />
          <span className="truncate">سپێدە ({tabStats.morningDone}/{MORNING_ADHKAR.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('evening')}
          className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-bold rounded-2xl transition-colors whitespace-nowrap cursor-pointer ${
            subTab === 'evening' ? 'gold-cta' : 'emerald-card text-[#c8d4cc] hover:text-white'
          }`}
        >
          <Moon className="w-4 h-4 shrink-0" />
          <span className="truncate">ئێڤار ({tabStats.eveningDone}/{EVENING_ADHKAR.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('prayer_sleep')}
          className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-bold rounded-2xl transition-colors whitespace-nowrap cursor-pointer ${
            subTab === 'prayer_sleep' ? 'gold-cta' : 'emerald-card text-[#c8d4cc] hover:text-white'
          }`}
        >
          <Sun className="w-4 h-4 shrink-0" />
          <span className="truncate">پشتی نڤێژان و خەو</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('duas')}
          className={`min-h-[44px] col-span-2 sm:col-span-1 px-3 py-2 text-xs sm:text-sm font-bold rounded-2xl transition-colors whitespace-nowrap cursor-pointer ${
            subTab === 'duas' ? 'gold-cta' : 'emerald-card text-[#c8d4cc] hover:text-white'
          }`}
        >
          دوعایێن قورئانی ({QURAN_DUAS.length})
        </button>
      </div>

      {/* 1. ALL TASBIHS + PRO 3D DIGITAL PRAYER BEAD SANCTUARY */}
      {subTab === 'tasbih' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* PRO 3D Hero Counter Card + Quick Controls */}
          <div className="lg:col-span-7 order-1 lg:order-2 space-y-3 lg:sticky lg:top-24">
            <Tasbih3DHeroCard
              arabicText={activeText}
              meaningText={
                !usingCustom
                  ? lang === 'en'
                    ? selectedPreset.english
                    : selectedPreset.kurdish
                  : undefined
              }
              virtueText={!usingCustom ? selectedPreset.virtueKu : undefined}
              count={count}
              target={activeTarget}
              rounds={rounds}
              tapSignal={tapSignal}
              tapLabel={t.tapToCount}
              autoAdvance={autoAdvance}
              isAdvancing={isAdvancing}
              isCustom={usingCustom}
              onToggleAutoAdvance={() => {
                setAutoAdvance((prev) => {
                  const next = !prev;
                  if (!next) clearPendingAdvance();
                  return next;
                });
              }}
              onTap={handleTap}
            />

            {/* Previous / Reset / Next Quick Controls under the Hero */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => handleStepPreset(-1)}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-2xl emerald-card text-xs sm:text-sm font-bold text-[#efd077] hover:border-[#efd077] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <ChevronRight className="w-4 h-4 shrink-0" />
                <span>پێشتر</span>
              </button>

              <button
                type="button"
                onClick={handleResetTasbih}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-2xl emerald-card text-xs sm:text-sm font-bold text-[#dce5df] hover:text-[#efd077] hover:border-[#efd077] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>{t.resetCounter}</span>
              </button>

              <button
                type="button"
                onClick={() => handleStepPreset(1)}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-2xl emerald-card text-xs sm:text-sm font-bold text-[#efd077] hover:border-[#efd077] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <span>یا دیڤدا</span>
                <ChevronLeft className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>

          {/* Complete 16-item Tasbih List & Custom Input */}
          <div className="lg:col-span-5 order-2 lg:order-1 emerald-card rounded-3xl overflow-hidden flex flex-col max-h-[640px]">
            <div className="p-4 border-b border-[#c8a951]/20 bg-[#071812] flex items-center justify-between">
              <span className="text-xs font-bold text-[#efd077]">
                زیکر و تەسبیحێن سوننەت ({TASBIH_PRESETS.length})
              </span>
              <span className="text-[11px] text-[#9eb2a5]">ئێکێ هەلبژێرە</span>
            </div>

            <div className="divide-y divide-[#c8a951]/15 overflow-y-auto flex-1">
              {TASBIH_PRESETS.map((preset) => {
                const active = !usingCustom && preset.id === selectedPreset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`w-full text-start p-4 transition-colors cursor-pointer ${
                      active ? 'bg-[#e4ba5a]/16' : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p
                        dir="rtl"
                        className={`font-quran text-lg sm:text-xl leading-relaxed ${
                          active ? 'text-[#f4d787]' : 'text-white'
                        }`}
                      >
                        {preset.arabic}
                      </p>
                      <span
                        className={`text-xs font-bold tabular-nums shrink-0 ${
                          active ? 'text-[#f4d787]' : 'text-[#9eb2a5]'
                        }`}
                      >
                        {preset.target}×
                      </span>
                    </div>
                    <p className="text-xs text-[#c8d4cc] mt-1">
                      {lang === 'en' ? preset.english : preset.kurdish}
                    </p>
                    <p className="text-[11px] text-[#9eb2a5] mt-1">{preset.virtueKu}</p>
                  </button>
                );
              })}
            </div>

            {/* Custom Zikr Input */}
            <div className="p-4 space-y-2.5 bg-[#071812] border-t border-[#c8a951]/25">
              <p className="text-xs font-bold text-[#efd077] flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" />
                <span>زکرێ تایبەت یێ خۆ بنڤیسە</span>
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customText}
                  onChange={(e) => {
                    clearPendingAdvance();
                    setCustomText(e.target.value);
                    setUsingCustom(true);
                  }}
                  placeholder="وەک: اللهم اغفر لي وارحمني..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#04110d] border border-[#c8a951]/30 text-xs text-white focus:outline-none focus:border-[#efd077]"
                />
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={customTarget}
                  onChange={(e) => setCustomTarget(Number(e.target.value) || 33)}
                  className="w-18 px-2 py-2.5 rounded-xl bg-[#04110d] border border-[#c8a951]/30 text-xs text-center text-white tabular-nums focus:outline-none focus:border-[#efd077]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. DEDICATED MORNING ADHKAR LIST */}
      {subTab === 'morning' &&
        renderDhikrList(
          MORNING_ADHKAR,
          'زکرێ سپێدەهیان یێ تەمام (أذكار الصباح)',
          'هەمی ٢٠ زیکر و دوعایێن دروستێن سپێدێ ژ حەصنولموسلمی',
          'morning'
        )}

      {/* 3. DEDICATED EVENING ADHKAR LIST */}
      {subTab === 'evening' &&
        renderDhikrList(
          EVENING_ADHKAR,
          'زکرێ ئێڤاران یێ تەمام (أذكار المساء)',
          'هەمی ٢٠ زیکر و دوعایێن دروستێن ئێڤاری بۆ پاراستنێ هەتا سپێدێ',
          'evening'
        )}

      {/* 4. AFTER-PRAYER & SLEEP ADHKAR */}
      {subTab === 'prayer_sleep' &&
        renderDhikrList(
          AFTER_PRAYER_AND_SLEEP_ADHKAR,
          'زکرێ پشتی نڤێژان و بەری نڤستنێ',
          'زیکرێن سوننەت پاش هەمی نڤێژێن فەرز و بەری نڤستنێ',
          'sleep'
        )}

      {/* 5. QURANIC DUAS */}
      {subTab === 'duas' && (
        <div className="space-y-3.5">
          {QURAN_DUAS.map((dua) => {
            const surah = SURAHS.find((s) => s.number === dua.surah);
            const tafsirBadini = badiniLines
              ? dua.id === 'musa-sharh'
                ? [25, 26, 27, 28]
                    .map((a) => getBadiniTafsirForAyah(badiniLines, dua.surah, a))
                    .filter(Boolean)
                    .join(' ')
                : getBadiniTafsirForAyah(badiniLines, dua.surah, dua.ayah)
              : '';
            return (
              <div key={dua.id} className="emerald-card rounded-3xl p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[#c8a951]/15">
                  <p className="text-xs text-[#9eb2a5]">
                    <span className="font-bold text-[#efd077]">
                      {surah?.nameAr} ({dua.surah}:{dua.ayah})
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{lang === 'en' ? dua.occasionEn : dua.occasionKu}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const copyText = tafsirBadini
                          ? `${dua.arabic}\n${dua.kurdish}\n\nتەفسیرا بادینی:\n${tafsirBadini}`
                          : `${dua.arabic}\n${dua.kurdish}`;
                        navigator.clipboard.writeText(copyText);
                        setCopiedId(dua.id);
                        setTimeout(() => setCopiedId(null), 1500);
                      }}
                      className="w-9 h-9 rounded-xl bg-[#071812] border border-[#c8a951]/30 text-[#efd077] flex items-center justify-center cursor-pointer"
                    >
                      {copiedId === dua.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToAyah(dua.surah, dua.ayah)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl gold-cta text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <span>{t.openSurah}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p dir="rtl" className="font-quran text-2xl sm:text-3xl text-white leading-loose">
                  {dua.arabic}
                </p>

                <p
                  dir={lang === 'en' ? 'ltr' : 'rtl'}
                  className="text-sm text-[#c8d4cc] leading-relaxed"
                >
                  {lang === 'en' ? dua.english : dua.kurdish}
                </p>

                {tafsirBadini && (
                  <div
                    dir="rtl"
                    className="rounded-2xl bg-[#071812] border border-[#c8a951]/25 p-4 space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#efd077]">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>تەفسیرا بادینی (تەفسیرا ساناهی)</span>
                    </div>
                    <p className="text-sm text-[#e6ebe8] leading-loose">{tafsirBadini}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
