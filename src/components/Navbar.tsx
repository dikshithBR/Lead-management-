import React, { useState } from 'react';
import {
  LayoutDashboard,
  KanbanSquare,
  CalendarCheck2,
  Plus,
  Sparkles,
  Trophy,
  Activity,
  Layers,
  TrendingUp,
  RefreshCw,
  Sun,
  Moon,
} from 'lucide-react';
import { useLeadContext } from '../context/LeadContext';
import { useTheme } from '../context/ThemeContext';
import { PWAInstallButton } from './PWAInstallButton';

export type ActiveView = 'dashboard' | 'kanban' | 'actions';

interface NavbarProps {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  onOpenAddModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  setActiveView,
  onOpenAddModal,
}) => {
  const { kpiStats, isCloudConnected, syncNow } = useLeadContext();
  const { theme, toggleTheme } = useTheme();
  const [isSyncing, setIsSyncing] = useState(false);

  return (
    <header className="sticky top-0 z-40 glass-nav">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Main Bar */}
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand Logo & Tag */}
          <div className="flex items-center gap-3 shrink-0 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 via-blue-500 to-indigo-500 flex items-center justify-center shadow-[0_6px_20px_-4px_rgba(59,130,246,0.5)] border border-white/40 glass-bevel shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  LeadFlow
                </span>
                <span className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full bg-blue-500/12 text-blue-700 dark:text-blue-300 border border-blue-500/20">
                  Enterprise CRM
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Pipeline & Follow-up Velocity
              </p>
            </div>
          </div>

          {/* Live KPI Stats Strip (Desktop View) */}
          <div className="hidden lg:flex items-center gap-1.5 glass-well border rounded-2xl px-3 py-1.5">
            <div className="flex items-center gap-2 px-2.5 py-0.5">
              <Layers className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Total</span>
                <span className="text-xs font-bold text-slate-900 dark:text-white font-mono">{kpiStats.totalLeads}</span>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-900/10 dark:bg-white/[0.08]" />

            <div className="flex items-center gap-2 px-2.5 py-0.5">
              <Activity className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-blue-700/80 dark:text-blue-300/80 tracking-wider">Pipeline</span>
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 font-mono">{kpiStats.inPipeline}</span>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-900/10 dark:bg-white/[0.08]" />

            <div className="flex items-center gap-2 px-2.5 py-0.5">
              <Trophy className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-emerald-700/80 dark:text-emerald-300/80 tracking-wider">Won</span>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">{kpiStats.convertedWon}</span>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-900/10 dark:bg-white/[0.08]" />

            <div className="flex items-center gap-2 px-2.5 py-0.5">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-indigo-700/80 dark:text-indigo-300/80 tracking-wider">Win Rate</span>
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-300 font-mono">{kpiStats.conversionRate}%</span>
              </div>
            </div>
          </div>

          {/* Action Controls: Theme Toggle, Install App, Sync, Add Lead */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 rounded-full glass-pill-btn border flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-300 motion-press cursor-pointer"
              aria-label={theme === 'dark' ? 'Switch to Light Glass theme' : 'Switch to Dark Glass theme'}
              title={theme === 'dark' ? 'Switch to Light Glass' : 'Switch to Dark Glass'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <PWAInstallButton />

            <button
              onClick={() => {
                setIsSyncing(true);
                syncNow().finally(() => setTimeout(() => setIsSyncing(false), 500));
              }}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 h-9 rounded-full glass-pill-btn border text-[11px] font-medium motion-interactive cursor-pointer"
              title={isCloudConnected ? 'Click to force-refresh real-time sync with Cloud Firestore' : 'Connecting to Cloud Firestore...'}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  isSyncing
                    ? 'animate-spin text-blue-600 dark:text-blue-400'
                    : isCloudConnected
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              />
              <span
                className={`hidden sm:inline text-xs font-mono font-medium ${
                  isCloudConnected
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {isSyncing ? 'Syncing...' : isCloudConnected ? 'Cloud Synced' : 'Offline'}
              </span>
            </button>

            <button
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 h-9 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 border border-white/30 rounded-full glass-bevel shadow-[0_6px_20px_-4px_rgba(59,130,246,0.45)] motion-interactive cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Lead</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </div>

        {/* Desktop iOS Segmented View Switcher */}
        <div className="hidden md:flex items-center py-2.5 border-t border-slate-900/[0.06] dark:border-white/[0.06]">
          <nav
            className="inline-flex items-center gap-1 p-1 rounded-full glass-segment-track"
            aria-label="Primary Views"
          >
            <button
              onClick={() => setActiveView('dashboard')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold motion-interactive whitespace-nowrap cursor-pointer ${
                activeView === 'dashboard'
                  ? 'glass-segment-active text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutDashboard
                className={`w-3.5 h-3.5 ${
                  activeView === 'dashboard' ? 'text-blue-600 dark:text-blue-400' : ''
                }`}
              />
              <span>Dashboard</span>
              <span className="text-[11px] font-mono opacity-65">({kpiStats.totalLeads})</span>
            </button>

            <button
              onClick={() => setActiveView('kanban')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold motion-interactive whitespace-nowrap cursor-pointer ${
                activeView === 'kanban'
                  ? 'glass-segment-active text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <KanbanSquare
                className={`w-3.5 h-3.5 ${
                  activeView === 'kanban' ? 'text-blue-600 dark:text-blue-400' : ''
                }`}
              />
              <span>Kanban Board</span>
            </button>

            <button
              onClick={() => setActiveView('actions')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold motion-interactive whitespace-nowrap cursor-pointer ${
                activeView === 'actions'
                  ? 'glass-segment-active text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <CalendarCheck2
                className={`w-3.5 h-3.5 ${
                  activeView === 'actions' ? 'text-amber-600 dark:text-amber-400' : 'text-amber-500 dark:text-amber-400/80'
                }`}
              />
              <span>Actions for Today</span>
              {kpiStats.dueTodayOrOverdueCount > 0 && (
                <span className="ml-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-[0_2px_10px_rgba(245,158,11,0.45)]">
                  {kpiStats.dueTodayOrOverdueCount}
                </span>
              )}
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
};

interface MobileTabBarProps {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
}

export const MobileTabBar: React.FC<MobileTabBarProps> = ({ activeView, setActiveView }) => {
  const { kpiStats } = useLeadContext();

  const items: { id: ActiveView; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-[18px] h-[18px]" />,
    },
    {
      id: 'kanban',
      label: 'Kanban',
      icon: <KanbanSquare className="w-[18px] h-[18px]" />,
    },
    {
      id: 'actions',
      label: 'Actions',
      icon: <CalendarCheck2 className="w-[18px] h-[18px]" />,
      badge: kpiStats.dueTodayOrOverdueCount,
    },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed inset-x-4 bottom-3 mb-[env(safe-area-inset-bottom)] z-40 rounded-full glass-dock p-1.5 flex items-center gap-1"
    >
      {items.map((item) => {
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveView(item.id)}
            className={`relative flex-1 min-h-[48px] rounded-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold motion-interactive cursor-pointer ${
              isActive
                ? 'glass-segment-active text-blue-600 dark:text-blue-300'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <div className="relative">
              {item.icon}
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -top-1.5 -right-3 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold font-mono flex items-center justify-center bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-[0_2px_8px_rgba(245,158,11,0.5)]">
                  {item.badge}
                </span>
              )}
            </div>
            <span className="leading-none">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
