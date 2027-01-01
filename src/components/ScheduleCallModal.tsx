import React, { useState, useEffect } from 'react';
import { X, Calendar, Phone, Clock, MessageSquare, Check } from 'lucide-react';
import { Lead, PipelineStage } from '../types/lead';
import { getTodayDateString, offsetDateString, formatWhatsAppUrl, getWhatsAppLinkProps } from '../utils/dateUtils';

interface ScheduleCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  targetStage?: PipelineStage;
  onConfirm: (customDate: string, customNote: string) => Promise<void>;
}

export const ScheduleCallModal: React.FC<ScheduleCallModalProps> = ({
  isOpen,
  onClose,
  lead,
  targetStage = 'Call on Custom Date',
  onConfirm,
}) => {
  const [selectedDate, setSelectedDate] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (lead) {
      const tomorrow = offsetDateString(getTodayDateString(), 1);
      const initialDate = lead.actionDueDate >= getTodayDateString() ? lead.actionDueDate : tomorrow;
      setSelectedDate(initialDate);
      setCustomNote('Client requested call-back on this date.');
    }
  }, [lead, isOpen]);

  if (!isOpen || !lead) return null;

  const today = getTodayDateString();
  const waUrl = formatWhatsAppUrl(lead.phone, lead.name, lead.venue);

  const presets = [
    { label: 'Tomorrow', offset: 1 },
    { label: 'In 2 Days', offset: 2 },
    { label: 'In 3 Days', offset: 3 },
    { label: 'In 1 Week', offset: 7 },
  ];

  const handlePresetClick = (offset: number) => {
    const newDate = offsetDateString(today, offset);
    setSelectedDate(newDate);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;

    setIsSubmitting(true);
    try {
      await onConfirm(selectedDate, customNote.trim() || 'Client requested call-back on this date.');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/70 backdrop-blur-md motion-modal-backdrop">
      <div className="relative w-full max-w-lg glass-modal border rounded-3xl overflow-hidden motion-modal-panel">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] bg-gradient-to-r from-violet-950/45 via-transparent to-transparent">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-300 glass-bevel">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Set Custom Client Call Date</span>
              </h3>
              <p className="text-xs text-slate-400">
                Move to <span className="text-violet-300 font-semibold">"{targetStage}"</span> stage
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/[0.08] motion-press cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mini Lead Summary */}
        <div className="px-6 py-3 glass-well border-b border-white/[0.06] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-semibold text-white block truncate">{lead.name}</span>
            <span className="text-[11px] font-mono text-slate-400">
              {lead.phone} • {lead.venue}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={`tel:${lead.phone.replace(/\s+/g, '')}`}
              className="p-1.5 glass-pill-btn text-slate-300 hover:text-white rounded-full border motion-press"
              title="Call client"
            >
              <Phone className="w-3.5 h-3.5" />
            </a>
            <a
              href={waUrl}
              {...getWhatsAppLinkProps()}
              className="px-2.5 py-1 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 motion-interactive flex items-center gap-1 text-xs cursor-pointer"
              title="Chat on WhatsApp Business"
            >
              <MessageSquare className="w-3.5 h-3.5 fill-current" />
              <span className="text-[10px] font-semibold">WA Business</span>
            </a>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Quick Presets */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              Preset (relative to today)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {presets.map((p) => {
                const targetD = offsetDateString(today, p.offset);
                const isSelected = selectedDate === targetD;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => handlePresetClick(p.offset)}
                    className={`px-2.5 py-2 rounded-2xl border text-xs font-medium text-center motion-interactive cursor-pointer ${
                      isSelected
                        ? 'bg-violet-600 text-white border-violet-300/60 glass-bevel shadow-[0_6px_16px_-4px_rgba(139,92,246,0.45)]'
                        : 'glass-pill-btn text-slate-300 hover:text-white'
                    }`}
                  >
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Picker Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-violet-400" />
              <span>Exact Call Date</span>
              <span className="text-rose-400">*</span>
            </label>
            <input
              type="date"
              value={selectedDate}
              min={today}
              onChange={(e) => setSelectedDate(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 glass-well border focus:border-violet-400 focus:ring-1 focus:ring-violet-500 rounded-2xl text-xs text-white cursor-pointer"
            />
          </div>

          {/* Note Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-violet-400" />
              <span>Call Objective / Notes</span>
            </label>
            <input
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="e.g. Client asked to call back regarding team schedule & package options"
              className="w-full px-3.5 py-2.5 glass-well border focus:border-violet-400 focus:ring-1 focus:ring-violet-500 rounded-2xl text-xs text-white placeholder-slate-500"
            />
          </div>

          {/* Modal Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white glass-pill-btn border rounded-full motion-interactive cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedDate}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 border border-white/30 text-white text-xs font-semibold rounded-full glass-bevel shadow-lg shadow-violet-600/30 motion-interactive disabled:opacity-50 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Saving...' : 'Set Date & Update Stage'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
