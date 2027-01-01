import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import confetti from 'canvas-confetti';
import {
  Lead,
  PipelineStage,
  DEFAULT_SOURCES,
  DEFAULT_VENUES,
} from '../types/lead';
import { db } from '../firebase';
import {
  getTodayDateString,
  offsetDateString,
  getUrgencyStatus,
  isLeadCompletedOnDate,
  STAGE_PROGRESSION,
  calculateTargetStageDeadline,
} from '../utils/dateUtils';

interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  message: string;
}

export interface PendingCloseLead {
  lead: Lead;
  targetStage: 'Converted' | 'Redundant';
}

interface LeadContextType {
  leads: Lead[];
  isCloudConnected: boolean;
  customSources: string[];
  customVenues: string[];
  allSources: string[];
  allVenues: string[];
  toasts: ToastMessage[];
  removeToast: (id: string) => void;
  showToast: (type: 'success' | 'info' | 'warning' | 'error', title: string, message: string) => void;
  
  // Lead CRUD
  addLead: (lead: Omit<Lead, 'id' | 'createdAt' | 'updatedAt' | 'ownerId'>) => Promise<string>;
  updateLead: (id: string, updates: Partial<Lead>) => Promise<void>;
  deleteLead: (id: string) => Promise<void>;
  clearAllLeads: ( ) => Promise<void>;

  // Fast Actions
  markActionDone: (id: string) => Promise<void>;
  rescheduleLead: (id: string, daysOffset: number) => Promise<void>;
  changeStage: (
    id: string,
    newStage: PipelineStage,
    extraUpdates?: Partial<Lead>,
    options?: { skipClosePrompt?: boolean }
  ) => Promise<void>;
  advanceToNextStage: (id: string) => Promise<void>;

  // Closing details prompt (Converted / Redundant)
  pendingCloseLead: PendingCloseLead | null;
  confirmPendingClose: (details?: { leadSource?: string; venue?: string; nextActionNote?: string }) => Promise<void>;
  cancelPendingClose: () => void;

  // Cloud Sync
  syncNow: () => Promise<void>;

  // Custom metadata
  addCustomSource: (source: string) => Promise<void>;
  addCustomVenue: (venue: string) => Promise<void>;

  // Computed metrics
  kpiStats: {
    totalLeads: number;
    inPipeline: number;
    convertedWon: number;
    conversionRate: number;
    dueTodayOrOverdueCount: number;
    dueTodayCount: number;
    overdueCount: number;
    upcomingCount: number;
    completedTodayCount: number;
  };
}

const LeadContext = createContext<LeadContextType | undefined>(undefined);

const LOCAL_STORAGE_LEADS_KEY = 'leadflow_leads_v4';
const LOCAL_STORAGE_SOURCES_KEY = 'leadflow_sources_v4';
const LOCAL_STORAGE_VENUES_KEY = 'leadflow_venues_v4';

/**
 * Sanitizes lead objects before sending to Firestore, ensuring no undefined keys exist.
 */
function cleanLeadData(lead: Partial<Lead>): Record<string, any> {
  const clean: Record<string, any> = {};
  for (const [key, val] of Object.entries(lead)) {
    if (val !== undefined && val !== null) {
      clean[key] = val;
    }
  }
  return clean;
}

export const LeadProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [leads, setLeads] = useState<Lead[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_LEADS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          // Filter out any sample data
          return parsed.filter(
            (l: Lead) => !l.id?.startsWith('sample-lead-') && !l.name?.includes('Sophia Martinez')
          );
        }
      }
    } catch {
      // fallback
    }
    return [];
  });

  const [customSources, setCustomSources] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_SOURCES_KEY);
      if (stored) return JSON.parse(stored);
    } catch {
      // fallback
    }
    return [];
  });

  const [customVenues, setCustomVenues] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_VENUES_KEY);
      if (stored) return JSON.parse(stored);
    } catch {
      // fallback
    }
    return [];
  });

  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingCloseLead, setPendingCloseLead] = useState<PendingCloseLead | null>(null);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((type: 'success' | 'info' | 'warning' | 'error', title: string, message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    setToasts((prev) => [...prev.slice(-4), { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Set up Real-time Firestore sync with multi-device resilience
  useEffect(() => {
    const leadsCol = collection(db, 'leads');

    const unsubscribeLeads = onSnapshot(
      leadsCol,
      async (snapshot) => {
        setIsCloudConnected(true);

        if (snapshot.empty && !snapshot.metadata.hasPendingWrites) {
          // Check if this device has local leads created offline or prior to sync
          const localStr = localStorage.getItem(LOCAL_STORAGE_LEADS_KEY);
          if (localStr) {
            try {
              const localParsed: Lead[] = JSON.parse(localStr);
              const validLocal = localParsed.filter(
                (l) => !l.id?.startsWith('sample-lead-') && l.name && l.stage
              );
              if (validLocal.length > 0) {
                // Upload local leads to Cloud Firestore so phone and all devices receive them!
                const batch = writeBatch(db);
                validLocal.forEach((l) => {
                  batch.set(doc(db, 'leads', l.id), l);
                });
                await batch.commit();
                return;
              }
            } catch (migrationErr) {
              console.warn('Local leads sync check:', migrationErr);
            }
          }
          setLeads([]);
          localStorage.setItem(LOCAL_STORAGE_LEADS_KEY, JSON.stringify([]));
          return;
        }

        const remoteLeads: Lead[] = [];
        const sampleIdsToDelete: string[] = [];

        snapshot.forEach((docSnap) => {
          const lead = docSnap.data() as Lead;
          const isSample =
            docSnap.id.startsWith('sample-lead-') ||
            lead.id?.startsWith('sample-lead-') ||
            lead.name === 'Sophia Martinez' ||
            lead.name === 'Alexander Wright';

          if (isSample) {
            sampleIdsToDelete.push(docSnap.id);
          } else {
            remoteLeads.push(lead);
          }
        });

        // Automatically delete any discovered sample leads from Firestore
        if (sampleIdsToDelete.length > 0) {
          try {
            const batch = writeBatch(db);
            sampleIdsToDelete.forEach((sId) => {
              batch.delete(doc(db, 'leads', sId));
            });
            await batch.commit();
          } catch (cleanErr) {
            console.warn('Sample leads deletion notice:', cleanErr);
          }
        }

        // Sort by actionDueDate ascending
        remoteLeads.sort((a, b) => a.actionDueDate.localeCompare(b.actionDueDate));
        setLeads(remoteLeads);
        localStorage.setItem(LOCAL_STORAGE_LEADS_KEY, JSON.stringify(remoteLeads));
      },
      (error) => {
        setIsCloudConnected(false);
        console.warn('Firestore real-time sync notice (using local offline storage):', error);
      }
    );

    // Sync settings (custom venues and sources)
    const settingsDoc = doc(db, 'userSettings', 'global');
    const unsubscribeSettings = onSnapshot(
      settingsDoc,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (Array.isArray(data.customSources)) {
            setCustomSources(data.customSources);
            localStorage.setItem(LOCAL_STORAGE_SOURCES_KEY, JSON.stringify(data.customSources));
          }
          if (Array.isArray(data.customVenues)) {
            setCustomVenues(data.customVenues);
            localStorage.setItem(LOCAL_STORAGE_VENUES_KEY, JSON.stringify(data.customVenues));
          }
        }
      },
      (error) => {
        console.warn('Settings sync notice:', error);
      }
    );

    return () => {
      unsubscribeLeads();
      unsubscribeSettings();
    };
  }, []);

  // Combined sources & venues
  const allSources = useMemo(() => {
    return Array.from(new Set([...DEFAULT_SOURCES, ...customSources]));
  }, [customSources]);

  const allVenues = useMemo(() => {
    return Array.from(new Set([...DEFAULT_VENUES, ...customVenues]));
  }, [customVenues]);

  // Add Lead: defaults to 'Inquired' (1st follow-up scheduled 3 days later)
  const addLead = async (leadData: Omit<Lead, 'id' | 'createdAt' | 'updatedAt' | 'ownerId'>): Promise<string> => {
    const leadId = `lead-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    const nowIso = new Date().toISOString();
    const today = getTodayDateString();

    const initialStage: PipelineStage = leadData.stage || 'Inquired';
    const isInquiryStage = initialStage === 'Inquired' || initialStage === 'Completed';

    const initialOutreachStep = isInquiryStage ? (leadData.outreachStep || 1) : leadData.outreachStep;
    const defaultInquiryDue =
      initialOutreachStep === 2 || initialOutreachStep === 3
        ? offsetDateString(today, 2)
        : initialOutreachStep === 4
        ? today
        : offsetDateString(today, 3);
    const defaultInquiryNote =
      initialOutreachStep === 2
        ? '2nd Follow-up: Offer Trial Session'
        : initialOutreachStep === 3
        ? '3rd Follow-up: Send third trial offer'
        : initialOutreachStep === 4
        ? "3rd follow-up executed. Awaiting manual update to 'Redundant' stage."
        : '1st Follow-up Reminder: Initial check-in';

    const initialDueDate = leadData.actionDueDate || (isInquiryStage ? defaultInquiryDue : today);
    const initialNote = leadData.nextActionNote || (isInquiryStage ? defaultInquiryNote : 'Initial inquiry received');

    const newLead: Lead = {
      ...leadData,
      stage: initialStage,
      actionDueDate: initialDueDate,
      nextActionNote: initialNote,
      outreachStep: initialOutreachStep,
      id: leadId,
      ownerId: 'shared-user',
      createdAt: nowIso,
      updatedAt: nowIso,
      isCompletedToday: false,
    };

    if (initialStage === 'Converted') {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10b981', '#0ea5e9', '#38bdf8', '#fbbf24', '#34d399'],
      });
    }

    // Optimistic update
    const updated = [newLead, ...leads];
    setLeads(updated);
    localStorage.setItem(LOCAL_STORAGE_LEADS_KEY, JSON.stringify(updated));
    showToast('success', 'Lead Created', `Added "${newLead.name}" in ${initialStage}.`);

    // Persist to Cloud Firestore
    try {
      await setDoc(doc(db, 'leads', leadId), cleanLeadData(newLead));
    } catch (err) {
      console.warn('Cloud sync error, saved locally:', err);
    }

    return leadId;
  };

  // Update Lead
  const updateLead = async (id: string, updates: Partial<Lead>) => {
    const current = leads.find((l) => l.id === id);
    if (!current) return;

    const updatedLead: Lead = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.stage === 'Converted' && current.stage !== 'Converted') {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10b981', '#3b82f6', '#6366f1', '#fbbf24', '#34d399'],
      });
      showToast('success', 'Deal Converted Won! 🏆', `${current.name} marked as Won!`);
    }

    const newLeads = leads.map((l) => (l.id === id ? updatedLead : l));
    setLeads(newLeads);
    localStorage.setItem(LOCAL_STORAGE_LEADS_KEY, JSON.stringify(newLeads));

    try {
      await setDoc(doc(db, 'leads', id), cleanLeadData(updatedLead));
    } catch (err) {
      console.warn('Cloud sync error, saved locally:', err);
    }
  };

  // Change Stage with automated workflow rule calculation
  const changeStage = async (
    id: string,
    newStage: PipelineStage,
    extraUpdates?: Partial<Lead>,
    options?: { skipClosePrompt?: boolean }
  ) => {
    const current = leads.find((l) => l.id === id);
    if (!current) return;

    // Intercept moves to Converted / Redundant so user can confirm/add Source & Venue
    if (
      (newStage === 'Converted' || newStage === 'Redundant') &&
      newStage !== current.stage &&
      !options?.skipClosePrompt
    ) {
      setPendingCloseLead({ lead: current, targetStage: newStage });
      return;
    }

    const today = getTodayDateString();
    const isInquiryTarget = newStage === 'Inquired' || newStage === 'Completed';
    let autoUpdates: Partial<Lead> = {
      outreachStep: isInquiryTarget ? (extraUpdates?.outreachStep ?? current.outreachStep ?? 1) : undefined,
    };

    // If actionDueDate not manually overridden and stage or inquiry sub-step is changing
    const stepChanged = isInquiryTarget && extraUpdates?.outreachStep && extraUpdates.outreachStep !== current.outreachStep;
    if (!extraUpdates?.actionDueDate && (newStage !== current.stage || stepChanged) && newStage !== 'Call on Custom Date') {
      const rule = calculateTargetStageDeadline(newStage);
      autoUpdates = {
        ...autoUpdates,
        actionDueDate: rule.dueDateStr,
        nextActionNote: extraUpdates?.nextActionNote || rule.note,
        isCompletedToday: false,
      };
    }

    if ((newStage === 'Converted' || newStage === 'Redundant') && newStage !== current.stage) {
      autoUpdates = {
        ...autoUpdates,
        completedAt: new Date().toISOString(),
        lastCompletedDate: today,
        lastCompletedAction:
          newStage === 'Converted' ? 'Converted lead (Won)' : 'Moved to Redundant',
        isCompletedToday: true,
      };
    }

    await updateLead(id, { stage: newStage, ...autoUpdates, ...extraUpdates });
    showToast('info', 'Stage Updated', `Moved ${current.name} to "${newStage}".`);
  };

  const confirmPendingClose = async (details?: {
    leadSource?: string;
    venue?: string;
    nextActionNote?: string;
  }) => {
    if (!pendingCloseLead) return;
    const { lead, targetStage } = pendingCloseLead;
    const extraUpdates: Partial<Lead> = {};
    if (details?.leadSource !== undefined) extraUpdates.leadSource = details.leadSource;
    if (details?.venue !== undefined) extraUpdates.venue = details.venue;
    if (details?.nextActionNote && details.nextActionNote.trim()) {
      extraUpdates.nextActionNote = details.nextActionNote.trim();
    }
    setPendingCloseLead(null);
    await changeStage(lead.id, targetStage, extraUpdates, { skipClosePrompt: true });
  };

  const cancelPendingClose = () => {
    setPendingCloseLead(null);
  };

  // 1-Click Advance to Next Stage according to enforced progression
  const advanceToNextStage = async (id: string) => {
    const current = leads.find((l) => l.id === id);
    if (!current) return;

    if (current.stage === 'Second Follow-up' || current.stage === 'Fourth Follow-up' || current.stage === 'Sixth Follow-up') {
      // Manual push to Redundant
      await changeStage(id, 'Redundant');
      return;
    }

    const progression = STAGE_PROGRESSION[current.stage];
    if (!progression?.nextStage) {
      showToast('warning', 'Pipeline Completed', `"${current.stage}" has no subsequent progression stage.`);
      return;
    }

    const today = getTodayDateString();
    const nextStage = progression.nextStage;
    const rule = calculateTargetStageDeadline(nextStage);
    await updateLead(id, {
      stage: nextStage,
      outreachStep: nextStage === 'Inquired' || nextStage === 'Completed' ? 1 : undefined,
      actionDueDate: rule.dueDateStr,
      nextActionNote: rule.note,
      isCompletedToday: false,
      completedAt: new Date().toISOString(),
      lastCompletedDate: today,
      lastCompletedAction: `Completed ${current.stage} ➔ ${nextStage} (${rule.label})`,
    });

    showToast(
      'success',
      `Advanced to ${nextStage}`,
      `Follow-up deadline scheduled: ${rule.label} (${rule.dueDateStr})`
    );
  };

  // Delete Lead
  const deleteLead = async (id: string) => {
    const target = leads.find((l) => l.id === id);
    const updated = leads.filter((l) => l.id !== id);
    setLeads(updated);
    localStorage.setItem(LOCAL_STORAGE_LEADS_KEY, JSON.stringify(updated));
    showToast('info', 'Lead Deleted', `Removed ${target?.name || 'lead'}.`);

    try {
      await deleteDoc(doc(db, 'leads', id));
    } catch (err) {
      console.warn('Cloud delete error, deleted locally:', err);
    }
  };

  // Clear All Leads
  const clearAllLeads = async () => {
    setLeads([]);
    localStorage.setItem(LOCAL_STORAGE_LEADS_KEY, JSON.stringify([]));
    try {
      const snapshot = await getDocs(collection(db, 'leads'));
      if (!snapshot.empty) {
        const batch = writeBatch(db);
        snapshot.forEach((docSnap) => {
          batch.delete(docSnap.ref);
        });
        await batch.commit();
      }
      showToast('info', 'Leads Cleared', 'All leads have been removed.');
    } catch (err) {
      console.warn('Error clearing leads:', err);
    }
  };

  // Mark Action Done with multi-track automated workflow progression:
  // - Inquired / Completed: Follow-up 1 (+3d) -> Follow-up 2 (+2d) -> Follow-up 3 (+2d) -> Due Today awaiting manual Redundant
  // - 1st Trial: Trial -> 1st follow-up (+1d) -> 2nd follow-up (+2d) -> wait 2d -> manual push to Redundant
  // - 2nd Trial: 2nd Trial -> 3rd follow-up (+1d) -> 4th follow-up (+1d) -> wait 2d -> manual push to Redundant
  // - Call on Custom Date: Scheduled call -> Follow-up 1 (+3d) -> Follow-up 2 (+2d) -> wait 2d -> manual push to Redundant
  const markActionDone = async (id: string) => {
    const target = leads.find((l) => l.id === id);
    if (!target) return;

    const today = getTodayDateString();
    const nowIso = new Date().toISOString();

    // Track 0: Inquired (and legacy Completed) 3-step follow-up sequence (+3d, +2d, +2d)
    if (target.stage === 'Inquired' || target.stage === 'Completed') {
      const currentStep = target.outreachStep ?? 1;
      if (currentStep === 1) {
        const nextDue = offsetDateString(today, 2);
        await updateLead(id, {
          stage: 'Inquired',
          outreachStep: 2,
          actionDueDate: nextDue,
          nextActionNote: '2nd Follow-up: Offer Trial Session',
          isCompletedToday: false,
          completedAt: nowIso,
          lastCompletedDate: today,
          lastCompletedAction: 'Inquiry Follow-up 1/3 Done ➔ Follow-up 2 (+2d)',
        });
        showToast('success', '1st Follow-up Done', '2-day delay triggered before 2nd follow-up (Trial Session Offer).');
        return;
      }

      if (currentStep === 2) {
        const nextDue = offsetDateString(today, 2);
        await updateLead(id, {
          stage: 'Inquired',
          outreachStep: 3,
          actionDueDate: nextDue,
          nextActionNote: '3rd Follow-up: Send third trial offer',
          isCompletedToday: false,
          completedAt: nowIso,
          lastCompletedDate: today,
          lastCompletedAction: 'Inquiry Follow-up 2/3 Done ➔ Follow-up 3 (+2d)',
        });
        showToast('success', '2nd Follow-up Done', '2-day delay initiated before 3rd follow-up (trial offer).');
        return;
      }

      if (currentStep === 3) {
        await updateLead(id, {
          stage: 'Inquired',
          outreachStep: 4,
          actionDueDate: today,
          isCompletedToday: false,
          nextActionNote: "3rd follow-up executed. Awaiting manual update to 'Redundant' stage.",
          completedAt: nowIso,
          lastCompletedDate: today,
          lastCompletedAction: 'Inquiry Follow-up 3/3 Executed (Awaiting Redundant)',
        });
        showToast('info', '3rd Follow-up Executed', "Logged in Completed for today. Ready for manual update to Redundant.");
        return;
      }
    }

    // Track 1: 1st Trial Flow
    if (target.stage === 'Trial') {
      const nextDue = offsetDateString(today, 1);
      await updateLead(id, {
        stage: 'First Follow-up',
        outreachStep: undefined,
        actionDueDate: nextDue,
        nextActionNote: '1st Follow-up after trial (1 day window)',
        isCompletedToday: false,
        completedAt: nowIso,
        lastCompletedDate: today,
        lastCompletedAction: '1st Trial Completed ➔ 1st Follow-up (+1d)',
      });
      showToast('success', 'Trial Completed', 'Advanced to 1st Follow-up (scheduled in 1 day).');
      return;
    }

    if (target.stage === 'First Follow-up') {
      const nextDue = offsetDateString(today, 2);
      await updateLead(id, {
        stage: 'Second Follow-up',
        actionDueDate: nextDue,
        nextActionNote: '2nd Follow-up: Address questions & discuss package terms (2 days window)',
        isCompletedToday: false,
        completedAt: nowIso,
        lastCompletedDate: today,
        lastCompletedAction: 'Trial 1st Follow-up Done ➔ 2nd Follow-up (+2d)',
      });
      showToast('success', '1st Follow-up Done', 'No response: Advanced to 2nd Follow-up (in 2 days).');
      return;
    }

    if (target.stage === 'Second Follow-up') {
      const nextDue = offsetDateString(today, 2);
      await updateLead(id, {
        actionDueDate: nextDue,
        nextActionNote: '2nd follow-up done. No response after 2 days -> manually push to Redundant.',
        isCompletedToday: false,
        completedAt: nowIso,
        lastCompletedDate: today,
        lastCompletedAction: 'Trial 2nd Follow-up Done (+2d wait before Redundant)',
      });
      showToast('info', '2nd Follow-up Done', 'Scheduled 2-day window before manual push to Redundant.');
      return;
    }

    // Track 2: 2nd Trial Flow
    if (target.stage === 'Second Trial') {
      const nextDue = offsetDateString(today, 1);
      await updateLead(id, {
        stage: 'Third Follow-up',
        outreachStep: undefined,
        actionDueDate: nextDue,
        nextActionNote: '3rd Follow-up after 2nd trial (1 day window)',
        isCompletedToday: false,
        completedAt: nowIso,
        lastCompletedDate: today,
        lastCompletedAction: '2nd Trial Completed ➔ 3rd Follow-up (+1d)',
      });
      showToast('success', '2nd Trial Completed', 'Advanced to 3rd Follow-up (scheduled in 1 day).');
      return;
    }

    if (target.stage === 'Third Follow-up') {
      const nextDue = offsetDateString(today, 1);
      await updateLead(id, {
        stage: 'Fourth Follow-up',
        actionDueDate: nextDue,
        nextActionNote: '4th Follow-up: Follow up on package offer (1 day window)',
        isCompletedToday: false,
        completedAt: nowIso,
        lastCompletedDate: today,
        lastCompletedAction: '2nd Trial 3rd Follow-up Done ➔ 4th Follow-up (+1d)',
      });
      showToast('success', '3rd Follow-up Done', 'No response: Advanced to 4th Follow-up (in 1 day).');
      return;
    }

    if (target.stage === 'Fourth Follow-up') {
      const nextDue = offsetDateString(today, 2);
      await updateLead(id, {
        actionDueDate: nextDue,
        nextActionNote: '4th follow-up done. No response after 2 days -> manually push to Redundant.',
        isCompletedToday: false,
        completedAt: nowIso,
        lastCompletedDate: today,
        lastCompletedAction: '2nd Trial 4th Follow-up Done (+2d wait before Redundant)',
      });
      showToast('info', '4th Follow-up Done', 'Scheduled 2-day window before manual push to Redundant.');
      return;
    }

    // Track 3: Call on Custom Date Flow (+3d -> +2d -> +2d wait -> manual Redundant)
    if (target.stage === 'Call on Custom Date') {
      const nextDue = offsetDateString(today, 3);
      await updateLead(id, {
        stage: 'Fifth Follow-up',
        outreachStep: undefined,
        actionDueDate: nextDue,
        nextActionNote: 'Custom Call Follow-up 1 (3 days window)',
        isCompletedToday: false,
        completedAt: nowIso,
        lastCompletedDate: today,
        lastCompletedAction: 'Scheduled Call Done ➔ Follow-up 1 (+3d)',
      });
      showToast('info', 'Scheduled Call Done', 'No response: Scheduled Follow-up 1 (in 3 days).');
      return;
    }

    if (target.stage === 'Fifth Follow-up') {
      const nextDue = offsetDateString(today, 2);
      await updateLead(id, {
        stage: 'Sixth Follow-up',
        actionDueDate: nextDue,
        nextActionNote: 'Custom Call Follow-up 2 (2 days window)',
        isCompletedToday: false,
        completedAt: nowIso,
        lastCompletedDate: today,
        lastCompletedAction: 'Custom Call Follow-up 1 Done ➔ Follow-up 2 (+2d)',
      });
      showToast('success', 'Follow-up 1 Done', 'No response: Scheduled Follow-up 2 (in 2 days).');
      return;
    }

    if (target.stage === 'Sixth Follow-up') {
      const nextDue = offsetDateString(today, 2);
      await updateLead(id, {
        actionDueDate: nextDue,
        nextActionNote: 'Custom Call Follow-up 2 done. Wait 2 days -> manually push to Redundant.',
        isCompletedToday: false,
        completedAt: nowIso,
        lastCompletedDate: today,
        lastCompletedAction: 'Custom Call Follow-up 2 Done (+2d wait before Redundant)',
      });
      showToast('info', 'Follow-up 2 Done', 'Scheduled 2-day window before manual push to Redundant.');
      return;
    }

    // Default toggle for other leads
    const wasCompletedToday = isLeadCompletedOnDate(target, today);
    const isNowDone = !wasCompletedToday;
    await updateLead(id, {
      isCompletedToday: isNowDone,
      completedAt: isNowDone ? nowIso : undefined,
      lastCompletedDate: isNowDone ? today : undefined,
      lastCompletedAction: isNowDone ? `Action completed (${target.stage})` : undefined,
    });
    if (isNowDone) {
      showToast('success', 'Task Completed', `Follow-up action for ${target.name} marked done!`);
    }
  };

  // Reschedule due date
  const rescheduleLead = async (id: string, daysOffset: number) => {
    const target = leads.find((l) => l.id === id);
    if (!target) return;
    const baseDate = target.actionDueDate || getTodayDateString();
    const newDueDate = offsetDateString(baseDate, daysOffset);
    await updateLead(id, {
      actionDueDate: newDueDate,
      isCompletedToday: false,
    });
    showToast('info', 'Rescheduled', `Moved deadline for ${target.name} by +${daysOffset} ${daysOffset === 1 ? 'day' : 'days'}.`);
  };

  // Add Custom Source
  const addCustomSource = async (source: string) => {
    const cleanSource = source.trim();
    if (!cleanSource || allSources.includes(cleanSource)) return;
    const updated = [...customSources, cleanSource];
    setCustomSources(updated);
    localStorage.setItem(LOCAL_STORAGE_SOURCES_KEY, JSON.stringify(updated));
    showToast('success', 'Source Added', `Registered custom source "${cleanSource}".`);

    try {
      await setDoc(doc(db, 'userSettings', 'global'), { customSources: updated }, { merge: true });
    } catch (err) {
      console.warn('Settings cloud sync notice:', err);
    }
  };

  // Add Custom Venue
  const addCustomVenue = async (venue: string) => {
    const cleanVenue = venue.trim();
    if (!cleanVenue || allVenues.includes(cleanVenue)) return;
    const updated = [...customVenues, cleanVenue];
    setCustomVenues(updated);
    localStorage.setItem(LOCAL_STORAGE_VENUES_KEY, JSON.stringify(updated));
    showToast('success', 'Venue Added', `Registered custom venue "${cleanVenue}".`);

    try {
      await setDoc(doc(db, 'userSettings', 'global'), { customVenues: updated }, { merge: true });
    } catch (err) {
      console.warn('Settings cloud sync notice:', err);
    }
  };

  // Manual trigger to force-sync and fetch latest leads directly from Firestore
  const syncNow = useCallback(async () => {
    try {
      const leadsCol = collection(db, 'leads');
      const snapshot = await getDocs(leadsCol);
      const remoteLeads: Lead[] = [];
      snapshot.forEach((docSnap) => {
        const lead = docSnap.data() as Lead;
        if (!docSnap.id.startsWith('sample-lead-') && lead.name && lead.stage) {
          remoteLeads.push(lead);
        }
      });
      remoteLeads.sort((a, b) => a.actionDueDate.localeCompare(b.actionDueDate));
      setLeads(remoteLeads);
      localStorage.setItem(LOCAL_STORAGE_LEADS_KEY, JSON.stringify(remoteLeads));
      setIsCloudConnected(true);
      showToast('success', 'Real-Time Sync Refreshed', `${remoteLeads.length} leads loaded directly from Cloud Firestore.`);
    } catch (err) {
      console.error('Manual sync error:', err);
      showToast('error', 'Sync Failed', 'Could not refresh from cloud database.');
    }
  }, [showToast]);

  // Computed KPI Metrics (for Today)
  const kpiStats = useMemo(() => {
    const todayStr = getTodayDateString();
    const totalLeads = leads.length;
    let convertedWon = 0;
    let inPipeline = 0;
    let dueTodayCount = 0;
    let overdueCount = 0;
    let upcomingCount = 0;
    let completedTodayCount = 0;

    leads.forEach((lead) => {
      const isTerminal = lead.stage === 'Converted' || lead.stage === 'Redundant';
      if (lead.stage === 'Converted') {
        convertedWon++;
      } else if (!isTerminal) {
        inPipeline++;
      }

      const completedToday = isLeadCompletedOnDate(lead, todayStr);
      if (completedToday) {
        completedTodayCount++;
      }

      if (!isTerminal) {
        const urgency = getUrgencyStatus(lead.actionDueDate);
        if (urgency === 'today' && !completedToday) {
          dueTodayCount++;
        } else if (urgency === 'overdue' && !completedToday) {
          overdueCount++;
        } else if (urgency === 'upcoming') {
          upcomingCount++;
        }
      }
    });

    const conversionRate = totalLeads > 0 ? Math.round((convertedWon / totalLeads) * 100) : 0;
    const dueTodayOrOverdueCount = dueTodayCount + overdueCount;

    return {
      totalLeads,
      inPipeline,
      convertedWon,
      conversionRate,
      dueTodayOrOverdueCount,
      dueTodayCount,
      overdueCount,
      upcomingCount,
      completedTodayCount,
    };
  }, [leads]);

  return (
    <LeadContext.Provider
      value={{
        leads,
        isCloudConnected,
        customSources,
        customVenues,
        allSources,
        allVenues,
        toasts,
        removeToast,
        showToast,
        addLead,
        updateLead,
        deleteLead,
        clearAllLeads,
        markActionDone,
        rescheduleLead,
        changeStage,
        advanceToNextStage,
        pendingCloseLead,
        confirmPendingClose,
        cancelPendingClose,
        addCustomSource,
        addCustomVenue,
        syncNow,
        kpiStats,
      }}
    >
      {children}
    </LeadContext.Provider>
  );
};

export const useLeadContext = () => {
  const context = useContext(LeadContext);
  if (!context) {
    throw new Error('useLeadContext must be used within a LeadProvider');
  }
  return context;
};
