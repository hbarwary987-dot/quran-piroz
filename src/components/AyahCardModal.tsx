import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, X } from 'lucide-react';
import { AyahData, UILanguage } from '../types/quran';
import { Translations } from '../data/i18n';
import { SURAHS } from '../data/surahs';
import { toArabicIndicNumber } from '../services/quranApi';

interface AyahCardModalProps {
  ayah: AyahData | null;
  lang: UILanguage;
  t: Translations;
  onClose: () => void;
}

export const AyahCardModal: React.FC<AyahCardModalProps> = ({ ayah, lang, t, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cardStyle, setCardStyle] = useState<'parchment' | 'emerald' | 'obsidian'>('parchment');

  const surah = ayah ? SURAHS.find((s) => s.number === ayah.surahNumber) : undefined;

  useEffect(() => {
    if (!ayah || !canvasRef.current || !surah) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1200;
    const H = 800;
    canvas.width = W;
    canvas.height = H;

    const palettes = {
      parchment: {
        bg: '#FBF8F1',
        border: '#C8B99B',
        accent: '#14532D',
        text: '#1C1917',
        sub: '#57534E',
      },
      emerald: {
        bg: '#0F291E',
        border: '#3C6E57',
        accent: '#D4AF6A',
        text: '#F7F5EF',
        sub: '#C7D3CC',
      },
      obsidian: {
        bg: '#141514',
        border: '#3A3A36',
        accent: '#D4AF6A',
        text: '#F5F2EB',
        sub: '#A8A29E',
      },
    };

    const pal = palettes[cardStyle];

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);

    // Outer double border frame
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, W - 84, H - 84);
    ctx.lineWidth = 1;
    ctx.strokeRect(54, 54, W - 108, H - 108);

    // Top Surah Header
    ctx.fillStyle = pal.accent;
    ctx.font = '600 28px Vazirmatn, Amiri, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `سورة ${surah.nameAr} · ﴿${toArabicIndicNumber(ayah.numberInSurah)}﴾`,
      W / 2,
      125
    );

    // Helper for wrapped text
    const drawWrappedText = (
      text: string,
      maxWidth: number,
      startY: number,
      lineHeight: number,
      font: string,
      color: string
    ) => {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      const words = text.split(' ');
      const lines: string[] = [];
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);

      let y = startY;
      for (const line of lines.slice(0, 5)) {
        ctx.fillText(line, W / 2, y);
        y += lineHeight;
      }
      return y;
    };

    const nextY = drawWrappedText(
      ayah.textAr,
      W - 200,
      260,
      78,
      '46px "Amiri Quran", Amiri, serif',
      pal.text
    );

    const translationText = lang === 'en' ? ayah.textEn : ayah.textKu || ayah.textEn;
    if (translationText) {
      drawWrappedText(
        translationText,
        W - 240,
        Math.max(nextY + 45, 500),
        40,
        '24px Vazirmatn, sans-serif',
        pal.sub
      );
    }

    // Bottom Reference
    ctx.fillStyle = pal.accent;
    ctx.font = '500 20px Vazirmatn, sans-serif';
    ctx.fillText(
      `${surah.nameEn} (${ayah.surahNumber}:${ayah.numberInSurah})`,
      W / 2,
      H - 85
    );
  }, [ayah, cardStyle, lang, surah]);

  if (!ayah || !surah) return null;

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `quran-${ayah.surahNumber}-${ayah.numberInSurah}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl emerald-card-featured border border-[#e4ba5a]/55 p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-amiri text-lg sm:text-xl font-bold text-[#f8f3e3]">
            {t.shareCard} · {surah.nameAr} ({ayah.surahNumber}:{ayah.numberInSurah})
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#071f18]/86 border border-[#c8a951]/30 text-[#efd077] hover:border-[#efd077] flex items-center justify-center cursor-pointer shrink-0"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#c8a951]/35 bg-[#051812]/90">
          <canvas ref={canvasRef} className="w-full h-auto block" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#071f18]/86 border border-[#c8a951]/30">
            {(['parchment', 'emerald', 'obsidian'] as const).map((styleId) => (
              <button
                key={styleId}
                type="button"
                onClick={() => setCardStyle(styleId)}
                className={`px-3 min-h-[36px] text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  cardStyle === styleId
                    ? 'gold-cta'
                    : 'text-[#c8d4cc] hover:text-white'
                }`}
              >
                {styleId === 'parchment'
                  ? t.themeSepia
                  : styleId === 'emerald'
                  ? 'زمڕود'
                  : t.themeDark}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl gold-cta text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t.downloadCard}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
