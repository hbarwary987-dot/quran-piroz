import React from 'react';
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
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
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
  const navItems: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'سەرەکی', icon: <Home className="w-3.5 h-3.5" /> },
    { id: 'quran', label: 'قورئانا پیرۆز', icon: <MiniQuranIcon className="w-4 h-4" /> },
    { id: 'kids', label: 'بۆ زارۆکان', icon: <Baby className="w-3.5 h-3.5" /> },
    { id: 'prayer', label: 'دەمێن بانگان', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'search', label: 'لێگەڕیان', icon: <Search className="w-3.5 h-3.5" /> },
  ];

  const navBar = (
    <nav
      className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#0b1d19]/92 backdrop-blur-md border border-[#d7b264]/35 overflow-x-auto no-scrollbar max-w-full shadow-[0_8px_24px_rgba(0,0,0,0.55)]"
      aria-label="Main Navigation"
    >
      {navItems.map((item) => {
        const isActive =
          activeTab === item.id ||
          (item.id === 'home' &&
            !['home', 'quran', 'kids', 'prayer', 'search'].includes(activeTab));

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`inline-flex items-center gap-1.5 min-h-[36px] px-3.5 sm:px-4 py-1.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              isActive
                ? 'bg-gradient-to-b from-[#2c3a23]/95 to-[#15241b]/95 border border-[#f2d289]/75 text-[#f2d289] shadow-[0_0_16px_rgba(215,178,100,0.22)] font-bold'
                : 'border border-transparent text-[#d9dfd9] hover:text-[#f2d289] hover:bg-white/5'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  if (variant === 'hero-floating') {
    return (
      <div className="sticky top-2 z-30 flex justify-center">
        {navBar}
      </div>
    );
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#c8a951]/20 bg-[#061613]/92 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-center">
        {navBar}
      </div>
    </header>
  );
};
