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

export const TopHeader: React.FC<TopHeaderProps> = ({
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
    }, 340);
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
    <div className="relative flex items-center w-full max-w-5xl rounded-2xl bg-[#071814]/94 backdrop-blur-md border border-[#d7b264]/45 shadow-[inset_0_1px_0_rgba(255,243,196,0.18),0_10px_30px_rgba(0,0,0,0.72)] px-1 py-1">
      {/* Subtle Desktop Scroll Arrow (Right in RTL = Start) */}
      <button
        type="button"
        onClick={() => scrollStripBy(220)}
        aria-label="خشاندن بۆ ڕاست"
        className="hidden sm:flex items-center justify-center w-7 h-8 rounded-lg text-[#d7b264]/80 hover:text-[#fff3c4] hover:bg-[#d7b264]/12 transition-colors shrink-0 cursor-pointer"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      <nav
        ref={scrollerRef}
        onWheel={handleWheelScroll}
        className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth snap-x px-0.5"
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
              className={`group relative snap-center flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[56px] sm:min-w-0 min-h-[46px] sm:min-h-[38px] px-2 sm:px-2.5 py-1 sm:py-1 rounded-xl text-[10.5px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer active:scale-95 ${
                isActive
                  ? 'bg-gradient-to-b from-[#2f4b2b]/95 to-[#12261d]/95 border border-[#fae39c]/90 text-[#fff4c7] shadow-[0_0_18px_rgba(242,210,137,0.34)] font-bold'
                  : 'border border-transparent text-[#d9dfd9] hover:text-[#fae7a5] hover:bg-[#d7b264]/10 hover:border-[#d7b264]/28'
              }`}
            >
              {/* Royal Octagram 8-Point Star Seal Medallion (Matches Home Dashboard Emblems) */}
              <span
                className={`royal-octagram-seal relative w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 ${
                  isActive
                    ? 'scale-105 shadow-[0_0_14px_rgba(250,231,165,0.48)]'
                    : 'shadow-[0_3px_10px_rgba(0,0,0,0.55)] group-hover:scale-105'
                }`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 36 36"
                  fill="none"
                  className={`royal-octagram-frame pointer-events-none absolute inset-0 w-full h-full transition-all duration-300 ${
                    isActive
                      ? 'text-[#fff3c4] opacity-100'
                      : 'text-[#e8c66e] opacity-82 group-hover:text-[#fff3c4] group-hover:opacity-100 group-hover:rotate-[22.5deg]'
                  }`}
                >
                  <rect
                    x="6.5"
                    y="6.5"
                    width="23"
                    height="23"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    fill={isActive ? 'rgba(24, 72, 54, 0.92)' : 'rgba(8, 28, 22, 0.88)'}
                  />
                  <rect
                    x="6.5"
                    y="6.5"
                    width="23"
                    height="23"
                    rx="2"
                    transform="rotate(45 18 18)"
                    stroke={isActive ? '#fff7d6' : '#f2d289'}
                    strokeOpacity={isActive ? '0.96' : '0.82'}
                    strokeWidth="1.05"
                    fill={isActive ? 'rgba(30, 86, 65, 0.72)' : 'rgba(13, 44, 35, 0.65)'}
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="11.8"
                    stroke="currentColor"
                    strokeOpacity="0.4"
                    strokeWidth="0.65"
                  />
                </svg>
                {isBursting && (
                  <span
                    aria-hidden="true"
                    className="royal-burst-ring pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#fff3c4]"
                  />
                )}
                <span className="relative z-10 flex items-center justify-center">
                  <SectionEmblem
                    id={item.id}
                    ignited={isBursting || isActive}
                    sizeClassName="w-[17px] h-[17px]"
                  />
                </span>
              </span>

              <span className="sm:hidden truncate max-w-[70px]">{item.shortLabel}</span>
              <span className="hidden sm:inline">{item.label}</span>

              {isActive && (
                <span
                  aria-hidden="true"
                  className="hidden sm:block absolute bottom-0 inset-x-3 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#fae39c] to-transparent"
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
        className="hidden sm:flex items-center justify-center w-7 h-8 rounded-lg text-[#d7b264]/80 hover:text-[#fff3c4] hover:bg-[#d7b264]/12 transition-colors shrink-0 cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
    </div>
  );

  if (variant === 'hero-floating') {
    return (
      <div className="sticky top-[calc(0.5rem+env(safe-area-inset-top))] z-30 flex justify-center px-2 sm:px-4">
        {navBar}
      </div>
    );
  }

  return (
    <header className="sticky top-0 z-30 pt-[env(safe-area-inset-top)] border-b border-[#d7b264]/30 bg-[#051411]/95 backdrop-blur-md shadow-[0_6px_26px_rgba(0,0,0,0.48)]">
      <div className="max-w-5xl mx-auto px-2 sm:px-6 py-1.5 flex items-center justify-center">
        {navBar}
      </div>
    </header>
  );
};
