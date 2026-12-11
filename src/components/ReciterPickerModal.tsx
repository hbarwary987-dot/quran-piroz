import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Mic, Search, X } from 'lucide-react';
import { RECITERS } from '../data/surahs';
import { toArabicIndicNumber } from '../services/quranApi';

interface ReciterPickerModalProps {
  open: boolean;
  reciterId: string;
  onSelectReciter: (reciterId: string) => void;
  onClose: () => void;
}

type ReciterFilter = 'all' | 'haramain' | 'murattal' | 'tajweed';

export const ReciterPickerModal: React.FC<ReciterPickerModalProps> = ({
  open,
  reciterId,
  onSelectReciter,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ReciterFilter>('all');

  const filteredReciters = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RECITERS.filter((r) => {
      if (filter === 'haramain' && !r.styleAr.includes('الحرم') && !r.styleAr.includes('النبوي')) {
        return false;
      }
      if (filter === 'murattal' && !r.styleAr.includes('ترتيل')) {
        return false;
      }
      if (
        filter === 'tajweed' &&
        !r.styleAr.includes('تجويد') &&
        !r.styleKu.includes('تەجوید') &&
        !r.styleKu.includes('موجەووەد')
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.nameAr.toLowerCase().includes(q) ||
        r.nameKu.toLowerCase().includes(q) ||
        r.nameEn.toLowerCase().includes(q) ||
        r.styleAr.toLowerCase().includes(q) ||
        r.styleKu.toLowerCase().includes(q)
      );
    });
  }, [query, filter]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[92] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="mushaf-sheet-enter w-full sm:max-w-xl max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#071915] border border-[#f2d289]/55 shadow-[0_22px_50px_rgba(0,0,0,0.92)] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#d7b264]/25 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#102d24] border border-[#f2d289]/45 flex items-center justify-center">
              <Mic className="w-4 h-4 text-[#f5d27b]" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#fae7a5]">
                لیستا قورئان خوینان ({toArabicIndicNumber(RECITERS.length)} قورئان خوین)
              </h3>
              <p className="text-[11px] text-[#a6bbb0]">
                قورئان خوینێ دڵخوازێ خۆ بۆ گوهداریکرنا قورئانێ هەلبژێرە
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="گرتن"
            className="w-9 h-9 rounded-full bg-white/8 border border-white/15 text-[#f4f1e8] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Style Filters */}
        <div className="px-4 sm:px-5 py-3 space-y-2.5 border-b border-[#d7b264]/15 shrink-0 bg-[#061411]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#d7b264] absolute top-1/2 -translate-y-1/2 right-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="لێگەڕیان ب ناڤێ قورئان خوینی..."
              className="w-full pr-9 pl-3 py-2.5 rounded-xl bg-[#0b231c] border border-[#d7b264]/35 text-xs sm:text-sm text-white placeholder-[#7f9688] focus:outline-none focus:border-[#f2d289]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `هەمی (${toArabicIndicNumber(RECITERS.length)})` },
                { id: 'haramain', label: 'ئیمامێن حەڕەمین' },
                { id: 'murattal', label: 'مورەتتەل' },
                { id: 'tajweed', label: 'تەجوید و موجەووەد' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer whitespace-nowrap transition-colors ${
                  filter === f.id
                    ? 'gold-cta border-transparent'
                    : 'bg-[#0b231c] border-[#d7b264]/25 text-[#c8d4cc] hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Reciter Cards */}
        <div className="p-3 sm:p-4 overflow-y-auto space-y-2">
          {filteredReciters.length === 0 ? (
            <p className="text-center text-xs text-[#9eb3a6] py-8">
              چ قورئان خوین ب ڤی ناڤی نەهاتنە دیتن
            </p>
          ) : (
            filteredReciters.map((r, idx) => {
              const active = r.id === reciterId;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onSelectReciter(r.id);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl text-start border transition-all cursor-pointer ${
                    active
                      ? 'gold-cta border-[#fae39c]'
                      : 'bg-[#0b231c]/90 border-[#d7b264]/25 hover:border-[#f2d289]/65 text-[#f4f1e8]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        active
                          ? 'bg-[#1a1306]/15 text-[#1c1405]'
                          : 'bg-[#071813] border border-[#d7b264]/30 text-[#efd077]'
                      }`}
                    >
                      {toArabicIndicNumber(idx + 1)}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`font-amiri text-base sm:text-lg font-bold truncate ${
                          active ? 'text-[#1c1405]' : 'text-white'
                        }`}
                      >
                        {r.nameAr}
                      </p>
                      <p
                        className={`text-[11px] truncate ${
                          active ? 'text-[#1c1405]/85 font-semibold' : 'text-[#a9beb3]'
                        }`}
                      >
                        {r.styleKu}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold shrink-0 inline-flex items-center gap-1 ${
                      active
                        ? 'bg-[#1c1405]/15 text-[#1c1405]'
                        : 'bg-[#071813] border border-[#d7b264]/25 text-[#efd077]'
                    }`}
                  >
                    {active ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>هەلبژارتی</span>
                      </>
                    ) : (
                      <span>{r.styleAr}</span>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
