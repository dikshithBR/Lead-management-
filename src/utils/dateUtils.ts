import { UrgencyStatus, PipelineStage } from '../types/lead';

export interface StageProgressionRule {
  targetStage: PipelineStage;
  intervalText: string;
  defaultAction: string;
}

/**
 * Strict sales workflow progression rules:
 * - Inquired: Follow-up 1 (+3d) -> Follow-up 2 (+2d) -> Follow-up 3 (+2d) -> manual Redundant
 * - 1st Trial: Trial -> 1st Follow-up (+1d) -> 2nd Follow-up (+2d) -> +2d wait -> manual Redundant
 * - 2nd Trial: 2nd Trial -> 3rd Follow-up (+1d) -> 4th Follow-up (+1d) -> +2d wait -> manual Redundant
 * - Call on Custom Date: Scheduled call -> Follow-up 1 (+3d) -> Follow-up 2 (+2d) -> +2d wait -> manual Redundant
 */
export const STAGE_PROGRESSION: Record<
  PipelineStage,
  { nextStage: PipelineStage | null; intervalText: string; defaultAction: string }
> = {
  'Completed': {
    nextStage: null,
    intervalText: '3 Days',
    defaultAction: '1st Follow-up Reminder: Initial check-in',
  },
  'Inquired': {
    nextStage: 'Trial',
    intervalText: '1 Day',
    defaultAction: '1st Follow-up Reminder: Initial check-in',
  },
  'Trial': {
    nextStage: 'First Follow-up',
    intervalText: '1 Day',
    defaultAction: '1st follow-up call after trial (1 day window)',
  },
  'First Follow-up': {
    nextStage: 'Second Follow-up',
    intervalText: '2 Days',
    defaultAction: '2nd follow-up to address questions & discuss package terms (2 days window)',
  },
  'Second Follow-up': {
    nextStage: 'Redundant',
    intervalText: '2 Days',
    defaultAction: '2nd follow-up done. No response after 2 days -> manually push to Redundant',
  },
  'Second Trial': {
    nextStage: 'Third Follow-up',
    intervalText: '1 Day',
    defaultAction: '3rd follow-up call after 2nd trial to review session (1 day)',
  },
  'Third Follow-up': {
    nextStage: 'Fourth Follow-up',
    intervalText: '1 Day',
    defaultAction: '4th follow-up call on package offer (1 day)',
  },
  'Fourth Follow-up': {
    nextStage: 'Redundant',
    intervalText: '2 Days',
    defaultAction: '4th follow-up done. No response after 2 days -> manually push to Redundant',
  },
  'Call on Custom Date': {
    nextStage: 'Fifth Follow-up',
    intervalText: '3 Days',
    defaultAction: 'Scheduled call date reminder. If no response, advance to Follow-up 1 (3 days)',
  },
  'Fifth Follow-up': {
    nextStage: 'Sixth Follow-up',
    intervalText: '2 Days',
    defaultAction: 'Custom call Follow-up 1 (3 days) -> Follow-up 2 (2 days)',
  },
  'Sixth Follow-up': {
    nextStage: 'Redundant',
    intervalText: '2 Days',
    defaultAction: 'Custom call Follow-up 2 done. Wait 2 days -> manually push to Redundant',
  },
  'Converted': {
    nextStage: null,
    intervalText: 'Won',
    defaultAction: 'Client won & successfully onboarded',
  },
  'Redundant': {
    nextStage: null,
    intervalText: 'Closed',
    defaultAction: 'Lead closed or unresponsive',
  },
};

/**
 * Calculates deadline for a target pipeline stage based on strict workflow rules:
 * - Completed / Inquired: 3 days (initial follow-up reminder)
 * - Trial: 1 day
 * - First Follow-up: 1 day window after 1st trial
 * - Second Follow-up: 2 days window if no response
 * - Second Trial: 2 days
 * - Third Follow-up: 1 day window after 2nd trial
 * - Fourth Follow-up: 1 day window after 3rd follow-up
 * - Fifth Follow-up (Call Follow-up 1): 3 days window after scheduled custom call
 * - Sixth Follow-up (Call Follow-up 2): 2 days window after Follow-up 1
 */
export function calculateTargetStageDeadline(
  targetStage: PipelineStage,
  referenceDate: Date = new Date()
): { dueDateStr: string; note: string; label: string } {
  const todayStr = getTodayDateString(referenceDate);

  switch (targetStage) {
    case 'Completed':
      return {
        dueDateStr: offsetDateString(todayStr, 3),
        note: '1st Follow-up Reminder: Initial check-in',
        label: '3 Days',
      };

    case 'Inquired':
      return {
        dueDateStr: offsetDateString(todayStr, 3),
        note: '1st Follow-up Reminder: Initial check-in',
        label: '3 Days',
      };

    case 'Trial':
      return {
        dueDateStr: offsetDateString(todayStr, 1),
        note: 'Trial scheduled / follow-up within 1 day',
        label: '1 Day',
      };

    case 'First Follow-up':
      return {
        dueDateStr: offsetDateString(todayStr, 1),
        note: '1st Follow-up after trial (1 day window)',
        label: '1 Day',
      };

    case 'Second Follow-up':
      return {
        dueDateStr: offsetDateString(todayStr, 2),
        note: '2nd Follow-up if no response (2 days window)',
        label: '2 Days',
      };

    case 'Second Trial':
      return {
        dueDateStr: offsetDateString(todayStr, 2),
        note: '2nd trial session scheduled in 2 days',
        label: '2 Days',
      };

    case 'Third Follow-up':
      return {
        dueDateStr: offsetDateString(todayStr, 1),
        note: '3rd Follow-up after 2nd trial (1 day window)',
        label: '1 Day',
      };

    case 'Fourth Follow-up':
      return {
        dueDateStr: offsetDateString(todayStr, 1),
        note: '4th Follow-up (1 day window)',
        label: '1 Day',
      };

    case 'Fifth Follow-up':
      return {
        dueDateStr: offsetDateString(todayStr, 3),
        note: 'Custom Call Follow-up 1 (3 days window)',
        label: '3 Days',
      };

    case 'Sixth Follow-up':
      return {
        dueDateStr: offsetDateString(todayStr, 2),
        note: 'Custom Call Follow-up 2 (2 days window)',
        label: '2 Days',
      };

    case 'Call on Custom Date':
      return {
        dueDateStr: offsetDateString(todayStr, 1),
        note: 'Client requested scheduled call-back',
        label: 'Custom Date',
      };

    case 'Converted':
      return {
        dueDateStr: todayStr,
        note: 'Deal won and confirmed',
        label: 'Won',
      };

    case 'Redundant':
      return {
        dueDateStr: todayStr,
        note: 'Closed without conversion',
        label: 'Closed',
      };
  }
}

/**
 * Returns today's date formatted as YYYY-MM-DD in local time
 */
export function getTodayDateString(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a local Date object at midnight
 */
export function parseDateString(dateStr: string): Date {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date();
  }
  const parts = dateStr.split('-');
  return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
}

/**
 * Extracts local YYYY-MM-DD date string from an ISO timestamp or YYYY-MM-DD string
 */
export function getLocalDateStringFromIso(isoOrDate?: string): string | null {
  if (!isoOrDate) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) {
    return isoOrDate;
  }
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return getTodayDateString(parsed);
}

/**
 * Checks whether a lead had an action completed on a specific YYYY-MM-DD date
 */
export function isLeadCompletedOnDate(
  lead: {
    lastCompletedDate?: string;
    completedAt?: string;
    isCompletedToday?: boolean;
    updatedAt?: string;
  },
  targetDateStr: string
): boolean {
  if (lead.lastCompletedDate) {
    return lead.lastCompletedDate === targetDateStr;
  }
  if (lead.completedAt) {
    const completedLocal = getLocalDateStringFromIso(lead.completedAt);
    if (completedLocal) {
      return completedLocal === targetDateStr;
    }
  }
  if (lead.isCompletedToday && lead.updatedAt) {
    return getLocalDateStringFromIso(lead.updatedAt) === targetDateStr;
  }
  return false;
}

/**
 * Formats a YYYY-MM-DD string as a readable day label (e.g. "Tue, Nov 17, 2026")
 */
export function formatReadableDate(dateStr: string): string {
  const d = parseDateString(dateStr);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Add or subtract days from a YYYY-MM-DD string or reference date
 */
export function offsetDateString(baseDateStr: string, daysOffset: number): string {
  const parts = baseDateStr.split('-');
  const base = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  base.setDate(base.getDate() + daysOffset);
  return getTodayDateString(base);
}

/**
 * Calculates whether a due date is overdue, today, or upcoming relative to referenceDate
 */
export function getUrgencyStatus(dueDateStr: string, referenceDate: Date = new Date()): UrgencyStatus {
  if (!dueDateStr) return 'upcoming';
  const todayStr = getTodayDateString(referenceDate);

  if (dueDateStr < todayStr) {
    return 'overdue';
  } else if (dueDateStr === todayStr) {
    return 'today';
  } else {
    return 'upcoming';
  }
}

/**
 * Human readable label for deadline relative to referenceDate
 */
export function formatDueDateLabel(dueDateStr: string, referenceDate: Date = new Date()): {
  text: string;
  subtext: string;
  status: UrgencyStatus;
} {
  if (!dueDateStr) {
    return { text: 'No Date', subtext: '', status: 'upcoming' };
  }

  const status = getUrgencyStatus(dueDateStr, referenceDate);
  const refStr = getTodayDateString(referenceDate);
  const actualTodayStr = getTodayDateString(new Date());
  const isViewingActualToday = refStr === actualTodayStr;

  const due = parseDateString(dueDateStr);
  const ref = parseDateString(refStr);

  const diffTime = due.getTime() - ref.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const formattedDate = `${monthNames[due.getMonth()]} ${due.getDate()}, ${due.getFullYear()}`;
  const shortDate = `${monthNames[due.getMonth()]} ${due.getDate()}`;

  if (diffDays === 0) {
    return {
      text: isViewingActualToday ? 'Due Today' : `Due ${shortDate}`,
      subtext: formattedDate,
      status: 'today',
    };
  } else if (diffDays === 1) {
    return {
      text: isViewingActualToday ? 'Tomorrow' : 'Next Day (+1d)',
      subtext: formattedDate,
      status: 'upcoming',
    };
  } else if (diffDays > 1) {
    return { text: `In ${diffDays} days`, subtext: formattedDate, status: 'upcoming' };
  } else if (diffDays === -1) {
    return { text: '1 day overdue', subtext: formattedDate, status: 'overdue' };
  } else {
    return { text: `${Math.abs(diffDays)} days overdue`, subtext: formattedDate, status: 'overdue' };
  }
}

export type WhatsAppType = 'business' | 'standard';

/**
 * Normalizes phone numbers for WhatsApp:
 * - Strips non-digits
 * - If 11 digits starting with 0 (e.g. 09876543210), converts to 919876543210
 * - If 10 digits (standard Indian mobile without country code), prepends 91
 * - Preserves standard international numbers with existing country codes (e.g. 919876543210, 15551234567)
 */
export function normalizePhoneNumber(phoneNumber: string): string {
  if (!phoneNumber) return '';
  let cleaned = phoneNumber.replace(/\D/g, '');
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    cleaned = '91' + cleaned.slice(1);
  } else if (cleaned.length === 10) {
    cleaned = '91' + cleaned;
  }
  return cleaned;
}

/**
 * Detects Android devices reliably, including when "Desktop site" mode is enabled
 * in Android Chrome/Edge/Brave (where UA reports X11; Linux x86_64 but touch/userAgentData indicates Android).
 */
export function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return true;

  const uaDataPlatform = (navigator as Navigator & { userAgentData?: { platform?: string } })
    .userAgentData?.platform;
  if (uaDataPlatform && /Android/i.test(uaDataPlatform)) return true;

  // Android Chrome in "Desktop site" mode reports Linux with multi-touch support
  if (/Linux/i.test(ua) && !/CrOS/i.test(ua) && (navigator.maxTouchPoints || 0) > 0) {
    return true;
  }

  return false;
}

/**
 * Detects iOS / iPadOS devices reliably, including iPadOS & iOS Safari Desktop Mode.
 */
export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return true;

  // iPadOS / iOS Safari with "Request Desktop Website" reports Macintosh with multi-touch
  if (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1) {
    return true;
  }

  return false;
}

/**
 * Returns proper <a> link attributes for WhatsApp Business links.
 * Mobile deep links (Android intent:// and iOS whatsapp-smb://) must NOT use target="_blank".
 */
export function getWhatsAppLinkProps(): { target?: string; rel?: string } {
  if (isAndroidDevice() || isIOSDevice()) {
    // If running inside an iframe on mobile, target _top so the OS intent/scheme is allowed
    try {
      if (typeof window !== 'undefined' && window.self !== window.top) {
        return { target: '_top' };
      }
    } catch {
      return { target: '_top' };
    }
    return {};
  }

  return {
    target: '_blank',
    rel: 'noopener noreferrer',
  };
}

/**
 * Formats a direct WhatsApp Business link (no pre-filled message).
 * - Android: Explicit package-targeted Intent URI for com.whatsapp.w4b (WhatsApp Business)
 * - iOS: whatsapp-smb:// URL scheme for WhatsApp Business (net.whatsapp.WhatsAppSMB)
 * - Desktop: https://api.whatsapp.com/send?phone=...
 */
export function formatWhatsAppUrl(
  phoneNumber: string,
  _clientName?: string,
  _venue?: string,
  _appType: WhatsAppType = 'business'
): string {
  const cleanedDigits = normalizePhoneNumber(phoneNumber);

  if (isAndroidDevice()) {
    // Canonical Android Intent URI strictly targeting WhatsApp Business (com.whatsapp.w4b)
    // No S.browser_fallback_url to api.whatsapp.com so it never falls back to personal WhatsApp
    return `intent://send?phone=${cleanedDigits}#Intent;scheme=whatsapp;package=com.whatsapp.w4b;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
  }

  if (isIOSDevice()) {
    // Official iOS URL scheme for WhatsApp Business (net.whatsapp.WhatsAppSMB)
    return `whatsapp-smb://send?phone=${cleanedDigits}`;
  }

  // Desktop web link
  return `https://api.whatsapp.com/send?phone=${cleanedDigits}`;
}

/**
 * Universal launcher to reliably open WhatsApp Business on Android, iOS, or Web
 */
export function openWhatsApp(
  phoneNumber: string,
  clientName?: string,
  venue?: string,
  appType: WhatsAppType = 'business'
): void {
  if (typeof window === 'undefined') return;

  const url = formatWhatsAppUrl(phoneNumber, clientName, venue, appType);

  if (isAndroidDevice() || isIOSDevice()) {
    window.location.href = url;
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}


