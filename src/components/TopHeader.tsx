import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AppTab } from '../types/quran';
import { SectionEmblem } from './SectionEmblem';
import { RAMADAN_TEST_EVENT } from '../services/ramadanStore';
import { HIJRI_OFFSET_EVENT, getRamadanStatus } from '../services/prayerApi';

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
  const [ramadanStatus, setRamadanStatus] = useState(() => getRamadanStatus());
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Partial<Record<AppTab, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const sync = () => setRamadanStatus(getRamadanStatus());
    window.addEventListener(RAMADAN_TEST_EVENT, sync);
    window.addEventListener(HIJRI_OFFSET_EVENT, sync);
    window.addEventListener('storage', sync);
    const id = window.setInterval(sync, 60_000);
    return () => {
      window.removeEventListener(RAMADAN_TEST_EVENT, sync);
      window.removeEventListener(HIJRI_OFFSET_EVENT, sync);
      window.removeEventListener('storage', sync);
      window.clearInterval(id);
    };
  }, []);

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

  const showRamadanBadge = ramadanStatus.phase === 'active' || ramadanStatus.phase === 'countdown';
  const isRamadanActive = ramadanStatus.phase === 'active';
  const ramadanBadgeLabel = isRamadanActive ? 'ڕەمەزانا پیرۆز' : 'بەرهەڤیا ڕەمەزانێ';
  const ramadanBadgeShortLabel = isRamadanActive ? 'ڕەمەزان' : '١ شەعبان';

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
      {/* Seasonal Ramadan / 1 Sha'ban Jeweled Emblem (automatically shown only 1 month before & during Ramadan) */}
      {showRamadanBadge && (
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              onSelectTab('home');
              window.setTimeout(() => {
                window.dispatchEvent(new Event('open-ramadan-sanctuary'));
              }, 40);
            }}
            aria-label={ramadanBadgeLabel}
            title={ramadanBadgeLabel}
            className={`group relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[62px] sm:min-w-0 min-h-[54px] sm:min-h-[44px] px-2 sm:px-3 py-1 rounded-xl text-[10.5px] sm:text-xs font-bold whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer active:scale-95 ${
              isRamadanActive
                ? 'bg-gradient-to-b from-[#fae39c]/22 to-[#c9922c]/12 text-[#fff9e2] ring-1 ring-[#fae39c]/50 shadow-[inset_0_1px_0_rgba(255,252,232,0.32),0_0_18px_-4px_rgba(250,224,136,0.42)]'
                : 'bg-gradient-to-b from-[#6ee7b7]/18 to-[#0f5c41]/14 text-[#e9fff5] ring-1 ring-[#86efac]/42 shadow-[inset_0_1px_0_rgba(255,255,248,0.28),0_0_16px_-4px_rgba(52,211,153,0.38)]'
            }`}
          >
            <span className="relative flex items-center justify-center shrink-0">
              <span
                aria-hidden="true"
                className="royal-emblem-pulse pointer-events-none absolute -inset-1 rounded-full"
                style={{
                  background: isRamadanActive
                    ? 'radial-gradient(circle, rgba(250,224,136,0.38) 0%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(110,231,183,0.34) 0%, transparent 72%)',
                }}
              />
              <SectionEmblem
                id={isRamadanActive ? 'ramadan' : 'shaban'}
                ignited
                sizeClassName="w-[46px] h-[46px] sm:w-[40px] sm:h-[40px]"
              />
            </span>
            <span className="sm:hidden truncate max-w-[66px] leading-tight">
              {ramadanBadgeShortLabel}
            </span>
            <span className="hidden sm:inline leading-tight">
              {ramadanBadgeLabel}
            </span>
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-0 inset-x-2.5 h-[2px] rounded-full bg-gradient-to-r from-transparent ${
                isRamadanActive ? 'via-[#fae39c]/95' : 'via-[#6ee7b7]/90'
              } to-transparent`}
            />
          </button>
          <span
            aria-hidden="true"
            className="mx-1 h-8 w-px bg-gradient-to-b from-transparent via-[#f2d07e]/35 to-transparent shrink-0"
          />
        </div>
      )}

      {/* Subtle Desktop Scroll Arrow (Right in RTL = Start) */}
      <button
        type="button"
        onClick={() => scrollStripBy(220)}
        aria-label="خشاندن بۆ ڕاست"
        className="hidden sm:flex items-center justify-center w-7 h-8 rounded-lg text-[#f6e4b2]/70 hover:text-[#fff9e2] hover:bg-[#58d5b2]/12 transition-colors shrink-0 cursor-pointer"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      <div className="relative flex-1 min-w-0">
        {/* Subtle Mobile Scroll Edge Fades so partially scrolled icons fade smoothly */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-6 z-10 rounded-l-xl bg-gradient-to-r from-[#04140f]/95 via-[#04140f]/45 to-transparent sm:hidden"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-6 z-10 rounded-r-xl bg-gradient-to-l from-[#04140f]/95 via-[#04140f]/45 to-transparent sm:hidden"
        />
        <nav
          ref={scrollerRef}
          onWheel={handleWheelScroll}
          className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar scroll-smooth snap-x px-1"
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
                className={`group relative snap-center flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[60px] sm:min-w-0 min-h-[54px] sm:min-h-[44px] px-2 sm:px-3 py-1 rounded-xl text-[10.5px] sm:text-xs whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer active:scale-95 ${
                  isActive
                    ? 'bg-gradient-to-b from-[#fff7dc]/16 to-[#d7b264]/08 text-[#fff9e2] font-bold ring-1 ring-[#fae39c]/32 shadow-[inset_0_1px_0_rgba(255,252,235,0.22)]'
                    : 'text-[#d8e3dc]/85 font-medium hover:text-[#fff5d1] hover:bg-white/[0.04]'
                }`}
              >
                {/* Frame-Free Unified Celestial Pearl Emblem */}
                <span
                  className={`relative flex items-center justify-center shrink-0 transition-transform duration-150 ${
                    isActive
                      ? 'scale-105 opacity-100'
                      : 'opacity-92 group-hover:opacity-100 group-hover:scale-105'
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
                    sizeClassName="w-[46px] h-[46px] sm:w-[40px] sm:h-[40px]"
                  />
                </span>

                <span className="sm:hidden truncate max-w-[66px] leading-tight">{item.shortLabel}</span>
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
      </div>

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
