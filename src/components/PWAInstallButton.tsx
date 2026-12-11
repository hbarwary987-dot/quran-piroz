import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="group inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0a231c]/90 border border-[#d7b264]/45 hover:border-[#fff3c4] text-xs sm:text-sm font-semibold text-[#fae7a5] cursor-pointer active:scale-95 transition-all whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4 text-[#f2d289] group-hover:scale-110 transition-transform shrink-0" />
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
          className="group inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0a231c]/90 border border-[#d7b264]/45 hover:border-[#fff3c4] text-xs sm:text-sm font-semibold text-[#fae7a5] cursor-pointer active:scale-95 transition-all whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-4 h-4 text-[#f2d289] group-hover:scale-110 transition-transform shrink-0" />
          <span>دانانا ئەپێ ل سەر ئایفۆنێ</span>
        </button>

        {showIOSGuide &&
          createPortal(
            <div
              className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
              onClick={() => setShowIOSGuide(false)}
            >
              <div
                dir="rtl"
                onClick={(e) => e.stopPropagation()}
                className="mushaf-sheet-enter w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#071915] border border-[#f2d289]/55 p-5 sm:p-6 shadow-[0_22px_50px_rgba(0,0,0,0.92)] space-y-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#d7b264]/20 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl gold-cta flex items-center justify-center shrink-0">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[#fae7a5]">
                      دانانا قورئانا پیرۆز ل سەر شاشا ئایفۆنێ
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    aria-label="گرتن"
                    className="w-9 h-9 rounded-full bg-white/8 border border-white/15 text-[#f4f1e8] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3 text-xs sm:text-sm text-[#e4ece7] leading-relaxed">
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#0b231c] border border-[#d7b264]/25">
                    <span className="w-7 h-7 rounded-lg gold-cta font-bold flex items-center justify-center shrink-0">
                      ١
                    </span>
                    <p>
                      ل بنێ براوزەرێ <strong>Safari</strong> ل سەر دوگمەیا بەڵاڤکرنێ{' '}
                      <Share className="w-4 h-4 inline text-[#f2d289] mx-0.5" />{' '}
                      (<strong>Share</strong>) بدە.
                    </p>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#0b231c] border border-[#d7b264]/25">
                    <span className="w-7 h-7 rounded-lg gold-cta font-bold flex items-center justify-center shrink-0">
                      ٢
                    </span>
                    <p>
                      بهێلە خوارێ و ل سەر{' '}
                      <PlusSquare className="w-4 h-4 inline text-[#f2d289] mx-0.5" />{' '}
                      <strong>Add to Home Screen</strong> (زێدەکرن ل سەر شاشا سەرەکی) بدە، پاشی{' '}
                      <strong>Add</strong>.
                    </p>
                  </div>
                </div>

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
          )}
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
      className="fixed bottom-4 start-4 z-[85] inline-flex items-center gap-2 rounded-xl bg-[#071915]/95 border border-[#f2d289]/55 px-3.5 py-2 text-xs font-semibold text-[#fae7a5] shadow-xl backdrop-blur-md"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
      <span>بێ ئینتەرنێت · زانیاریێن خەزنکری کار دکەن</span>
    </div>
  );
};
