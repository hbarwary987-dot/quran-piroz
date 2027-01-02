import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { initLiquidGoldRipple } from './services/liquidGoldRipple';
import { reloadOnceForStaleChunk } from './utils/lazyWithRetry';
import './index.css';

initLiquidGoldRipple();

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    if (reloadOnceForStaleChunk()) {
      event.preventDefault();
    }
  });
}

if (import.meta.env.PROD) {
  registerSW({ immediate: true });
} else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => {
      registration.unregister().catch(() => undefined);
    });
  }).catch(() => undefined);
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#04110e] text-[#f5f1e8] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full rounded-3xl bg-[#081d17] border border-[#e3ba66]/45 p-6 text-center space-y-4">
            <h1 className="font-amiri text-2xl font-bold text-[#fae6a2]">
              قورئانا پیرۆز · تەفسیرا بادینی
            </h1>
            <p className="text-sm text-[#c8d4cc]">
              کێشەیەکا بچووک د نیشاندانێ دا چێبوو. دوگمەیا ل خوارێ بدە دا لاپەڕە ژ نوکە ڤەبیت.
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  sessionStorage.clear();
                } catch {
                  // ignore
                }
                window.location.reload();
              }}
              className="px-6 py-2.5 rounded-xl bg-[#e3ba66] text-[#171003] font-bold text-sm cursor-pointer"
            >
              ژ نوکە ڤەکەڤە
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('contextmenu', (e) => {
    const target = e.target as HTMLElement | null;
    const tag = target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    e.preventDefault();
  });

  document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;
    if (
      e.key === 'F12' ||
      (ctrlOrMeta && (key === 'u' || key === 's')) ||
      (ctrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c'))
    ) {
      e.preventDefault();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
