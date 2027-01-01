import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Sparkles,
  Plus,
  Calendar,
  Phone,
  User as UserIcon,
  MapPin,
  Tag,
  Check,
  ArrowRight,
  ArrowLeft,
  Trophy,
  Archive,
  Clock,
  Inbox,
  CalendarClock,
  RotateCcw,
} from 'lucide-react';
import { Lead, PipelineStage, MAIN_PIPELINE_STAGES } from '../types/lead';
import { useLeadContext } from '../context/LeadContext';
import { getTodayDateString, offsetDateString, calculateTargetStageDeadline } from '../utils/dateUtils';

interface LeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  leadToEdit?: Lead | null;
  initialStage?: PipelineStage;
}

type QuickStep = 1 | 2 | 3;

const STAGE_CARD_META: Record<
  string,
  { subtitle: string; icon: React.ReactNode; accent: string; ring: string }
> = {
  Inquired: {
    subtitle: 'Follow-up in 3 days',
    icon: <Inbox className="w-4 h-4" />,
    accent: 'text-sky-600 dark:text-sky-400 bg-sky-500/12 border-sky-400/25',
    ring: 'hover:border-sky-400/60',
  },
  Trial: {
    subtitle: 'Follow-up in 1 day',
    icon: <Clock className="w-4 h-4" />,
    accent: 'text-blue-600 dark:text-blue-400 bg-blue-500/12 border-blue-400/25',
    ring: 'hover:border-blue-400/60',
  },
  'Second Trial': {
    subtitle: 'Scheduled in 2 days',
    icon: <RotateCcw className="w-4 h-4" />,
    accent: 'text-cyan-700 dark:text-cyan-300 bg-cyan-500/12 border-cyan-400/25',
    ring: 'hover:border-cyan-400/60',
  },
  'Call on Custom Date': {
    subtitle: 'Pick exact call date',
    icon: <CalendarClock className="w-4 h-4" />,
    accent: 'text-violet-600 dark:text-violet-400 bg-violet-500/12 border-violet-400/25',
    ring: 'hover:border-violet-400/60',
  },
  Converted: {
    subtitle: 'Deal won',
    icon: <Trophy className="w-4 h-4" />,
    accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/12 border-emerald-400/25',
    ring: 'hover:border-emerald-400/60',
  },
  Redundant: {
    subtitle: 'Closed / no response',
    icon: <Archive className="w-4 h-4" />,
    accent: 'text-slate-600 dark:text-slate-300 bg-slate-500/12 border-slate-400/25',
    ring: 'hover:border-slate-400/60',
  },
};

export const LeadModal: React.FC<LeadModalProps> = ({
  isOpen,
  onClose,
  leadToEdit,
  initialStage = 'Inquired',
}) => {
  const {
    allSources,
    allVenues,
    addLead,
    updateLead,
    addCustomSource,
    addCustomVenue,
  } = useLeadContext();

  // Shared fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [stage, setStage] = useState<PipelineStage>(initialStage);
  const [nextActionNote, setNextActionNote] = useState('');
  const [actionDueDate, setActionDueDate] = useState(offsetDateString(getTodayDateString(), 3));
  const [leadSource, setLeadSource] = useState(allSources[0] || 'Website Direct');
  const [venue, setVenue] = useState(allVenues[0] || '');

  // 3-step quick-add state
  const [step, setStep] = useState<QuickStep>(1);
  const [isPickingCustomDate, setIsPickingCustomDate] = useState(false);
  const [customCallDate, setCustomCallDate] = useState(offsetDateString(getTodayDateString(), 1));

  // Custom Source / Venue creation state (used in Edit mode)
  const [isAddingSource, setIsAddingSource] = useState(false);
  const [newSourceName, setNewSourceName] = useState('');
  const [isAddingVenue, setIsAddingVenue] = useState(false);
  const [newVenueName, setNewVenueName] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const phoneInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const today = getTodayDateString();
    if (leadToEdit) {
      setName(leadToEdit.name);
      setPhone(leadToEdit.phone);
      setStage(leadToEdit.stage);
      setNextActionNote(leadToEdit.nextActionNote);
      setActionDueDate(leadToEdit.actionDueDate);
      setLeadSource(leadToEdit.leadSource);
      setVenue(leadToEdit.venue);
    } else {
      const defStage = initialStage || 'Inquired';
      setName('');
      setPhone('');
      setStage(defStage);
      setStep(1);
      setIsPickingCustomDate(false);
      setCustomCallDate(offsetDateString(today, 1));
      if (defStage === 'Inquired' || defStage === 'Completed') {
        setNextActionNote('1st Follow-up Reminder: Initial check-in');
        setActionDueDate(offsetDateString(today, 3));
      } else {
        const rule = calculateTargetStageDeadline(defStage);
        setNextActionNote(rule.note);
        setActionDueDate(rule.dueDateStr);
      }
      setLeadSource(allSources[0] || 'Website Direct');
      setVenue(allVenues[0] || '');
    }
    setIsAddingSource(false);
    setIsAddingVenue(false);
    setNewSourceName('');
    setNewVenueName('');
    setErrors({});
  }, [leadToEdit, initialStage, isOpen]);

  // Focus active input smoothly on quick-add step changes
  useEffect(() => {
    if (!isOpen || leadToEdit) return;
    const timer = window.setTimeout(() => {
      if (step === 1) phoneInputRef.current?.focus();
      if (step === 2) nameInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, leadToEdit, step]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Keep stage options restricted to the 6 main stages for new leads;
  // when editing an existing lead currently in a follow-up sub-stage, preserve its current stage option.
  const stageOptions: PipelineStage[] =
    leadToEdit && !MAIN_PIPELINE_STAGES.includes(leadToEdit.stage)
      ? [leadToEdit.stage, ...MAIN_PIPELINE_STAGES]
      : MAIN_PIPELINE_STAGES;

  const venueOptions: string[] =
    leadToEdit && leadToEdit.venue && !allVenues.includes(leadToEdit.venue)
      ? [leadToEdit.venue, ...allVenues]
      : allVenues;

  if (!isOpen) return null;

  const today = getTodayDateString();

  // ---------------- Quick-Add 3-Step Handlers ----------------
  const validatePhoneStep = () => {
    const cleaned = phone.replace(/\D/g, '');
    if (!phone.trim()) {
      setErrors({ phone: 'Phone number is required' });
      return false;
    }
    if (cleaned.length < 5) {
      setErrors({ phone: 'Enter a valid phone number (at least 5 digits)' });
      return false;
    }
    setErrors({});
    return true;
  };

  const validateNameStep = () => {
    if (!name.trim()) {
      setErrors({ name: 'Client name is required' });
      return false;
    }
    setErrors({});
    return true;
  };

  const handleNextFromPhone = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!validatePhoneStep()) return;
    setStep(2);
  };

  const handleNextFromName = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!validateNameStep()) return;
    setStep(3);
  };

  const saveQuickLead = async (chosenStage: PipelineStage, customDateOverride?: string) => {
    if (isSubmitting) return;
    if (!validatePhoneStep()) {
      setStep(1);
      return;
    }
    if (!validateNameStep()) {
      setStep(2);
      return;
    }

    setIsSubmitting(true);
    try {
      const rule = calculateTargetStageDeadline(chosenStage);
      const isCustom = chosenStage === 'Call on Custom Date';
      const dueDate = isCustom ? customDateOverride || customCallDate : rule.dueDateStr;
      const note = isCustom ? 'Client requested call-back on this date.' : rule.note;
      const defaultSource = allSources[0] || 'Website Direct';
      const defaultVenue = allVenues[0] || '';

      await addLead({
        name: name.trim(),
        phone: phone.trim(),
        stage: chosenStage,
        nextActionNote: note,
        actionDueDate: dueDate,
        leadSource: defaultSource,
        venue: defaultVenue,
        outreachStep: chosenStage === 'Inquired' || chosenStage === 'Completed' ? 1 : undefined,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStageCardClick = (chosenStage: PipelineStage) => {
    setStage(chosenStage);
    if (chosenStage === 'Call on Custom Date') {
      setIsPickingCustomDate(true);
      return;
    }
    setIsPickingCustomDate(false);
    void saveQuickLead(chosenStage);
  };

  // ---------------- Full Edit Form Handlers ----------------
  const handleCreateCustomSource = async () => {
    if (!newSourceName.trim()) return;
    const nameToSave = newSourceName.trim();
    await addCustomSource(nameToSave);
    setLeadSource(nameToSave);
    setNewSourceName('');
    setIsAddingSource(false);
  };

  const handleCreateCustomVenue = async () => {
    if (!newVenueName.trim()) return;
    const nameToSave = newVenueName.trim();
    await addCustomVenue(nameToSave);
    setVenue(nameToSave);
    setNewVenueName('');
    setIsAddingVenue(false);
  };

  const validateEdit = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Lead name is required';
    if (!phone.trim()) {
      errs.phone = 'Phone number is required';
    } else if (phone.replace(/\D/g, '').length < 5) {
      errs.phone = 'Please provide a valid phone number with dial code';
    }
    if (!nextActionNote.trim()) errs.nextActionNote = 'Next action note is required';
    if (!actionDueDate) errs.actionDueDate = 'Action deadline date is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadToEdit || !validateEdit()) return;

    setIsSubmitting(true);
    try {
      await updateLead(leadToEdit.id, {
        name: name.trim(),
        phone: phone.trim(),
        stage,
        nextActionNote: nextActionNote.trim(),
        actionDueDate,
        leadSource,
        venue,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------------- Render: 3-Step Quick-Add Flow ----------------
  if (!leadToEdit) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 dark:bg-[#030712]/70 backdrop-blur-md overflow-y-auto motion-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-lead-title"
        onClick={onClose}
      >
        <div
          className="relative w-full max-w-md glass-modal border rounded-3xl overflow-hidden my-8 motion-modal-panel"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Minimal Header with 3-Step Progress */}
          <div className="px-6 pt-5 pb-4 border-b border-slate-900/[0.06] dark:border-white/[0.08] glass-well">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-600 dark:text-sky-300">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3
                    id="quick-add-lead-title"
                    className="text-base font-bold text-slate-900 dark:text-white leading-tight"
                  >
                    Add New Lead
                  </h3>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 font-mono">
                    Step {step} of 3
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] motion-press cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3-segment liquid progress track */}
            <div className="mt-3.5 grid grid-cols-3 gap-1.5" aria-hidden="true">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full transition-opacity duration-200 ${
                    idx <= step
                      ? 'bg-gradient-to-r from-sky-500 to-blue-600 opacity-100'
                      : 'bg-slate-900/10 dark:bg-white/10 opacity-70'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Step Body */}
          <div className="p-6">
            {step === 1 && (
              <form
                key="quick-step-1"
                onSubmit={handleNextFromPhone}
                className="space-y-5 motion-view-enter"
              >
                <div>
                  <label
                    htmlFor="quick-lead-phone"
                    className="block text-lg font-bold tracking-tight text-slate-900 dark:text-white"
                  >
                    Phone number
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    WhatsApp-ready number with country code if needed
                  </p>
                  <div className="relative mt-4">
                    <Phone className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-sky-600 dark:text-sky-400" />
                    <input
                      ref={phoneInputRef}
                      id="quick-lead-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors({});
                      }}
                      placeholder="+91 98765 43210"
                      className="w-full h-12 pl-11 pr-4 glass-well border focus:border-sky-400 focus:ring-2 focus:ring-sky-500/35 rounded-2xl text-base font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 font-mono"
                    />
                  </div>
                  {errors.phone && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400 mt-2">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-11 px-4 text-xs font-semibold text-slate-700 dark:text-slate-300 glass-pill-btn border rounded-full motion-interactive cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-11 px-6 inline-flex items-center gap-1.5 text-sm font-semibold text-white bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 border border-white/40 rounded-full glass-bevel shadow-[0_6px_20px_-4px_rgba(14,165,233,0.48)] motion-interactive cursor-pointer"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {step === 2 && (
              <form
                key="quick-step-2"
                onSubmit={handleNextFromName}
                className="space-y-5 motion-view-enter"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setErrors({});
                      setStep(1);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-sky-700 dark:text-sky-300 hover:underline mb-3 cursor-pointer"
                  >
                    <Phone className="w-3 h-3" />
                    {phone.trim()}
                  </button>

                  <label
                    htmlFor="quick-lead-name"
                    className="block text-lg font-bold tracking-tight text-slate-900 dark:text-white"
                  >
                    What&apos;s their name?
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Source and venue are auto-filled and can be updated anytime
                  </p>
                  <div className="relative mt-4">
                    <UserIcon className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-sky-600 dark:text-sky-400" />
                    <input
                      ref={nameInputRef}
                      id="quick-lead-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors({});
                      }}
                      placeholder="e.g. Jessica Sterling"
                      className="w-full h-12 pl-11 pr-4 glass-well border focus:border-sky-400 focus:ring-2 focus:ring-sky-500/35 rounded-2xl text-base font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                    />
                  </div>
                  {errors.name && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400 mt-2">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setErrors({});
                      setStep(1);
                    }}
                    className="h-11 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 glass-pill-btn border rounded-full motion-interactive cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                  <button
                    type="submit"
                    className="h-11 px-6 inline-flex items-center gap-1.5 text-sm font-semibold text-white bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 border border-white/40 rounded-full glass-bevel shadow-[0_6px_20px_-4px_rgba(14,165,233,0.48)] motion-interactive cursor-pointer"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {step === 3 && (
              <div key="quick-step-3" className="space-y-4 motion-view-enter">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5 flex items-center gap-1.5 truncate">
                    <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                      {name.trim()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono shrink-0">{phone.trim()}</span>
                  </div>
                  <h4 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    Which stage are they in?
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Tap any stage to save immediately
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MAIN_PIPELINE_STAGES.map((s) => {
                    const meta = STAGE_CARD_META[s] || STAGE_CARD_META.Inquired;
                    const isSelected =
                      (isPickingCustomDate && s === 'Call on Custom Date') ||
                      (!isPickingCustomDate && stage === s);
                    return (
                      <button
                        key={s}
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleStageCardClick(s)}
                        className={`group flex items-center gap-3 p-3 min-h-[58px] rounded-2xl glass-card border text-left motion-interactive cursor-pointer disabled:opacity-55 ${
                          meta.ring
                        } ${
                          isSelected
                            ? 'ring-2 ring-sky-400/70 border-sky-400/60'
                            : ''
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${meta.accent}`}
                        >
                          {meta.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white leading-snug truncate">
                            {s}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                            {meta.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Inline custom call date picker (shown only when Call on Custom Date is picked) */}
                {isPickingCustomDate && (
                  <div className="p-4 rounded-2xl bg-violet-500/10 dark:bg-violet-950/35 border border-violet-400/35 space-y-3 motion-view-enter">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label
                        htmlFor="quick-custom-date"
                        className="text-xs font-semibold text-violet-800 dark:text-violet-200 flex items-center gap-1.5"
                      >
                        <Calendar className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                        Select call-back date
                      </label>
                      <div className="flex items-center gap-1">
                        {[
                          { label: 'Today', offset: 0 },
                          { label: 'Tomorrow', offset: 1 },
                          { label: '+3d', offset: 3 },
                          { label: '+1w', offset: 7 },
                        ].map((preset) => {
                          const target = offsetDateString(today, preset.offset);
                          const active = customCallDate === target;
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => setCustomCallDate(target)}
                              className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border motion-interactive cursor-pointer ${
                                active
                                  ? 'bg-violet-600 text-white border-violet-400'
                                  : 'glass-pill-btn text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        id="quick-custom-date"
                        type="date"
                        value={customCallDate}
                        onChange={(e) => setCustomCallDate(e.target.value)}
                        className="flex-1 h-10 px-3 glass-well border border-violet-400/40 focus:border-violet-400 focus:ring-1 focus:ring-violet-500 rounded-xl text-sm text-slate-900 dark:text-white font-mono"
                      />
                      <button
                        type="button"
                        disabled={isSubmitting || !customCallDate}
                        onClick={() => void saveQuickLead('Call on Custom Date', customCallDate)}
                        className="h-10 px-4 text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 border border-white/35 rounded-full glass-bevel motion-interactive disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isSubmitting ? 'Saving...' : 'Save Lead'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-900/[0.06] dark:border-white/[0.08]">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setIsPickingCustomDate(false);
                      setStep(2);
                    }}
                    className="h-10 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 glass-pill-btn border rounded-full motion-interactive cursor-pointer disabled:opacity-50"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onClose}
                    className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-2 py-1 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- Render: Full Edit Lead Form ----------------
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 dark:bg-[#030712]/70 backdrop-blur-md overflow-y-auto motion-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl glass-modal border rounded-3xl overflow-hidden my-8 motion-modal-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-900/[0.07] dark:border-white/[0.08] glass-well">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-600 dark:text-sky-300">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Edit Lead Profile
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Update details, source, venue, stage, and action deadline
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] motion-press cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
          {/* Row 1: Name and Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Client Name <span className="text-rose-500 dark:text-rose-400">*</span>
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Jessica Sterling"
                  className="w-full pl-9 pr-3 py-2 glass-well border focus:border-sky-400 focus:ring-1 focus:ring-sky-500 rounded-2xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                />
              </div>
              {errors.name && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Phone Number (WhatsApp Ready) <span className="text-rose-500 dark:text-rose-400">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="w-full pl-9 pr-3 py-2 glass-well border focus:border-sky-400 focus:ring-1 focus:ring-sky-500 rounded-2xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                />
              </div>
              {errors.phone && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.phone}</p>}
            </div>
          </div>

          {/* Row 2: Stage */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Pipeline Stage <span className="text-rose-500 dark:text-rose-400">*</span>
            </label>
            <select
              value={stage}
              onChange={(e) => {
                const newS = e.target.value as PipelineStage;
                setStage(newS);
                if (newS === 'Call on Custom Date') {
                  if (!nextActionNote || nextActionNote.includes('Initial discovery')) {
                    setNextActionNote('Client requested call-back on this date.');
                  }
                  setActionDueDate(offsetDateString(today, 1));
                } else {
                  const rule = calculateTargetStageDeadline(newS);
                  setActionDueDate(rule.dueDateStr);
                  if (!nextActionNote || nextActionNote.includes('Initial discovery') || nextActionNote.includes('follow-up') || nextActionNote.includes('trial')) {
                    setNextActionNote(rule.note);
                  }
                }
              }}
              className={`w-full px-3.5 py-2 glass-well border focus:ring-1 rounded-2xl text-sm text-slate-900 dark:text-white cursor-pointer ${
                stage === 'Call on Custom Date'
                  ? 'border-violet-500/50 focus:border-violet-400 focus:ring-violet-500'
                  : 'focus:border-sky-400 focus:ring-sky-500'
              }`}
            >
              {stageOptions.map((s) => (
                <option key={s} value={s} className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                  {s}
                </option>
              ))}
            </select>
          </div>

          {stage === 'Call on Custom Date' && (
            <div className="p-3 bg-violet-500/10 dark:bg-violet-950/30 border border-violet-400/30 rounded-2xl space-y-1">
              <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300 text-xs font-semibold">
                <Calendar className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                <span>Client Requested Custom Call Date</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Please pick the exact date below the client requested for the follow-up call.
              </p>
            </div>
          )}

          {/* Row 3: Next Action Deadline & Quick Preset Buttons */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Next Action Deadline <span className="text-rose-500 dark:text-rose-400">*</span>
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActionDueDate(today)}
                  className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-500/12 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 border border-sky-500/25 motion-interactive cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setActionDueDate(offsetDateString(today, 1))}
                  className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full glass-pill-btn text-slate-700 dark:text-slate-300 border motion-interactive cursor-pointer"
                >
                  Tomorrow
                </button>
                <button
                  type="button"
                  onClick={() => setActionDueDate(offsetDateString(today, 3))}
                  className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full glass-pill-btn text-slate-700 dark:text-slate-300 border motion-interactive cursor-pointer"
                >
                  +3 Days
                </button>
                <button
                  type="button"
                  onClick={() => setActionDueDate(offsetDateString(today, 7))}
                  className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full glass-pill-btn text-slate-700 dark:text-slate-300 border motion-interactive cursor-pointer"
                >
                  +1 Week
                </button>
              </div>
            </div>
            <div className="relative">
              <Calendar className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="date"
                value={actionDueDate}
                onChange={(e) => setActionDueDate(e.target.value)}
                className="w-full pl-9 pr-3 py-2 glass-well border focus:border-sky-400 focus:ring-1 focus:ring-sky-500 rounded-2xl text-sm text-slate-900 dark:text-white font-mono"
              />
            </div>
            {errors.actionDueDate && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.actionDueDate}</p>}
          </div>

          {/* Row 4: Next Action Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Next Action Description / Task <span className="text-rose-500 dark:text-rose-400">*</span>
            </label>
            <textarea
              rows={2}
              value={nextActionNote}
              onChange={(e) => setNextActionNote(e.target.value)}
              placeholder="e.g. Call to discuss customized venue package terms and send calendar invite."
              className="w-full px-3.5 py-2 glass-well border focus:border-sky-400 focus:ring-1 focus:ring-sky-500 rounded-2xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 resize-none"
            />
            {errors.nextActionNote && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.nextActionNote}</p>}
          </div>

          {/* Row 5: Venue & Lead Source with On-The-Fly Creation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* Venue Dropdown / Creator */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  Venue Location
                </label>
                {!isAddingVenue && (
                  <button
                    type="button"
                    onClick={() => setIsAddingVenue(true)}
                    className="text-[10px] text-sky-700 dark:text-sky-300 hover:underline flex items-center gap-0.5 font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    New Venue
                  </button>
                )}
              </div>

              {isAddingVenue ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newVenueName}
                    onChange={(e) => setNewVenueName(e.target.value)}
                    placeholder="Enter new venue name..."
                    className="flex-1 px-3 py-1.5 glass-well border border-sky-400/50 rounded-2xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleCreateCustomVenue}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-full text-xs font-semibold flex items-center gap-1 glass-bevel motion-interactive cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingVenue(false);
                      setNewVenueName('');
                    }}
                    className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 motion-press cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <select
                  value={venue}
                  onChange={(e) => {
                    if (e.target.value === '__add_new__') {
                      setIsAddingVenue(true);
                    } else {
                      setVenue(e.target.value);
                    }
                  }}
                  className="w-full px-3.5 py-2 glass-well border focus:border-sky-400 focus:ring-1 focus:ring-sky-500 rounded-2xl text-sm text-slate-900 dark:text-white cursor-pointer"
                >
                  {venueOptions.length === 0 && (
                    <option value="" className="bg-white text-slate-500 dark:bg-[#0f1b35]">
                      Select or add a venue...
                    </option>
                  )}
                  {venueOptions.map((v) => (
                    <option key={v} value={v} className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                      {v}
                    </option>
                  ))}
                  <option value="__add_new__" className="bg-sky-50 text-sky-700 dark:bg-[#18274b] dark:text-sky-300 font-semibold">
                    + Add Custom Venue...
                  </option>
                </select>
              )}
            </div>

            {/* Lead Source Dropdown / Creator */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  Lead Source
                </label>
                {!isAddingSource && (
                  <button
                    type="button"
                    onClick={() => setIsAddingSource(true)}
                    className="text-[10px] text-sky-700 dark:text-sky-300 hover:underline flex items-center gap-0.5 font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    New Source
                  </button>
                )}
              </div>

              {isAddingSource ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newSourceName}
                    onChange={(e) => setNewSourceName(e.target.value)}
                    placeholder="Enter new lead source..."
                    className="flex-1 px-3 py-1.5 glass-well border border-sky-400/50 rounded-2xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleCreateCustomSource}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-full text-xs font-semibold flex items-center gap-1 glass-bevel motion-interactive cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingSource(false);
                      setNewSourceName('');
                    }}
                    className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 motion-press cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <select
                  value={leadSource}
                  onChange={(e) => {
                    if (e.target.value === '__add_new__') {
                      setIsAddingSource(true);
                    } else {
                      setLeadSource(e.target.value);
                    }
                  }}
                  className="w-full px-3.5 py-2 glass-well border focus:border-sky-400 focus:ring-1 focus:ring-sky-500 rounded-2xl text-sm text-slate-900 dark:text-white cursor-pointer"
                >
                  {allSources.map((s) => (
                    <option key={s} value={s} className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                      {s}
                    </option>
                  ))}
                  <option value="__add_new__" className="bg-sky-50 text-sky-700 dark:bg-[#18274b] dark:text-sky-300 font-semibold">
                    + Add Custom Source...
                  </option>
                </select>
              )}
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-900/[0.07] dark:border-white/[0.08]">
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
              className="px-5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 border border-white/40 rounded-full glass-bevel shadow-[0_6px_20px_-4px_rgba(14,165,233,0.48)] motion-interactive disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
