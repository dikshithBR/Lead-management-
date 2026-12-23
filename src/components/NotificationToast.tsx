import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useLeadContext } from '../context/LeadContext';

export const NotificationToast: React.FC = () => {
  const { toasts, removeToast } = useLeadContext();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-24 md:bottom-5 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2.5 sm:max-w-sm sm:w-full pointer-events-none">
      {toasts.map((toast) => {
        let icon = <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />;
        let borderClass = 'border-blue-400/35';
        let bgGradient = 'glass-modal';

        if (toast.type === 'success') {
          icon = <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />;
          borderClass = 'border-emerald-400/35';
          bgGradient = 'glass-modal ring-1 ring-emerald-500/15';
        } else if (toast.type === 'error') {
          icon = <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />;
          borderClass = 'border-rose-400/35';
          bgGradient = 'glass-modal ring-1 ring-rose-500/15';
        } else if (toast.type === 'warning') {
          icon = <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />;
          borderClass = 'border-amber-400/35';
          bgGradient = 'glass-modal ring-1 ring-amber-500/15';
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border text-slate-900 dark:text-slate-100 ${bgGradient} ${borderClass} motion-toast-enter`}
          >
            <div className="pt-0.5">{icon}</div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-semibold tracking-wide text-slate-900 dark:text-white">{toast.title}</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">{toast.message}</p>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 motion-press p-1 -mr-1 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
