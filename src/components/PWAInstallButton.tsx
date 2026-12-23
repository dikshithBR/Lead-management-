import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, MoreVertical, PlusSquare, Share, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showGuide]);

  // Vanish automatically once installed or running in standalone mode
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center justify-center gap-1.5 w-9 sm:w-auto sm:px-3 h-9 rounded-full glass-pill-btn border text-slate-700 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-300 text-xs font-semibold whitespace-nowrap shrink-0 motion-interactive cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
        aria-label="Install LeadFlow app"
        title="Install LeadFlow app"
      >
        <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
        <span className="hidden sm:inline">Install App</span>
      </button>

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-sm motion-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-3xl glass-modal border p-6 text-slate-900 dark:text-slate-100 motion-modal-panel"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 via-blue-500 to-indigo-500 flex items-center justify-center border border-white/35 glass-bevel shrink-0">
                    <Smartphone className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="pwa-install-guide-title"
                      className="text-base font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                      {isIOS ? 'Install on iPhone or iPad' : 'Install LeadFlow App'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Quick access in full standalone mode
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="w-8 h-8 rounded-full glass-pill-btn border flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white motion-press shrink-0 cursor-pointer"
                  aria-label="Close install instructions"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-200">
                {isIOS ? (
                  <>
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full glass-well border flex items-center justify-center text-xs font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                        1
                      </span>
                      <span>
                        Open this page in <strong>Safari</strong> and tap the{' '}
                        <Share className="inline w-3.5 h-3.5 mx-0.5 -mt-0.5 text-blue-600 dark:text-blue-400" />{' '}
                        <strong>Share</strong> button.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full glass-well border flex items-center justify-center text-xs font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                        2
                      </span>
                      <span>
                        Scroll down and tap{' '}
                        <PlusSquare className="inline w-3.5 h-3.5 mx-0.5 -mt-0.5 text-blue-600 dark:text-blue-400" />{' '}
                        <strong>Add to Home Screen</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full glass-well border flex items-center justify-center text-xs font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                        3
                      </span>
                      <span>
                        Tap <strong>Add</strong>. Launch LeadFlow from your home screen and this button disappears automatically.
                      </span>
                    </li>
                  </>
                ) : (
                  <>
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full glass-well border flex items-center justify-center text-xs font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                        1
                      </span>
                      <span>
                        Open the browser menu{' '}
                        <MoreVertical className="inline w-3.5 h-3.5 mx-0.5 -mt-0.5 text-blue-600 dark:text-blue-400" />{' '}
                        in the top-right corner of Chrome, Edge, or your browser.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full glass-well border flex items-center justify-center text-xs font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                        2
                      </span>
                      <span>
                        Select <strong>Install app</strong> (or <strong>Cast, save, and share</strong> → <strong>Install page as app</strong>).
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full glass-well border flex items-center justify-center text-xs font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                        3
                      </span>
                      <span>
                        Confirm <strong>Install</strong>. Once opened as an app, this install button vanishes automatically.
                      </span>
                    </li>
                  </>
                )}
              </ol>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-6 w-full h-10 rounded-full bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 border border-white/30 text-white text-sm font-semibold glass-bevel motion-interactive cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
