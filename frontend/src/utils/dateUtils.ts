import { format, formatDistanceToNow, parseISO, isValid } from 'date-fns';

/**
 * Format any timestamp into Indian Standard Time (IST / User Timezone)
 * Returns format like: "29 Aug 2026, 05:00 PM"
 */
export function formatIST(
  dateInput: string | Date | null | undefined,
  fallback = 'N/A'
): string {
  if (!dateInput) return fallback;

  try {
    const date = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
    if (!isValid(date)) return fallback;

    return format(date, 'dd MMM yyyy, hh:mm a');
  } catch {
    return fallback;
  }
}

/**
 * Format date-only string e.g. "29 Aug 2026"
 */
export function formatDateIST(
  dateInput: string | Date | null | undefined,
  fallback = 'N/A'
): string {
  if (!dateInput) return fallback;

  try {
    const date = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
    if (!isValid(date)) return fallback;

    return format(date, 'dd MMM yyyy');
  } catch {
    return fallback;
  }
}

/**
 * Format relative time e.g. "5 minutes ago"
 */
export function formatRelativeTime(
  dateInput: string | Date | null | undefined,
  fallback = 'Just now'
): string {
  if (!dateInput) return fallback;

  try {
    const date = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
    if (!isValid(date)) return fallback;

    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return fallback;
  }
}
