import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Lead } from '../types/lead';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  lead: Lead | null;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  lead,
  onClose,
  onConfirm,
}) => {
  if (!isOpen || !lead) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 dark:bg-[#030712]/70 backdrop-blur-md motion-modal-backdrop">
      <div className="relative w-full max-w-md glass-modal border border-rose-400/25 rounded-3xl overflow-hidden motion-modal-panel">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-900/[0.07] dark:border-white/[0.08] bg-rose-500/[0.08]">
          <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete Lead</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] motion-press cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Are you sure you want to permanently remove <span className="font-semibold text-slate-900 dark:text-white">"{lead.name}"</span>?
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            This will permanently erase their pipeline stage, scheduled follow-up actions, and contact information.
          </p>

          <div className="flex items-center justify-end gap-2.5 mt-6">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white glass-pill-btn border rounded-full motion-interactive cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 border border-white/25 rounded-full glass-bevel motion-interactive shadow-[0_6px_18px_-4px_rgba(244,63,94,0.4)] cursor-pointer"
            >
              Delete Lead
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
