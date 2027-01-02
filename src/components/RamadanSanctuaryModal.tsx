import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, X } from 'lucide-react';
import { CityPreset, KhatmaState } from '../types/quran';
import { PrayerOffsets, getRamadanStatus } from '../services/prayerApi';
import {
  RAMADAN_TEST_EVENT,
  getRamadanTestState,
  setRamadanTestState,
} from '../services/ramadanStore';
import { RamadanCompanionCard } from './RamadanCompanionCard';
import {
  KidsRamadanCorner,
  LaylatAlQadrPanel,
  RamadanFastingRulingsPanel,
  RamadanFivePrayerKhatmaCard,
  RamadanFitrCalculatorCard,
  RamadanTaraweehWitrPanel,
} from './RamadanExtrasPanels';
import { OrnateCardBorder } from './OrnateCardBorder';
import { CardArtId, SectionCardArt } from './SectionCardArt';
import { EmblemId, SectionEmblem } from './SectionEmblem';

export type SanctuaryTabId =
  | 'overview'
  | 'today'
  | 'imsakiyah'
  | 'taraweeh'
  | 'rulings'
  | 'qadr'
  | 'khatma'
  | 'fitr'
  | 'kids';

type SanctuaryTopicId = Exclude<SanctuaryTabId, 'overview'>;

interface RamadanSanctuaryModalProps {
  open: boolean;
  initialTab?: SanctuaryTabId;
  onClose: () => void;
  selectedCity: CityPreset;
  khatma?: KhatmaState;
  offsets?: PrayerOffsets;
  onOpenMushafPage?: (pageNumber: number) => void;
  onOpenHijriCalendar?: () => void;
}

interface SanctuaryTopicCard {
  id: SanctuaryTopicId;
  title: string;
  subtitle: string;
  artId: CardArtId;
  emblemId: EmblemId;
  featuredGlow?: boolean;
}

export const RamadanSanctuaryModal: React.FC<RamadanSanctuaryModalProps> = ({
  open,
  initialTab = 'overview',
  onClose,
  selectedCity,
  khatma,
  offsets,
  onOpenMushafPage,
  onOpenHijriCalendar,
}) => {
  const [activeView, setActiveView] = useState<SanctuaryTabId>(initialTab);
  const [ignitedCard, setIgnitedCard] = useState<SanctuaryTopicId | null>(null);
  const [testState, setTestState] = useState(() => getRamadanTestState());
  const [status, setStatus] = useState(() => getRamadanStatus());

  useEffect(() => {
    if (open) {
      setActiveView(initialTab);
      setIgnitedCard(null);
      setTestState(getRamadanTestState());
      setStatus(getRamadanStatus());
    }
  }, [open, initialTab]);

  useEffect(() => {
    const sync = () => {
      setTestState(getRamadanTestState());
      setStatus(getRamadanStatus());
    };
    window.addEventListener(RAMADAN_TEST_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(RAMADAN_TEST_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeView !== 'overview') {
          setActiveView('overview');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, activeView]);

  if (!open || typeof document === 'undefined') return null;

  const topics: SanctuaryTopicCard[] = [
    {
      id: 'today',
      title: 'ئەڤرۆ و فتارە',
      subtitle:
        status.phase === 'active'
          ? `ڕۆژا ${status.currentDay} ژ ${status.monthLength} · پاشێڤ، فتارە و پەرستن`
          : 'پاشێڤ، فتارە و دوعا',
      artId: 'ramadan',
      emblemId: 'ramadan',
      featuredGlow: true,
    },
    {
      id: 'imsakiyah',
      title: 'خشتێ ڕەمەزانا پیرۆز',
      subtitle: `دەمێن ${status.monthLength} ڕۆژان بۆ ${selectedCity.nameKu}`,
      artId: 'prayer',
      emblemId: 'prayer',
    },
    {
      id: 'taraweeh',
      title: 'تەراویح، وەتر و قونوت',
      subtitle: 'شێواز، دوعا و ژێدەرێن صەحیح',
      artId: 'wudu_prayer',
      emblemId: 'wudu_prayer',
      featuredGlow: true,
    },
    {
      id: 'rulings',
      title: 'ئەحکام و سوننەتێن ڕۆژییێ',
      subtitle: 'تشتێن ڕۆژیێ دشکێنن و سوننەتێن ڕەسەن',
      artId: 'fiqh_qa',
      emblemId: 'fiqh_qa',
    },
    {
      id: 'qadr',
      title: 'شەڤا قەدری و ئعتیکاف',
      subtitle: '١٠ شەڤێن دوماهیکێ، دوعا و ئعتیکاف',
      artId: 'calendar',
      emblemId: 'calendar',
      featuredGlow: true,
    },
    {
      id: 'khatma',
      title: 'خەتما ٥ نڤێژی',
      subtitle: '٤ لاپەڕە پشتی هەر نڤێژەکێ',
      artId: 'khatma',
      emblemId: 'khatma',
    },
    {
      id: 'fitr',
      title: 'زەکاتا فترێ',
      subtitle: 'هژمارتنا فترێ و فدیە',
      artId: 'zakat',
      emblemId: 'zakat',
    },
    {
      id: 'kids',
      title: 'بەشێ زارۆکان',
      subtitle: 'شیرەت، ڕەوشت، دوعا و زانست',
      artId: 'kids',
      emblemId: 'kids',
    },
  ];

  const activeTopic =
    activeView === 'overview' ? null : topics.find((t) => t.id === activeView) ?? null;

  const handleOpenTopic = (id: SanctuaryTopicId) => {
    setIgnitedCard(id);
    window.setTimeout(() => {
      setIgnitedCard(null);
      setActiveView(id);
    }, 150);
  };

  return createPortal(
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="ژوورا ڕەمەزانا پیرۆز"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#010906]/84 backdrop-blur-md p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full sm:max-w-4xl max-h-[92dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] border border-[#fae39c]/42 bg-gradient-to-b from-[#062018] via-[#041611] to-[#020c09] shadow-[0_-12px_60px_rgba(0,0,0,0.85),0_0_40px_rgba(24,160,108,0.2)] overflow-hidden">
        {/* Top Luminous Gold Hairline */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px z-10"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(250,227,156,0.78) 50%, transparent 100%)',
          }}
        />

        {/* Modal Header with Pavilion Emblem + Back Button when inside a topic */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 pt-4 pb-3 border-b border-[#c8a951]/22">
          <div className="flex items-center gap-3 min-w-0">
            <SectionEmblem
              id={activeTopic ? activeTopic.emblemId : 'ramadan'}
              variant="pavilion"
              ignited
              sizeClassName="w-11 h-11 sm:w-12 sm:h-12 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-amiri text-xl sm:text-2xl font-bold bg-gradient-to-b from-[#fffef8] via-[#fae6aa] to-[#d6a240] bg-clip-text text-transparent leading-tight truncate">
                {activeTopic ? activeTopic.title : 'ژوورا ڕەمەزانا پیرۆز'}
              </h2>
              <p className="text-[11px] text-[#c8d4cc] truncate">
                {activeTopic
                  ? activeTopic.subtitle
                  : status.phase === 'active'
                  ? `ڕۆژا ${status.currentDay} ژ ${status.monthLength} · ${status.hijriYear} هـ · ${selectedCity.nameKu}`
                  : `${status.hijriYear} هـ · ${selectedCity.nameKu}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeTopic && (
              <button
                type="button"
                onClick={() => setActiveView('overview')}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-[#fae39c]/38 bg-[#0b2a1f] text-xs font-bold text-[#fae6a5] hover:border-[#fae39c] cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>بەشێن ڕەمەزانێ</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="داخستن"
              className="w-9 h-9 rounded-xl border border-[#c8a951]/30 bg-[#04140f] text-[#fae39c] hover:border-[#fae39c] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Discreet Day Preview Bar (Allows jumping to 1st, 15th, 21st, 27th, 29th of Ramadan) */}
        {testState.enabled && (
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2 bg-[#041b14]/95 border-b border-[#fae39c]/20 text-[11px]">
            <span className="font-semibold text-[#fae39c]">
              دیتنا ڕۆژێن ڕەمەزانێ · ڕۆژا {testState.day}
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {[1, 15, 21, 27, 29].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setRamadanTestState(true, d)}
                  className={`min-w-[30px] h-7 px-2 rounded-lg font-mono-num tabular-nums font-bold cursor-pointer transition-colors ${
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

        {/* Scrollable Sanctuary Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4">
          {activeView === 'overview' ? (
            <div className="space-y-3.5">
              {/* Quiet Editorial Heading */}
              <div className="flex items-center gap-3 px-0.5">
                <h3 className="font-amiri text-[19px] sm:text-[21px] font-bold bg-gradient-to-b from-[#fffef9] via-[#f7e5b0] to-[#c99b44] bg-clip-text text-transparent whitespace-nowrap">
                  بەشێن هەیڤا پیرۆز
                </h3>
                <span
                  aria-hidden="true"
                  className="h-px flex-1 bg-gradient-to-l from-transparent via-[#edd18a]/42 to-[#edd18a]/14"
                />
                <span className="text-[11px] font-medium font-mono-num tabular-nums text-[#d9c79b]/78 shrink-0">
                  {topics.length} بەش
                </span>
              </div>

              {/* 8-Card Symmetrical Luxury Emerald & Gold Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                {topics.map((card) => {
                  const isIgnited = ignitedCard === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => handleOpenTopic(card.id)}
                      data-ignited={isIgnited ? 'true' : undefined}
                      className={`group royal-card-interactive col-span-1 relative overflow-hidden rounded-[20px] flex flex-col text-center hover:-translate-y-[2px] active:scale-[0.985] cursor-pointer ${
                        isIgnited
                          ? 'sapphire-gold-card-ignited'
                          : card.featuredGlow
                          ? 'sapphire-gold-card-featured'
                          : 'sapphire-gold-card'
                      }`}
                    >
                      <OrnateCardBorder ignited={isIgnited} />
                      {/* Full-Bleed Atmospheric Artwork Melting into Deep Royal Emerald-Jade */}
                      <div className="relative w-full aspect-[16/10] overflow-hidden shrink-0 bg-[#041611]">
                        <SectionCardArt
                          id={card.artId}
                          title={card.title}
                          ignited={isIgnited}
                          tone="emerald"
                          className="w-full h-full"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 z-20 bg-gradient-to-t from-[#041611] via-[#041611]/72 to-transparent"
                        />
                      </div>

                      {/* Deep Royal Emerald-Jade Tray + Centered Pavilion Medallion */}
                      <div className="sapphire-lacquer-tray relative z-20 w-full flex-1 px-2.5 pb-3.5 pt-0 sm:px-3.5 sm:pb-4 flex flex-col items-center">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-0 inset-x-5 h-px"
                          style={{
                            background:
                              'linear-gradient(90deg, transparent 0%, rgba(246,212,126,0.46) 50%, transparent 100%)',
                          }}
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 w-24 h-20 rounded-full opacity-60"
                          style={{
                            background:
                              'radial-gradient(circle, rgba(246,210,124,0.18) 0%, transparent 72%)',
                          }}
                        />
                        <SectionEmblem
                          id={card.emblemId}
                          ignited={isIgnited}
                          variant="pavilion"
                          sizeClassName="relative z-20 -mt-7 sm:-mt-8 mb-1.5 w-[56px] h-[56px] sm:w-[62px] sm:h-[62px] shrink-0"
                        />
                        <div className="relative z-10 w-full flex flex-col items-center text-center">
                          <p className="font-amiri text-[16px] sm:text-[18px] font-bold bg-gradient-to-b from-[#fffef8] via-[#fae6aa] to-[#d6a240] bg-clip-text text-transparent leading-snug">
                            {card.title}
                          </p>
                          <p className="text-[11px] sm:text-[11.5px] text-[#d2dfd6] mt-0.5 leading-snug line-clamp-2">
                            {card.subtitle}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (activeView === 'today' || activeView === 'imsakiyah') ? (
            <RamadanCompanionCard
              selectedCity={selectedCity}
              khatma={khatma}
              offsets={offsets}
              initialSubTab={activeView === 'imsakiyah' ? 'imsakiyah' : 'today'}
              hideTabBar={activeView === 'imsakiyah'}
              mode={activeView === 'imsakiyah' ? 'sanctuary-schedule' : 'sanctuary-today'}
              onOpenMushafPage={(page) => {
                onClose();
                onOpenMushafPage?.(page);
              }}
              onOpenHijriCalendar={() => {
                onClose();
                onOpenHijriCalendar?.();
              }}
              compact
            />
          ) : activeView === 'taraweeh' ? (
            <RamadanTaraweehWitrPanel />
          ) : activeView === 'rulings' ? (
            <RamadanFastingRulingsPanel />
          ) : activeView === 'qadr' ? (
            <LaylatAlQadrPanel
              hijriYear={status.hijriYear}
              currentDay={status.currentDay || 21}
            />
          ) : activeView === 'khatma' ? (
            <RamadanFivePrayerKhatmaCard
              hijriYear={status.hijriYear}
              currentDay={status.currentDay || 1}
              onOpenMushafPage={(page) => {
                onClose();
                onOpenMushafPage?.(page);
              }}
            />
          ) : activeView === 'fitr' ? (
            <RamadanFitrCalculatorCard />
          ) : (
            <KidsRamadanCorner hijriYear={status.hijriYear} />
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
