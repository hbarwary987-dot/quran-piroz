import React, { useState } from 'react';
import {
  Baby,
  Compass,
  Home,
  Search,
} from 'lucide-react';
import { AppTab } from '../types/quran';

interface TopHeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  variant?: 'sticky' | 'hero-floating';
}

const MiniQuranIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 6.2C10.3 4.8 7.7 4.2 4.5 4.5C3.7 4.6 3 5.2 3 6V16.8C3 17.6 3.7 18.2 4.5 18.1C7.6 17.8 10.2 18.4 12 19.8C13.8 18.4 16.4 17.8 19.5 18.1C20.3 18.2 21 17.6 21 16.8V6C21 5.2 20.3 4.6 19.5 4.5C16.3 4.2 13.7 4.8 12 6.2Z" />
    <path d="M12 6.2V19.8" />
    <path d="M6 8.5H9.2M6 11.5H9.2M14.8 8.5H18M14.8 11.5H18" />
    <path d="M7.5 21L12 19.2L16.5 21" />
  </svg>
);

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeTab,
  onSelectTab,
  variant = 'sticky',
}) => {
  const [burstTab, setBurstTab] = useState<AppTab | null>(null);

  const navItems: Array<{
    id: AppTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
  }> = [
    { id: 'home', label: 'سەرەکی', shortLabel: 'سەرەکی', icon: <Home className="w-3.5 h-3.5" /> },
    {
      id: 'quran',
      label: 'قورئانا پیرۆز',
      shortLabel: 'قورئان',
      icon: <MiniQuranIcon className="w-4 h-4" />,
    },
    { id: 'kids', label: 'بۆ زارۆکان', shortLabel: 'زارۆک', icon: <Baby className="w-3.5 h-3.5" /> },
    {
      id: 'prayer',
      label: 'دەمێن بانگان',
      shortLabel: 'بانگ',
      icon: <Compass className="w-3.5 h-3.5" />,
    },
    { id: 'search', label: 'لێگەڕیان', shortLabel: 'گەڕیان', icon: <Search className="w-3.5 h-3.5" /> },
  ];

  const handleNavClick = (id: AppTab) => {
    setBurstTab(id);
    onSelectTab(id);
    window.setTimeout(() => {
      setBurstTab((prev) => (prev === id ? null : prev));
    }, 340);
  };

  const navBar = (
    <nav
      className="grid grid-cols-5 sm:inline-flex items-center gap-0.5 sm:gap-1 p-1 rounded-2xl bg-[#071814]/92 backdrop-blur-md border border-[#d7b264]/40 w-full sm:w-auto max-w-full shadow-[0_8px_28px_rgba(0,0,0,0.65)]"
      aria-label="Main Navigation"
    >
      {navItems.map((item) => {
        const isActive =
          activeTab === item.id ||
          (item.id === 'home' &&
            !['home', 'quran', 'kids', 'prayer', 'search'].includes(activeTab));
        const isBursting = burstTab === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavClick(item.id)}
            className={`group relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-h-[44px] sm:min-h-[38px] px-1 sm:px-4 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer active:scale-95 ${
              isActive
                ? 'bg-gradient-to-b from-[#334627]/95 to-[#15281e]/95 border border-[#fae39c]/85 text-[#fae7a5] shadow-[0_0_20px_rgba(242,210,137,0.34)] font-bold'
                : 'border border-transparent text-[#d9dfd9] hover:text-[#fae7a5] hover:bg-[#d7b264]/10'
            }`}
          >
            <span className="relative inline-flex items-center justify-center">
              {isBursting && (
                <span
                  aria-hidden="true"
                  className="royal-burst-ring pointer-events-none absolute -inset-2 rounded-full border-2 border-[#fff3c4]"
                />
              )}
              <span
                className={`transition-all duration-200 ${
                  isBursting
                    ? 'royal-icon-ignited text-[#fff4c7]'
                    : isActive
                    ? 'royal-emblem-pulse text-[#fae7a5] drop-shadow-[0_0_8px_rgba(250,231,165,0.75)]'
                    : 'group-hover:scale-110 group-hover:text-[#fae7a5] group-hover:drop-shadow-[0_0_8px_rgba(250,231,165,0.6)]'
                }`}
              >
                {item.icon}
              </span>
            </span>
            <span className="sm:hidden truncate max-w-full">{item.shortLabel}</span>
            <span className="hidden sm:inline">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  if (variant === 'hero-floating') {
    return (
      <div className="sticky top-[calc(0.5rem+env(safe-area-inset-top))] z-30 flex justify-center px-2 sm:px-0">
        {navBar}
      </div>
    );
  }

  return (
    <header className="sticky top-0 z-30 pt-[env(safe-area-inset-top)] border-b border-[#d7b264]/28 bg-[#051411]/94 backdrop-blur-md shadow-[0_4px_24px_rgba(0,0,0,0.45)]">
      <div className="max-w-5xl mx-auto px-2.5 sm:px-6 h-14 flex items-center justify-center">
        {navBar}
      </div>
    </header>
  );
};
