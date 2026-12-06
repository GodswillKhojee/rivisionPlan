/**
 * Date utilities.
 *
 * Core principle: all calendar logic uses "date strings" in the format
 * YYYY-MM-DD (e.g. "2026-12-04"), matching the Postgres DATE column format
 * that Supabase returns. We never construct Date objects from local-time
 * components, and all date-only math is anchored at 12:00 (noon) UTC so
 * that DST offsets can never shift a date across a midnight boundary.
 */

/**
 * Local calendar date of `date` (defaults to now) as "YYYY-MM-DD".
 * This is the definition of "today" throughout the app — it reflects the
 * user's local calendar, not UTC (toISOString() would be wrong for users
 * east of UTC after midnight).
 */
export function localDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parse a "YYYY-MM-DD" string into a Date anchored at 12:00 UTC.
 * Noon-anchoring guarantees addDays/subtraction can never cross a day
 * boundary due to timezone offsets or DST transitions.
 */
export function parseDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

/** Add n days to a "YYYY-MM-DD" date string, returns "YYYY-MM-DD". */
export function addDays(dateStr, n) {
  const dt = parseDate(dateStr);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

/** True if a (dateStr) is strictly before b (dateStr). */
export function isBefore(a, b) {
  return a < b; // YYYY-MM-DD strings compare lexicographically = chronologically
}

/** Whole-day difference b - a (positive when b is later). */
export function diffInDays(a, b) {
  const ms = parseDate(b) - parseDate(a);
  return Math.round(ms / 86400000);
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** "Mon"-style weekday of a date string. */
export function weekdayShort(dateStr) {
  return WEEKDAYS[parseDate(dateStr).getUTCDay()];
}

/** "December 2026" label from year/month numbers. */
export function monthLabel(year, month) {
  return `${MONTHS[month]} ${year}`;
}

/** "Dec 4, 2026" human label for a date string. */
export function formatShort(dateStr) {
  const dt = parseDate(dateStr);
  return `${WEEKDAYS_SHORT[dt.getUTCDay()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
}

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Dec 4" short label (no year). */
export function formatShorter(dateStr) {
  const dt = parseDate(dateStr);
  return `${WEEKDAYS_SHORT[dt.getUTCDay()]} ${dt.getUTCDate()}`;
}

/** "Friday, December 4, 2026" full label for a date string. */
export function formatLong(dateStr) {
  const LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dt = parseDate(dateStr);
  return `${LONG_DAYS[dt.getUTCDay()]}, ${MONTHS[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
}

/** "Mon 4" compact weekday+day label. */
export function weekdayDay(dateStr) {
  const dt = parseDate(dateStr);
  return `${WEEKDAYS[dt.getUTCDay()]} ${dt.getUTCDate()}`;
}

/** Last N calendar days ending today, as [{dateStr, dayLabel, weekday}] oldest first. */
export function lastNDates(n, todayStr = localDateStr()) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const ds = addDays(todayStr, -i);
    out.push({ dateStr: ds, dayLabel: ds.slice(8), weekday: weekdayShort(ds) });
  }
  return out;
}

/** All "YYYY-MM-DD" strings in the month containing `dateStr`, oldest first. */
export function datesInMonth(dateStr) {
  const [y, m] = dateStr.slice(0, 7).split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const out = [];
  for (let d = 1; d <= last; d++) {
    out.push(`${dateStr.slice(0, 7)}-${String(d).padStart(2, '0')}`);
  }
  return out;
}
