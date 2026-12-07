import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  ExternalLink,
  GraduationCap,
  Headphones,
  Heart,
  HeartHandshake,
  HelpCircle,
  List,
  Minus,
  Moon,
  Palette,
  Play,
  Plus,
  RotateCcw,
  ScrollText,
  Search,
  Sparkles,
  Sun,
  Youtube,
} from 'lucide-react';
import {
  HIJRI_MONTHS_AND_OCCASIONS,
  ISLAMIC_BLESSED_OCCASIONS,
  NAMES_OF_ALLAH,
  RUQYAH_VERSES,
  SAHIH_HADITHS,
  SEERAH_BOOK_PAGES,
  TAHSIN_DOSKI_AUDIO,
  TAHSIN_DOSKI_BOOKS,
  TAHSIN_DOSKI_PLAYLISTS,
  TAHSIN_DOSKI_TOPICS,
  TAJWEED_LESSONS,
  TAJWEED_QUIZ,
} from '../data/islamicModules';
import { QURAN_DUAS } from '../data/adhkar';
import { SURAHS } from '../data/surahs';
import { AyahData } from '../types/quran';
import { toArabicIndicNumber } from '../services/quranApi';
import { getBadiniTafsirForAyah, loadBadiniTafsirLines } from '../services/badiniTafsir';
import {
  HijriCalendarDay,
  convertGregorianToHijri,
  convertHijriToGregorian,
  fetchHijriMonthCalendar,
  fetchTodayHijri,
} from '../services/prayerApi';

interface BackBarProps {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  onBack: () => void;
}

const SectionHeader: React.FC<BackBarProps> = ({ title, subtitle, icon, onBack }) => (
  <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
    <div className="flex items-center gap-3.5">
      <div className="w-12 h-12 rounded-2xl gold-cta flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white">{title}</h1>
        {subtitle && <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">{subtitle}</p>}
      </div>
    </div>

    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full emerald-card text-xs font-semibold text-[#efd077] hover:border-[#efd077] cursor-pointer"
    >
      <ArrowRight className="w-4 h-4" />
      <span>سەرەکی</span>
    </button>
  </div>
);

/* 1. ZAKAT CALCULATOR (حاسبا زەکاتێ) */
export const ZakatView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [cash, setCash] = useState('0');
  const [goldGrams21, setGoldGrams21] = useState('0');
  const [silverGrams, setSilverGrams] = useState('0');
  const [goldPricePerGram, setGoldPricePerGram] = useState('85');
  const [silverPricePerGram, setSilverPricePerGram] = useState('1.1');
  const [tradeGoods, setTradeGoods] = useState('0');
  const [debts, setDebts] = useState('0');
  const [currency, setCurrency] = useState<'USD' | 'IQD'>('USD');
  const [nisabBase, setNisabBase] = useState<'gold' | 'silver'>('gold');
  const [copied, setCopied] = useState(false);

  const calc = useMemo(() => {
    const c = Math.max(0, Number(cash) || 0);
    const gGrams = Math.max(0, Number(goldGrams21) || 0);
    const sGrams = Math.max(0, Number(silverGrams) || 0);
    const gPrice = Math.max(0, Number(goldPricePerGram) || 0);
    const sPrice = Math.max(0, Number(silverPricePerGram) || 0);
    const tGoods = Math.max(0, Number(tradeGoods) || 0);
    const d = Math.max(0, Number(debts) || 0);

    const netWealth = Math.max(0, c + gGrams * gPrice + sGrams * sPrice + tGoods - d);
    const nisabThreshold = nisabBase === 'gold' ? 85 * gPrice : 595 * sPrice;
    const isDue = netWealth >= nisabThreshold && netWealth > 0;
    const zakatAmount = isDue ? netWealth * 0.025 : 0;

    return { netWealth, nisabThreshold, isDue, zakatAmount };
  }, [cash, goldGrams21, silverGrams, goldPricePerGram, silverPricePerGram, tradeGoods, debts, nisabBase]);

  const handleReset = () => {
    setCash('0');
    setGoldGrams21('0');
    setSilverGrams('0');
    setTradeGoods('0');
    setDebts('0');
  };

  const handleCopySummary = () => {
    const summary = `حەسابا زەکاتێ:\nسامانێ پاقژ: ${calc.netWealth.toLocaleString()} ${currency}\nنیساب: ${calc.nisabThreshold.toLocaleString()} ${currency}\nزەکاتا واجب (٢.٥٪): ${calc.zakatAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${currency}`;
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-28 space-y-6">
      <SectionHeader
        title="حاسبا زەکاتێ"
        subtitle="حەسابکرنا زەکاتا پارەی، زێڕی، زیڤی و بازرگانیێ ب ڕێژەیا ٢.٥٪ ل دویڤ نیسابێ زێڕی (٨٥ گرام) یان زیڤی (٥٩٥ گرام)"
        icon={<Coins className="w-6 h-6 text-[#1c1405]" />}
        onBack={onBack}
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        <div className="md:col-span-7 emerald-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex gap-1 p-1 rounded-full bg-[#09160e] border border-[#c8a951]/30">
              {(['USD', 'IQD'] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => {
                    setCurrency(cur);
                    setGoldPricePerGram(cur === 'USD' ? '85' : '128000');
                    setSilverPricePerGram(cur === 'USD' ? '1.1' : '1650');
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                    currency === cur ? 'gold-cta' : 'text-[#c8d4cc]'
                  }`}
                >
                  {cur === 'USD' ? 'دۆلار ($)' : 'دینار (IQD)'}
                </button>
              ))}
            </div>

            <div className="inline-flex gap-1 p-1 rounded-full bg-[#09160e] border border-[#c8a951]/30">
              <button
                type="button"
                onClick={() => setNisabBase('gold')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  nisabBase === 'gold' ? 'gold-cta' : 'text-[#c8d4cc]'
                }`}
              >
                نیسابا زێڕی (٨٥ گ)
              </button>
              <button
                type="button"
                onClick={() => setNisabBase('silver')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  nisabBase === 'silver' ? 'gold-cta' : 'text-[#c8d4cc]'
                }`}
              >
                نیسابا زیڤی (٥٩٥ گ)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs text-[#c8d4cc]">
              <span>پارێ کاش و بانکی ({currency})</span>
              <input
                type="number"
                min={0}
                value={cash}
                onChange={(e) => setCash(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08130d] border border-[#c8a951]/30 text-sm text-white tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs text-[#c8d4cc]">
              <span>کەلوپەلێ بازرگانی ({currency})</span>
              <input
                type="number"
                min={0}
                value={tradeGoods}
                onChange={(e) => setTradeGoods(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08130d] border border-[#c8a951]/30 text-sm text-white tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs text-[#c8d4cc]">
              <span>زێڕ (ب گرام)</span>
              <input
                type="number"
                min={0}
                value={goldGrams21}
                onChange={(e) => setGoldGrams21(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08130d] border border-[#c8a951]/30 text-sm text-white tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs text-[#c8d4cc]">
              <span>بهایێ ١ گرام زێڕی ({currency})</span>
              <input
                type="number"
                min={0}
                value={goldPricePerGram}
                onChange={(e) => setGoldPricePerGram(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08130d] border border-[#c8a951]/30 text-sm text-white tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs text-[#c8d4cc]">
              <span>زیڤ (ب گرام)</span>
              <input
                type="number"
                min={0}
                value={silverGrams}
                onChange={(e) => setSilverGrams(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08130d] border border-[#c8a951]/30 text-sm text-white tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs text-[#c8d4cc]">
              <span>بهایێ ١ گرام زیڤی ({currency})</span>
              <input
                type="number"
                min={0}
                value={silverPricePerGram}
                onChange={(e) => setSilverPricePerGram(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08130d] border border-[#c8a951]/30 text-sm text-white tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs text-[#c8d4cc] sm:col-span-2">
              <span>قەرزێن ل سەر تە (دهێنە ژێبرن)</span>
              <input
                type="number"
                min={0}
                value={debts}
                onChange={(e) => setDebts(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08130d] border border-[#c8a951]/30 text-sm text-white tabular-nums"
              />
            </label>
          </div>
        </div>

        <div className="md:col-span-5 emerald-card-featured rounded-3xl p-6 space-y-5">
          <div className="space-y-1">
            <p className="text-xs text-[#b9c5bd]">کۆمێ سامانێ پاقژ</p>
            <p className="font-mono-num text-2xl font-bold text-white tabular-nums">
              {calc.netWealth.toLocaleString()} {currency}
            </p>
          </div>

          <div className="space-y-1 pt-3 border-t border-[#c8a951]/20">
            <p className="text-xs text-[#b9c5bd]">
              سنوورێ نیسابێ ({nisabBase === 'gold' ? '٨٥ گرام زێڕ' : '٥٩٥ گرام زیڤ'})
            </p>
            <p className="font-mono-num text-base font-semibold text-[#efd077] tabular-nums">
              {calc.nisabThreshold.toLocaleString()} {currency}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#09160e] border border-[#e4ba5a]/45 space-y-1">
            <p className="text-xs font-semibold text-[#efd077]">
              {calc.isDue ? 'زەکاتا واجب ل سەر تە (٢.٥٪)' : 'هێشتا نەگەهشتیە نیسابێ شەرعی'}
            </p>
            <p className="font-mono-num text-3xl font-bold text-white tabular-nums">
              {calc.zakatAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })} {currency}
            </p>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopySummary}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full gold-cta text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'کۆپی بوو' : 'کۆپیکرن'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full emerald-card text-xs text-[#c8d4cc] hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>سفرکرن</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* 2. SEERAH BOOK (TAHSIN IBRAHIM DOSKI) & 99 NAMES OF ALLAH */
export const SeerahNamesView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [tab, setTab] = useState<'seerah' | 'names'>('seerah');
  const [filter, setFilter] = useState('');
  const [copiedNum, setCopiedNum] = useState<number | null>(null);

  const totalBookPages = SEERAH_BOOK_PAGES.length;
  const [bookPage, setBookPage] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('quran_seerah_book_page'));
      if (saved >= 1 && saved <= SEERAH_BOOK_PAGES.length) return saved;
    } catch {
      // ignore storage failure
    }
    return 1;
  });
  const [paperTheme, setPaperTheme] = useState<'ivory' | 'night'>('ivory');
  const [bookFontSize, setBookFontSize] = useState<number>(17);
  const [tocOpen, setTocOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem('quran_seerah_book_page', String(bookPage));
    } catch {
      // ignore storage failure
    }
  }, [bookPage]);

  useEffect(() => {
    if (tab !== 'seerah') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        setBookPage((p) => Math.min(totalBookPages, p + 1));
      } else if (e.key === 'ArrowRight') {
        setBookPage((p) => Math.max(1, p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, totalBookPages]);

  const currentPage = SEERAH_BOOK_PAGES[bookPage - 1] ?? SEERAH_BOOK_PAGES[0];
  const progressPct = Math.round((bookPage / totalBookPages) * 100);
  const isIvory = paperTheme === 'ivory';

  const filteredNames = NAMES_OF_ALLAH.filter(
    (n) =>
      !filter.trim() ||
      n.arabic.includes(filter) ||
      n.badini.includes(filter) ||
      String(n.number) === filter
  );

  const goToBookPage = (p: number) => {
    const clamped = Math.max(1, Math.min(totalBookPages, p));
    setBookPage(clamped);
    setTocOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-28 space-y-6">
      <SectionHeader
        title="کتێبا سیرەتا پێغەمبەری ﷺ و ٩٩ ناڤێن خودێ"
        subtitle="پەرتووکا «ژیاننامەیا پێغەمبەرێ خودێ ﷺ» یا مامۆستا تەحسین ئیبراهیم دوسکی (لاپەڕ ب لاپەڕ) دگەل أسماء الله الحسنى"
        icon={<BookOpen className="w-6 h-6 text-[#1c1405]" />}
        onBack={onBack}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex gap-1 p-1 rounded-full bg-[#0b1b12] border border-[#c8a951]/25">
          <button
            type="button"
            onClick={() => setTab('seerah')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
              tab === 'seerah' ? 'gold-cta' : 'text-[#c8d4cc]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>کتێبا سیرەتێ (م. تەحسین دوسکی)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('names')}
            className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
              tab === 'names' ? 'gold-cta' : 'text-[#c8d4cc]'
            }`}
          >
            ٩٩ ناڤێن خودێ ({filteredNames.length})
          </button>
        </div>

        {tab === 'names' && (
          <div className="relative">
            <Search className="w-4 h-4 text-[#9eb2a5] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="ل ناڤەکی یان ژمارەیەکێ بگەڕێ..."
              className="ps-9 pe-4 py-2 rounded-full bg-[#0b1b12] border border-[#c8a951]/30 text-xs text-white"
            />
          </div>
        )}
      </div>

      {tab === 'names' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredNames.map((n) => (
            <div key={n.number} className="emerald-card rounded-2xl p-4 space-y-2 hover:border-[#efd077]/60 transition-colors">
              <div className="flex items-center justify-between">
                <span className="w-7 h-7 rounded-lg bg-[#183525] text-[11px] font-bold text-[#efd077] flex items-center justify-center tabular-nums">
                  {n.number}
                </span>
                <span className="font-amiri text-2xl font-bold text-[#f3d77f]">{n.arabic}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`${n.arabic} — ${n.badini}`);
                    setCopiedNum(n.number);
                    setTimeout(() => setCopiedNum(null), 1500);
                  }}
                  className="p-1.5 rounded-lg text-[#9eb2a5] hover:text-[#efd077] cursor-pointer"
                >
                  {copiedNum === n.number ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <p className="text-xs sm:text-sm text-[#dce5df] leading-relaxed">{n.badini}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Book Reader Toolbar */}
          <div className="emerald-card rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTocOpen((o) => !o)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  tocOpen
                    ? 'gold-cta border-transparent'
                    : 'bg-[#09160e] border-[#c8a951]/35 text-[#efd077] hover:border-[#efd077]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>ناڤەرۆکا کتێبێ ({toArabicIndicNumber(totalBookPages)} لاپەڕ)</span>
              </button>

              <button
                type="button"
                onClick={() => setPaperTheme((t) => (t === 'ivory' ? 'night' : 'ivory'))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#09160e] border border-[#c8a951]/35 text-xs font-semibold text-[#f4f1e8] hover:border-[#efd077] cursor-pointer"
              >
                {isIvory ? (
                  <>
                    <Moon className="w-3.5 h-3.5 text-[#efd077]" />
                    <span>دۆخێ شەڤێ</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[#efd077]" />
                    <span>کاغەزا کتێبێ</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1 bg-[#09160e] border border-[#c8a951]/30 rounded-full px-2 py-1">
                <button
                  type="button"
                  onClick={() => setBookFontSize((s) => Math.max(14, s - 1))}
                  aria-label="بچووککرنا خەتی"
                  className="w-6 h-6 rounded-full hover:bg-white/10 text-[#efd077] flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-[11px] font-bold text-[#f4f1e8] px-1.5 tabular-nums">
                  {toArabicIndicNumber(bookFontSize)}
                </span>
                <button
                  type="button"
                  onClick={() => setBookFontSize((s) => Math.min(23, s + 1))}
                  aria-label="مەزنکرنا خەتی"
                  className="w-6 h-6 rounded-full hover:bg-white/10 text-[#efd077] flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <span className="px-3 py-1.5 rounded-full bg-[#153122] border border-[#c8a951]/35 text-xs font-bold text-[#efd077] tabular-nums">
                لاپەڕە {toArabicIndicNumber(bookPage)} ژ {toArabicIndicNumber(totalBookPages)} ({toArabicIndicNumber(progressPct)}٪)
              </span>
            </div>
          </div>

          {/* Expandable Table of Contents Drawer */}
          {tocOpen && (
            <div className="emerald-card rounded-2xl p-4 space-y-2.5 border border-[#e4ba5a]/45">
              <p className="text-xs font-bold text-[#efd077]">
                پێڕست و دەرگەهێن کتێبێ — کلیکێ ل سەر هەر لاپەڕەکی بکە:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {SEERAH_BOOK_PAGES.map((pg) => {
                  const active = pg.page === bookPage;
                  return (
                    <button
                      key={pg.page}
                      type="button"
                      onClick={() => goToBookPage(pg.page)}
                      className={`text-start p-2.5 rounded-xl border transition-colors cursor-pointer flex items-start gap-2.5 ${
                        active
                          ? 'gold-cta border-transparent'
                          : 'bg-[#09160e] border-[#c8a951]/20 text-[#e4ece7] hover:border-[#efd077]/60'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                          active ? 'bg-[#1c1405] text-[#efd077]' : 'bg-[#153122] text-[#efd077]'
                        }`}
                      >
                        {toArabicIndicNumber(pg.page)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{pg.titleKu}</p>
                        <p
                          className={`text-[10px] truncate ${
                            active ? 'text-[#2b1f07]' : 'text-[#9eb2a5]'
                          }`}
                        >
                          {pg.chapterKu}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Physical Bound Book Shell (Right Spine + Stacked Left Paper Edges in RTL) */}
          <div className="relative max-w-3xl mx-auto">
            {/* Stacked Paper Edge Layers for Authentic Physical Book Feel */}
            <div
              className={`rounded-3xl p-1 sm:p-1.5 transition-colors ${
                isIvory
                  ? 'bg-[#e6d6b0] shadow-[6px_12px_32px_rgba(0,0,0,0.45),-4px_0_0_#d4bf8e,-7px_2px_0_#bfa670]'
                  : 'bg-[#15281c] shadow-[6px_12px_32px_rgba(0,0,0,0.55),-4px_0_0_#102117,-7px_2px_0_#0b1810]'
              }`}
            >
              {/* Reading Progress Strip */}
              <div className="h-1 w-full rounded-t-full overflow-hidden bg-black/15">
                <div
                  className="h-full bg-gradient-to-l from-[#e4ba5a] to-[#b5872f] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <article
                className={`relative rounded-[20px] border-2 px-5 py-6 sm:px-10 sm:py-8 transition-colors overflow-hidden ${
                  isIvory
                    ? 'bg-[#fdf7e7] text-[#231b0e] border-[#c8a951]/65'
                    : 'bg-[#0b1b12] text-[#ece6d5] border-[#c8a951]/45'
                }`}
                style={{
                  boxShadow: isIvory
                    ? 'inset -18px 0 28px -18px rgba(120, 88, 32, 0.28), inset 8px 0 18px -12px rgba(120, 88, 32, 0.14)'
                    : 'inset -18px 0 28px -18px rgba(0, 0, 0, 0.7), inset 8px 0 18px -12px rgba(0, 0, 0, 0.45)',
                }}
              >
                {/* Running Book Header */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 pb-3 mb-5 border-b text-[11px] sm:text-xs font-semibold ${
                    isIvory
                      ? 'border-[#c8a951]/35 text-[#7a5c22]'
                      : 'border-[#c8a951]/25 text-[#efd077]'
                  }`}
                >
                  <span>ژیاننامەیا پێغەمبەرێ خودێ ﷺ</span>
                  <span>{currentPage.chapterKu}</span>
                </div>

                {/* Page 1 Cover Plaque OR Chapter Header */}
                {currentPage.page === 1 ? (
                  <div
                    className={`rounded-2xl border-2 p-5 sm:p-6 mb-6 text-center space-y-2.5 ${
                      isIvory
                        ? 'bg-[#f6ebd0]/85 border-[#c8a951]/70'
                        : 'bg-[#112a1c] border-[#c8a951]/45'
                    }`}
                  >
                    <p
                      dir="rtl"
                      className={`font-amiri text-xl sm:text-2xl font-bold ${
                        isIvory ? 'text-[#7c5c1f]' : 'text-[#efd077]'
                      }`}
                    >
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </p>
                    <h2
                      className={`font-amiri text-2xl sm:text-4xl font-bold leading-snug ${
                        isIvory ? 'text-[#1c1405]' : 'text-white'
                      }`}
                    >
                      {currentPage.titleKu}
                    </h2>
                    <p
                      className={`inline-block px-4 py-1 rounded-full text-xs font-bold ${
                        isIvory
                          ? 'bg-[#7c5c1f] text-[#fdf7e7]'
                          : 'bg-[#efd077] text-[#1c1405]'
                      }`}
                    >
                      نڤیسین: مامۆستا تەحسین ئیبراهیم دوسکی
                    </p>
                  </div>
                ) : (
                  <header className="mb-5 space-y-2">
                    <span
                      className={`inline-block px-3 py-0.5 rounded-full text-[11px] font-bold border ${
                        isIvory
                          ? 'bg-[#f2e5c4] border-[#c8a951]/60 text-[#7a5c22]'
                          : 'bg-[#153122] border-[#c8a951]/35 text-[#efd077]'
                      }`}
                    >
                      {currentPage.eraKu}
                    </span>
                    <h2
                      className={`text-xl sm:text-2xl font-bold leading-snug ${
                        isIvory ? 'text-[#1a1306]' : 'text-white'
                      }`}
                    >
                      {currentPage.titleKu}
                    </h2>
                  </header>
                )}

                {/* Book Body Paragraphs */}
                <div className="space-y-4">
                  {currentPage.paragraphsKu.map((para, idx) => (
                    <p
                      key={idx}
                      style={{ fontSize: `${bookFontSize}px` }}
                      className={`leading-[1.95] text-justify ${
                        isIvory ? 'text-[#2b2213]' : 'text-[#e5dfd0]'
                      }`}
                    >
                      {para}
                    </p>
                  ))}
                </div>

                {/* Callout Quote (Ayah or Hadith) */}
                {(currentPage.calloutAr || currentPage.calloutKu) && (
                  <div
                    className={`mt-6 rounded-2xl border p-4 space-y-1.5 ${
                      isIvory
                        ? 'bg-[#f5ebd2] border-[#c8a951]/55'
                        : 'bg-[#12291c] border-[#c8a951]/35'
                    }`}
                  >
                    {currentPage.calloutAr && (
                      <p
                        dir="rtl"
                        className={`font-quran text-xl sm:text-2xl text-center leading-loose ${
                          isIvory ? 'text-[#5b3f10]' : 'text-[#f3d77f]'
                        }`}
                      >
                        {currentPage.calloutAr}
                      </p>
                    )}
                    {currentPage.calloutKu && (
                      <p
                        className={`text-xs sm:text-sm text-center leading-relaxed ${
                          isIvory ? 'text-[#4e3b17]' : 'text-[#d4ddd7]'
                        }`}
                      >
                        {currentPage.calloutKu}
                      </p>
                    )}
                  </div>
                )}

                {/* Lesson Plaque */}
                <div
                  className={`mt-5 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium border-s-4 ${
                    isIvory
                      ? 'bg-[#efe1be]/70 border-[#9b7328] text-[#4c3711]'
                      : 'bg-[#0e2317] border-[#efd077] text-[#efd077]'
                  }`}
                >
                  ✦ وانەیا ڤێ لاپەڕێ: {currentPage.lessonKu}
                </div>

                {/* Running Book Footer */}
                <div
                  className={`mt-7 pt-3 border-t flex items-center justify-between text-xs ${
                    isIvory
                      ? 'border-[#c8a951]/35 text-[#7a5c22]'
                      : 'border-[#c8a951]/25 text-[#9eb2a5]'
                  }`}
                >
                  <span>مامۆستا تەحسین ئیبراهیم دوسکی</span>
                  <span className="font-bold tabular-nums">
                    — {toArabicIndicNumber(bookPage)} —
                  </span>
                </div>
              </article>
            </div>

            {/* Bottom Page-Turning Controls */}
            <div className="mt-4 emerald-card rounded-2xl p-3 flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={bookPage <= 1}
                onClick={() => goToBookPage(bookPage - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#153122] border border-[#c8a951]/35 text-xs sm:text-sm font-bold text-[#f4f1e8] disabled:opacity-40 hover:border-[#efd077] cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4 text-[#efd077]" />
                <span>لاپەڕێ بەری نوکە</span>
              </button>

              <div className="flex items-center gap-2">
                <label className="sr-only" htmlFor="seerah-page-select">
                  چوون بۆ لاپەڕێ
                </label>
                <select
                  id="seerah-page-select"
                  value={bookPage}
                  onChange={(e) => goToBookPage(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-full bg-[#09160e] border border-[#c8a951]/40 text-xs font-bold text-[#efd077] tabular-nums cursor-pointer"
                >
                  {SEERAH_BOOK_PAGES.map((pg) => (
                    <option key={pg.page} value={pg.page}>
                      لاپەڕە {toArabicIndicNumber(pg.page)} / {toArabicIndicNumber(totalBookPages)}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={bookPage >= totalBookPages}
                onClick={() => goToBookPage(bookPage + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full gold-cta text-xs sm:text-sm font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>لاپەڕێ بهێت</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* 3. TAJWEED LEARNING WITH AUTHENTIC MULTI-COLOR RULE CODING + QUIZ */
export const TajweedView: React.FC<{
  onBack: () => void;
  onPlayAyah: (ayah: AyahData) => void;
  onJumpToMushaf: (surah: number, ayah: number) => void;
}> = ({ onBack, onPlayAyah, onJumpToMushaf }) => {
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<'lessons' | 'quiz'>('lessons');
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  const filtered = TAJWEED_LESSONS.filter(
    (l) =>
      !search.trim() ||
      l.titleKu.includes(search) ||
      l.ruleAr.includes(search) ||
      l.explanationKu.includes(search)
  );

  const quizScore = TAJWEED_QUIZ.filter((q) => quizAnswers[q.id] === q.correctIndex).length;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-28 space-y-6">
      <SectionHeader
        title="فێربوونا تەجویدی ب ڕەنگان"
        subtitle="هەر یاسایەک ل دویڤ ڕەنگێ خۆ یێ تایبەت د موسحەفا تەجویدێ دا، دگەل نموونەیێن دەنگی و تاقیکرنێ"
        icon={<Palette className="w-6 h-6 text-[#1c1405]" />}
        onBack={onBack}
      />

      {/* Mode Switch + Color Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex gap-1 p-1 rounded-full bg-[#09160e] border border-[#c8a951]/25">
          <button
            type="button"
            onClick={() => setMode('lessons')}
            className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
              mode === 'lessons' ? 'gold-cta' : 'text-[#c8d4cc]'
            }`}
          >
            یاسا و ڕەنگێن تەجویدێ ({TAJWEED_LESSONS.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('quiz')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
              mode === 'quiz' ? 'gold-cta' : 'text-[#c8d4cc]'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>خۆ تاقی بکە ({quizScore}/{TAJWEED_QUIZ.length})</span>
          </button>
        </div>

        {mode === 'lessons' && (
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[#9eb2a5] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ل یاسایەکا تەجویدێ بگەڕێ..."
              className="w-full ps-10 pe-4 py-2 rounded-full emerald-card text-xs text-white"
            />
          </div>
        )}
      </div>

      {/* Color Map Quick Legend */}
      <div className="emerald-card rounded-2xl p-3.5 flex flex-wrap items-center gap-2.5">
        {TAJWEED_LESSONS.map((rule) => (
          <span
            key={rule.id}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#09160e] text-[11px] font-semibold"
            style={{
              border: `1px solid ${rule.colorHex}55`,
              color: rule.colorHex,
            }}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: rule.colorHex }}
            />
            <span>{rule.ruleAr}</span>
          </span>
        ))}
      </div>

      {mode === 'lessons' ? (
        <div className="space-y-4">
          {filtered.map((lesson) => (
            <div
              key={lesson.id}
              className="emerald-card rounded-2xl p-5 sm:p-6 space-y-3.5 relative overflow-hidden"
              style={{
                borderColor: `${lesson.colorHex}66`,
                borderInlineStartWidth: '5px',
                borderInlineStartColor: lesson.colorHex,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-4 h-4 rounded-full shrink-0 shadow-sm"
                    style={{ backgroundColor: lesson.colorHex }}
                  />
                  <h3 className="text-base sm:text-lg font-bold text-white">{lesson.titleKu}</h3>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-bold"
                    style={{
                      backgroundColor: `${lesson.colorHex}20`,
                      color: lesson.colorHex,
                      border: `1px solid ${lesson.colorHex}55`,
                    }}
                  >
                    {lesson.colorNameKu}
                  </span>
                  <span
                    className="font-amiri text-lg font-bold"
                    style={{ color: lesson.colorHex }}
                  >
                    {lesson.ruleAr}
                  </span>
                </div>
              </div>

              <p className="text-sm text-[#dce5df] leading-relaxed">{lesson.explanationKu}</p>

              {/* Colored Letters Box */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#9eb2a5]">پیتێن یاسایێ:</span>
                    <span
                      dir="rtl"
                      className="font-amiri text-base font-bold px-2.5 py-0.5 rounded-lg"
                      style={{
                        backgroundColor: `${lesson.colorHex}18`,
                        color: lesson.colorHex,
                        border: `1px solid ${lesson.colorHex}45`,
                      }}
                    >
                      {lesson.letters}
                    </span>
                  </div>

                  {/* Color-highlighted Arabic Example */}
                  <p dir="rtl" className="font-quran text-2xl sm:text-3xl text-white mt-1 leading-loose">
                    {lesson.exampleSegments.map((seg, idx) =>
                      seg.highlight ? (
                        <span
                          key={idx}
                          className="font-bold underline decoration-2 underline-offset-4 px-0.5 rounded"
                          style={{
                            color: lesson.colorHex,
                            backgroundColor: `${lesson.colorHex}1f`,
                          }}
                        >
                          {seg.text}
                        </span>
                      ) : (
                        <span key={idx}>{seg.text}</span>
                      )
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onPlayAyah({
                        number: lesson.globalAyah,
                        numberInSurah: lesson.ayah,
                        surahNumber: lesson.surah,
                        textAr: lesson.exampleAr,
                        textKu: lesson.explanationKu,
                        textEn: '',
                        tafsirAr: '',
                        page: 1,
                        juz: 1,
                        hizbQuarter: 1,
                        sajda: false,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-[#101812] cursor-pointer shadow-md"
                    style={{ backgroundColor: lesson.colorHex }}
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>گوهداری</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onJumpToMushaf(lesson.surah, lesson.ayah)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full emerald-card text-xs font-semibold cursor-pointer"
                    style={{
                      color: lesson.colorHex,
                      borderColor: `${lesson.colorHex}66`,
                    }}
                  >
                    <span>موسحەف</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {TAJWEED_QUIZ.map((q) => {
            const chosen = quizAnswers[q.id];
            const isAnswered = chosen !== undefined;
            const isRight = chosen === q.correctIndex;

            return (
              <div
                key={q.id}
                className="emerald-card rounded-2xl p-5 sm:p-6 space-y-4"
                style={{ borderColor: `${q.colorHex}55` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#efd077]">پرسیارا {q.id}</span>
                  <span dir="rtl" className="font-quran text-2xl font-bold" style={{ color: q.colorHex }}>
                    {q.arabicSnippet}
                  </span>
                </div>

                <p className="text-sm sm:text-base font-bold text-white">{q.questionKu}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {q.options.map((opt, idx) => {
                    const picked = chosen === idx;
                    const correct = idx === q.correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                        className={`p-3 rounded-xl text-xs font-semibold text-start border transition-colors cursor-pointer ${
                          isAnswered
                            ? correct
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : picked
                              ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                              : 'bg-[#09160e] border-white/10 text-[#9eb2a5]'
                            : 'bg-[#09160e] border-[#c8a951]/25 text-white hover:border-[#efd077]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <p className={`text-xs px-3 py-2 rounded-xl ${isRight ? 'bg-emerald-950/60 text-emerald-300' : 'bg-amber-950/50 text-amber-200'}`}>
                    {isRight ? '✓ ئافەرین! دروستە: ' : '✦ ڕوونکرن: '}
                    {q.explanationKu}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* 4. EXPANDED HADITH COLLECTION (٢٥ فەرموودێن سەحیح) */
export const HadithView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('هەمی');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [favIds, setFavIds] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('quran_hadith_favs') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('quran_hadith_favs', JSON.stringify(favIds));
    } catch {
      // ignore
    }
  }, [favIds]);

  const categories = useMemo(
    () => ['هەمی', 'دڵخواز', ...Array.from(new Set(SAHIH_HADITHS.map((h) => h.categoryKu)))],
    []
  );

  const filtered = SAHIH_HADITHS.filter((h) => {
    if (selectedCat === 'دڵخواز' && !favIds.includes(h.id)) return false;
    if (selectedCat !== 'هەمی' && selectedCat !== 'دڵخواز' && h.categoryKu !== selectedCat) {
      return false;
    }
    return (
      !query.trim() ||
      h.titleKu.includes(query) ||
      h.arabic.includes(query) ||
      h.badini.includes(query) ||
      h.wisdomKu.includes(query) ||
      h.source.includes(query)
    );
  });

  const toggleFav = (id: number) => {
    setFavIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-28 space-y-6">
      <SectionHeader
        title={`فەرموودێن سەحیح (${SAHIH_HADITHS.length})`}
        subtitle="کۆمەڵەکا زەنگین ژ فەرموودێن دروستێن پێغەمبەری ﷺ (البخاري و مسلم) ب وەرگێڕان و وانەیا بادینی"
        icon={<ScrollText className="w-6 h-6 text-[#1c1405]" />}
        onBack={onBack}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                selectedCat === cat ? 'gold-cta' : 'emerald-card text-[#c8d4cc] hover:text-white'
              }`}
            >
              {cat}
              {cat === 'دڵخواز' && favIds.length > 0 ? ` (${favIds.length})` : ''}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-[#9eb2a5] absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="د ناڤ ٢٥ فەرموودەیان دا بگەڕێ..."
            className="w-full ps-10 pe-4 py-2 rounded-full emerald-card text-xs text-white"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((h) => {
          const isFav = favIds.includes(h.id);
          return (
            <div key={h.id} className="emerald-card rounded-2xl p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#153122] border border-[#c8a951]/25 text-[11px] font-semibold text-[#efd077]">
                    {h.categoryKu}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    {h.id}. {h.titleKu}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#9eb2a5]">{h.source}</span>
                  <button
                    type="button"
                    onClick={() => toggleFav(h.id)}
                    className={`p-1.5 rounded-full border cursor-pointer ${
                      isFav
                        ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                        : 'bg-[#153122] border-[#c8a951]/25 text-[#9eb2a5]'
                    }`}
                    aria-label="دڵخواز"
                  >
                    <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`«${h.arabic}»\n${h.badini}\n(${h.source})`);
                      setCopiedId(h.id);
                      setTimeout(() => setCopiedId(null), 1600);
                    }}
                    className="p-1.5 rounded-full bg-[#153122] border border-[#c8a951]/25 text-[#efd077] cursor-pointer"
                  >
                    {copiedId === h.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <p dir="rtl" className="font-amiri text-2xl text-white leading-loose">
                «{h.arabic}»
              </p>

              <p className="text-sm text-[#e1e8e3] leading-relaxed">{h.badini}</p>

              <p className="text-xs text-[#efd077]/90 bg-[#09160e] px-3.5 py-2 rounded-xl border border-[#c8a951]/20">
                ✦ وانە و مفا: {h.wisdomKu}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* 5. SCHOLAR TAHSIN IBRAHIM DOSKI (بابەت · دەنگ · کتێب · یوتیوب) */
export const ScholarDoskiView: React.FC<{
  onBack: () => void;
  onJumpToMushaf: (surah: number, ayah: number) => void;
}> = ({ onBack, onJumpToMushaf }) => {
  const [mainTab, setMainTab] = useState<'topics' | 'audio' | 'books' | 'youtube'>('topics');
  const [selectedCat, setSelectedCat] = useState<string>('هەمی');
  const [activeVideoId, setActiveVideoId] = useState<string>(TAHSIN_DOSKI_AUDIO[0].youtubeId);
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [expandedBookId, setExpandedBookId] = useState<string | null>(TAHSIN_DOSKI_BOOKS[0].id);

  const categories = useMemo(
    () => ['هەمی', ...Array.from(new Set(TAHSIN_DOSKI_TOPICS.map((item) => item.categoryKu)))],
    []
  );

  const visibleTopics =
    selectedCat === 'هەمی'
      ? TAHSIN_DOSKI_TOPICS
      : TAHSIN_DOSKI_TOPICS.filter((item) => item.categoryKu === selectedCat);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-28 space-y-6">
      <SectionHeader
        title="مامۆستا تەحسین ئیبراهیم دوسکی"
        subtitle="بابەتێن تەفسیرا ساناهی، دەرسێن دەنگی، کتێبخانەیا پەرتووکان و کەناڵێ فەرمی یێ یوتیوبێ"
        icon={<GraduationCap className="w-6 h-6 text-[#1c1405]" />}
        onBack={onBack}
      />

      {/* 4 Main Section Tabs: Topics, Audio, Books, YouTube */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#09160e] border border-[#c8a951]/25">
        <button
          type="button"
          onClick={() => setMainTab('topics')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
            mainTab === 'topics' ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>بابەت ({TAHSIN_DOSKI_TOPICS.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('audio')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
            mainTab === 'audio' ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
          }`}
        >
          <Headphones className="w-4 h-4" />
          <span>دەنگ و تەفسیر ({TAHSIN_DOSKI_AUDIO.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('books')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
            mainTab === 'books' ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>کتێب ({TAHSIN_DOSKI_BOOKS.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('youtube')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
            mainTab === 'youtube' ? 'gold-cta' : 'text-[#c8d4cc] hover:text-white'
          }`}
        >
          <Youtube className="w-4 h-4" />
          <span>یوتیوب ({TAHSIN_DOSKI_PLAYLISTS.length})</span>
        </button>
      </div>

      {/* TAB 1: TOPICS */}
      {mainTab === 'topics' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCat(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                  selectedCat === cat ? 'gold-cta' : 'emerald-card text-[#c8d4cc] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-3.5">
            {visibleTopics.map((topic) => (
              <div key={topic.id} className="emerald-card rounded-2xl p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#153122] border border-[#c8a951]/30 text-[11px] font-semibold text-[#efd077]">
                    {topic.categoryKu}
                  </span>
                  {topic.surahRef && (
                    <button
                      type="button"
                      onClick={() => onJumpToMushaf(topic.surahRef!, topic.ayahRef ?? 1)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#efd077] hover:underline cursor-pointer"
                    >
                      <span>
                        {SURAHS.find((s) => s.number === topic.surahRef)?.nameAr} ({topic.surahRef}:
                        {topic.ayahRef ?? 1})
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <h3 className="text-base font-bold text-white">{topic.titleKu}</h3>
                <p className="text-sm text-[#c8d4cc] leading-relaxed">{topic.summaryKu}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: AUDIO LESSONS & TAFSIR STREAM */}
      {mainTab === 'audio' && (
        <div className="space-y-5">
          {/* Inline Player Box */}
          <div className="emerald-card rounded-3xl overflow-hidden border border-[#e4ba5a]/45">
            <div className="aspect-video w-full bg-black">
              <iframe
                title="Tehsin Doski Tafsir Audio/Video"
                src={`https://www.youtube.com/embed/${activeVideoId}?rel=0`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="p-4 flex flex-wrap items-center justify-between gap-2 bg-[#09160e]">
              <div>
                <p className="text-sm font-bold text-[#efd077]">
                  {TAHSIN_DOSKI_AUDIO.find((a) => a.youtubeId === activeVideoId)?.titleKu ??
                    'تەفسیرا ب ساناهی ب دەنگێ مامۆستای'}
                </p>
                <p className="text-xs text-[#9eb2a5]">
                  ژ زنجیرەیا فەرمی یا مامۆستا تەحسین ئیبراهیم دوسکی
                </p>
              </div>
              <a
                href={`https://www.youtube.com/watch?v=${activeVideoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full gold-cta text-xs font-bold"
              >
                <span>ڤەکرن ل یوتیوبێ</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {TAHSIN_DOSKI_AUDIO.map((item) => {
              const isActive = activeVideoId === item.youtubeId;
              return (
                <div
                  key={item.id}
                  className={`emerald-card rounded-2xl p-4 sm:p-5 space-y-2.5 transition-colors ${
                    isActive ? 'border-[#efd077] bg-[#163624]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#153122] text-[11px] font-semibold text-[#efd077]">
                      {item.seriesKu}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#9eb2a5]">
                      <Clock className="w-3 h-3" />
                      <span>{item.durationKu}</span>
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-white">{item.titleKu}</h3>
                  <p className="text-xs text-[#c8d4cc] leading-relaxed">{item.descriptionKu}</p>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveVideoId(item.youtubeId)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full gold-cta text-xs font-bold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{isActive ? 'نها دهێتە لێدان' : 'گوهداری بکە'}</span>
                    </button>

                    {item.surahRef && (
                      <button
                        type="button"
                        onClick={() => onJumpToMushaf(item.surahRef!, item.ayahRef ?? 1)}
                        className="inline-flex items-center gap-1 text-xs text-[#efd077] hover:underline cursor-pointer"
                      >
                        <span>موسحەف</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: BOOKS */}
      {mainTab === 'books' && (
        <div className="space-y-4">
          {TAHSIN_DOSKI_BOOKS.map((book) => {
            const isExpanded = expandedBookId === book.id;
            return (
              <div key={book.id} className="emerald-card rounded-2xl p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#153122] border border-[#c8a951]/30 text-[11px] font-bold text-[#efd077]">
                    {book.categoryKu} · {book.pagesKu}
                  </span>
                  <a
                    href={book.searchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full gold-cta text-xs font-bold"
                  >
                    <span>ژێدەر</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <h3 className="text-base sm:text-lg font-bold text-white">{book.titleKu}</h3>
                <p className="text-sm text-[#c8d4cc] leading-relaxed">{book.descriptionKu}</p>

                <button
                  type="button"
                  onClick={() => setExpandedBookId(isExpanded ? null : book.id)}
                  className="text-xs font-bold text-[#efd077] hover:underline cursor-pointer"
                >
                  {isExpanded ? 'پوختەیا کتێبێ بڤەشێرە ▲' : 'پوختە و ناڤەرۆکا کتێبێ بخوینە ▼'}
                </button>

                {isExpanded && (
                  <div className="p-4 rounded-xl bg-[#09160e] border border-[#c8a951]/25 text-xs sm:text-sm text-[#e7e2d3] leading-relaxed">
                    {book.excerptKu}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: OFFICIAL YOUTUBE CHANNEL & EMBEDDED PLAYLISTS */}
      {mainTab === 'youtube' && (
        <div className="space-y-5">
          <div className="emerald-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4 border border-rose-400/30">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-600/20 border border-rose-400/40 flex items-center justify-center text-rose-400">
                <Youtube className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white">
                  کەناڵێ فەرمی یێ یوتیوبێ — Tehsin Doski
                </h2>
                <p className="text-xs text-[#c8d4cc]">
                  هەمی زنجیرەیێن تەفسیرا ب ساناهی، ئەڤە خودا، سەرهاتییێن قورئانێ و دیوانا جزیری
                </p>
              </div>
            </div>

            <a
              href="https://www.youtube.com/@TehsinDoski"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full gold-cta text-xs font-bold"
            >
              <span>چوون بۆ کەناڵی (@TehsinDoski)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {activePlaylistId && (
            <div className="emerald-card rounded-3xl overflow-hidden border border-[#efd077]/50">
              <div className="aspect-video w-full bg-black">
                <iframe
                  title="Tehsin Doski YouTube Playlist"
                  src={`https://www.youtube.com/embed/videoseries?list=${activePlaylistId}`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TAHSIN_DOSKI_PLAYLISTS.map((pl) => {
              const isSelected = activePlaylistId === pl.playlistId;
              return (
                <div
                  key={pl.id}
                  className={`emerald-card rounded-2xl p-5 space-y-3 ${
                    isSelected ? 'border-[#efd077]' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-white">{pl.titleKu}</h3>
                    <p className="text-xs text-[#c8d4cc]">{pl.subtitleKu}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setActivePlaylistId(pl.playlistId)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full gold-cta text-xs font-bold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>ل ڤێرە ببینە</span>
                    </button>

                    <a
                      href={`https://www.youtube.com/playlist?list=${pl.playlistId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full emerald-card text-xs text-[#efd077]"
                    >
                      <span>یوتیوب</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

/* 6. ADVANCED INTERACTIVE HIJRI CALENDAR, DAY ADJUSTMENT & OCCASIONS COUNTDOWN */
const HIJRI_SPECIAL_EVENTS: Record<string, string> = {
  '1-1': 'سەرێ سالا کۆچی یا نوو',
  '1-9': 'تاسوعا (ڕۆژیگرتنا سوننەت)',
  '1-10': 'ڕۆژا عاشوورا (ڕۆژیگرتن گونەهێن سالەکا بووری ژێدبەت)',
  '3-12': 'بۆنا ژدایکبوونا پێغەمبەری ﷺ',
  '7-27': 'شەڤا ئیسرا و میعراجێ',
  '8-15': 'نیڤا هەیڤا شەعبانێ',
  '9-1': 'دەستپێکا هەیڤا پیرۆزا ڕەمەزانێ',
  '9-27': 'شەڤا قەدر (ل شەڤێن تاک یێن دەهـ ڕۆژێن دویماهیێ)',
  '10-1': 'جەژنا ڕەمەزانا پیرۆز (عيد الفطر)',
  '12-9': 'ڕۆژا عەرەفێ (خێرترین ڕۆژا سالێ)',
  '12-10': 'جەژنا قوربانێ (عيد الأضحى)',
};

const WEEKDAY_KU_ORDER = [
  'Saturday',
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
];

const WEEKDAY_KU_LABELS: Record<string, string> = {
  Saturday: 'شەمبی',
  Sunday: 'ئێکشەمب',
  Monday: 'دووشەمب',
  Tuesday: 'سێشەمب',
  Wednesday: 'چوارشەمب',
  Thursday: 'پێنجشەمب',
  Friday: 'ئەینی',
};

function applyHijriOffset(
  day: number,
  month: number,
  year: number,
  offset: number
): { day: number; month: number; year: number } {
  let d = day + offset;
  let m = month;
  let y = year;
  while (d > 30) {
    d -= 30;
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  while (d < 1) {
    m -= 1;
    if (m < 1) {
      m = 12;
      y -= 1;
    }
    d += 29;
  }
  return { day: d, month: m, year: y };
}

function estimateDaysRemaining(
  fromDay: number,
  fromMonth: number,
  targetDay: number,
  targetMonth: number
): number {
  const fromTotal = (fromMonth - 1) * 29.53 + fromDay;
  let targetTotal = (targetMonth - 1) * 29.53 + targetDay;
  if (targetTotal < fromTotal) {
    targetTotal += 354.36;
  }
  return Math.max(0, Math.round(targetTotal - fromTotal));
}

function formatRemainingKu(days: number): string {
  if (days === 0) return 'ئەڤرۆیە!';
  if (days === 1) return 'سبەهی یە (١ ڕۆژ مایە)';
  if (days < 30) return `${days} ڕۆژ مایە`;
  const months = Math.floor(days / 30);
  const remDays = days % 30;
  return remDays > 0 ? `${months} هەیڤ و ${remDays} ڕۆژ مایە (${days} ڕۆژ)` : `${months} هەیڤ مایە`;
}

export const HijriCalendarView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [todayHijri, setTodayHijri] = useState<{
    day: number;
    month: number;
    year: number;
    monthAr: string;
    weekdayAr: string;
  }>({
    day: 24,
    month: 6,
    year: 1448,
    monthAr: 'جُمادى الآخرة',
    weekdayAr: 'الجمعة',
  });

  const [dayOffset, setDayOffset] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('quran_hijri_offset') ?? '0');
      return Number.isFinite(saved) ? Math.max(-2, Math.min(2, saved)) : 0;
    } catch {
      return 0;
    }
  });

  const [viewMonth, setViewMonth] = useState(6);
  const [viewYear, setViewYear] = useState(1448);
  const [days, setDays] = useState<HijriCalendarDay[]>([]);
  const [selectedDay, setSelectedDay] = useState<HijriCalendarDay | null>(null);
  const [calLoading, setCalLoading] = useState(true);

  const [gregInput, setGregInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [gregConverted, setGregConverted] = useState('');
  const [hijriInputDay, setHijriInputDay] = useState('1');
  const [hijriInputMonth, setHijriInputMonth] = useState('9');
  const [hijriInputYear, setHijriInputYear] = useState('1448');
  const [hijriConverted, setHijriConverted] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('quran_hijri_offset', String(dayOffset));
    } catch {
      // ignore
    }
  }, [dayOffset]);

  useEffect(() => {
    fetchTodayHijri()
      .then((t) => {
        setTodayHijri(t);
        setViewMonth(t.month);
        setViewYear(t.year);
      })
      .catch(() => null);
  }, []);

  const adjustedToday = useMemo(() => {
    const res = applyHijriOffset(todayHijri.day, todayHijri.month, todayHijri.year, dayOffset);
    const monthMeta = HIJRI_MONTHS_AND_OCCASIONS.find((m) => m.month === res.month);
    return {
      ...res,
      monthAr: monthMeta?.nameAr ?? todayHijri.monthAr,
      monthKu: monthMeta?.nameKu ?? '',
    };
  }, [todayHijri, dayOffset]);

  useEffect(() => {
    setCalLoading(true);
    fetchHijriMonthCalendar(viewMonth, viewYear)
      .then((list) => {
        setDays(list);
        const matchToday = list.find(
          (d) =>
            d.hijriDay === adjustedToday.day &&
            d.hijriMonth === adjustedToday.month &&
            d.hijriYear === adjustedToday.year
        );
        setSelectedDay(matchToday ?? list[0] ?? null);
      })
      .catch(() => setDays([]))
      .finally(() => setCalLoading(false));
  }, [viewMonth, viewYear, adjustedToday.day, adjustedToday.month, adjustedToday.year]);

  useEffect(() => {
    if (!gregInput) return;
    convertGregorianToHijri(gregInput)
      .then(setGregConverted)
      .catch(() => setGregConverted(''));
  }, [gregInput]);

  useEffect(() => {
    const d = Math.min(30, Math.max(1, Number(hijriInputDay) || 1));
    const m = Math.min(12, Math.max(1, Number(hijriInputMonth) || 1));
    const y = Math.min(1600, Math.max(1300, Number(hijriInputYear) || 1448));
    convertHijriToGregorian(d, m, y)
      .then(setHijriConverted)
      .catch(() => setHijriConverted(''));
  }, [hijriInputDay, hijriInputMonth, hijriInputYear]);

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const firstWeekdayIndex = useMemo(() => {
    if (days.length === 0) return 0;
    const idx = WEEKDAY_KU_ORDER.indexOf(days[0].weekdayEn);
    return idx >= 0 ? idx : 0;
  }, [days]);

  const activeMonthMeta = HIJRI_MONTHS_AND_OCCASIONS.find((m) => m.month === viewMonth);

  const upcomingOccasions = useMemo(() => {
    return ISLAMIC_BLESSED_OCCASIONS.map((occ) => {
      const daysLeft = estimateDaysRemaining(
        adjustedToday.day,
        adjustedToday.month,
        occ.day,
        occ.month
      );
      return { ...occ, daysLeft };
    }).sort((a, b) => a.daysLeft - b.daysLeft);
  }, [adjustedToday.day, adjustedToday.month]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-28 space-y-6">
      <SectionHeader
        title="ڕۆژژمێرا کۆچی یا پێشکەفتی"
        subtitle="ساڵناما هەیڤانە، گوهۆڕینا ڕۆژان ل دویڤ هەیڤدیتنێ (-٢ تا +٢)، و ژمارتنا ڕۆژێن مای بۆ بۆنێن پیرۆز"
        icon={<Calendar className="w-6 h-6 text-[#1c1405]" />}
        onBack={onBack}
      />

      {/* Today Banner + Hijri Day Offset Adjuster (-2 to +2) */}
      <div className="emerald-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#efd077] font-semibold">
            بەروارێ ئەڤرۆ یێ کۆچی {dayOffset !== 0 ? `(هاتیە گوهۆڕین: ${dayOffset > 0 ? `+${dayOffset}` : dayOffset} ڕۆژ)` : ''}
          </p>
          <p className="font-amiri text-2xl sm:text-3xl font-bold text-white">
            {toArabicIndicNumber(adjustedToday.day)} {adjustedToday.monthAr}{' '}
            {toArabicIndicNumber(adjustedToday.year)} هـ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Moon Sighting Adjustment Controls (- / + days) */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#09160e] border border-[#c8a951]/35">
            <span className="text-[11px] text-[#c8d4cc] px-1">دیتنا هەیڤێ:</span>
            <button
              type="button"
              onClick={() => setDayOffset((o) => Math.max(-2, o - 1))}
              disabled={dayOffset <= -2}
              aria-label="کێمکرنا ڕۆژەکێ"
              className="w-7 h-7 rounded-full bg-[#153122] text-[#efd077] disabled:opacity-40 flex items-center justify-center cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono-num text-xs font-bold text-white w-9 text-center tabular-nums">
              {dayOffset > 0 ? `+${dayOffset}` : dayOffset}
            </span>
            <button
              type="button"
              onClick={() => setDayOffset((o) => Math.min(2, o + 1))}
              disabled={dayOffset >= 2}
              aria-label="زێدەکرنا ڕۆژەکێ"
              className="w-7 h-7 rounded-full bg-[#153122] text-[#efd077] disabled:opacity-40 flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setViewMonth(adjustedToday.month);
              setViewYear(adjustedToday.year);
            }}
            className="px-4 py-2 rounded-full gold-cta text-xs font-bold cursor-pointer"
          >
            ڤەگەڕە سەر ئەڤرۆ
          </button>
        </div>
      </div>

      {/* Interactive Monthly Hijri Grid */}
      <div className="emerald-card rounded-3xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-2 rounded-full bg-[#153122] border border-[#c8a951]/30 text-[#efd077] hover:border-[#efd077] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="text-center px-2">
              <p className="font-amiri text-xl sm:text-2xl font-bold text-white">
                {activeMonthMeta?.nameAr ?? days[0]?.hijriMonthAr} ·{' '}
                {toArabicIndicNumber(viewYear)} هـ
              </p>
              <p className="text-xs text-[#9eb2a5]">{activeMonthMeta?.nameKu}</p>
            </div>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-2 rounded-full bg-[#153122] border border-[#c8a951]/30 text-[#efd077] hover:border-[#efd077] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Month & Year Selector */}
          <div className="flex items-center gap-2">
            <select
              value={viewMonth}
              onChange={(e) => setViewMonth(Number(e.target.value))}
              className="px-3 py-1.5 rounded-full bg-[#09160e] border border-[#c8a951]/30 text-xs text-white"
            >
              {HIJRI_MONTHS_AND_OCCASIONS.map((m) => (
                <option key={m.month} value={m.month}>
                  {m.month}. {m.nameAr}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1350}
              max={1550}
              value={viewYear}
              onChange={(e) => setViewYear(Number(e.target.value) || 1448)}
              className="w-20 px-3 py-1.5 rounded-full bg-[#09160e] border border-[#c8a951]/30 text-xs text-center text-white tabular-nums"
            />
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#c8d4cc]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#efd077]" />
            <span>ئەڤرۆ</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Moon className="w-3 h-3 text-sky-300" />
            <span>ڕۆژێن سپی (١٣، ١٤، ١٥)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span>ئەینی / بۆنەیا ئۆلی</span>
          </span>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAY_KU_ORDER.map((wd) => (
            <div key={wd} className="text-[11px] sm:text-xs font-bold text-[#efd077] py-1">
              {WEEKDAY_KU_LABELS[wd]}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        {calLoading ? (
          <div className="py-14 text-center">
            <div className="w-7 h-7 border-2 border-[#efd077] border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {Array.from({ length: firstWeekdayIndex }).map((_, i) => (
              <div key={`pad-${i}`} />
            ))}
            {days.map((d) => {
              const isToday =
                d.hijriDay === adjustedToday.day &&
                d.hijriMonth === adjustedToday.month &&
                d.hijriYear === adjustedToday.year;
              const isSelected = selectedDay?.hijriDay === d.hijriDay;
              const isWhiteDay = d.hijriDay === 13 || d.hijriDay === 14 || d.hijriDay === 15;
              const isFriday = d.weekdayEn === 'Friday';
              const specialKey = `${d.hijriMonth}-${d.hijriDay}`;
              const hasEvent = Boolean(HIJRI_SPECIAL_EVENTS[specialKey]) || d.holidays.length > 0;

              return (
                <button
                  key={d.hijriDay}
                  type="button"
                  onClick={() => setSelectedDay(d)}
                  className={`relative rounded-xl p-1.5 sm:p-2.5 flex flex-col items-center justify-between min-h-[58px] sm:min-h-[70px] border transition-colors cursor-pointer ${
                    isToday
                      ? 'gold-cta border-[#fff1b8] shadow-md'
                      : isSelected
                      ? 'bg-[#204930] border-[#efd077] text-white'
                      : hasEvent
                      ? 'bg-[#1b412b] border-emerald-400/50 text-white'
                      : isFriday
                      ? 'bg-[#122e1e] border-emerald-500/30 text-emerald-100'
                      : 'bg-[#09160e]/85 border-[#c8a951]/20 text-[#e8e4d8] hover:border-[#efd077]/50'
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[9px] sm:text-[10px] opacity-75">
                    {isWhiteDay ? (
                      <Moon className={`w-2.5 h-2.5 ${isToday ? 'text-[#1c1405]' : 'text-sky-300'}`} />
                    ) : (
                      <span />
                    )}
                    {hasEvent && (
                      <span className={`w-1.5 h-1.5 rounded-full ${isToday ? 'bg-[#1c1405]' : 'bg-[#efd077]'}`} />
                    )}
                  </div>
                  <span className="font-amiri text-lg sm:text-xl font-bold leading-none tabular-nums">
                    {toArabicIndicNumber(d.hijriDay)}
                  </span>
                  <span className="font-mono-num text-[9px] sm:text-[10px] opacity-75 tabular-nums">
                    {d.gregorianDay}/{d.gregorianMonth}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Day Inspector */}
        {selectedDay && (
          <div className="p-4 rounded-2xl bg-[#09160e] border border-[#e4ba5a]/35 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#efd077]">
                {WEEKDAY_KU_LABELS[selectedDay.weekdayEn] ?? selectedDay.weekdayAr} ·{' '}
                {toArabicIndicNumber(selectedDay.hijriDay)} {selectedDay.hijriMonthAr}{' '}
                {toArabicIndicNumber(selectedDay.hijriYear)} هـ
              </p>
              <p className="text-xs text-[#c8d4cc] tabular-nums">
                بەرامبەر زایینی: {selectedDay.gregorianDate}
              </p>
              {(HIJRI_SPECIAL_EVENTS[`${selectedDay.hijriMonth}-${selectedDay.hijriDay}`] ||
                selectedDay.holidays[0]) && (
                <p className="text-xs font-semibold text-emerald-300 pt-1">
                  ✦{' '}
                  {HIJRI_SPECIAL_EVENTS[`${selectedDay.hijriMonth}-${selectedDay.hijriDay}`] ??
                    selectedDay.holidays[0]}
                </p>
              )}
              {(selectedDay.hijriDay === 13 ||
                selectedDay.hijriDay === 14 ||
                selectedDay.hijriDay === 15) && (
                <p className="text-xs text-sky-300">
                  ☾ ژ ڕۆژێن سپی (أيام البيض) یە — ڕۆژیگرتن تێدا سوننەتە
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Upcoming Blessed Islamic Occasions Countdown (instead of static months list) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              چەند مایە بۆ بۆنێن پیرۆز؟
            </h2>
            <p className="text-xs text-[#9eb2a5]">
              هژمارتنا ڕۆژێن مای ل دویڤ بەروارێ کۆچی یێ ئەڤرۆ ({adjustedToday.day} {adjustedToday.monthKu})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {upcomingOccasions.map((occ) => {
            const isSoon = occ.daysLeft <= 30;
            return (
              <button
                key={occ.id}
                type="button"
                onClick={() => setViewMonth(occ.month)}
                className={`emerald-card rounded-2xl p-5 space-y-2.5 text-start cursor-pointer transition-colors ${
                  isSoon ? 'border-[#efd077]/70 bg-[#143020]' : 'hover:border-[#c8a951]/55'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#09160e] border border-[#c8a951]/35 text-xs font-bold text-[#efd077]">
                    {occ.hijriLabelKu}
                  </span>
                  <span
                    className={`px-3.5 py-1 rounded-full text-xs font-bold tabular-nums ${
                      isSoon
                        ? 'gold-cta'
                        : 'bg-[#153122] border border-emerald-400/30 text-emerald-300'
                    }`}
                  >
                    {formatRemainingKu(occ.daysLeft)}
                  </span>
                </div>

                <h3 className="text-base font-bold text-white">{occ.titleKu}</h3>
                <p className="text-xs text-[#c8d4cc] leading-relaxed">{occ.virtueKu}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-Way Live Date Converter */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="emerald-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#efd077]">
            <ArrowLeftRight className="w-4 h-4" />
            <span>گوهۆڕین ژ زایینی بۆ کۆچی</span>
          </div>
          <input
            type="date"
            value={gregInput}
            onChange={(e) => setGregInput(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#09160e] border border-[#c8a951]/30 text-sm text-white"
          />
          {gregConverted && (
            <p className="p-3 rounded-xl bg-[#153122] font-amiri text-lg text-[#f3d77f] text-center">
              {gregConverted}
            </p>
          )}
        </div>

        <div className="emerald-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#efd077]">
            <ArrowLeftRight className="w-4 h-4" />
            <span>گوهۆڕین ژ کۆچی بۆ زایینی</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              min={1}
              max={30}
              value={hijriInputDay}
              onChange={(e) => setHijriInputDay(e.target.value)}
              placeholder="ڕۆژ"
              className="px-3 py-2 rounded-xl bg-[#09160e] border border-[#c8a951]/30 text-xs text-white text-center tabular-nums"
            />
            <select
              value={hijriInputMonth}
              onChange={(e) => setHijriInputMonth(e.target.value)}
              className="px-2 py-2 rounded-xl bg-[#09160e] border border-[#c8a951]/30 text-xs text-white"
            >
              {HIJRI_MONTHS_AND_OCCASIONS.map((m) => (
                <option key={m.month} value={m.month}>
                  {m.month}. {m.nameAr}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1300}
              max={1600}
              value={hijriInputYear}
              onChange={(e) => setHijriInputYear(e.target.value)}
              placeholder="ساڵ"
              className="px-3 py-2 rounded-xl bg-[#09160e] border border-[#c8a951]/30 text-xs text-white text-center tabular-nums"
            />
          </div>
          {hijriConverted && (
            <p className="p-3 rounded-xl bg-[#153122] font-mono-num text-sm text-[#f3d77f] text-center" dir="ltr">
              {hijriConverted}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

/* 7. DUAS & RUQYAH (دوعا و ڕوقیە) */
export const DuasRuqyahView: React.FC<{
  onBack: () => void;
  onPlayAyah: (ayah: AyahData) => void;
  onJumpToMushaf: (surah: number, ayah: number) => void;
}> = ({ onBack, onPlayAyah, onJumpToMushaf }) => {
  const [tab, setTab] = useState<'duas' | 'ruqyah'>('duas');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [badiniLines, setBadiniLines] = useState<string[] | null>(null);

  useEffect(() => {
    let active = true;
    loadBadiniTafsirLines()
      .then((lines) => {
        if (active) setBadiniLines(lines);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 pb-28 space-y-6">
      <SectionHeader
        title="دوعایێن قورئانی و ڕوقیەیا شەرعی"
        subtitle="دوعایێن پیرۆزێن ناڤ قورئانێ و ئایەتێن شيفا و پاراستنێ ب دەنگ"
        icon={<HeartHandshake className="w-6 h-6 text-[#1c1405]" />}
        onBack={onBack}
      />

      <div className="inline-flex gap-1 p-1 rounded-full bg-[#0b1b12] border border-[#c8a951]/25">
        <button
          type="button"
          onClick={() => setTab('duas')}
          className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
            tab === 'duas' ? 'gold-cta' : 'text-[#c8d4cc]'
          }`}
        >
          دوعایێن قورئانی ({QURAN_DUAS.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('ruqyah')}
          className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
            tab === 'ruqyah' ? 'gold-cta' : 'text-[#c8d4cc]'
          }`}
        >
          ڕوقیەیا شەرعی ({RUQYAH_VERSES.length})
        </button>
      </div>

      {tab === 'duas' ? (
        <div className="space-y-3.5">
          {QURAN_DUAS.map((dua) => {
            const surah = SURAHS.find((s) => s.number === dua.surah);
            const tafsirBadini = badiniLines
              ? dua.id === 'musa-sharh'
                ? [25, 26, 27, 28]
                    .map((a) => getBadiniTafsirForAyah(badiniLines, dua.surah, a))
                    .filter(Boolean)
                    .join(' ')
                : getBadiniTafsirForAyah(badiniLines, dua.surah, dua.ayah)
              : '';
            return (
              <div key={dua.id} className="emerald-card rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#efd077]">
                    {surah?.nameAr} ({dua.surah}:{dua.ayah}) · {dua.occasionKu}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const copyText = tafsirBadini
                          ? `${dua.arabic}\n${dua.kurdish}\n\nتەفسیرا بادینی:\n${tafsirBadini}`
                          : `${dua.arabic}\n${dua.kurdish}`;
                        navigator.clipboard.writeText(copyText);
                        setCopiedId(dua.id);
                        setTimeout(() => setCopiedId(null), 1500);
                      }}
                      className="p-1.5 rounded-full bg-[#153122] border border-[#c8a951]/25 text-[#efd077] cursor-pointer"
                    >
                      {copiedId === dua.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToMushaf(dua.surah, dua.ayah)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full emerald-card text-xs text-[#efd077] cursor-pointer"
                    >
                      <span>موسحەف</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p dir="rtl" className="font-quran text-2xl sm:text-3xl text-white leading-loose">
                  {dua.arabic}
                </p>
                <p className="text-sm text-[#c8d4cc] leading-relaxed">{dua.kurdish}</p>
                {tafsirBadini && (
                  <div
                    dir="rtl"
                    className="rounded-xl bg-[#0c2015] border border-[#c8a951]/25 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#efd077]">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>تەفسیرا بادینی (تەفسیرا ساناهی)</span>
                    </div>
                    <p className="text-sm text-[#e6ebe8] leading-loose">{tafsirBadini}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3.5">
          {RUQYAH_VERSES.map((rv) => (
            <div key={rv.id} className="emerald-card rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#efd077]">{rv.titleKu}</h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onPlayAyah({
                        number: rv.globalAyah,
                        numberInSurah: rv.ayah,
                        surahNumber: rv.surah,
                        textAr: rv.arabic,
                        textKu: rv.badini,
                        textEn: '',
                        tafsirAr: '',
                        page: 1,
                        juz: 1,
                        hizbQuarter: 1,
                        sajda: false,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full gold-cta text-xs font-bold cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>بخوینە</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToMushaf(rv.surah, rv.ayah)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full emerald-card text-xs text-[#efd077] cursor-pointer"
                  >
                    <span>موسحەف</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p dir="rtl" className="font-quran text-2xl sm:text-3xl text-white leading-loose">
                {rv.arabic}
              </p>
              <p className="text-sm text-[#c8d4cc] leading-relaxed">{rv.badini}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
