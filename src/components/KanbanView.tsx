import React, { useState } from 'react';
import {
  Phone,
  MessageSquare,
  MapPin,
  Tag,
  Calendar,
  Edit2,
  Trash2,
  ArrowRight,
  GripVertical,
  Plus,
  Check,
  Filter,
  Columns,
  Layers,
  ExternalLink,
} from 'lucide-react';
import { Lead, PipelineStage } from '../types/lead';
import { useLeadContext } from '../context/LeadContext';
import {
  formatDueDateLabel,
  formatWhatsAppUrl,
  getTodayDateString,
  getWhatsAppLinkProps,
  offsetDateString,
} from '../utils/dateUtils';
import { ScheduleCallModal } from './ScheduleCallModal';
import { ReturnToPipelineModal } from './ReturnToPipelineModal';
import { KanbanBoardSkeleton, useInitialSkeleton } from './SkeletonLoaders';

interface KanbanViewProps {
  onEditLead: (lead: Lead) => void;
  onRequestDelete: (lead: Lead) => void;
  onOpenAddModalWithStage: (stage: PipelineStage) => void;
}

type MainKanbanColumnId =
  | 'Inquired'
  | 'Trial'
  | 'Second Trial'
  | 'Call on Custom Date'
  | 'Converted'
  | 'Redundant';

type BoardSelection = 'main' | 'all-boards' | MainKanbanColumnId;

interface SubStageConfig {
  id: string;
  label: string;
  shortLabel: string;
  targetStage: PipelineStage;
  outreachStep?: number;
  dotColor: string;
  accentClass: string;
  badgeClass: string;
  matches: (lead: Lead) => boolean;
}

interface MainColumnConfig {
  id: MainKanbanColumnId;
  title: string;
  boardTitle: string;
  description: string;
  accent: string;
  dot: string;
  subStages: SubStageConfig[];
  matchesLead: (lead: Lead) => boolean;
}

const MAIN_COLUMNS: MainColumnConfig[] = [
  {
    id: 'Inquired',
    title: 'Inquired',
    boardTitle: 'Inquired Follow-up Board',
    description: '3-step inquiry follow-up sequence (+3d, +2d, +2d) before manual Redundant',
    accent: 'border-blue-500/25 text-blue-700 dark:text-blue-400 bg-blue-500/12',
    dot: 'bg-blue-500 dark:bg-blue-400',
    matchesLead: (l) => l.stage === 'Inquired' || l.stage === 'Completed',
    subStages: [
      {
        id: 'inquired-step-1',
        label: '1st Follow-up (+3d)',
        shortLabel: '1st Follow-up (+3d)',
        targetStage: 'Inquired',
        outreachStep: 1,
        dotColor: 'bg-blue-500 dark:bg-blue-400',
        accentClass: 'border-blue-500/25 text-blue-700 dark:text-blue-300 bg-blue-500/12',
        badgeClass: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25',
        matches: (l) =>
          (l.stage === 'Inquired' || l.stage === 'Completed') &&
          (!l.outreachStep || l.outreachStep === 1),
      },
      {
        id: 'inquired-step-2',
        label: '2nd Follow-up (+2d)',
        shortLabel: '2nd Follow-up (+2d)',
        targetStage: 'Inquired',
        outreachStep: 2,
        dotColor: 'bg-sky-500 dark:bg-sky-400',
        accentClass: 'border-sky-500/25 text-sky-700 dark:text-sky-300 bg-sky-500/12',
        badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
        matches: (l) =>
          (l.stage === 'Inquired' || l.stage === 'Completed') && l.outreachStep === 2,
      },
      {
        id: 'inquired-step-3',
        label: '3rd Follow-up (+2d)',
        shortLabel: '3rd Follow-up (+2d)',
        targetStage: 'Inquired',
        outreachStep: 3,
        dotColor: 'bg-indigo-500 dark:bg-indigo-400',
        accentClass: 'border-indigo-500/25 text-indigo-700 dark:text-indigo-300 bg-indigo-500/12',
        badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
        matches: (l) =>
          (l.stage === 'Inquired' || l.stage === 'Completed') && l.outreachStep === 3,
      },
      {
        id: 'inquired-step-4',
        label: 'Awaiting Redundant',
        shortLabel: 'Awaiting Redundant',
        targetStage: 'Inquired',
        outreachStep: 4,
        dotColor: 'bg-rose-500 dark:bg-rose-400',
        accentClass: 'border-rose-500/25 text-rose-700 dark:text-rose-300 bg-rose-500/12',
        badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25',
        matches: (l) =>
          (l.stage === 'Inquired' || l.stage === 'Completed') && l.outreachStep === 4,
      },
    ],
  },
  {
    id: 'Trial',
    title: 'Trial',
    boardTitle: '1st Trial Follow-up Board',
    description: '1st Trial session followed by 1st Follow-up (+1d) and 2nd Follow-up (+2d)',
    accent: 'border-cyan-500/25 text-cyan-700 dark:text-cyan-400 bg-cyan-500/12',
    dot: 'bg-cyan-500 dark:bg-cyan-400',
    matchesLead: (l) =>
      l.stage === 'Trial' ||
      l.stage === 'First Follow-up' ||
      l.stage === 'Second Follow-up',
    subStages: [
      {
        id: 'trial-main',
        label: '1st Trial Session',
        shortLabel: '1st Trial',
        targetStage: 'Trial',
        dotColor: 'bg-cyan-500 dark:bg-cyan-400',
        accentClass: 'border-cyan-500/25 text-cyan-700 dark:text-cyan-300 bg-cyan-500/12',
        badgeClass: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
        matches: (l) => l.stage === 'Trial',
      },
      {
        id: 'trial-fu-1',
        label: '1st Follow-up (+1d)',
        shortLabel: '1st Follow-up (+1d)',
        targetStage: 'First Follow-up',
        dotColor: 'bg-indigo-500 dark:bg-indigo-400',
        accentClass: 'border-indigo-500/25 text-indigo-700 dark:text-indigo-300 bg-indigo-500/12',
        badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
        matches: (l) => l.stage === 'First Follow-up',
      },
      {
        id: 'trial-fu-2',
        label: '2nd Follow-up (+2d)',
        shortLabel: '2nd Follow-up (+2d)',
        targetStage: 'Second Follow-up',
        dotColor: 'bg-purple-500 dark:bg-purple-400',
        accentClass: 'border-purple-500/25 text-purple-700 dark:text-purple-300 bg-purple-500/12',
        badgeClass: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/25',
        matches: (l) => l.stage === 'Second Follow-up',
      },
    ],
  },
  {
    id: 'Second Trial',
    title: '2nd Trial',
    boardTitle: '2nd Trial Follow-up Board',
    description: '2nd Trial session followed by 3rd Follow-up (+1d) and 4th Follow-up (+1d)',
    accent: 'border-amber-500/25 text-amber-700 dark:text-amber-400 bg-amber-500/12',
    dot: 'bg-amber-500 dark:bg-amber-400',
    matchesLead: (l) =>
      l.stage === 'Second Trial' ||
      l.stage === 'Third Follow-up' ||
      l.stage === 'Fourth Follow-up',
    subStages: [
      {
        id: 'second-trial-main',
        label: '2nd Trial Session',
        shortLabel: '2nd Trial',
        targetStage: 'Second Trial',
        dotColor: 'bg-amber-500 dark:bg-amber-400',
        accentClass: 'border-amber-500/25 text-amber-700 dark:text-amber-300 bg-amber-500/12',
        badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
        matches: (l) => l.stage === 'Second Trial',
      },
      {
        id: 'second-trial-fu-3',
        label: '3rd Follow-up (+1d)',
        shortLabel: '3rd Follow-up (+1d)',
        targetStage: 'Third Follow-up',
        dotColor: 'bg-teal-500 dark:bg-teal-400',
        accentClass: 'border-teal-500/25 text-teal-700 dark:text-teal-300 bg-teal-500/12',
        badgeClass: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25',
        matches: (l) => l.stage === 'Third Follow-up',
      },
      {
        id: 'second-trial-fu-4',
        label: '4th Follow-up (+1d)',
        shortLabel: '4th Follow-up (+1d)',
        targetStage: 'Fourth Follow-up',
        dotColor: 'bg-sky-500 dark:bg-sky-400',
        accentClass: 'border-sky-500/25 text-sky-700 dark:text-sky-300 bg-sky-500/12',
        badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
        matches: (l) => l.stage === 'Fourth Follow-up',
      },
    ],
  },
  {
    id: 'Call on Custom Date',
    title: 'Call on Custom',
    boardTitle: 'Call on Custom Date Board',
    description: 'Scheduled call date -> Follow-up 1 (+3d) -> Follow-up 2 (+2d) -> +2d wait before Redundant',
    accent: 'border-purple-500/30 text-purple-700 dark:text-purple-300 bg-purple-500/14',
    dot: 'bg-purple-500 dark:bg-purple-400',
    matchesLead: (l) =>
      l.stage === 'Call on Custom Date' ||
      l.stage === 'Fifth Follow-up' ||
      l.stage === 'Sixth Follow-up',
    subStages: [
      {
        id: 'custom-call-main',
        label: 'Scheduled Call',
        shortLabel: 'Scheduled Call',
        targetStage: 'Call on Custom Date',
        dotColor: 'bg-purple-500 dark:bg-purple-400',
        accentClass: 'border-purple-500/25 text-purple-700 dark:text-purple-300 bg-purple-500/12',
        badgeClass: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/25',
        matches: (l) => l.stage === 'Call on Custom Date',
      },
      {
        id: 'custom-call-fu-1',
        label: 'Follow-up 1 (+3d)',
        shortLabel: 'Follow-up 1 (+3d)',
        targetStage: 'Fifth Follow-up',
        dotColor: 'bg-orange-500 dark:bg-orange-400',
        accentClass: 'border-orange-500/25 text-orange-700 dark:text-orange-300 bg-orange-500/12',
        badgeClass: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25',
        matches: (l) => l.stage === 'Fifth Follow-up',
      },
      {
        id: 'custom-call-fu-2',
        label: 'Follow-up 2 (+2d)',
        shortLabel: 'Follow-up 2 (+2d)',
        targetStage: 'Sixth Follow-up',
        dotColor: 'bg-violet-500 dark:bg-violet-400',
        accentClass: 'border-violet-500/25 text-violet-700 dark:text-violet-300 bg-violet-500/12',
        badgeClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25',
        matches: (l) => l.stage === 'Sixth Follow-up',
      },
    ],
  },
  {
    id: 'Converted',
    title: 'Converted',
    boardTitle: 'Converted (Won) Board',
    description: 'Successfully converted & onboarded clients',
    accent: 'border-emerald-500/35 text-emerald-700 dark:text-emerald-400 bg-emerald-500/15',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
    matchesLead: (l) => l.stage === 'Converted',
    subStages: [],
  },
  {
    id: 'Redundant',
    title: 'Redundant',
    boardTitle: 'Redundant Leads Board',
    description: 'Leads manually moved to Redundant after completing follow-up sequences',
    accent: 'border-slate-500/25 text-slate-600 dark:text-slate-400 bg-slate-500/10',
    dot: 'bg-slate-400',
    matchesLead: (l) => l.stage === 'Redundant',
    subStages: [],
  },
];

export const KanbanView: React.FC<KanbanViewProps> = ({
  onEditLead,
  onRequestDelete,
  onOpenAddModalWithStage,
}) => {
  const { leads, isCloudConnected, changeStage, markActionDone } = useLeadContext();
  const showSkeleton = useInitialSkeleton(leads.length, isCloudConnected);
  const [selectedBoard, setSelectedBoard] = useState<BoardSelection>('main');
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);
  const [schedulingLead, setSchedulingLead] = useState<Lead | null>(null);
  const [returnLead, setReturnLead] = useState<Lead | null>(null);

  // Per-column sub-stage filter for the Main Board
  const [mainSubFilters, setMainSubFilters] = useState<Record<string, string>>({});

  // Drag handlers
  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    e.dataTransfer.setData('text/plain', leadId);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedLeadId(leadId);
  };

  const handleDragEnd = () => {
    setDraggedLeadId(null);
    setDragOverTarget(null);
  };

  const handleDragOverTarget = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverTarget !== targetId) {
      setDragOverTarget(targetId);
    }
  };

  const moveLeadToSubStage = async (leadId: string, sub: SubStageConfig) => {
    const found = leads.find((l) => l.id === leadId);
    if (!found) return;

    if (sub.targetStage === 'Call on Custom Date') {
      setSchedulingLead(found);
      return;
    }

    if (sub.outreachStep !== undefined) {
      const today = getTodayDateString();
      const dueDate =
        sub.outreachStep === 2 || sub.outreachStep === 3
          ? offsetDateString(today, 2)
          : sub.outreachStep === 4
          ? today
          : offsetDateString(today, 3);
      const note =
        sub.outreachStep === 2
          ? '2nd Follow-up: Offer Trial Session'
          : sub.outreachStep === 3
          ? '3rd Follow-up: Send third trial offer'
          : sub.outreachStep === 4
          ? "3rd follow-up executed. Awaiting manual update to 'Redundant' stage."
          : '1st Follow-up Reminder: Initial check-in';
      await changeStage(leadId, 'Inquired', {
        outreachStep: sub.outreachStep,
        actionDueDate: dueDate,
        nextActionNote: note,
        isCompletedToday: false,
      });
      return;
    }

    await changeStage(leadId, sub.targetStage);
  };

  const handleDropOnMainColumn = async (e: React.DragEvent, col: MainColumnConfig) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData('text/plain') || draggedLeadId;
    if (leadId) {
      if (col.id === 'Call on Custom Date') {
        const found = leads.find((l) => l.id === leadId);
        if (found) {
          setSchedulingLead(found);
        } else {
          await changeStage(leadId, col.id);
        }
      } else if (col.id === 'Inquired') {
        await changeStage(leadId, 'Inquired', { outreachStep: 1 });
      } else {
        await changeStage(leadId, col.id);
      }
    }
    setDraggedLeadId(null);
    setDragOverTarget(null);
  };

  const handleDropOnSubStage = async (e: React.DragEvent, sub: SubStageConfig) => {
    e.preventDefault();
    e.stopPropagation();
    const leadId = e.dataTransfer.getData('text/plain') || draggedLeadId;
    if (leadId) {
      await moveLeadToSubStage(leadId, sub);
    }
    setDraggedLeadId(null);
    setDragOverTarget(null);
  };

  const getCardActionLabel = (lead: Lead): string | null => {
    if (lead.stage === 'Inquired' || lead.stage === 'Completed') {
      const step = lead.outreachStep ?? 1;
      if (step === 1) return 'Follow-up 1 Done (+2d)';
      if (step === 2) return 'Follow-up 2 Done (+2d)';
      if (step === 3) return 'Execute 3rd Follow-up';
      return null;
    }
    switch (lead.stage) {
      case 'Trial':
        return 'Trial Done (+1d)';
      case 'First Follow-up':
        return '1st Done (+2d)';
      case 'Second Follow-up':
        return '2nd Done (+2d wait)';
      case 'Second Trial':
        return '2nd Trial Done (+1d)';
      case 'Third Follow-up':
        return '3rd Done (+1d)';
      case 'Fourth Follow-up':
        return '4th Done (+2d wait)';
      case 'Call on Custom Date':
        return 'No Response (+3d)';
      case 'Fifth Follow-up':
        return 'Follow-up 1 Done (+2d)';
      case 'Sixth Follow-up':
        return 'Follow-up 2 Done (+2d wait)';
      default:
        return null;
    }
  };

  const getSubBadgeForLead = (lead: Lead): { label: string; badgeClass: string } | undefined => {
    for (const col of MAIN_COLUMNS) {
      for (const sub of col.subStages) {
        if (sub.matches(lead)) {
          return { label: sub.shortLabel, badgeClass: sub.badgeClass };
        }
      }
    }
    return undefined;
  };

  const renderLeadCard = (lead: Lead, isConverted: boolean, showSubBadge = true) => {
    const urgency = formatDueDateLabel(lead.actionDueDate);
    const waUrl = formatWhatsAppUrl(lead.phone, lead.name, lead.venue);
    const isDragging = draggedLeadId === lead.id;
    const actionLabel = getCardActionLabel(lead);
    const subBadge = showSubBadge ? getSubBadgeForLead(lead) : undefined;
    const showManualRedundant =
      (lead.stage === 'Inquired' && lead.outreachStep === 4) ||
      (lead.stage === 'Completed' && lead.outreachStep === 4) ||
      lead.stage === 'Second Follow-up' ||
      lead.stage === 'Fourth Follow-up' ||
      lead.stage === 'Sixth Follow-up';

    const currentSelectorValue =
      lead.stage === 'Inquired' || lead.stage === 'Completed'
        ? `Inquired::${lead.outreachStep ?? 1}`
        : lead.stage;

    return (
      <div
        key={lead.id}
        draggable
        onDragStart={(e) => handleDragStart(e, lead.id)}
        onDragEnd={handleDragEnd}
        className={`p-3.5 rounded-2xl border glass-card motion-card cursor-grab active:cursor-grabbing group ${
          isConverted
            ? 'border-emerald-400/35 hover:border-emerald-400/65'
            : 'hover:border-blue-400/45'
        } ${isDragging ? 'opacity-40 scale-95' : ''}`}
      >
        {/* Card Top: Drag handle, Name & Sub-stage badge */}
        <div className="flex items-start justify-between gap-1.5 mb-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <GripVertical className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 group-hover:text-slate-600 dark:group-hover:text-slate-300" />
            <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{lead.name}</h4>
          </div>
          {subBadge && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[9px] font-semibold border shrink-0 ${subBadge.badgeClass}`}
            >
              {subBadge.label}
            </span>
          )}
        </div>

        {/* Phone & WhatsApp Quick Access */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-2 font-mono">
          <a
            href={`tel:${lead.phone.replace(/\s+/g, '')}`}
            className="hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1 truncate"
            title="Call"
          >
            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="truncate">{lead.phone}</span>
          </a>
          <a
            href={waUrl}
            {...getWhatsAppLinkProps()}
            className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-300 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 flex items-center gap-1 motion-interactive cursor-pointer shrink-0"
            title="Open directly in WhatsApp Business"
          >
            <MessageSquare className="w-2.5 h-2.5 fill-current" />
            <span className="text-[9px] font-semibold">WA Business</span>
          </a>
        </div>

        {/* Venue & Source Tags */}
        <div className="flex flex-wrap gap-1 mb-2.5">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-slate-900/[0.045] dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 truncate max-w-full">
            <MapPin className="w-2.5 h-2.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="truncate">{lead.venue}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 truncate max-w-full">
            <Tag className="w-2.5 h-2.5 shrink-0" />
            <span className="truncate">{lead.leadSource}</span>
          </span>
        </div>

        {/* Next Action Note Preview */}
        <div className="p-2.5 rounded-xl glass-well mb-2.5 text-[11px] text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed">
          {lead.nextActionNote}
        </div>

        {/* Due Date Urgency & Card Controls */}
        <div className="space-y-2 pt-2 border-t border-slate-900/[0.05] dark:border-white/[0.05]">
          <div className="flex items-center justify-between gap-1">
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase border ${
                urgency.status === 'overdue'
                  ? 'bg-rose-500/12 text-rose-700 dark:text-rose-400 border-rose-500/25'
                  : urgency.status === 'today'
                  ? 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25 animate-pulse'
                  : 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20'
              }`}
            >
              {urgency.text}
            </span>

            <div className="flex items-center gap-1">
              <button
                onClick={() => onEditLead(lead)}
                className="p-1 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-full motion-press cursor-pointer"
                title="Edit"
              >
                <Edit2 className="w-3 h-3" />
              </button>
              <button
                onClick={() => onRequestDelete(lead)}
                className="p-1 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-full motion-press cursor-pointer"
                title="Delete"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Grouped Sub-Stage Selector & Quick Action Buttons */}
          <div className="flex items-center gap-1 flex-wrap">
            <select
              value={currentSelectorValue}
              onChange={(e) => {
                const val = e.target.value;
                if (val.startsWith('Inquired::')) {
                  const step = parseInt(val.split('::')[1], 10);
                  const sub = MAIN_COLUMNS[0].subStages.find((s) => s.outreachStep === step);
                  if (sub) moveLeadToSubStage(lead.id, sub);
                } else {
                  const newStage = val as PipelineStage;
                  if (newStage === 'Call on Custom Date') {
                    setSchedulingLead(lead);
                  } else {
                    changeStage(lead.id, newStage);
                  }
                }
              }}
              className="flex-1 min-w-[115px] text-[10px] py-1 px-2 glass-well border text-slate-800 dark:text-slate-200 rounded-full focus:border-blue-400 cursor-pointer"
              title="Move to Stage / Sub-stage"
            >
              <optgroup label="Inquired" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                <option value="Inquired::1">Inquired ▸ 1st Follow-up (+3d)</option>
                <option value="Inquired::2">Inquired ▸ 2nd Follow-up (+2d)</option>
                <option value="Inquired::3">Inquired ▸ 3rd Follow-up (+2d)</option>
                <option value="Inquired::4">Inquired ▸ Awaiting Redundant</option>
              </optgroup>
              <optgroup label="1st Trial" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                <option value="Trial">Trial ▸ 1st Trial Session</option>
                <option value="First Follow-up">Trial ▸ 1st Follow-up (+1d)</option>
                <option value="Second Follow-up">Trial ▸ 2nd Follow-up (+2d)</option>
              </optgroup>
              <optgroup label="2nd Trial" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                <option value="Second Trial">2nd Trial ▸ 2nd Trial Session</option>
                <option value="Third Follow-up">2nd Trial ▸ 3rd Follow-up (+1d)</option>
                <option value="Fourth Follow-up">2nd Trial ▸ 4th Follow-up (+1d)</option>
              </optgroup>
              <optgroup label="Call on Custom" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                <option value="Call on Custom Date">Custom Call ▸ Scheduled Call</option>
                <option value="Fifth Follow-up">Custom Call ▸ Follow-up 1 (+3d)</option>
                <option value="Sixth Follow-up">Custom Call ▸ Follow-up 2 (+2d)</option>
              </optgroup>
              <optgroup label="Outcome" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                <option value="Converted">Converted</option>
                <option value="Redundant">Redundant</option>
              </optgroup>
            </select>

            {actionLabel && (
              <button
                onClick={() => markActionDone(lead.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-500/12 hover:bg-emerald-500/22 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 motion-interactive cursor-pointer"
                title="Mark current step done & schedule next follow-up"
              >
                <Check className="w-3 h-3" />
                <span>{actionLabel}</span>
              </button>
            )}

            {lead.stage === 'Call on Custom Date' && (
              <>
                <button
                  onClick={() => setReturnLead(lead)}
                  className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/25 hover:bg-blue-500/25 motion-interactive cursor-pointer"
                  title="Call finished: Add client back to pipeline"
                >
                  Pipeline ➔
                </button>
                <button
                  onClick={() => setSchedulingLead(lead)}
                  className="p-1 text-violet-700 dark:text-violet-400 hover:text-violet-600 dark:hover:text-violet-300 bg-violet-500/10 hover:bg-violet-500/20 rounded-full border border-violet-500/20 motion-press cursor-pointer"
                  title="Reschedule Custom Call Date"
                >
                  <Calendar className="w-3 h-3" />
                </button>
              </>
            )}

            {showManualRedundant && (
              <button
                onClick={() => changeStage(lead.id, 'Redundant')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25 hover:bg-rose-500/25 motion-interactive cursor-pointer"
                title="Manually push lead to Redundant stage"
              >
                <ArrowRight className="w-3 h-3" />
                <span>Redundant</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Renders a dedicated horizontal Kanban board for one main stage (its follow-ups as side-by-side columns)
  const renderDedicatedStageBoard = (col: MainColumnConfig) => {
    const boardLeads = leads.filter(col.matchesLead);
    const isConverted = col.id === 'Converted';
    const isRedundant = col.id === 'Redundant';

    return (
      <div
        key={`board-${col.id}`}
        className="rounded-3xl glass-panel border p-4 space-y-3"
      >
        {/* Board Title Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-900/[0.06] dark:border-white/[0.07]">
          <div className="flex items-center gap-2.5">
            <span className={`w-3 h-3 rounded-full shrink-0 ${col.dot}`} />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-wide">{col.boardTitle}</h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border ${col.accent}`}
                >
                  {boardLeads.length} leads
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{col.description}</p>
            </div>
          </div>

          <button
            onClick={() => onOpenAddModalWithStage(col.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-blue-500/15 hover:bg-blue-500/25 text-blue-700 dark:text-blue-200 border border-blue-400/30 glass-bevel motion-interactive cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Lead to {col.title}</span>
          </button>
        </div>

        {/* Dedicated Board Columns */}
        {col.subStages.length > 0 ? (
          <div className="overflow-x-auto pb-2 scrollbar-thin">
            <div className="grid grid-cols-1 md:grid-cols-3 lg:flex gap-4 items-start">
              {col.subStages.map((sub) => {
                const subLeads = boardLeads.filter(sub.matches);
                const isTarget = dragOverTarget === `board-sub-${sub.id}`;

                return (
                  <div
                    key={sub.id}
                    onDragOver={(e) => handleDragOverTarget(e, `board-sub-${sub.id}`)}
                    onDragLeave={(e) => {
                      e.stopPropagation();
                      if (dragOverTarget === `board-sub-${sub.id}`) setDragOverTarget(null);
                    }}
                    onDrop={(e) => handleDropOnSubStage(e, sub)}
                    className={`w-full lg:w-[300px] lg:shrink-0 rounded-3xl border glass-panel flex flex-col transition-opacity duration-150 ${
                      isTarget
                        ? 'ring-2 ring-blue-400/80 border-blue-400'
                        : ''
                    }`}
                  >
                    {/* Follow-up Column Header */}
                    <div className="p-3.5 border-b border-slate-900/[0.06] dark:border-white/[0.07] flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${sub.dotColor}`} />
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{sub.label}</h4>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border ${sub.badgeClass}`}
                      >
                        {subLeads.length}
                      </span>
                    </div>

                    {/* Cards */}
                    <div className="p-2.5 space-y-2.5 min-h-[260px]">
                      {subLeads.length === 0 ? (
                        <div className="h-28 border border-dashed glass-dropzone rounded-2xl flex items-center justify-center text-center p-3">
                          <p className="text-[11px] text-slate-500">Drop leads into {sub.shortLabel}</p>
                        </div>
                      ) : (
                        subLeads.map((lead) => renderLeadCard(lead, isConverted, false))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => handleDragOverTarget(e, `board-terminal-${col.id}`)}
            onDragLeave={() => {
              if (dragOverTarget === `board-terminal-${col.id}`) setDragOverTarget(null);
            }}
            onDrop={(e) => handleDropOnMainColumn(e, col)}
            className={`rounded-3xl border p-3 min-h-[220px] transition-opacity duration-150 ${
              isConverted
                ? 'glass-panel-emerald border-emerald-400/30'
                : isRedundant
                ? 'glass-panel-muted'
                : 'glass-panel'
            } ${dragOverTarget === `board-terminal-${col.id}` ? 'ring-2 ring-blue-400/80' : ''}`}
          >
            {boardLeads.length === 0 ? (
              <div className="h-36 border border-dashed glass-dropzone rounded-2xl flex items-center justify-center text-center p-4">
                <p className="text-xs text-slate-500">No leads in {col.title} yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {boardLeads.map((lead) => renderLeadCard(lead, isConverted, false))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Kanban Board Segmented Switcher Bar */}
      <div className="glass-panel border rounded-3xl p-2 flex flex-wrap items-center gap-1.5">
        <div className="inline-flex items-center gap-1 p-1 rounded-full glass-segment-track flex-wrap">
          <button
            onClick={() => setSelectedBoard('main')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold motion-interactive cursor-pointer ${
              selectedBoard === 'main'
                ? 'glass-segment-active text-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Columns className={`w-3.5 h-3.5 ${selectedBoard === 'main' ? 'text-blue-600 dark:text-blue-400' : ''}`} />
            <span>Main Board (6 Stages)</span>
          </button>

          <button
            onClick={() => setSelectedBoard('all-boards')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold motion-interactive cursor-pointer ${
              selectedBoard === 'all-boards'
                ? 'glass-segment-active text-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Layers className={`w-3.5 h-3.5 ${selectedBoard === 'all-boards' ? 'text-indigo-600 dark:text-indigo-400' : ''}`} />
            <span>All Stage Boards</span>
          </button>
        </div>

        <div className="h-5 w-px bg-slate-900/10 dark:bg-white/[0.08] mx-1 hidden sm:block" />

        <div className="flex items-center gap-1 flex-wrap">
          {MAIN_COLUMNS.map((col) => {
            const count = leads.filter(col.matchesLead).length;
            const isActive = selectedBoard === col.id;
            return (
              <button
                key={`tab-${col.id}`}
                onClick={() => setSelectedBoard(col.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold motion-interactive cursor-pointer border ${
                  isActive
                    ? `${col.accent}`
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.06]'
                }`}
                title={`Open dedicated Kanban board for ${col.title}`}
              >
                <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                <span>{col.title}</span>
                <span className="text-[10px] font-mono opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {showSkeleton ? (
        <KanbanBoardSkeleton />
      ) : (
        <div key={selectedBoard} className="motion-view-enter">
          {/* View 1: Main Kanban Board (6 Main Stages) */}
          {selectedBoard === 'main' && (
            <div className="overflow-x-auto pb-4 scrollbar-thin">
              <div className="flex gap-4 min-w-[1680px] items-start">
                {MAIN_COLUMNS.map((col) => {
                  const allStageLeads = leads.filter(col.matchesLead);
                  const selectedSubId = mainSubFilters[col.id] || 'all';
                  const activeSub = col.subStages.find((s) => s.id === selectedSubId);
                  const displayedLeads = activeSub
                    ? allStageLeads.filter(activeSub.matches)
                    : allStageLeads;

                  const isMainTarget = dragOverTarget === `col-${col.id}`;
                  const isConverted = col.id === 'Converted';
                  const isRedundant = col.id === 'Redundant';

                  return (
                    <div
                      key={col.id}
                      onDragOver={(e) => handleDragOverTarget(e, `col-${col.id}`)}
                      onDragLeave={() => {
                        if (dragOverTarget === `col-${col.id}`) setDragOverTarget(null);
                      }}
                      onDrop={(e) => handleDropOnMainColumn(e, col)}
                      className={`w-[272px] shrink-0 rounded-3xl flex flex-col transition-opacity duration-150 border ${
                        isConverted
                          ? 'glass-panel-emerald border-emerald-400/30'
                          : isRedundant
                          ? 'glass-panel-muted'
                          : 'glass-panel'
                      } ${isMainTarget ? 'ring-2 ring-blue-400/80' : ''}`}
                    >
                      {/* Main Stage Header */}
                      <div className="p-3.5 border-b border-slate-900/[0.06] dark:border-white/[0.07] space-y-2.5">
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedBoard(col.id)}
                            className="flex items-center gap-2 min-w-0 hover:opacity-80 motion-interactive cursor-pointer text-left"
                            title={`Open separate ${col.title} Kanban board`}
                          >
                            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${col.dot}`} />
                            <h3 className="text-xs font-bold text-slate-900 dark:text-white tracking-wide truncate">
                              {col.title}
                            </h3>
                            <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border ${col.accent}`}
                            >
                              {allStageLeads.length}
                            </span>
                            <button
                              onClick={() => onOpenAddModalWithStage(col.id)}
                              className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] motion-press cursor-pointer"
                              title={`Add Lead in ${col.title}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Sub-Stage Filter Dropdown */}
                        {col.subStages.length > 0 && (
                          <div className="relative flex items-center">
                            <Filter className="w-3 h-3 text-slate-400 absolute left-2.5 pointer-events-none" />
                            <select
                              value={selectedSubId}
                              onChange={(e) =>
                                setMainSubFilters((prev) => ({
                                  ...prev,
                                  [col.id]: e.target.value,
                                }))
                              }
                              className="w-full pl-7 pr-2 py-1 text-[11px] glass-well border text-slate-800 dark:text-slate-200 rounded-full focus:border-blue-400 cursor-pointer"
                              title={`Filter ${col.title} follow-ups`}
                            >
                              <option value="all" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">All Follow-ups ({allStageLeads.length})</option>
                              {col.subStages.map((sub) => {
                                const count = allStageLeads.filter(sub.matches).length;
                                return (
                                  <option key={sub.id} value={sub.id} className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                                    {sub.label} ({count})
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        )}
                      </div>

                      {/* Cards */}
                      <div className="p-2.5 space-y-2.5 min-h-[500px] flex-1">
                        {displayedLeads.length === 0 ? (
                          <div className="h-32 border border-dashed glass-dropzone rounded-2xl flex items-center justify-center text-center p-3">
                            <p className="text-[11px] text-slate-500">Drop leads here</p>
                          </div>
                        ) : (
                          displayedLeads.map((lead) => renderLeadCard(lead, isConverted, true))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* View 2: All Separate Stage Kanban Boards Stacked */}
          {selectedBoard === 'all-boards' && (
            <div className="space-y-6">
              {MAIN_COLUMNS.map((col) => renderDedicatedStageBoard(col))}
            </div>
          )}

          {/* View 3: Single Stage's Dedicated Separate Kanban Board */}
          {selectedBoard !== 'main' &&
            selectedBoard !== 'all-boards' &&
            renderDedicatedStageBoard(
              MAIN_COLUMNS.find((c) => c.id === selectedBoard) || MAIN_COLUMNS[0]
            )}
        </div>
      )}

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
