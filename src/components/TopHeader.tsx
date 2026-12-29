import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AppTab } from '../types/quran';
import { SectionEmblem } from './SectionEmblem';

interface TopHeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  variant?: 'sticky' | 'hero-floating';
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  shortLabel: string;
}> = [
  { id: 'home', label: 'سەرەکی', shortLabel: 'سەرەکی' },
  { id: 'quran', label: 'قورئانا پیرۆز', shortLabel: 'قورئان' },
  { id: 'kids', label: 'بۆ زارۆکان', shortLabel: 'زارۆک' },
  { id: 'prayer', label: 'دەمێن بانگان', shortLabel: 'بانگ' },
  { id: 'khatma', label: 'خەتما قورئانێ', shortLabel: 'خەتمە' },
  { id: 'adhkar', label: 'زکر و تەسبیح', shortLabel: 'تەسبیح' },
  { id: 'duas', label: 'دوعا و ڕوقیە', shortLabel: 'دوعا' },
  { id: 'scholar', label: 'م. تەحسین دوسکی', shortLabel: 'م. دوسکی' },
  { id: 'tajweed', label: 'تەجوید', shortLabel: 'تەجوید' },
  { id: 'hadith', label: 'فەرموودە', shortLabel: 'فەرموودە' },
  { id: 'wudu_prayer', label: 'دەستنڤێژ و نڤێژ', shortLabel: 'دەستنڤێژ' },
  { id: 'fiqh_qa', label: 'شڕۆڤەکرنا فقهی', shortLabel: 'فقهـ' },
  { id: 'quiz', label: 'پێشبڕکێ', shortLabel: 'پێشبڕکێ' },
  { id: 'seerah', label: 'ژیاننامە و ٩٩ ناڤ', shortLabel: 'ژیاننامە' },
  { id: 'zakat', label: 'زەکات', shortLabel: 'زەکات' },
  { id: 'calendar', label: 'ڕۆژ ژمێریا کۆچی', shortLabel: 'ڕۆژ ژمێری' },
  { id: 'search', label: 'لێگەڕیان', shortLabel: 'لێگەڕیان' },
];

/**
 * Style 3 — Minimal Borderless Dock.
 * Clean frame-free Celestial Pearl icons anchored by a delicate fading ivory-gold hairline
 * and illuminated underline indicator for the active tab (zero cluttered boxes, 120fps).
 */
const TopHeaderBase: React.FC<TopHeaderProps> = ({
  activeTab,
  onSelectTab,
  variant = 'sticky',
}) => {
  const [burstTab, setBurstTab] = useState<AppTab | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Partial<Record<AppTab, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const activeBtn = buttonRefs.current[activeTab];
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeTab]);

  const handleNavClick = (id: AppTab) => {
    setBurstTab(id);
    onSelectTab(id);
    window.setTimeout(() => {
      setBurstTab((prev) => (prev === id ? null : prev));
    }, 320);
  };

  const scrollStripBy = (delta: number) => {
    scrollerRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleWheelScroll = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
    }
  };

  const navBar = (
    <div className="relative flex items-center w-full max-w-5xl px-1.5 py-1 rounded-2xl bg-[#04140f]/88 backdrop-blur-xl border border-[#f2d896]/26 shadow-[inset_0_1px_0_rgba(255,254,246,0.32),0_18px_40px_-14px_rgba(0,0,0,0.88)]">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(242,214,142,0.45) 20%, rgba(255,255,248,0.92) 50%, rgba(242,214,142,0.45) 80%, transparent 100%)',
        }}
      />
      {/* Subtle Desktop Scroll Arrow (Right in RTL = Start) */}
      <button
        type="button"
        onClick={() => scrollStripBy(220)}
        aria-label="خشاندن بۆ ڕاست"
        className="hidden sm:flex items-center justify-center w-7 h-8 rounded-lg text-[#f6e4b2]/70 hover:text-[#fff9e2] hover:bg-[#58d5b2]/12 transition-colors shrink-0 cursor-pointer"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      <nav
        ref={scrollerRef}
        onWheel={handleWheelScroll}
        className="flex-1 flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar scroll-smooth snap-x px-0.5"
        aria-label="بەشێن سەرەکی"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const isBursting = burstTab === item.id;

          return (
            <button
              key={item.id}
              ref={(el) => {
                buttonRefs.current[item.id] = el;
              }}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group relative snap-center flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[56px] sm:min-w-0 min-h-[46px] sm:min-h-[38px] px-2.5 sm:px-3 py-1 rounded-xl text-[10.5px] sm:text-xs whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer active:scale-95 ${
                isActive
                  ? 'bg-gradient-to-b from-[#fff7dc]/16 to-[#d7b264]/08 text-[#fff9e2] font-bold ring-1 ring-[#fae39c]/32 shadow-[inset_0_1px_0_rgba(255,252,235,0.22)]'
                  : 'text-[#d8e3dc]/82 font-medium hover:text-[#fff5d1] hover:bg-white/[0.04]'
              }`}
            >
              {/* Frame-Free Unified Celestial Pearl Emblem */}
              <span
                className={`relative flex items-center justify-center shrink-0 transition-transform duration-150 ${
                  isActive
                    ? 'scale-108 opacity-100'
                    : 'opacity-85 group-hover:opacity-100 group-hover:scale-105'
                }`}
              >
                {isBursting && (
                  <span
                    aria-hidden="true"
                    className="royal-burst-ring pointer-events-none absolute -inset-1.5 rounded-full border border-[#d7b264]/40"
                  />
                )}
                <SectionEmblem
                  id={item.id}
                  ignited={isBursting || isActive}
                  sizeClassName="w-[29px] h-[29px] sm:w-[27px] sm:h-[27px]"
                />
              </span>

              <span className="sm:hidden truncate max-w-[70px] leading-tight">{item.shortLabel}</span>
              <span className="hidden sm:inline leading-tight">{item.label}</span>

              {/* Clean Illuminated Ivory-Gold Bottom Accent Line */}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 inset-x-2.5 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#fae39c]/90 to-transparent"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Subtle Desktop Scroll Arrow (Left in RTL = End) */}
      <button
        type="button"
        onClick={() => scrollStripBy(-220)}
        aria-label="خشاندن بۆ چەپ"
        className="hidden sm:flex items-center justify-center w-7 h-8 rounded-lg text-[#f6e4b2]/70 hover:text-[#fff9e2] hover:bg-[#58d5b2]/12 transition-colors shrink-0 cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
    </div>
  );

  if (variant === 'hero-floating') {
    return (
      <div className="sticky top-[calc(0.4rem+env(safe-area-inset-top))] z-30 flex justify-center px-2 sm:px-4">
        {navBar}
      </div>
    );
  }

  return (
    <header className="sticky top-0 z-30 pt-[calc(0.35rem+env(safe-area-inset-top))] pb-1 bg-gradient-to-b from-[#03100c]/96 via-[#03100c]/88 to-transparent">
      <div className="max-w-5xl mx-auto px-2 sm:px-6 flex items-center justify-center">
        {navBar}
      </div>
    </header>
  );
};

export const TopHeader = React.memo(TopHeaderBase);
TopHeader.displayName = 'TopHeader';
