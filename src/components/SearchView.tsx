import React, { useState } from 'react';
import { ArrowUpRight, Play, Search as SearchIcon } from 'lucide-react';
import { AyahData, SearchMatch, UILanguage } from '../types/quran';
import { Translations } from '../data/i18n';
import { SURAHS } from '../data/surahs';
import { searchQuranText } from '../services/quranApi';

interface SearchViewProps {
  lang: UILanguage;
  t: Translations;
  onJumpToAyah: (surahNumber: number, ayahNumber: number) => void;
  onPlayAyah?: (ayah: AyahData) => void;
}

const SUGGESTIONS: Record<'ar' | 'ku' | 'en', string[]> = {
  ar: ['الرحمة', 'الصبر', 'القلب', 'النور', 'الجنة'],
  ku: ['بەحەشت', 'نڤێژ', 'دلۆڤانی', 'هيدايەت', 'تەقوادار'],
  en: ['mercy', 'patience', 'light', 'heart', 'paradise'],
};

export const SearchView: React.FC<SearchViewProps> = ({
  lang,
  t,
  onJumpToAyah,
  onPlayAyah,
}) => {
  const [query, setQuery] = useState('');
  const [edition, setEdition] = useState<'ar' | 'ku' | 'en'>(
    lang === 'en' ? 'en' : lang === 'ku' ? 'ku' : 'ar'
  );
  const [results, setResults] = useState<SearchMatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState(false);

  const runSearch = async (text: string, ed: 'ar' | 'ku' | 'en') => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(false);
    setHasSearched(true);
    try {
      const matches = await searchQuranText(trimmed, ed);
      setResults(matches);
    } catch {
      setError(true);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query, edition);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 space-y-6">
      {/* Concordance Header */}
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-[#071812] border border-[#f2d289]/55 flex items-center justify-center shrink-0">
          <SearchIcon className="w-5 h-5 text-[#f4d787]" />
        </div>
        <div>
          <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f4d787]">
            {t.searchTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">{t.searchHint}</p>
        </div>
      </div>

      {/* Concordance Search Bar */}
      <form onSubmit={handleSubmit} className="emerald-card rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <SearchIcon className="w-4 h-4 text-[#efd077] absolute top-1/2 -translate-y-1/2 start-4 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchHint}
              className="w-full ps-11 pe-4 py-3 rounded-2xl border border-[#c8a951]/35 bg-[#071812] text-sm text-white placeholder-[#7f9688] focus:outline-none focus:border-[#efd077]"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="min-h-[46px] px-7 py-2.5 rounded-2xl gold-cta disabled:opacity-50 text-sm font-bold whitespace-nowrap cursor-pointer"
          >
            {loading ? t.searching : t.searchBtn}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#071812] border border-[#c8a951]/25">
            {(
              [
                { id: 'ar', label: t.searchInArabic },
                { id: 'ku', label: t.searchInKurdish },
                { id: 'en', label: t.searchInEnglish },
              ] as const
            ).map((ed) => (
              <button
                key={ed.id}
                type="button"
                onClick={() => setEdition(ed.id)}
                className={`px-4 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  edition === ed.id ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
                }`}
              >
                {ed.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SUGGESTIONS[edition].map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => {
                  setQuery(word);
                  runSearch(word, edition);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#071812] border border-[#c8a951]/30 text-xs font-semibold text-[#efd077] hover:border-[#efd077] cursor-pointer whitespace-nowrap"
              >
                {word}
              </button>
            ))}
          </div>
        </div>
      </form>

      {/* Results */}
      {loading && (
        <div className="py-12 text-center">
          <div className="w-7 h-7 border-2 border-[#efd077] border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      )}

      {error && !loading && (
        <p className="text-sm text-rose-400 text-center py-6">{t.errorLoading}</p>
      )}

      {!loading && !error && hasSearched && (
        <div className="space-y-4">
          <p className="text-xs font-bold text-[#efd077] tabular-nums">
            {results.length} {t.resultsCount}
          </p>

          {results.length === 0 ? (
            <div className="emerald-card p-8 rounded-3xl text-center text-sm text-[#9eb2a5]">
              {t.noResults}
            </div>
          ) : (
            <div className="space-y-3">
              {results.map((match) => {
                const surah = SURAHS.find((s) => s.number === match.surahNumber);
                return (
                  <div
                    key={`${match.number}-${match.edition}`}
                    className="emerald-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-2.5 flex-1">
                      <p className="text-xs text-[#9eb2a5] tabular-nums">
                        <span className="font-bold text-[#efd077]">
                          {surah?.nameAr ?? match.surahNameAr} ({match.surahNumber}:
                          {match.numberInSurah})
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{surah?.nameKu ?? match.surahNameEn}</span>
                      </p>
                      <p
                        dir={match.edition === 'en' ? 'ltr' : 'rtl'}
                        className={
                          match.edition === 'ar'
                            ? 'font-quran text-2xl sm:text-3xl text-white leading-loose'
                            : 'text-base text-[#dce5df] leading-relaxed'
                        }
                      >
                        {match.text}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-start">
                      {onPlayAyah && (
                        <button
                          type="button"
                          onClick={() =>
                            onPlayAyah({
                              number: match.number,
                              numberInSurah: match.numberInSurah,
                              surahNumber: match.surahNumber,
                              surahNameAr: surah?.nameAr ?? match.surahNameAr,
                              textAr: match.edition === 'ar' ? match.text : '',
                              textKu: match.edition === 'ku' ? match.text : '',
                              textEn: match.edition === 'en' ? match.text : '',
                              tafsirAr: '',
                              page: surah?.startPage ?? 1,
                              juz: surah?.startJuz ?? 1,
                              hizbQuarter: 1,
                              sajda: false,
                            })
                          }
                          title="گوهداری"
                          className="w-9 h-9 rounded-xl gold-cta flex items-center justify-center cursor-pointer"
                        >
                          <Play className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onJumpToAyah(match.surahNumber, match.numberInSurah)
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#071812] border border-[#c8a951]/35 hover:border-[#efd077] text-xs font-bold text-[#efd077] cursor-pointer whitespace-nowrap"
                      >
                        <span>{t.openSurah}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
