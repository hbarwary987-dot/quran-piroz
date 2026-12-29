import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, ExternalLink, PlusSquare, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

const IOS_BANNER_DISMISS_KEY = 'ios_a2hs_dismissed_until';
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

const AppleShareIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <path d="M12 3v12" />
    <path d="m8 7 4-4 4 4" />
    <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </svg>
);

interface PWAInstallButtonProps {
  variant?: 'hero' | 'ios-card' | 'footer' | 'inline-cta';
  label?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'hero', label }) => {
  const { isInstallable, isInstalled, isIOS, isIPad, iosBrowser, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [cardDismissed, setCardDismissed] = useState(() => {
    try {
      const raw = localStorage.getItem(IOS_BANNER_DISMISS_KEY);
      if (!raw) return false;
      const until = Number(raw);
      return Number.isFinite(until) && Date.now() < until;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showIOSGuide]);

  const handleDismissCard = () => {
    setCardDismissed(true);
    try {
      localStorage.setItem(IOS_BANNER_DISMISS_KEY, String(Date.now() + DISMISS_DURATION_MS));
    } catch {
      // ignore storage errors
    }
  };

  const handleCopyLink = () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (navigator.clipboard?.writeText && url) {
      navigator.clipboard.writeText(url).catch(() => null);
    }
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 2200);
  };

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleOpenNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: 'قورئانا پیرۆز · تەفسیرا بادینی',
        text: 'قورئانا پیرۆز ل سەر شاشا سەرەکی دانە',
        url: window.location.href,
      });
    } catch {
      // User cancelled or browser blocked native share; guide steps stay visible
    }
  };

  if (isInstalled) {
    return null;
  }

  const iosGuideModal =
    showIOSGuide &&
    createPortal(
      <div
        className="fixed inset-0 z-[95] bg-black/78 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        onClick={() => setShowIOSGuide(false)}
      >
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-a2hs-title"
          onClick={(e) => e.stopPropagation()}
          className="mushaf-sheet-enter w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#071915] border border-[#f2d289]/55 p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_22px_50px_rgba(0,0,0,0.92)] space-y-4 max-h-[88dvh] overflow-y-auto"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#d7b264]/20 pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/apple-touch-icon.png"
                alt="قورئانا پیرۆز"
                className="w-10 h-10 rounded-xl border border-[#f2d289]/40 shadow-md shrink-0"
              />
              <div className="min-w-0">
                <h3 id="ios-a2hs-title" className="text-sm sm:text-base font-bold text-[#fae7a5] truncate">
                  زێدەکرن ل سەر شاشا ئایفۆنێ
                </h3>
                <p className="text-[11px] text-[#b9c7bf]" dir="ltr">
                  Add to Home Screen
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              aria-label="گرتن"
              className="w-10 h-10 rounded-full bg-white/8 border border-white/15 text-[#f4f1e8] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {iosBrowser === 'inapp' ? (
            <div className="space-y-3 text-xs sm:text-sm text-[#e4ece7] leading-relaxed">
              <div className="p-3.5 rounded-2xl bg-amber-500/12 border border-amber-400/35 text-amber-100 space-y-1.5">
                <p className="font-bold text-[#fae7a5]">
                  پێشنیار: د Safari دا ڤەکە
                </p>
                <p className="text-xs text-[#e6dfd0]">
                  تۆ نوکە ل ناڤ بڕاوزەرێ ناڤخۆیی یێ ئەپەکا دی دایە (وەک تێلێگرام، واتسئەپ یان ئینستاگرام). بۆ دانانا ئەپێ ل سەر شاشێ، لینکێ ل خوارێ کۆپی بکە و د <strong>Safari</strong> دا ڤەکە:
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyLink}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl gold-cta text-xs sm:text-sm font-bold cursor-pointer"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" />
                    <span>لینک هاتە کۆپیکرن — نوکە د Safari دا ڤەکە</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" />
                    <span>کۆپیکرنا لینکی بۆ Safari</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 text-xs sm:text-sm text-[#e4ece7] leading-relaxed">
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#0b231c] border border-[#d7b264]/25">
                <span className="w-7 h-7 rounded-lg gold-cta font-bold flex items-center justify-center shrink-0">
                  ١
                </span>
                <p>
                  {iosBrowser !== 'safari' || isIPad ? (
                    <>
                      ل سەرێ شاشێ (د نوارێ ناونیشانان دا) ل سەر دوگمەیا بەڵاڤکرنێ{' '}
                      <AppleShareIcon className="w-4 h-4 inline text-[#f2d289] mx-0.5 align-text-bottom" />{' '}
                      (<strong>Share</strong>) بدە.
                    </>
                  ) : (
                    <>
                      ل بنێ بڕاوزەرێ <strong>Safari</strong> ل سەر دوگمەیا بەڵاڤکرنێ{' '}
                      <AppleShareIcon className="w-4 h-4 inline text-[#f2d289] mx-0.5 align-text-bottom" />{' '}
                      (<strong>Share</strong>) بدە (یان د ناڤ <strong>•••</strong> دا).
                    </>
                  )}
                </p>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#0b231c] border border-[#d7b264]/25">
                <span className="w-7 h-7 rounded-lg gold-cta font-bold flex items-center justify-center shrink-0">
                  ٢
                </span>
                <p>
                  بهێلە خوارێ و ل سەر{' '}
                  <PlusSquare className="w-4 h-4 inline text-[#f2d289] mx-0.5 align-text-bottom" />{' '}
                  <strong dir="ltr">Add to Home Screen</strong> (زێدەکرن ل سەر شاشا سەرەکی) بدە.
                </p>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#0b231c] border border-[#d7b264]/25">
                <span className="w-7 h-7 rounded-lg gold-cta font-bold flex items-center justify-center shrink-0">
                  ٣
                </span>
                <p>
                  ل گۆشەیا سەری ل سەر <strong dir="ltr">Add</strong> بدە؛ ئەپ دێ ب شێوەیەکێ فەرمی و بێ ئینتەرنێت ل سەر شاشا تە هێتە دانان.
                </p>
              </div>

              {iosBrowser === 'safari' && canNativeShare && (
                <button
                  type="button"
                  onClick={handleOpenNativeShare}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#11352a] border border-[#fae39c]/45 hover:border-[#fff3c4] text-xs sm:text-sm font-bold text-[#fae7a5] cursor-pointer transition-colors"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>ڤەکرنا لیستا Share ڕاستەوخۆ</span>
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="w-full min-h-[44px] rounded-xl gold-cta text-xs sm:text-sm font-bold cursor-pointer"
          >
            تێگەهشتم
          </button>
        </div>
      </div>,
      document.body
    );

  // Variant 1: Dedicated iPhone / iPad "Add to Home Screen" Card below Hero
  if (variant === 'ios-card') {
    if (!isIOS || cardDismissed) return null;

    return (
      <>
        <section
          dir="rtl"
          className="emerald-card-featured relative rounded-2xl px-3.5 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <img
              src="/apple-touch-icon.png"
              alt="قورئانا پیرۆز"
              className="w-10 h-10 rounded-xl border border-[#fae39c]/45 shadow-md shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[#fae7a5] truncate">
                زێدەکرن ل سەر شاشا ئایفۆنێ
              </p>
              <p className="text-[11px] text-[#cfd9d2] truncate">
                وەک ئەپەکا سەربەخۆ، بێ ئینتەرنێت و ب ئیشعارێن بانگی ڤەکە
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3 sm:px-4 rounded-xl gold-cta border-b-[2px] border-[#8b5e16] text-xs font-bold cursor-pointer active:scale-[0.98] transition-transform whitespace-nowrap shrink-0"
            >
              <AppleShareIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden" dir="ltr">
                Add to Screen
              </span>
              <span className="hidden sm:inline" dir="ltr">
                Add to Home Screen
              </span>
            </button>

            <button
              type="button"
              onClick={handleDismissCard}
              aria-label="لادان"
              title="لادان"
              className="w-9 h-9 rounded-xl bg-[#071a14]/80 border border-[#d7b264]/25 text-[#c8d4cc] hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
        {iosGuideModal}
      </>
    );
  }

  if (variant === 'inline-cta') {
    if (isInstallable) {
      return (
        <button
          type="button"
          onClick={install}
          className="px-4 min-h-[42px] inline-flex items-center gap-1.5 rounded-xl gold-cta text-xs font-bold cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{label || 'دانانا ئەپێ'}</span>
        </button>
      );
    }
    if (isIOS) {
      return (
        <>
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="px-4 min-h-[42px] inline-flex items-center gap-1.5 rounded-xl gold-cta text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <AppleShareIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{label || 'چەوانیا زێدەکرنێ بۆ ئایفۆنێ'}</span>
          </button>
          {iosGuideModal}
        </>
      );
    }
    return null;
  }

  // Variant 2: Footer trigger (always reachable even if banner dismissed)
  if (variant === 'footer') {
    if (isInstallable) {
      return (
        <button
          type="button"
          onClick={install}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0a231c]/85 border border-[#d7b264]/35 hover:border-[#f2d289]/65 text-xs font-semibold text-[#fae7a5] cursor-pointer transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-[#f2d289] shrink-0" />
          <span>دانانا ئەپێ ل سەر مۆبایلێ</span>
        </button>
      );
    }
    if (isIOS) {
      return (
        <>
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0a231c]/85 border border-[#d7b264]/35 hover:border-[#f2d289]/65 text-xs font-semibold text-[#fae7a5] cursor-pointer transition-colors"
          >
            <AppleShareIcon className="w-3.5 h-3.5 text-[#f2d289] shrink-0" />
            <span>زێدەکرن ل سەر شاشا ئایفۆنێ · Add to Screen</span>
          </button>
          {iosGuideModal}
        </>
      );
    }
    return null;
  }

  // Variant 3 (default 'hero'): Compact button fitting 375px iPhone hero CTA row without overflow
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="group inline-flex items-center gap-1.5 min-h-[42px] sm:min-h-[44px] px-3 sm:px-3.5 rounded-xl bg-[#08221b]/90 border border-[#d7b264]/45 border-b-[3px] border-b-[#695220] hover:border-[#fff3c4] text-xs font-semibold text-[#fae7a5] cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-[transform,border-color] duration-150 whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_rgba(255,248,214,0.16),0_8px_20px_rgba(0,0,0,0.45)]"
      >
        <Download className="w-4 h-4 text-[#f2d289] group-hover:scale-110 transition-transform shrink-0" />
        <span className="hidden lg:inline">دانانا ئەپێ</span>
        <span className="lg:hidden">دانان</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Add to Home Screen — زێدەکرن ل سەر شاشا ئایفۆنێ"
          title="Add to Home Screen — زێدەکرن ل سەر شاشا ئایفۆنێ"
          className="group inline-flex items-center gap-1.5 min-h-[42px] sm:min-h-[44px] px-2.5 sm:px-3.5 rounded-xl bg-[#08221b]/90 border border-[#d7b264]/45 border-b-[3px] border-b-[#695220] hover:border-[#fff3c4] text-xs font-semibold text-[#fae7a5] cursor-pointer active:translate-y-[1px] active:scale-[0.98] transition-[transform,border-color] duration-150 whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_rgba(255,248,214,0.16),0_8px_20px_rgba(0,0,0,0.45)]"
        >
          <Smartphone className="w-4 h-4 text-[#f2d289] group-hover:scale-110 transition-transform shrink-0 sm:hidden" />
          <AppleShareIcon className="w-4 h-4 text-[#f2d289] group-hover:scale-110 transition-transform shrink-0 hidden sm:inline" />
          <span className="lg:hidden" dir="ltr">
            Add to Screen
          </span>
          <span className="hidden lg:inline">ل سەر شاشا ئایفۆنێ</span>
        </button>
        {iosGuideModal}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      dir="rtl"
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] start-4 z-[85] inline-flex items-center gap-2 rounded-xl bg-[#071915]/95 border border-[#f2d289]/55 px-3.5 py-2 text-xs font-semibold text-[#fae7a5] shadow-xl backdrop-blur-md"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
      <span>بێ ئینتەرنێت · زانیاریێن خەزنکری کار دکەن</span>
    </div>
  );
};
