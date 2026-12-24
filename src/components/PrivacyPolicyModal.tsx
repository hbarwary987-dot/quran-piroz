import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldCheck, X } from 'lucide-react';

interface PrivacyPolicyModalProps {
  open: boolean;
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="mushaf-sheet-enter w-full sm:max-w-lg max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#071915] border border-[#f2d289]/50 shadow-[0_22px_50px_rgba(0,0,0,0.92)] overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-[#d7b264]/25 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#102d24] border border-[#f2d289]/40 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-[#f5d27b]" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#fae7a5]">
                سیاسەتا نهێنیپارێزیێ
              </h3>
              <p className="text-[11px] text-[#9eb3a6]">دووماهی نووکرن: کانوونا ئێکێ ٢٠٢٦</p>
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

        <div className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto space-y-3 text-xs sm:text-sm text-[#dce6df] leading-relaxed">
          <p>
            ئەپێ <strong className="text-[#fae7a5]">قورئانا پیرۆز · تەفسیرا بادینی</strong> بێ
            رێکلام و بێ پێدڤیبوون ب هەژمارێ کار دکەت و چ داتایێن کەسی نافرۆشیت.
          </p>

          <div className="rounded-2xl bg-[#0b231c] border border-[#d7b264]/20 p-3.5 space-y-1">
            <p className="font-bold text-[#f2d289]">جهـ (Location)</p>
            <p className="text-xs text-[#c7d5cc]">
              ئەگەر مۆلەت بهێتە دان، تەنێ بۆ دیارکرنا دەمێن نڤێژان و ئاراستەیێ قیبلێ دهێتە
              بکارئینان و ل سەر چ سێرڤەرێن مە ناهێتە هەلگرتن.
            </p>
          </div>

          <div className="rounded-2xl bg-[#0b231c] border border-[#d7b264]/20 p-3.5 space-y-1">
            <p className="font-bold text-[#f2d289]">ئاگادارکرن و ئەلارم</p>
            <p className="text-xs text-[#c7d5cc]">
              تەنێ بۆ بانگدان و بیریانینا زیکرێن سپێدە و ئێڤاری و سورەتا الکهف د ناڤ ئامیرێ تە دا
              دهێتە بکارئینان.
            </p>
          </div>

          <div className="rounded-2xl bg-[#0b231c] border border-[#d7b264]/20 p-3.5 space-y-1">
            <p className="font-bold text-[#f2d289]">خەزنکرنا ناڤخۆیی و بەشێ زارۆکان</p>
            <p className="text-xs text-[#c7d5cc]">
              نیشانێن خاندنێ، خەتمە، تەسبیح و دەنگێن دابەزاندی تەنێ د ناڤ موبایلا تە دا دمینن.
              بەشێ زارۆکان چ داتایێن کەسی کۆم ناکەت.
            </p>
          </div>

          <p className="text-xs text-[#9eb3a6] pt-1">
            بۆ پەیوەندیێ:{' '}
            <a
              href="mailto:quranapiroz.app@gmail.com"
              className="text-[#fae7a5] underline"
              dir="ltr"
            >
              quranapiroz.app@gmail.com
            </a>
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const PrivacyPolicyFooterLink: React.FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 text-[11px] text-[#9eb3a6] hover:text-[#fae7a5] underline underline-offset-4 cursor-pointer transition-colors"
      >
        <ShieldCheck className="w-3 h-3 shrink-0" />
        <span>سیاسەتا نهێنیپارێزیێ</span>
      </button>
      <PrivacyPolicyModal open={open} onClose={() => setOpen(false)} />
    </>
  );
};
