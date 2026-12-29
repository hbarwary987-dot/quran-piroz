import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  List,
  Moon,
  Plus,
  RotateCcw,
  Square,
  Sun,
  Sunrise,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Tasbih3DHeroCard } from './Tasbih3DHeroCard';
import { SectionEmblem } from './SectionEmblem';
import { UILanguage } from '../types/quran';
import { Translations } from '../data/i18n';
import { triggerLightHaptic, triggerSuccessHaptic } from '../services/platform';
import {
  AFTER_PRAYER_AND_SLEEP_ADHKAR,
  DhikrItem,
  EVENING_ADHKAR,
  MORNING_ADHKAR,
  TASBIH_PRESETS,
  TasbihPreset,
} from '../data/adhkar';

const CUSTOM_TASBIHS_STORAGE_KEY = 'quran_custom_tasbihs';

function loadCustomTasbihs(): TasbihPreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TASBIHS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is TasbihPreset =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.arabic === 'string' &&
        item.arabic.trim().length > 0 &&
        typeof item.target === 'number'
    );
  } catch {
    return [];
  }
}

interface AdhkarTasbihViewProps {
  lang: UILanguage;
  t: Translations;
  lifetimeTasbih: number;
  onIncrementLifetimeTasbih: () => void;
  onBack?: () => void;
}

type AdhkarSubTab = 'tasbih' | 'morning' | 'evening' | 'prayer_sleep';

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
  onBack,
}) => {
  const [subTab, setSubTab] = useState<AdhkarSubTab>('tasbih');
  const [customTasbihs, setCustomTasbihs] = useState<TasbihPreset[]>(() => loadCustomTasbihs());
  const allTasbihs = useMemo(() => [...customTasbihs, ...TASBIH_PRESETS], [customTasbihs]);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(TASBIH_PRESETS[0].id);
  const [showTasbihList, setShowTasbihList] = useState(false);
  const [customText, setCustomText] = useState('');
  const [customTargetInput, setCustomTargetInput] = useState('33');
  const [customAddedNotice, setCustomAddedNotice] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [count, setCount] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [tapSignal, setTapSignal] = useState(0);
  const [dhikrCounts, setDhikrCounts] = useState<Record<string, number>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [playingDhikrId, setPlayingDhikrId] = useState<string | null>(null);
  const dhikrAudioRef = useRef<HTMLAudioElement | null>(null);
  const advanceTimeoutRef = useRef<number | null>(null);
  const customNoticeTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_TASBIHS_STORAGE_KEY, JSON.stringify(customTasbihs));
    } catch {
      // ignore storage write failure
    }
  }, [customTasbihs]);

  useEffect(() => {
    return () => {
      dhikrAudioRef.current?.pause();
      if (advanceTimeoutRef.current !== null) {
        window.clearTimeout(advanceTimeoutRef.current);
      }
      if (customNoticeTimeoutRef.current !== null) {
        window.clearTimeout(customNoticeTimeoutRef.current);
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

  const selectedPreset = useMemo(
    () => allTasbihs.find((p) => p.id === selectedPresetId) ?? allTasbihs[0],
    [allTasbihs, selectedPresetId]
  );
  const isSelectedCustom = selectedPreset.id.startsWith('custom-');
  const activeText = selectedPreset.arabic;
  const activeTarget = Math.max(1, selectedPreset.target);

  const clearPendingAdvance = () => {
    if (advanceTimeoutRef.current !== null) {
      window.clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    setIsAdvancing(false);
  };

  const handleSelectPreset = (preset: TasbihPreset) => {
    clearPendingAdvance();
    setSelectedPresetId(preset.id);
    setCount(0);
  };

  const handleStepPreset = (delta: -1 | 1) => {
    clearPendingAdvance();
    const len = allTasbihs.length;
    const idx = allTasbihs.findIndex((p) => p.id === selectedPreset.id);
    const baseIdx = idx >= 0 ? idx : 0;
    const targetIdx = (baseIdx + delta + len) % len;
    setSelectedPresetId(allTasbihs[targetIdx].id);
    setCount(0);
  };

  const handleAddCustomTasbih = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customText.trim();
    if (!trimmed) return;
    const parsedTarget = Math.max(1, Math.min(10000, parseInt(customTargetInput, 10) || 33));
    const newTasbih: TasbihPreset = {
      id: `custom-${Date.now()}`,
      arabic: trimmed,
      kurdish: 'زکرێ تایبەت یێ تە',
      english: 'Custom Dhikr',
      virtueKu: 'زکرێ تایبەت یێ هاتیە زێدەکرن',
      target: parsedTarget,
    };
    clearPendingAdvance();
    setCustomTasbihs((prev) => [newTasbih, ...prev]);
    setSelectedPresetId(newTasbih.id);
    setCount(0);
    setCustomText('');
    setCustomTargetInput('33');
    setCustomAddedNotice(true);
    if (customNoticeTimeoutRef.current !== null) {
      window.clearTimeout(customNoticeTimeoutRef.current);
    }
    customNoticeTimeoutRef.current = window.setTimeout(() => {
      setCustomAddedNotice(false);
    }, 2600);
  };

  const handleDeleteCustomTasbih = (id: string) => {
    clearPendingAdvance();
    const nextList = allTasbihs.filter((item) => item.id !== id);
    setCustomTasbihs((prev) => prev.filter((item) => item.id !== id));
    if (selectedPreset.id === id) {
      setSelectedPresetId((nextList[0] ?? TASBIH_PRESETS[0]).id);
      setCount(0);
    }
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
      triggerSuccessHaptic();

      if (autoAdvance) {
        setCount(activeTarget);
        setIsAdvancing(true);
        if (advanceTimeoutRef.current !== null) {
          window.clearTimeout(advanceTimeoutRef.current);
        }
        advanceTimeoutRef.current = window.setTimeout(() => {
          advanceTimeoutRef.current = null;
          const idx = allTasbihs.findIndex((p) => p.id === selectedPreset.id);
          const nextIdx = idx >= 0 ? (idx + 1) % allTasbihs.length : 0;
          setSelectedPresetId(allTasbihs[nextIdx].id);
          setCount(0);
          setIsAdvancing(false);
        }, 520);
      } else {
        setCount(next);
      }
    } else {
      setCount(next);
      if (soundEnabled) playSubtleClickChime(false);
      triggerLightHaptic();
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
        ? 'border-amber-400/35 bg-gradient-to-l from-amber-500/12 to-[#071f18]/90 backdrop-blur-md'
        : atmosphere === 'evening'
          ? 'border-sky-400/35 bg-gradient-to-l from-sky-500/12 to-[#071f18]/90 backdrop-blur-md'
          : 'border-[#fae39c]/32 bg-[#071f18]/88 backdrop-blur-md';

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
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#071f18]/88 border border-[#fae39c]/30 text-xs font-semibold text-[#efd077] cursor-pointer whitespace-nowrap"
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
            className="liquid-gold-progress w-full h-2.5 rounded-full overflow-hidden appearance-none [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fbe6a2] [&::-webkit-progress-value]:via-[#dfa742] [&::-webkit-progress-value]:to-[#a66d17] [&::-moz-progress-bar]:bg-[#e4ba5a]"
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
                className={`emerald-card rounded-3xl p-5 sm:p-6 space-y-3.5 transition-colors ${
                  done ? 'border-emerald-400/60 bg-[#0d271d]/95' : ''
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
                            : 'bg-[#071f18]/86 border-[#c8a951]/25 text-[#efd077] hover:border-[#efd077]/60'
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
                      className="w-8 h-8 rounded-xl bg-[#071f18]/86 border border-[#c8a951]/25 text-[#efd077] flex items-center justify-center cursor-pointer"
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

                <div className="ivory-reading-sheet rounded-2xl px-4 py-3.5">
                  <p dir="rtl" className="font-quran font-normal text-2xl sm:text-[27px] text-[#0e2a20] leading-[2.1] drop-shadow-[0_1px_0_rgba(255,255,255,0.75)]">
                    {item.arabic}
                  </p>
                </div>

                <p
                  dir={lang === 'en' ? 'ltr' : 'rtl'}
                  className="text-xs sm:text-sm text-[#dce5df] leading-relaxed"
                >
                  {lang === 'en' ? item.english : item.kurdish}
                </p>

                <p className="text-[11px] sm:text-xs text-[#9eb2a5] bg-[#071f18]/88 px-3.5 py-2.5 rounded-2xl border border-[#c8a951]/15">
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
                      if (next >= item.target) {
                        triggerSuccessHaptic();
                      } else {
                        triggerLightHaptic();
                      }
                    }}
                    className={`flex-1 sm:flex-none min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-bold tabular-nums transition-all cursor-pointer whitespace-nowrap ${
                      done
                        ? 'gold-cta'
                        : 'bg-[#071f18]/86 border border-[#c8a951]/45 text-[#efd077] hover:border-[#efd077] active:scale-[0.98]'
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
        <div className="flex items-center gap-4 min-w-0">
          <SectionEmblem id="adhkar" sizeClassName="w-12 h-12 sm:w-[52px] sm:h-[52px]" />
          <div className="min-w-0">
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f4d787]">
              {t.adhkarTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">
              تەسبیحا دەستی · زکرێ سپێدە و ئێڤاران · پشتی نڤێژان و نڤستنێ
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#071f18]/86 border border-[#fae39c]/32 text-xs font-semibold text-[#efd077] cursor-pointer whitespace-nowrap"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundEnabled ? 'دەنگ هەیە' : 'بێ دەنگ'}</span>
          </button>

          <span className="min-h-[40px] inline-flex items-center px-4 py-1.5 rounded-xl gold-cta text-xs font-bold tabular-nums whitespace-nowrap">
            {t.totalCount}: {lifetimeTasbih.toLocaleString()}
          </span>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-4 min-h-[40px] rounded-xl bg-[#071f18]/86 border border-[#fae39c]/35 text-xs sm:text-sm font-bold text-[#f2d289] hover:border-[#fae39c] hover:bg-[#0d2d23] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowRight className="w-4 h-4" />
              <span>سەرەکی</span>
            </button>
          )}
        </div>
      </div>

      {/* Dedicated 4-Tab Sanctuary Switcher */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => setSubTab('tasbih')}
          className={`min-h-[44px] px-3 py-2 text-xs sm:text-sm font-bold rounded-2xl transition-colors whitespace-nowrap cursor-pointer ${
            subTab === 'tasbih' ? 'gold-cta' : 'emerald-card text-[#c8d4cc] hover:text-white'
          }`}
        >
          تەسبیح ({allTasbihs.length})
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
          <span className="truncate">پشتی نڤێژان و نڤستنێ</span>
        </button>
      </div>

      {/* 1. PRO 3D DIGITAL PRAYER BEAD SANCTUARY + WORKING CUSTOM ADD + COLLAPSIBLE LIST */}
      {subTab === 'tasbih' && (
        <div className="max-w-3xl mx-auto space-y-4">
          {/* PRO 3D Hero Counter Card */}
          <Tasbih3DHeroCard
            arabicText={activeText}
            meaningText={
              lang === 'en' ? selectedPreset.english : selectedPreset.kurdish
            }
            virtueText={selectedPreset.virtueKu}
            count={count}
            target={activeTarget}
            rounds={rounds}
            tapSignal={tapSignal}
            tapLabel={t.tapToCount}
            autoAdvance={autoAdvance}
            isAdvancing={isAdvancing}
            isCustom={isSelectedCustom}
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

          {/* Working Custom Tasbih Add Form */}
          <form
            onSubmit={handleAddCustomTasbih}
            className="emerald-card rounded-3xl p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#efd077] flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" />
                <span>زێدەکرنا تەسبیحا تایبەت</span>
              </p>
              {customAddedNotice && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                  <Check className="w-3.5 h-3.5" />
                  <span>هاتە زێدەکرن بۆ لیستێ</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                type="text"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="زکرێ خۆ بنڤیسە وەک: اللهم اغفر لي..."
                aria-label="زکرێ تایبەت"
                className="flex-1 min-w-[180px] min-h-[44px] px-3.5 py-2 rounded-xl bg-[#071f18]/88 border border-[#fae39c]/30 text-xs sm:text-sm text-white placeholder:text-[#7c9487] focus:outline-none focus:border-[#efd077]"
              />
              <input
                type="text"
                inputMode="numeric"
                value={customTargetInput}
                onChange={(e) => setCustomTargetInput(e.target.value.replace(/[^\d]/g, ''))}
                placeholder="33"
                aria-label="ژمارە"
                className="w-16 min-h-[44px] px-2 py-2 rounded-xl bg-[#071f18]/88 border border-[#fae39c]/30 text-xs sm:text-sm text-center text-white tabular-nums focus:outline-none focus:border-[#efd077]"
              />
              <button
                type="submit"
                disabled={!customText.trim()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl gold-cta text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.98] transition-all"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>زێدەبکە</span>
              </button>
            </div>
          </form>

          {/* Hidden / Collapsible Tasbih List Toggle + Expandable Drawer */}
          <div className="emerald-card rounded-3xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTasbihList((prev) => !prev)}
              aria-expanded={showTasbihList}
              className="w-full min-h-[52px] p-4 bg-[#071f18]/78 hover:bg-[#0b2a21] flex items-center justify-between gap-3 text-start transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#0c2920] border border-[#fae39c]/35 flex items-center justify-center shrink-0 text-[#efd077]">
                  <List className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#efd077] truncate">
                    لیستا تەسبیحان ({allTasbihs.length})
                  </p>
                  <p className="text-[11px] text-[#9eb2a5] truncate">
                    {showTasbihList
                      ? 'بۆ ڤەشارتنا لیستێ لێبدە'
                      : `یا هەلبژارتی: ${selectedPreset.arabic}`}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#051812] border border-[#fae39c]/30 text-xs font-semibold text-[#fae7a5] whitespace-nowrap shrink-0">
                <span>{showTasbihList ? 'ڤەشارتن' : 'ڤەکرن'}</span>
                {showTasbihList ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </button>

            {showTasbihList && (
              <div className="border-t border-[#c8a951]/20 divide-y divide-[#c8a951]/15 max-h-[460px] overflow-y-auto">
                {allTasbihs.map((preset) => {
                  const active = preset.id === selectedPreset.id;
                  const isCustomItem = preset.id.startsWith('custom-');
                  return (
                    <div
                      key={preset.id}
                      className={`flex items-stretch transition-colors ${
                        active ? 'bg-[#e4ba5a]/16' : 'hover:bg-white/5'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectPreset(preset);
                          setShowTasbihList(false);
                        }}
                        className="flex-1 text-start p-4 cursor-pointer min-w-0"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p
                            dir="rtl"
                            className={`font-quran font-normal text-lg sm:text-xl leading-relaxed ${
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

                      {isCustomItem && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomTasbih(preset.id)}
                          aria-label="ژێبرنا تەسبیحا تایبەت"
                          title="ژێبرن"
                          className="px-3.5 flex items-center justify-center text-[#9eb2a5] hover:text-rose-300 border-s border-[#c8a951]/15 cursor-pointer transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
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
    </div>
  );
};
