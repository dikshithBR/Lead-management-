import React, { useState, useMemo } from 'react';
import {
  CalendarCheck2,
  AlertTriangle,
  Clock,
  CheckCircle,
  Phone,
  MessageSquare,
  MapPin,
  Tag,
  ArrowRight,
  Edit2,
  Check,
  Calendar,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { Lead, PipelineStage, ALL_STAGES } from '../types/lead';
import { useLeadContext } from '../context/LeadContext';
import {
  formatDueDateLabel,
  formatReadableDate,
  formatWhatsAppUrl,
  getTodayDateString,
  getUrgencyStatus,
  getWhatsAppLinkProps,
  isLeadCompletedOnDate,
  offsetDateString,
  parseDateString,
  STAGE_PROGRESSION,
} from '../utils/dateUtils';
import { ScheduleCallModal } from './ScheduleCallModal';
import { ReturnToPipelineModal } from './ReturnToPipelineModal';
import { ActionsTodaySkeleton, useInitialSkeleton } from './SkeletonLoaders';

type ActionSubFilter = 'due_today' | 'overdue' | 'upcoming' | 'completed';

interface ActionsTodayViewProps {
  onEditLead: (lead: Lead) => void;
  onOpenAddModal: () => void;
}

const STAGE_PRIORITY: Record<PipelineStage, number> = {
  'Call on Custom Date': 1,
  Trial: 2,
  'Second Trial': 3,
  'First Follow-up': 4,
  'Second Follow-up': 5,
  'Third Follow-up': 6,
  'Fourth Follow-up': 7,
  'Fifth Follow-up': 8,
  'Sixth Follow-up': 9,
  Inquired: 10,
  Completed: 11,
  Converted: 12,
  Redundant: 13,
};

export const ActionsTodayView: React.FC<ActionsTodayViewProps> = ({
  onEditLead,
  onOpenAddModal,
}) => {
  const {
    leads,
    isCloudConnected,
    markActionDone,
    rescheduleLead,
    changeStage,
    advanceToNextStage,
  } = useLeadContext();
  const showSkeleton = useInitialSkeleton(leads.length, isCloudConnected);

  const todayStr = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [subFilter, setSubFilter] = useState<ActionSubFilter>('due_today');
  const [schedulingLead, setSchedulingLead] = useState<Lead | null>(null);
  const [returnLead, setReturnLead] = useState<Lead | null>(null);

  const isViewingToday = selectedDate === todayStr;
  const referenceDate = useMemo(() => parseDateString(selectedDate), [selectedDate]);
  const shortSelectedDate = useMemo(() => {
    const d = parseDateString(selectedDate);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }, [selectedDate]);

  // Day-specific buckets strictly computed for selectedDate
  const dayBuckets = useMemo(() => {
    const dueToday: Lead[] = [];
    const overdue: Lead[] = [];
    const upcoming: Lead[] = [];
    const completed: Lead[] = [];

    leads.forEach((lead) => {
      const isTerminal = lead.stage === 'Converted' || lead.stage === 'Redundant';
      const completedOnDay = isLeadCompletedOnDate(lead, selectedDate);

      if (completedOnDay) {
        completed.push(lead);
      }

      if (!isTerminal) {
        const urgency = getUrgencyStatus(lead.actionDueDate, referenceDate);
        if (urgency === 'today' && !completedOnDay) {
          dueToday.push(lead);
        } else if (urgency === 'overdue' && !completedOnDay) {
          overdue.push(lead);
        } else if (urgency === 'upcoming') {
          upcoming.push(lead);
        }
      }
    });

    // Sort Due for Today by stage priority, then name
    dueToday.sort((a, b) => {
      const pDiff = (STAGE_PRIORITY[a.stage] ?? 99) - (STAGE_PRIORITY[b.stage] ?? 99);
      return pDiff !== 0 ? pDiff : a.name.localeCompare(b.name);
    });

    // Sort Overdue oldest overdue first, then stage priority
    overdue.sort((a, b) => {
      const dDiff = a.actionDueDate.localeCompare(b.actionDueDate);
      if (dDiff !== 0) return dDiff;
      return (STAGE_PRIORITY[a.stage] ?? 99) - (STAGE_PRIORITY[b.stage] ?? 99);
    });

    // Sort Upcoming soonest first, then stage priority
    upcoming.sort((a, b) => {
      const dDiff = a.actionDueDate.localeCompare(b.actionDueDate);
      if (dDiff !== 0) return dDiff;
      return (STAGE_PRIORITY[a.stage] ?? 99) - (STAGE_PRIORITY[b.stage] ?? 99);
    });

    // Sort Completed most recently completed first
    completed.sort((a, b) => {
      const aTime = a.completedAt || a.updatedAt || '';
      const bTime = b.completedAt || b.updatedAt || '';
      return bTime.localeCompare(aTime);
    });

    return { dueToday, overdue, upcoming, completed };
  }, [leads, selectedDate, referenceDate]);

  const filteredActionLeads = useMemo(() => {
    switch (subFilter) {
      case 'due_today':
        return dayBuckets.dueToday;
      case 'overdue':
        return dayBuckets.overdue;
      case 'upcoming':
        return dayBuckets.upcoming;
      case 'completed':
        return dayBuckets.completed;
    }
  }, [dayBuckets, subFilter]);

  const getStageBadgeClass = (stage: PipelineStage) => {
    switch (stage) {
      case 'Completed':
        return 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25';
      case 'Inquired':
        return 'bg-blue-500/12 text-blue-700 dark:text-blue-400 border-blue-500/25';
      case 'Trial':
        return 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-400 border-cyan-500/25';
      case 'First Follow-up':
        return 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-400 border-indigo-500/25';
      case 'Second Follow-up':
        return 'bg-purple-500/12 text-purple-700 dark:text-purple-400 border-purple-500/25';
      case 'Second Trial':
        return 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25';
      case 'Third Follow-up':
        return 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25';
      case 'Fourth Follow-up':
        return 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25';
      case 'Fifth Follow-up':
        return 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25';
      case 'Sixth Follow-up':
        return 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25';
      case 'Call on Custom Date':
        return 'bg-purple-500/14 text-purple-700 dark:text-purple-300 border-purple-500/30';
      case 'Converted':
        return 'bg-emerald-500/16 text-emerald-700 dark:text-emerald-400 border-emerald-500/35';
      case 'Redundant':
        return 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20';
    }
  };

  const formatCompletedTime = (iso?: string) => {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  };

  return (
    <div className="space-y-4">
      {/* Specific-Day Date Selector Header Bar */}
      <div className="glass-panel border rounded-3xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-500/15 border border-blue-400/30 glass-bevel flex items-center justify-center text-blue-600 dark:text-blue-300 shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {formatReadableDate(selectedDate)}
              </h2>
              {isViewingToday ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                  Today
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25">
                  Day Snapshot
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Showing Due, Overdue, Upcoming, and Completed actions specifically for {isViewingToday ? 'today' : shortSelectedDate}.
            </p>
          </div>
        </div>

        {/* Date Navigation Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedDate(offsetDateString(selectedDate, -1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium glass-pill-btn text-slate-700 dark:text-slate-200 border motion-interactive cursor-pointer"
            title="Previous Day"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
            className="px-3 py-1.5 rounded-full text-xs font-mono glass-well border focus:border-blue-400 text-slate-900 dark:text-white cursor-pointer"
            title="Pick a specific date"
          />

          <button
            type="button"
            onClick={() => setSelectedDate(offsetDateString(selectedDate, 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium glass-pill-btn text-slate-700 dark:text-slate-200 border motion-interactive cursor-pointer"
            title="Next Day"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {!isViewingToday && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayStr)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-500/15 hover:bg-blue-500/25 text-blue-700 dark:text-blue-200 border border-blue-400/30 glass-bevel motion-interactive cursor-pointer"
              title="Jump back to Today"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Today</span>
            </button>
          )}
        </div>
      </div>

      {/* Top 4 Action KPI Chips Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Due for Today Chip */}
        <button
          onClick={() => setSubFilter('due_today')}
          className={`p-4 rounded-3xl border glass-card motion-card text-left cursor-pointer flex items-center justify-between ${
            subFilter === 'due_today'
              ? 'border-amber-400/60 ring-1 ring-amber-400/30'
              : 'hover:border-amber-400/40'
          }`}
        >
          <div className="space-y-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700/85 dark:text-amber-300/85">
              {isViewingToday ? 'Due Today' : `Due ${shortSelectedDate}`}
            </span>
            <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
              {dayBuckets.dueToday.length}
            </div>
          </div>
          <div className="w-9 h-9 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-600 dark:text-amber-300 shrink-0">
            <CalendarCheck2 className="w-5 h-5" />
          </div>
        </button>

        {/* Overdue Chip */}
        <button
          onClick={() => setSubFilter('overdue')}
          className={`p-4 rounded-3xl border glass-card motion-card text-left cursor-pointer flex items-center justify-between ${
            subFilter === 'overdue'
              ? 'border-rose-400/60 ring-1 ring-rose-400/30'
              : 'hover:border-rose-400/40'
          }`}
        >
          <div className="space-y-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-700/85 dark:text-rose-300/85">
              Overdue
            </span>
            <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
              {dayBuckets.overdue.length}
            </div>
          </div>
          <div className="w-9 h-9 rounded-2xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center text-rose-600 dark:text-rose-300 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </button>

        {/* Upcoming Chip */}
        <button
          onClick={() => setSubFilter('upcoming')}
          className={`p-4 rounded-3xl border glass-card motion-card text-left cursor-pointer flex items-center justify-between ${
            subFilter === 'upcoming'
              ? 'border-blue-400/60 ring-1 ring-blue-400/30'
              : 'hover:border-blue-400/40'
          }`}
        >
          <div className="space-y-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700/85 dark:text-blue-300/85">
              Upcoming
            </span>
            <div className="text-2xl font-bold font-mono text-blue-600 dark:text-blue-400">
              {dayBuckets.upcoming.length}
            </div>
          </div>
          <div className="w-9 h-9 rounded-2xl bg-blue-500/15 border border-blue-400/30 flex items-center justify-center text-blue-600 dark:text-blue-300 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </button>

        {/* Completed Chip */}
        <button
          onClick={() => setSubFilter('completed')}
          className={`p-4 rounded-3xl border glass-card motion-card text-left cursor-pointer flex items-center justify-between ${
            subFilter === 'completed'
              ? 'border-emerald-400/60 ring-1 ring-emerald-400/30'
              : 'hover:border-emerald-400/40'
          }`}
        >
          <div className="space-y-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700/85 dark:text-emerald-300/85">
              Completed
            </span>
            <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {dayBuckets.completed.length}
            </div>
          </div>
          <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-600 dark:text-emerald-300 shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* 4 Distinct Sub-filter Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 glass-panel p-2 rounded-3xl border">
        <div className="inline-flex items-center gap-1 p-1 rounded-full glass-segment-track flex-wrap">
          <button
            onClick={() => setSubFilter('due_today')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold motion-interactive cursor-pointer ${
              subFilter === 'due_today'
                ? 'glass-segment-active text-amber-700 dark:text-amber-300'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {isViewingToday ? 'Due for Today' : `Due on ${shortSelectedDate}`} ({dayBuckets.dueToday.length})
          </button>

          <button
            onClick={() => setSubFilter('overdue')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold motion-interactive cursor-pointer ${
              subFilter === 'overdue'
                ? 'glass-segment-active text-rose-700 dark:text-rose-300'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Overdue ({dayBuckets.overdue.length})
          </button>

          <button
            onClick={() => setSubFilter('upcoming')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold motion-interactive cursor-pointer ${
              subFilter === 'upcoming'
                ? 'glass-segment-active text-blue-700 dark:text-blue-300'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Upcoming ({dayBuckets.upcoming.length})
          </button>

          <button
            onClick={() => setSubFilter('completed')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold motion-interactive cursor-pointer ${
              subFilter === 'completed'
                ? 'glass-segment-active text-emerald-700 dark:text-emerald-300'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Completed ({dayBuckets.completed.length})
          </button>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono hidden sm:block pr-2">
          {filteredActionLeads.length} {filteredActionLeads.length === 1 ? 'lead' : 'leads'}
        </div>
      </div>

      {/* Action Cards List */}
      <div key={`${selectedDate}-${subFilter}`} className="space-y-3 motion-view-enter">
        {showSkeleton ? (
          <ActionsTodaySkeleton cards={3} />
        ) : filteredActionLeads.length === 0 ? (
          <div className="p-12 text-center glass-panel border rounded-3xl">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 glass-bevel flex items-center justify-center text-emerald-600 dark:text-emerald-300 mx-auto mb-3">
              <CheckCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {subFilter === 'due_today'
                ? `No Actions Due ${isViewingToday ? 'Today' : `on ${shortSelectedDate}`}`
                : subFilter === 'overdue'
                ? `No Overdue Actions as of ${isViewingToday ? 'Today' : shortSelectedDate}`
                : subFilter === 'completed'
                ? `No Actions Completed ${isViewingToday ? 'Today' : `on ${shortSelectedDate}`}`
                : `No Upcoming Actions After ${isViewingToday ? 'Today' : shortSelectedDate}`}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
              {subFilter === 'due_today'
                ? 'All scheduled follow-ups for this day are clear. Check Overdue or Upcoming for other items.'
                : subFilter === 'overdue'
                ? 'Zero missed deadlines prior to this date.'
                : subFilter === 'completed'
                ? 'Actions completed on this exact day will appear here automatically and reset the next day.'
                : 'Add a lead or advance an existing stage to schedule future follow-ups.'}
            </p>
            {leads.length === 0 && (
              <button
                onClick={onOpenAddModal}
                className="mt-4 px-4 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 border border-white/30 text-white glass-bevel motion-interactive cursor-pointer"
              >
                + Add Your First Lead
              </button>
            )}
          </div>
        ) : (
          filteredActionLeads.map((lead) => {
            const urgency = formatDueDateLabel(lead.actionDueDate, referenceDate);
            const waUrl = formatWhatsAppUrl(lead.phone, lead.name, lead.venue);
            const completedOnSelectedDay = isLeadCompletedOnDate(lead, selectedDate);
            const completedTimeStr = formatCompletedTime(lead.completedAt);

            return (
              <div
                key={lead.id}
                className={`p-4 sm:p-5 rounded-3xl border glass-card motion-card ${
                  subFilter === 'completed'
                    ? 'border-emerald-400/40'
                    : urgency.status === 'overdue'
                    ? 'border-rose-400/35 hover:border-rose-400/60'
                    : urgency.status === 'today'
                    ? 'border-amber-400/35 hover:border-amber-400/60'
                    : 'hover:border-blue-400/45'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left Column: Client Details Box & Badges */}
                  <div className="space-y-2.5 min-w-0 flex-1">
                    {/* Client Name, Phone, and Direct WhatsApp Business Button */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h4 className="text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 flex-wrap">
                        {lead.name}
                        {completedOnSelectedDay && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                            Done {isViewingToday ? 'Today' : shortSelectedDate}
                            {completedTimeStr ? ` • ${completedTimeStr}` : ''}
                          </span>
                        )}
                      </h4>

                      {/* Phone call link */}
                      <a
                        href={`tel:${lead.phone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full glass-well border text-xs font-mono text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 motion-interactive"
                        title="Click to call via telephone"
                      >
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{lead.phone}</span>
                      </a>

                      {/* Dedicated Green WhatsApp Business Button */}
                      <a
                        href={waUrl}
                        {...getWhatsAppLinkProps()}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-500 border border-white/25 text-white text-xs font-semibold glass-bevel shadow-[0_6px_16px_-4px_rgba(16,185,129,0.4)] motion-interactive"
                        title="Open directly in WhatsApp Business"
                      >
                        <MessageSquare className="w-3.5 h-3.5 fill-current" />
                        <span>WA Business</span>
                      </a>

                      {/* Urgency Badge */}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                          urgency.status === 'overdue'
                            ? 'bg-rose-500/12 text-rose-700 dark:text-rose-400 border-rose-500/25'
                            : urgency.status === 'today'
                            ? 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25'
                            : 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20'
                        }`}
                      >
                        {urgency.text} • {urgency.subtext}
                      </span>
                    </div>

                    {/* Metadata Badges: Venue, Source, Stage, Outreach Sequence */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900/[0.045] dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 text-xs">
                        <MapPin className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>{lead.venue}</span>
                      </span>

                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-xs">
                        <Tag className="w-3 h-3" />
                        <span>{lead.leadSource}</span>
                      </span>

                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStageBadgeClass(
                          lead.stage
                        )}`}
                      >
                        {lead.stage}
                      </span>

                      {(lead.stage === 'Inquired' || lead.stage === 'Completed' || lead.outreachStep) && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-blue-500/12 text-blue-700 dark:text-blue-300 border border-blue-500/25">
                          {(!lead.outreachStep || lead.outreachStep === 1) && 'Follow-up 1/3 (+3d)'}
                          {lead.outreachStep === 2 && 'Follow-up 2/3 (+2d)'}
                          {lead.outreachStep === 3 && 'Follow-up 3/3 (+2d)'}
                          {lead.outreachStep === 4 && 'Follow-ups Executed • Awaiting Manual Redundant'}
                        </span>
                      )}
                    </div>

                    {/* Completed Log Banner when completed on the selected day */}
                    {completedOnSelectedDay && lead.lastCompletedAction && (
                      <div className="px-3 py-2 rounded-2xl bg-emerald-500/10 dark:bg-emerald-950/35 border border-emerald-500/25 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                            Completed {isViewingToday ? 'Today' : `on ${shortSelectedDate}`}:
                          </span>{' '}
                          {lead.lastCompletedAction}
                        </span>
                      </div>
                    )}

                    {/* Highlighted Action Note Box */}
                    <div className="p-3 rounded-2xl glass-well border text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-0.5 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        Next Follow-up Action
                      </div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">{lead.nextActionNote}</p>
                    </div>
                  </div>

                  {/* Right Column: Quick Action Controls */}
                  <div className="flex flex-wrap lg:flex-col items-center lg:items-end gap-2 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-900/[0.06] dark:border-white/[0.06] pt-3 lg:pt-0 lg:pl-4">
                    {/* Mark Done & Workflow Progression Buttons */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        onClick={() => markActionDone(lead.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold motion-interactive cursor-pointer ${
                          completedOnSelectedDay
                            ? 'bg-emerald-600 text-white shadow-[0_6px_16px_-4px_rgba(16,185,129,0.4)]'
                            : 'bg-emerald-500/12 hover:bg-emerald-500/22 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25'
                        }`}
                        title="Mark current follow-up action done"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>
                          {(lead.stage === 'Inquired' || lead.stage === 'Completed') &&
                          (!lead.outreachStep || lead.outreachStep === 1)
                            ? 'Follow-up 1 Done (+2d)'
                            : (lead.stage === 'Inquired' || lead.stage === 'Completed') &&
                              lead.outreachStep === 2
                            ? 'Follow-up 2 Done (+2d)'
                            : (lead.stage === 'Inquired' || lead.stage === 'Completed') &&
                              lead.outreachStep === 3
                            ? 'Execute 3rd Follow-up'
                            : lead.stage === 'Trial'
                            ? 'Trial Done ➔ 1st Follow-up (+1d)'
                            : lead.stage === 'First Follow-up'
                            ? '1st Follow-up Done ➔ 2nd Follow-up (+2d)'
                            : lead.stage === 'Second Follow-up'
                            ? '2nd Follow-up Done (+2d wait)'
                            : lead.stage === 'Second Trial'
                            ? '2nd Trial Done ➔ 3rd Follow-up (+1d)'
                            : lead.stage === 'Third Follow-up'
                            ? '3rd Follow-up Done ➔ 4th Follow-up (+1d)'
                            : lead.stage === 'Fourth Follow-up'
                            ? '4th Follow-up Done (+2d wait)'
                            : lead.stage === 'Call on Custom Date'
                            ? 'Call Done ➔ Follow-up 1 (+3d)'
                            : lead.stage === 'Fifth Follow-up'
                            ? 'Follow-up 1 Done ➔ Follow-up 2 (+2d)'
                            : lead.stage === 'Sixth Follow-up'
                            ? 'Follow-up 2 Done (+2d wait)'
                            : completedOnSelectedDay
                            ? 'Done'
                            : 'Mark Done'}
                        </span>
                      </button>

                      {/* Manual Redundant Action Button for leads at end of sequences */}
                      {(lead.outreachStep === 4 ||
                        lead.stage === 'Second Follow-up' ||
                        lead.stage === 'Fourth Follow-up' ||
                        lead.stage === 'Sixth Follow-up') && (
                        <button
                          onClick={() => changeStage(lead.id, 'Redundant')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-200 border border-rose-500/30 motion-interactive cursor-pointer"
                          title="Manually push lead to Redundant stage"
                        >
                          <ArrowRight className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300" />
                          <span>Mark Redundant (Manual)</span>
                        </button>
                      )}

                      {/* 1-Click Advance to Next Enforced Stage */}
                      {lead.stage === 'Call on Custom Date' ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            onClick={() => setReturnLead(lead)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md shadow-blue-600/30 motion-interactive cursor-pointer"
                            title="Call completed: Add client back to pipeline"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                            <span>Return to Pipeline</span>
                          </button>
                          <button
                            onClick={() => changeStage(lead.id, 'Fifth Follow-up')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/25 motion-interactive cursor-pointer"
                            title="Missed or no response on call: Advance to Follow-up 1 (+3d)"
                          >
                            <span>No Response (+3d)</span>
                          </button>
                          {urgency.status === 'overdue' && (
                            <button
                              onClick={() => rescheduleLead(lead.id, 1)}
                              className="px-2.5 py-1.5 rounded-full text-xs font-mono font-medium bg-rose-500/12 hover:bg-rose-500/22 text-rose-700 dark:text-rose-300 border border-rose-500/25 motion-interactive cursor-pointer"
                              title="Missed call: Rollover to next day (+1d)"
                            >
                              +1d Missed
                            </button>
                          )}
                        </div>
                      ) : (
                        STAGE_PROGRESSION[lead.stage]?.nextStage &&
                        lead.stage !== 'Second Follow-up' &&
                        lead.stage !== 'Fourth Follow-up' &&
                        lead.stage !== 'Sixth Follow-up' && (
                          <button
                            onClick={() => advanceToNextStage(lead.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-blue-500/12 hover:bg-blue-500/22 text-blue-700 dark:text-blue-300 border border-blue-500/25 motion-interactive cursor-pointer"
                            title={`Advance to ${STAGE_PROGRESSION[lead.stage].nextStage} (${STAGE_PROGRESSION[lead.stage].intervalText})`}
                          >
                            <ArrowRight className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            <span>
                              Advance: {STAGE_PROGRESSION[lead.stage].nextStage} (
                              {STAGE_PROGRESSION[lead.stage].intervalText})
                            </span>
                          </button>
                        )
                      )}
                    </div>

                    {/* Reschedule Shortcuts */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        onClick={() => rescheduleLead(lead.id, 1)}
                        className="px-3 py-1.5 rounded-full text-xs font-medium glass-pill-btn text-slate-700 dark:text-slate-200 border motion-interactive cursor-pointer"
                        title="Reschedule deadline by +1 Day"
                      >
                        +1 Day
                      </button>
                      <button
                        onClick={() => rescheduleLead(lead.id, 3)}
                        className="px-3 py-1.5 rounded-full text-xs font-medium glass-pill-btn text-slate-700 dark:text-slate-200 border motion-interactive cursor-pointer"
                        title="Reschedule deadline by +3 Days"
                      >
                        +3 Days
                      </button>
                      <button
                        onClick={() => setSchedulingLead(lead)}
                        className="px-3 py-1.5 rounded-full text-xs font-medium bg-violet-500/12 hover:bg-violet-500/22 text-violet-700 dark:text-violet-300 border border-violet-400/30 motion-interactive flex items-center gap-1 cursor-pointer"
                        title="Set exact custom date client requested to be called"
                      >
                        <Calendar className="w-3 h-3 text-violet-600 dark:text-violet-400" />
                        <span>Custom Call Date</span>
                      </button>
                    </div>

                    {/* Direct Stage Advance Dropdown */}
                    <div className="flex items-center gap-1.5">
                      <select
                        value={lead.stage}
                        onChange={(e) => {
                          const newStage = e.target.value as PipelineStage;
                          if (newStage === 'Call on Custom Date') {
                            setSchedulingLead(lead);
                          } else {
                            changeStage(lead.id, newStage);
                          }
                        }}
                        className="text-xs py-1.5 px-3 glass-well border text-slate-800 dark:text-slate-200 rounded-full focus:border-blue-400 cursor-pointer"
                      >
                        {ALL_STAGES.map((s) => (
                          <option key={s} value={s} className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                            Stage: {s}
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => onEditLead(lead)}
                        className="p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.06] rounded-full motion-press cursor-pointer"
                        title="Edit Full Lead Profile"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Schedule Custom Call Modal */}
      <ScheduleCallModal
        isOpen={!!schedulingLead}
        onClose={() => setSchedulingLead(null)}
        lead={schedulingLead}
        onConfirm={async (customDate, customNote) => {
          if (schedulingLead) {
            await changeStage(schedulingLead.id, 'Call on Custom Date', {
              actionDueDate: customDate,
              nextActionNote: customNote,
            });
          }
        }}
      />

      {/* Return to Pipeline Modal for Call on Custom Date leads */}
      <ReturnToPipelineModal
        isOpen={!!returnLead}
        onClose={() => setReturnLead(null)}
        lead={returnLead}
        onConfirm={async (targetStage, callOutcomeNote) => {
          if (returnLead) {
            await changeStage(returnLead.id, targetStage, {
              nextActionNote: callOutcomeNote,
            });
          }
        }}
      />
    </div>
  );
};
