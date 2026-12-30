import React, { useEffect, useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label="Встановити гру"
        className="flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-4 h-4" />
        <span className="hidden sm:inline">Встановити гру</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Додати гру на екран"
          className="flex items-center gap-2 min-h-[40px] px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold border border-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span className="hidden sm:inline">На екран iPad</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#111c1b] border border-white/12 p-6 text-slate-100 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">Встановлення на iPad / iPhone</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Закрити"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                1. Натисніть кнопку <strong>Поділитися</strong> у панелі Safari.
                <br />
                2. Оберіть <strong>На початковий екран</strong>, щоб грати у повноекранному офлайн-режимі.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Зрозуміло
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [shown, setShown] = useState(true);
  // A short notice each time the connection is lost; it never covers the buttons
  useEffect(() => {
    if (isOnline) return;
    setShown(true);
    const t = window.setTimeout(() => setShown(false), 6000);
    return () => window.clearTimeout(t);
  }, [isOnline]);
  if (isOnline || !shown) return null;

  return (
    <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-40 w-max max-w-[calc(100vw-24px)] pointer-events-none flex items-center gap-2 rounded-xl bg-amber-900/95 border border-amber-500/40 px-3.5 py-2 text-xs font-medium text-amber-100 shadow-lg">
      <WifiOff className="w-4 h-4 text-amber-300 shrink-0" />
      <span>Офлайн-режим · Прогрес зберігається локально</span>
    </div>
  );
};
