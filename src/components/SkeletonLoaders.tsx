import React, { useEffect, useState } from 'react';

/**
 * Purely presentational initial hydration skeleton helper.
 * Displays geometry-matched skeletons only while initial cloud sync is pending
 * and no leads are cached yet, with an automatic failsafe so empty/offline states
 * always settle promptly without altering any app state or data flow.
 */
export function useInitialSkeleton(leadCount: number, isCloudConnected: boolean): boolean {
  const [hydratedFallback, setHydratedFallback] = useState(false);

  useEffect(() => {
    if (leadCount > 0 || isCloudConnected) {
      setHydratedFallback(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setHydratedFallback(true);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [leadCount, isCloudConnected]);

  return leadCount === 0 && !isCloudConnected && !hydratedFallback;
}

/**
 * Skeleton rows matching DashboardView's 7-column lead table geometry.
 */
export const DashboardTableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => {
  return (
    <>
      {Array.from({ length: rows }).map((_, idx) => (
        <tr key={`dash-skel-${idx}`} aria-hidden="true">
          <td className="py-3 px-4 whitespace-nowrap">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl skeleton-shimmer shrink-0" />
              <div className="h-3.5 w-28 rounded-md skeleton-shimmer" />
            </div>
          </td>
          <td className="py-3 px-4 whitespace-nowrap">
            <div className="flex items-center gap-2">
              <div className="h-3.5 w-28 rounded-md skeleton-shimmer" />
              <div className="h-6 w-20 rounded-lg skeleton-shimmer" />
            </div>
          </td>
          <td className="py-3 px-4 whitespace-nowrap">
            <div className="h-6 w-24 rounded-lg skeleton-shimmer" />
          </td>
          <td className="py-3 px-4 whitespace-nowrap">
            <div className="h-5 w-24 rounded-md skeleton-shimmer" />
          </td>
          <td className="py-3 px-4 whitespace-nowrap">
            <div className="flex items-center gap-1.5">
              <div className="h-7 w-28 rounded-lg skeleton-shimmer" />
              <div className="h-7 w-20 rounded-md skeleton-shimmer" />
            </div>
          </td>
          <td className="py-3 px-4">
            <div className="space-y-1.5 max-w-xs">
              <div className="flex items-center gap-2">
                <div className="h-4 w-20 rounded-full skeleton-shimmer" />
                <div className="h-3 w-16 rounded-md skeleton-shimmer" />
              </div>
              <div className="h-3 w-44 rounded-md skeleton-shimmer" />
            </div>
          </td>
          <td className="py-3 px-4 text-right whitespace-nowrap">
            <div className="flex items-center justify-end gap-1.5">
              <div className="w-6 h-6 rounded-lg skeleton-shimmer" />
              <div className="w-6 h-6 rounded-lg skeleton-shimmer" />
            </div>
          </td>
        </tr>
      ))}
    </>
  );
};

/**
 * Skeleton columns matching KanbanView's 6-stage board geometry.
 */
export const KanbanBoardSkeleton: React.FC = () => {
  const columnCardCounts = [3, 2, 2, 2, 1, 1];

  return (
    <div className="overflow-x-auto pb-4 scrollbar-thin" aria-hidden="true">
      <div className="flex gap-4 min-w-[1680px] items-start">
        {columnCardCounts.map((cardCount, colIdx) => (
          <div
            key={`kanban-skel-col-${colIdx}`}
            className="w-[272px] shrink-0 rounded-3xl border glass-panel flex flex-col"
          >
            <div className="p-3.5 border-b border-slate-900/[0.06] dark:border-white/[0.06] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full skeleton-shimmer" />
                  <div className="h-3.5 w-24 rounded-md skeleton-shimmer" />
                </div>
                <div className="h-5 w-8 rounded-full skeleton-shimmer" />
              </div>
              {colIdx < 4 && <div className="h-7 w-full rounded-xl skeleton-shimmer" />}
            </div>

            <div className="p-2.5 space-y-2.5 min-h-[500px]">
              {Array.from({ length: cardCount }).map((__, cardIdx) => (
                <div
                  key={`kanban-skel-card-${colIdx}-${cardIdx}`}
                  className="p-3.5 rounded-2xl border glass-card space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-3.5 w-28 rounded-md skeleton-shimmer" />
                    <div className="h-4 w-16 rounded-full skeleton-shimmer" />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="h-3 w-24 rounded skeleton-shimmer" />
                    <div className="h-5 w-16 rounded-full skeleton-shimmer" />
                  </div>
                  <div className="flex gap-1.5">
                    <div className="h-4 w-16 rounded-full skeleton-shimmer" />
                    <div className="h-4 w-20 rounded-full skeleton-shimmer" />
                  </div>
                  <div className="h-9 w-full rounded-xl skeleton-shimmer" />
                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-900/[0.05] dark:border-white/[0.04]">
                    <div className="h-4 w-16 rounded-full skeleton-shimmer" />
                    <div className="flex gap-1">
                      <div className="w-5 h-5 rounded-full skeleton-shimmer" />
                      <div className="w-5 h-5 rounded-full skeleton-shimmer" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Skeleton cards matching ActionsTodayView's action queue card geometry.
 */
export const ActionsTodaySkeleton: React.FC<{ cards?: number }> = ({ cards = 3 }) => {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: cards }).map((_, idx) => (
        <div
          key={`action-skel-${idx}`}
          className="p-4 sm:p-5 rounded-3xl border glass-card"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2.5 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <div className="h-5 w-36 rounded-md skeleton-shimmer" />
                <div className="h-6 w-28 rounded-full skeleton-shimmer" />
                <div className="h-6 w-24 rounded-full skeleton-shimmer" />
                <div className="h-5 w-28 rounded-full skeleton-shimmer" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="h-5 w-20 rounded-full skeleton-shimmer" />
                <div className="h-5 w-24 rounded-full skeleton-shimmer" />
                <div className="h-5 w-24 rounded-full skeleton-shimmer" />
              </div>
              <div className="h-14 w-full rounded-2xl skeleton-shimmer" />
            </div>

            <div className="flex flex-wrap lg:flex-col items-center lg:items-end gap-2 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-900/[0.06] dark:border-white/[0.06] pt-3 lg:pt-0 lg:pl-4">
              <div className="flex items-center gap-1.5">
                <div className="h-8 w-36 rounded-full skeleton-shimmer" />
                <div className="h-8 w-28 rounded-full skeleton-shimmer" />
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-7 w-16 rounded-full skeleton-shimmer" />
                <div className="h-7 w-16 rounded-full skeleton-shimmer" />
                <div className="h-7 w-28 rounded-full skeleton-shimmer" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
