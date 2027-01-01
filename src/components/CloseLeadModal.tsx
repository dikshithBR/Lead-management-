import React, { useEffect, useState } from 'react';
import {
  X,
  Trophy,
  Archive,
  MapPin,
  Tag,
  Plus,
  Check,
  FileText,
} from 'lucide-react';
import { useLeadContext } from '../context/LeadContext';

export const CloseLeadModal: React.FC = () => {
  const {
    pendingCloseLead,
    confirmPendingClose,
    cancelPendingClose,
    allSources,
    allVenues,
    addCustomSource,
    addCustomVenue,
  } = useLeadContext();

  const [leadSource, setLeadSource] = useState('');
  const [venue, setVenue] = useState('');
  const [closingNote, setClosingNote] = useState('');

  const [isAddingSource, setIsAddingSource] = useState(false);
  const [newSourceName, setNewSourceName] = useState('');

  const [isAddingVenue, setIsAddingVenue] = useState(false);
  const [newVenueName, setNewVenueName] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!pendingCloseLead) return;
    const { lead } = pendingCloseLead;
    setLeadSource(lead.leadSource || allSources[0] || 'Website Direct');
    setVenue(lead.venue || allVenues[0] || '');
    setClosingNote('');
    setIsAddingSource(false);
    setIsAddingVenue(false);
    setNewSourceName('');
    setNewVenueName('');
  }, [pendingCloseLead, allSources, allVenues]);

  useEffect(() => {
    if (!pendingCloseLead) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelPendingClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingCloseLead, cancelPendingClose]);

  if (!pendingCloseLead) return null;

  const { lead, targetStage } = pendingCloseLead;
  const isConverted = targetStage === 'Converted';

  const venueOptions: string[] =
    lead.venue && !allVenues.includes(lead.venue) ? [lead.venue, ...allVenues] : allVenues;

  const sourceOptions: string[] =
    lead.leadSource && !allSources.includes(lead.leadSource)
      ? [lead.leadSource, ...allSources]
      : allSources;

  const handleCreateCustomSource = async () => {
    const clean = newSourceName.trim();
    if (!clean) return;
    await addCustomSource(clean);
    setLeadSource(clean);
    setNewSourceName('');
    setIsAddingSource(false);
  };

  const handleCreateCustomVenue = async () => {
    const clean = newVenueName.trim();
    if (!clean) return;
    await addCustomVenue(clean);
    setVenue(clean);
    setNewVenueName('');
    setIsAddingVenue(false);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await confirmPendingClose({
        leadSource: leadSource || lead.leadSource,
        venue: venue || lead.venue,
        nextActionNote: closingNote.trim() || undefined,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = async () => {
    setIsSubmitting(true);
    try {
      await confirmPendingClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 dark:bg-[#030712]/70 backdrop-blur-md overflow-y-auto motion-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="close-lead-modal-title"
      onClick={cancelPendingClose}
    >
      <div
        className="relative w-full max-w-md glass-modal border rounded-3xl overflow-hidden my-8 motion-modal-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-900/[0.07] dark:border-white/[0.08] glass-well">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center border shrink-0 ${
                isConverted
                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-600 dark:text-emerald-400'
                  : 'bg-slate-500/15 border-slate-400/30 text-slate-600 dark:text-slate-300'
              }`}
            >
              {isConverted ? <Trophy className="w-5 h-5" /> : <Archive className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h3
                id="close-lead-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white truncate"
              >
                {isConverted ? 'Mark as Converted (Won)' : 'Move to Redundant'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {lead.name} · {lead.phone}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={cancelPendingClose}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] motion-press cursor-pointer shrink-0"
            aria-label="Cancel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-6 space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Confirm or update the lead source and venue before closing—or hit{' '}
            <strong className="font-semibold">Skip</strong> to move right away.
          </p>

          {/* Lead Source */}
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
                  className="text-[11px] text-sky-700 dark:text-sky-300 hover:underline flex items-center gap-0.5 font-semibold cursor-pointer"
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
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCreateCustomSource();
                    }
                  }}
                  placeholder="Enter new lead source..."
                  className="flex-1 px-3 py-2 glass-well border border-sky-400/50 rounded-2xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleCreateCustomSource}
                  className="px-3 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-full text-xs font-semibold flex items-center gap-1 glass-bevel motion-interactive cursor-pointer"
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
                  className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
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
                className="w-full px-3.5 py-2.5 glass-well border focus:border-sky-400 focus:ring-1 focus:ring-sky-500 rounded-2xl text-sm text-slate-900 dark:text-white cursor-pointer"
              >
                {sourceOptions.map((s) => (
                  <option
                    key={s}
                    value={s}
                    className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white"
                  >
                    {s}
                  </option>
                ))}
                <option
                  value="__add_new__"
                  className="bg-sky-50 text-sky-700 dark:bg-[#18274b] dark:text-sky-300 font-semibold"
                >
                  + Add Custom Source...
                </option>
              </select>
            )}
          </div>

          {/* Venue */}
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
                  className="text-[11px] text-sky-700 dark:text-sky-300 hover:underline flex items-center gap-0.5 font-semibold cursor-pointer"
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
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCreateCustomVenue();
                    }
                  }}
                  placeholder="Enter new venue name..."
                  className="flex-1 px-3 py-2 glass-well border border-sky-400/50 rounded-2xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleCreateCustomVenue}
                  className="px-3 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-full text-xs font-semibold flex items-center gap-1 glass-bevel motion-interactive cursor-pointer"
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
                  className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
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
                className="w-full px-3.5 py-2.5 glass-well border focus:border-sky-400 focus:ring-1 focus:ring-sky-500 rounded-2xl text-sm text-slate-900 dark:text-white cursor-pointer"
              >
                {venueOptions.length === 0 && (
                  <option value="" className="bg-white text-slate-500 dark:bg-[#0f1b35]">
                    No venue yet (optional)
                  </option>
                )}
                {venueOptions.map((v) => (
                  <option
                    key={v}
                    value={v}
                    className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white"
                  >
                    {v}
                  </option>
                ))}
                <option
                  value="__add_new__"
                  className="bg-sky-50 text-sky-700 dark:bg-[#18274b] dark:text-sky-300 font-semibold"
                >
                  + Add Custom Venue...
                </option>
              </select>
            )}
          </div>

          {/* Optional closing note */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 mb-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              Closing Note <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              rows={2}
              value={closingNote}
              onChange={(e) => setClosingNote(e.target.value)}
              placeholder={
                isConverted
                  ? 'e.g. Signed annual package after trial'
                  : 'e.g. Budget mismatch or unresponsive after follow-ups'
              }
              className="w-full px-3.5 py-2 glass-well border focus:border-sky-400 focus:ring-1 focus:ring-sky-500 rounded-2xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 resize-none"
            />
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-900/[0.07] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={handleSkip}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white glass-pill-btn border rounded-full motion-interactive cursor-pointer disabled:opacity-50"
            >
              Skip & Move
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cancelPendingClose}
                disabled={isSubmitting}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`px-5 py-2 text-xs font-semibold text-white border border-white/35 rounded-full glass-bevel motion-interactive disabled:opacity-50 cursor-pointer ${
                  isConverted
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 shadow-[0_6px_18px_-4px_rgba(16,185,129,0.45)]'
                    : 'bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 shadow-[0_6px_18px_-4px_rgba(14,165,233,0.45)]'
                }`}
              >
                {isSubmitting ? 'Saving...' : isConverted ? 'Save & Win' : 'Save & Close'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
