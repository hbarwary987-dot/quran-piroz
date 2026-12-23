import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Download, RefreshCw, Sparkles, X } from 'lucide-react';
import {
  APK_DOWNLOAD_URL,
  ApkReleaseInfo,
  checkForApkUpdate,
  dismissApkRelease,
  formatApkSizeMb,
  formatReleaseDateKu,
  isCapacitorAndroidApp,
  isPlayStoreBuild,
} from '../services/apkUpdate';

interface ApkUpdateSheetProps {
  release: ApkReleaseInfo;
  onDismiss: () => void;
}

const ApkUpdateSheet: React.FC<ApkUpdateSheetProps> = ({ release, onDismiss }) => {
  const sizeLabel = formatApkSizeMb(release.sizeBytes);
  const dateLabel = formatReleaseDateKu(release.updatedAt);

  return createPortal(
    <div
      className="fixed inset-0 z-[96] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onDismiss}
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="mushaf-sheet-enter w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#071915] border border-[#f2d289]/55 p-5 sm:p-6 shadow-[0_22px_50px_rgba(0,0,0,0.92)] space-y-4"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#d7b264]/20 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl gold-cta flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#fae7a5]">
                ئاپدەیتا نوی بەردەستە
              </h3>
              <p className="text-[11px] text-[#9eb3a6]">قورئانا پیرۆز · Android APK</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="گرتن"
            className="w-9 h-9 rounded-full bg-white/8 border border-white/15 text-[#f4f1e8] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#e4ece7] leading-relaxed">
          وەشانەکا نوی یا ئەپێ قورئانا پیرۆز هاتیە بەڵاڤکرن. بۆ بدەستڤەئینانا گوهۆڕین و
          باشترکرنێن نوی، دوگمەیا خوارێ بگرە و فایلێ نوی ل سەر مۆبایلا خۆ دانە.
        </p>

        {(dateLabel || sizeLabel) && (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#0b231c] border border-[#d7b264]/25 px-3.5 py-2.5 text-xs text-[#d7cfbf]">
            {dateLabel && (
              <span>
                رێکەفتا وەشانێ:{' '}
                <strong className="text-[#fae7a5] font-mono-num" dir="ltr">
                  {dateLabel}
                </strong>
              </span>
            )}
            {sizeLabel && (
              <span>
                قەبارە:{' '}
                <strong className="text-[#fae7a5] font-mono-num" dir="ltr">
                  {sizeLabel}
                </strong>
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-2.5 pt-1">
          <a
            href={release.downloadUrl || APK_DOWNLOAD_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onDismiss}
            className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl gold-cta text-xs sm:text-sm font-bold cursor-pointer no-underline"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>داگرتنا وەشانا نوی (APK)</span>
          </a>
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] px-4 rounded-xl bg-[#0b231c] border border-[#d7b264]/30 hover:border-[#f2d289]/60 text-xs sm:text-sm font-semibold text-[#d7cfbf] cursor-pointer"
          >
            دواتر
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const ApkAutoUpdateMonitor: React.FC = () => {
  const [pendingRelease, setPendingRelease] = useState<ApkReleaseInfo | null>(null);

  useEffect(() => {
    if (isPlayStoreBuild() || !isCapacitorAndroidApp()) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const status = await checkForApkUpdate(false);
      if (!cancelled && status.hasUpdate && !status.isDismissed && status.release) {
        setPendingRelease(status.release);
      }
    }, 2500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  if (!pendingRelease) return null;

  return (
    <ApkUpdateSheet
      release={pendingRelease}
      onDismiss={() => {
        dismissApkRelease(pendingRelease.updatedAt);
        setPendingRelease(null);
      }}
    />
  );
};

export const ApkUpdateFooterAction: React.FC = () => {
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'error';
    message: string;
  } | null>(null);
  const [modalRelease, setModalRelease] = useState<ApkReleaseInfo | null>(null);

  const isNativeAndroid = isCapacitorAndroidApp();
  const isIOS =
    typeof navigator !== 'undefined' &&
    (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

  if (isPlayStoreBuild() || (isIOS && !isNativeAndroid)) {
    return null;
  }

  const handleManualCheck = async () => {
    if (checking) return;
    setChecking(true);
    setFeedback(null);

    const status = await checkForApkUpdate(true);
    setChecking(false);

    if (status.error) {
      setFeedback({
        type: 'error',
        message: 'نەشیا پشکنینا ئاپدەیتێ بکەت، هێلا خۆ بپشکنینە.',
      });
      return;
    }

    if (status.hasUpdate && status.release) {
      setModalRelease(status.release);
      return;
    }

    const releaseDate = status.release?.updatedAt
      ? formatReleaseDateKu(status.release.updatedAt)
      : null;
    setFeedback({
      type: 'ok',
      message: releaseDate
        ? `ئەپ ل سەر دووماهی وەشانە (${releaseDate})`
        : 'ئەپ ل سەر دووماهی وەشانە.',
    });
  };

  return (
    <div className="pt-2 flex flex-col items-center gap-2">
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {isNativeAndroid && (
          <button
            type="button"
            onClick={handleManualCheck}
            disabled={checking}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl bg-[#0a231c]/80 border border-[#d7b264]/30 hover:border-[#f2d289]/60 text-[11px] font-medium text-[#e5dcc5] cursor-pointer disabled:opacity-60 transition-colors"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#f2d289] ${checking ? 'animate-spin' : ''}`}
            />
            <span>{checking ? 'د پشکنینێ دایە...' : 'پشکنینا ئاپدەیتا APK'}</span>
          </button>
        )}

        {!isNativeAndroid && (
          <a
            href={APK_DOWNLOAD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl bg-[#0a231c]/80 border border-[#d7b264]/30 hover:border-[#f2d289]/60 text-[11px] font-medium text-[#fae7a5] no-underline transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#f2d289]" />
            <span>داگرتنا فایلێ APK</span>
          </a>
        )}
      </div>

      {feedback && (
        <p
          className={`inline-flex items-center gap-1.5 text-[11px] ${
            feedback.type === 'ok' ? 'text-emerald-300' : 'text-amber-300'
          }`}
        >
          {feedback.type === 'ok' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
          <span>{feedback.message}</span>
        </p>
      )}

      {modalRelease && (
        <ApkUpdateSheet
          release={modalRelease}
          onDismiss={() => setModalRelease(null)}
        />
      )}
    </div>
  );
};
