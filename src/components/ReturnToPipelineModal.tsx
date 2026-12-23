import React, { useState } from 'react';
import { X, ArrowRight, CheckCircle2, PhoneCall, Sparkles, MessageSquare, Clock } from 'lucide-react';
import { Lead, PipelineStage } from '../types/lead';
import { calculateTargetStageDeadline, formatWhatsAppUrl, getWhatsAppLinkProps } from '../utils/dateUtils';

interface ReturnToPipelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  onConfirm: (targetStage: PipelineStage, callOutcomeNote: string) => Promise<void>;
}

interface StageOption {
  stage: PipelineStage;
  label: string;
  deadlineText: string;
  badgeClass: string;
  description: string;
}

const RETURN_OPTIONS: StageOption[] = [
  {
    stage: 'Fifth Follow-up',
    label: 'Call Follow-up 1 (No Response)',
    deadlineText: 'Due in 3 Days',
    badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25',
    description: 'Call missed / no response. Follow up again in 3 days.',
  },
  {
    stage: 'Trial',
    label: 'Trial Session',
    deadlineText: 'Due in 1 Day',
    badgeClass: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
    description: 'Booked or rescheduled for client trial session.',
  },
  {
    stage: 'First Follow-up',
    label: '1st Follow-up',
    deadlineText: 'Due in 1 Day',
    badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
    description: 'Trial completed; follow-up scheduled within 1 day.',
  },
  {
    stage: 'Second Follow-up',
    label: '2nd Follow-up',
    deadlineText: 'Due in 2 Days',
    badgeClass: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/25',
    description: 'Follow-up regarding membership package and quote terms.',
  },
  {
    stage: 'Second Trial',
    label: '2nd Trial Session',
    deadlineText: 'Due in 2 Days',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
    description: 'Client booked second trial session for deep dive.',
  },
  {
    stage: 'Third Follow-up',
    label: '3rd Follow-up',
    deadlineText: 'Due in 1 Day',
    badgeClass: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25',
    description: 'Post-2nd-trial closing follow-up within 1 day.',
  },
  {
    stage: 'Fourth Follow-up',
    label: '4th Follow-up',
    deadlineText: 'Due in 1 Day',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
    description: 'Follow-up on finalized package offer.',
  },
  {
    stage: 'Sixth Follow-up',
    label: 'Call Follow-up 2',
    deadlineText: 'Due in 2 Days',
    badgeClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25',
    description: '2nd call follow-up before 2-day redundancy review.',
  },
  {
    stage: 'Converted',
    label: 'Converted Won 🏆',
    deadlineText: 'Completed',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    description: 'Client agreed, paid, or signed up on the call!',
  },
];

export const ReturnToPipelineModal: React.FC<ReturnToPipelineModalProps> = ({
  isOpen,
  onClose,
  lead,
  onConfirm,
}) => {
  const [selectedStage, setSelectedStage] = useState<PipelineStage>('Trial');
  const [outcomeNote, setOutcomeNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !lead) return null;

  const waUrl = formatWhatsAppUrl(lead.phone, lead.name, lead.venue);
  const targetRule = calculateTargetStageDeadline(selectedStage);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const finalNote = outcomeNote.trim()
        ? `Call completed: ${outcomeNote.trim()} -> ${targetRule.note}`
        : targetRule.note;
      await onConfirm(selectedStage, finalNote);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 dark:bg-[#030712]/70 backdrop-blur-md motion-modal-backdrop">
      <div className="relative w-full max-w-lg glass-modal border border-blue-400/30 rounded-3xl overflow-hidden motion-modal-panel">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-900/[0.07] dark:border-white/[0.08] bg-gradient-to-r from-blue-500/12 via-transparent to-transparent dark:from-blue-950/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-blue-500/18 border border-blue-400/35 flex items-center justify-center text-blue-700 dark:text-blue-300 glass-bevel">
              <PhoneCall className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Call Completed: Return to Pipeline</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pick which stage to add <span className="text-blue-700 dark:text-blue-300 font-semibold">{lead.name}</span> back into
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] motion-press cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Client details bar */}
        <div className="px-6 py-3 glass-well border-b border-slate-900/[0.06] dark:border-white/[0.06] flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-900 dark:text-white block">{lead.name}</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">{lead.phone} • {lead.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`tel:${lead.phone.replace(/\s+/g, '')}`}
              className="p-1.5 glass-pill-btn text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-full border motion-press"
              title="Call"
            >
              <PhoneCall className="w-3.5 h-3.5" />
            </a>
            <a
              href={waUrl}
              {...getWhatsAppLinkProps()}
              className="px-2.5 py-1 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 rounded-full border border-emerald-500/30 motion-interactive flex items-center gap-1 text-xs cursor-pointer"
              title="Chat on WhatsApp Business"
            >
              <MessageSquare className="w-3.5 h-3.5 fill-current" />
              <span className="text-[10px] font-semibold">WA Business</span>
            </a>
          </div>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Select Pipeline Stage (Automated Rule-Based Deadline):
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              {RETURN_OPTIONS.map((opt) => {
                const isSelected = selectedStage === opt.stage;
                return (
                  <button
                    key={opt.stage}
                    type="button"
                    onClick={() => setSelectedStage(opt.stage)}
                    className={`p-3 rounded-2xl border text-left motion-card relative cursor-pointer glass-card ${
                      isSelected
                        ? 'border-blue-500/70 ring-1 ring-blue-500/40 shadow-[0_6px_18px_-6px_rgba(59,130,246,0.28)]'
                        : 'hover:border-blue-400/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{opt.label}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border shrink-0 ${opt.badgeClass}`}>
                        {opt.deadlineText}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug line-clamp-2">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Enforced deadline notice */}
          <div className="p-3 rounded-2xl glass-well border border-blue-500/25 flex items-start gap-2.5 text-xs">
            <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-semibold text-blue-700 dark:text-blue-200">Enforced Flow Rule:</span>
              <p className="text-slate-600 dark:text-slate-300 text-[11px]">
                Target: <span className="font-bold text-slate-900 dark:text-white">{selectedStage}</span>. Follow-up deadline automatically set to <span className="font-bold text-amber-700 dark:text-amber-300 font-mono">{targetRule.dueDateStr}</span> ({targetRule.label}).
              </p>
            </div>
          </div>

          {/* Call Outcome Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Call Outcome / Next Instructions</span>
            </label>
            <input
              type="text"
              value={outcomeNote}
              onChange={(e) => setOutcomeNote(e.target.value)}
              placeholder="e.g. Spoke to client, confirmed trial for tomorrow afternoon"
              className="w-full px-3.5 py-2.5 glass-well border focus:border-blue-400 focus:ring-1 focus:ring-blue-500 rounded-2xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-900/[0.06] dark:border-white/[0.06]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white glass-pill-btn border rounded-full motion-interactive cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 border border-white/30 text-white text-xs font-semibold rounded-full glass-bevel shadow-lg shadow-blue-600/30 motion-interactive cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Updating...' : `Add to ${selectedStage}`}</span>
              <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
