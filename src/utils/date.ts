/**
 * Date utility helpers.
 * Intentionally kept dependency-free to avoid bundle bloat.
 * For complex formatting, consider adding date-fns or dayjs.
 */

/**
 * Format a date as "DD MMM YYYY" (e.g. "14 May 2026")
 */
export const formatDate = (date: Date | string | number): string => {
  const d = new Date(date);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

/**
 * Format a date as "HH:mm" (24-hour)
 */
export const formatTime = (date: Date | string | number): string => {
  const d = new Date(date);
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
};

/**
 * Format as "14 May 2026, 09:30"
 */
export const formatDateTime = (date: Date | string | number): string =>
  `${formatDate(date)}, ${formatTime(date)}`;

/**
 * Relative time label (e.g. "2 minutes ago", "just now")
 */
export const timeAgo = (date: Date | string | number): string => {
  const diff = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} minute${diff < 120 ? '' : 's'} ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hour${diff < 7200 ? '' : 's'} ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} day${diff < 172800 ? '' : 's'} ago`;
  return formatDate(date);
};

/** Check if a date is today */
export const isToday = (date: Date | string | number): boolean => {
  const d = new Date(date);
  const now = new Date();
  return (
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
  );
};

/** Get start-of-day (midnight) for a given date */
export const startOfDay = (date: Date | string | number): Date => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};
