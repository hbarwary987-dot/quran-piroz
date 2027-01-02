import React from 'react';
import { RotateCcw, Home } from 'lucide-react';
import { isChunkLoadError } from '../utils/lazyWithRetry';

interface SectionErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
  onGoHome?: () => void;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
  chunkError: boolean;
}

/**
 * Isolates rendering errors to the active tab/section so the rest of the app
 * (audio player, navigation, prayer data) remains responsive and usable.
 */
export class SectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  state: SectionErrorBoundaryState = { hasError: false, chunkError: false };

  static getDerivedStateFromError(error: Error): SectionErrorBoundaryState {
    return { hasError: true, chunkError: isChunkLoadError(error) };
  }

  componentDidUpdate(prevProps: SectionErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, chunkError: false });
    }
  }

  componentDidCatch(error: Error): void {
    console.error('[SectionErrorBoundary]', error);
  }

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="mx-auto my-10 max-w-md rounded-2xl border border-[#e3b95d]/35 bg-[#061812]/95 p-6 text-center shadow-[0_18px_48px_rgba(0,0,0,0.55)]"
      >
        <h2 className="font-amiri text-xl font-bold text-[#fae6a2]">
          ئاریشەیەکا دەمکی د ڤی بەشی دا چێبوو
        </h2>
        <p className="mt-2 text-xs leading-6 text-[#cdd8d0]">
          تکایە دووبارە هەول بدە یان ڤەگەڕە پەڕێ سەرەکی؛ زانیاری و خەتمەیا تە ب تەمامی پاراستینە.
        </p>
        <div className="mt-5 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (this.state.chunkError && typeof window !== 'undefined') {
                window.location.reload();
                return;
              }
              this.setState({ hasError: false, chunkError: false });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#e3ba66] px-4 py-2 text-xs font-bold text-[#171003] cursor-pointer hover:brightness-105 active:scale-[0.98]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>دووبارە هەولبدە</span>
          </button>
          {this.props.onGoHome && (
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onGoHome?.();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e3b95d]/40 bg-[#0d261d] px-4 py-2 text-xs font-semibold text-[#fae6a2] cursor-pointer hover:bg-[#133629]"
            >
              <Home className="h-3.5 w-3.5" />
              <span>سەرەکی</span>
            </button>
          )}
        </div>
      </div>
    );
  }
}
