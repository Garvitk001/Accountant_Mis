import { formatDistanceToNow, isValid } from 'date-fns';

/**
 * Parses any date/timestamp reliably, ensuring UTC timestamps without timezone indicators
 * are correctly interpreted as UTC.
 */
export function parseSafeDate(dateInput: string | Date | null | undefined): Date | null {
  if (!dateInput) return null;
  if (dateInput instanceof Date) return isValid(dateInput) ? dateInput : null;

  let str = String(dateInput).trim();
  if (!str) return null;

  // If timestamp has no timezone offset (e.g. "2026-08-30T09:42:00" or "2026-08-30 09:42:00"), append 'Z'
  if (str.includes('T')) {
    if (!str.endsWith('Z') && !/[+-]\d{2}(:\d{2})?$/.test(str)) {
      str += 'Z';
    }
  } else if (/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}/.test(str)) {
    str = str.replace(' ', 'T') + 'Z';
  }

  const d = new Date(str);
  return isValid(d) ? d : null;
}

/**
 * Format any timestamp into Indian Standard Time (IST / Asia/Kolkata)
 * Returns format like: "30 Aug 2026, 03:12 PM"
 */
export function formatIST(
  dateInput: string | Date | null | undefined,
  fallback = 'N/A'
): string {
  const date = parseSafeDate(dateInput);
  if (!date) return fallback;

  try {
    return date.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return fallback;
  }
}

/**
 * Format date-only string in IST e.g. "30 Aug 2026"
 */
export function formatDateIST(
  dateInput: string | Date | null | undefined,
  fallback = 'N/A'
): string {
  const date = parseSafeDate(dateInput);
  if (!date) return fallback;

  try {
    return date.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return fallback;
  }
}

/**
 * Format relative time e.g. "Just now", "2 minutes ago"
 */
export function formatRelativeTime(
  dateInput: string | Date | null | undefined,
  fallback = 'Just now'
): string {
  const date = parseSafeDate(dateInput);
  if (!date) return fallback;

  try {
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return fallback;
  }
}
