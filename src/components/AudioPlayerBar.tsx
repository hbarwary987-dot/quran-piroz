import React from 'react';
import { Pause, Play, Repeat, SkipBack, SkipForward, Volume2, X } from 'lucide-react';
import { AyahData, UILanguage } from '../types/quran';
import { Translations } from '../data/i18n';
import { RECITERS, SURAHS } from '../data/surahs';

interface AudioPlayerBarProps {
  currentAyah: AyahData | null;
  isPlaying: boolean;
  reciterId: string;
  playbackRate: number;
  repeatCount: number; // 1 = off, 3, 5, 999 = infinite
  repeatRemaining: number;
  progressPercent: number;
  lang: UILanguage;
  t: Translations;
  onTogglePlay: () => void;
  onNextAyah: () => void;
  onPrevAyah: () => void;
  onChangeSpeed: () => void;
  onCycleRepeat: () => void;
  onJumpToPlaying: () => void;
  onClose: () => void;
}

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  currentAyah,
  isPlaying,
  reciterId,
  playbackRate,
  repeatCount,
  repeatRemaining,
  progressPercent,
  lang,
  t,
  onTogglePlay,
  onNextAyah,
  onPrevAyah,
  onChangeSpeed,
  onCycleRepeat,
  onJumpToPlaying,
  onClose,
}) => {
  if (!currentAyah) return null;

  const surah = SURAHS.find((s) => s.number === currentAyah.surahNumber);
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  const reciterName = `${reciter.nameAr} (${reciter.styleAr})`;

  const repeatLabel =
    repeatCount === 1
      ? t.repeatOff
      : repeatCount >= 999
      ? '∞'
      : `${repeatCount}× (${repeatRemaining})`;

  return (
    <div
      dir={lang === 'en' ? 'ltr' : 'rtl'}
      className="fixed bottom-0 inset-x-0 z-[55] border-t border-[#d7b264]/35 bg-[#061511]/95 backdrop-blur-md shadow-2xl"
    >
      {/* Semantic hairline progress bar */}
      <progress
        value={Math.min(100, Math.max(0, progressPercent))}
        max={100}
        aria-label="Audio playback progress"
        className="block h-1 w-full overflow-hidden bg-[#0e261f] [&::-webkit-progress-bar]:bg-[#0e261f] [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fae7a5] [&::-webkit-progress-value]:to-[#c89434] [&::-moz-progress-bar]:bg-[#e3b659]"
      />

      <div className="max-w-7xl mx-auto px-2 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-3">
        {/* Track Info */}
        <button
          type="button"
          onClick={onJumpToPlaying}
          className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 text-start cursor-pointer group"
        >
          <div className="hidden sm:flex w-9 h-9 rounded-lg bg-[#153122] border border-[#c8a951]/30 text-[#efd077] items-center justify-center shrink-0">
            <Volume2 className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-semibold text-[#f4f1e8] truncate group-hover:text-[#efd077] transition-colors">
              {surah?.nameAr} · {t.ayahsLabel} {currentAyah.numberInSurah}
            </p>
            <p className="text-[10.5px] sm:text-xs text-[#9cb0a3] truncate">
              {reciterName}
            </p>
          </div>
        </button>

        {/* Transport Controls */}
        <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onPrevAyah}
            className="p-1.5 sm:p-2 rounded-lg text-[#cbd6cf] hover:bg-white/10 cursor-pointer"
            aria-label="Previous Ayah"
          >
            <SkipBack className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full gold-cta flex items-center justify-center transition-colors cursor-pointer"
            aria-label={isPlaying ? t.pauseAudio : t.playSurah}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>

          <button
            type="button"
            onClick={onNextAyah}
            className="p-1.5 sm:p-2 rounded-lg text-[#cbd6cf] hover:bg-white/10 cursor-pointer"
            aria-label="Next Ayah"
          >
            <SkipForward className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        {/* Speed, Hifz Repeat & Close */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onCycleRepeat}
            title={t.hifzLoopTitle}
            className={`inline-flex items-center gap-1 px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              repeatCount > 1
                ? 'border-[#efd077] bg-[#2a331d] text-[#efd077]'
                : 'border-[#c8a951]/25 text-[#cbd6cf] hover:bg-white/10'
            }`}
          >
            <Repeat className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span className="tabular-nums">{repeatLabel}</span>
          </button>

          <button
            type="button"
            onClick={onChangeSpeed}
            title={t.speed}
            className="inline-flex items-center px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-medium border border-[#c8a951]/25 text-[#cbd6cf] hover:bg-white/10 tabular-nums whitespace-nowrap cursor-pointer"
          >
            {playbackRate}×
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 sm:p-2 rounded-lg text-[#9cb0a3] hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
