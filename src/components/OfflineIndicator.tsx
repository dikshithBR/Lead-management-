import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/18 dark:bg-amber-950/75 backdrop-blur-xl px-3.5 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
      <span className="whitespace-nowrap">Offline Mode · Using cached data</span>
    </div>
  );
};
